package com.rgdbet.app.ui

import android.Manifest
import android.content.Context
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.MediaStore
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.rgdbet.app.RgdbetApplication
import com.rgdbet.app.auth.AuthState
import com.rgdbet.app.databinding.ActivityMainBinding
import com.rgdbet.app.notify.AppNotifier
import com.rgdbet.app.ocr.TicketParser
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException

class MainActivity : AppCompatActivity() {

    companion object {
        /** Extra din notificare: "message" sau "friend" → deschide pagina Mesaje. */
        const val EXTRA_OPEN = "open"
    }

    private var pendingOpen: String? = null

    private lateinit var binding: ActivityMainBinding
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    /** Starea reală de Premium (doar Google Play Billing, legat de contul curent; Firestore nu mai e de încredere). Citită din JS prin isPremiumUser(). */
    @Volatile private var premiumNow = false
    private val isDebuggableBuild get() = (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0

    private val notifPermissionLauncher = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        binding.webView.evaluateJavascript("window.onNotificationPermission && window.onNotificationPermission($granted)", null)
    }

    private val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)

    private val getFileLauncher = registerForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (filePathCallback != null) {
            val results = if (uri != null) arrayOf(uri) else null
            filePathCallback?.onReceiveValue(results)
            filePathCallback = null
        }
    }

    private val scanTicketLauncher = registerForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri != null) processImageForOCR(uri) else ocrCancelled()
    }

    /** Poza făcută cu camera pentru scanarea biletului: fișier temporar în cache, expus prin FileProvider. */
    private var cameraPhotoUri: Uri? = null
    private val takeTicketPhotoLauncher = registerForActivityResult(ActivityResultContracts.TakePicture()) { ok: Boolean ->
        val uri = cameraPhotoUri
        cameraPhotoUri = null
        if (ok && uri != null) processImageForOCR(uri) else ocrCancelled()
    }

    private fun ocrCancelled() {
        binding.webView.evaluateJavascript("if(window.onOCRCancel) window.onOCRCancel();", null)
    }

    private fun launchTicketCamera() {
        try {
            val dir = java.io.File(cacheDir, "ocr").apply { mkdirs() }
            dir.listFiles()?.forEach { it.delete() }            // nu păstrăm pozele vechi ale biletelor
            val file = java.io.File.createTempFile("ticket_", ".jpg", dir)
            val uri = androidx.core.content.FileProvider.getUriForFile(this, "$packageName.fileprovider", file)
            cameraPhotoUri = uri
            takeTicketPhotoLauncher.launch(uri)
        } catch (e: Exception) {
            cameraPhotoUri = null
            Toast.makeText(this, "Camera nu poate fi pornită: ${e.message}", Toast.LENGTH_LONG).show()
            ocrCancelled()
        }
    }

    private val pickAvatarLauncher = registerForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        uri?.let { convertUriToBase64AndSendToWeb(it, "avatar") }
    }

    /** Conținutul exportului de date, ținut în memorie până când utilizatorul alege locația de salvare. */
    @Volatile internal var pendingExport: String? = null

    internal val exportLauncher = registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri: Uri? ->
        val content = pendingExport
        pendingExport = null
        if (uri == null || content == null) {
            reportExport(JSONObject().put("ok", false).put("cancelled", true))
        } else {
            lifecycleScope.launch {
                val r = withContext(kotlinx.coroutines.Dispatchers.IO) {
                    try {
                        contentResolver.openOutputStream(uri, "wt")?.use { it.write(content.toByteArray(Charsets.UTF_8)) }
                            ?: throw java.io.IOException("Nu pot scrie fișierul.")
                        val name = contentResolver.query(uri, arrayOf(android.provider.OpenableColumns.DISPLAY_NAME), null, null, null)
                            ?.use { c -> if (c.moveToFirst()) c.getString(0) else null }
                        JSONObject().put("ok", true).put("where", name ?: uri.lastPathSegment ?: "locația aleasă")
                    } catch (e: Exception) {
                        JSONObject().put("ok", false).put("error", e.message ?: "Eroare la salvare")
                    }
                }
                reportExport(r)
            }
        }
    }

    internal fun reportExport(r: JSONObject) {
        binding.webView.evaluateJavascript("window.rgExportResult && window.rgExportResult(${JSONObject.quote(r.toString())})", null)
    }

    private val pickChatImageLauncher = registerForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        uri?.let { convertUriToBase64AndSendToWeb(it, "chat") }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // deschidere directă (ex. din notificare) fără vârstă/termeni confirmați
        if (!com.rgdbet.app.legal.Consent.isGiven(this)) { startActivity(Intent(this, ConsentActivity::class.java)); finish(); return }
        if ((application as RgdbetApplication).authManager.needsEmailVerification()) {
            startActivity(Intent(this, VerifyEmailActivity::class.java)); finish(); return
        }
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)
        pendingOpen = intent?.getStringExtra(EXTRA_OPEN)

        setupWebView()
        setupBackNavigation()
        observePremiumStatus()
        observeBillingMessages()
    }

    /** Mesaje de la Google Play Billing (produs indisponibil, plată în așteptare etc.) arătate utilizatorului. */
    private fun observeBillingMessages() {
        val app = application as RgdbetApplication
        lifecycleScope.launch {
            app.billingManager.messages.collect { msg -> Toast.makeText(this@MainActivity, msg, Toast.LENGTH_LONG).show() }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        pendingOpen = intent.getStringExtra(EXTRA_OPEN)
        openPendingTarget()
    }

    /** Deschide pagina Mesaje după atingerea unei notificări (când pagina web e deja încărcată). */
    private fun openPendingTarget() {
        val t = pendingOpen ?: return
        if (binding.webView.progress < 100) return
        pendingOpen = null
        if (t == "message" || t == "friend") {
            binding.webView.evaluateJavascript(
                "(function(){var n=0,i=setInterval(function(){if(typeof navigateTo==='function'){clearInterval(i);navigateTo('messages',document.querySelector('.nav-btn[data-page=\"messages\"]'));}else if(++n>40)clearInterval(i);},250);})();", null)
        }
    }

    private fun observePremiumStatus() {
        val app = application as RgdbetApplication
        lifecycleScope.launch {
            app.billingManager.isPremium.collect { isPremium ->
                premiumNow = isPremium
                binding.webView.evaluateJavascript(
                    "if(typeof window.onPremiumStatusChanged === 'function') window.onPremiumStatusChanged($isPremium);",
                    null
                )
            }
        }
        // verdictul serverului pentru bifa publică: actualizează interfața imediat ce sosește
        lifecycleScope.launch {
            app.billingManager.proVerified.collect { v ->
                if (v != null) binding.webView.evaluateJavascript(
                    "(function(){try{if(typeof rgPublicUser==='function'&&typeof buildProfilePage==='function')buildProfilePage();}catch(e){}})();", null)
            }
        }
    }

    override fun onDestroy() {
        if (!::binding.isInitialized) { super.onDestroy(); return }   // închis din onCreate (email/vârstă neconfirmate)
        recognizer.close()
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        binding.webView.apply {
            stopLoading()
            removeJavascriptInterface("Android")
            (parent as? android.view.ViewGroup)?.removeView(this)   // fără referință la WebView din ierarhia de view-uri (scurgere de memorie)
            destroy()
        }
        super.onDestroy()
    }

    /** Aplicația în fundal: WebView-ul își oprește randarea și animațiile (baterie, GPU); la revenire reia. */
    override fun onPause() {
        if (::binding.isInitialized) {
            // memorează pagina și poziția, ca aplicația să continue exact de unde a rămas (și dacă sistemul îi oprește procesul în fundal)
            binding.webView.evaluateJavascript("try{window.rgSaveResume&&window.rgSaveResume();}catch(e){}", null)
            binding.webView.onPause()
        }
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (!::binding.isInitialized) return
        binding.webView.onResume()
        syncUserToWebView()
        (application as RgdbetApplication).billingManager.checkCurrentPurchases()
    }

    private fun setupWebView() {
        binding.webView.apply {
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                // Asset-urile (file:///android_asset) se încarcă fără acces la fișierele telefonului;
                // imaginile din galerie trec prin selectorul nativ, deci nu e nevoie de acces la file:// / content://
                allowFileAccess = false
                allowContentAccess = false
                mediaPlaybackRequiresUserGesture = false
                mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
                cacheMode = android.webkit.WebSettings.LOAD_DEFAULT
                setSupportZoom(false)
                builtInZoomControls = false
                textZoom = 100
            }
            // Randare accelerată hardware + fără efect de overscroll (mai fluid pe telefoane slabe)
            setLayerType(android.view.View.LAYER_TYPE_HARDWARE, null)
            overScrollMode = android.view.View.OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false

            webViewClient = object : WebViewClient() {
                /** Linkurile externe (target=_blank etc.) se deschid în browserul telefonului, nu înlocuiesc aplicația. */
                override fun shouldOverrideUrlLoading(view: WebView?, request: android.webkit.WebResourceRequest?): Boolean {
                    val uri = request?.url ?: return false
                    if (uri.scheme == "file") return false
                    if (uri.scheme == "https" || uri.scheme == "http") {
                        try { startActivity(Intent(Intent.ACTION_VIEW, uri)) } catch (_: Exception) { /* niciun browser */ }
                    }
                    return true   // blocăm orice altă schemă (intent:, javascript: din linkuri, content: etc.)
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    syncUserToWebView(pageLoaded = true)
                    openPendingTarget()
                }
            }
            
            // Adăugăm interfața pentru JavaScript
            addJavascriptInterface(WebAppInterface(this@MainActivity), "Android")

            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    webView: WebView?,
                    filePathCallback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    // Anulăm callback-ul anterior, altfel selectorul de fișiere rămâne blocat
                    this@MainActivity.filePathCallback?.onReceiveValue(null)
                    this@MainActivity.filePathCallback = filePathCallback
                    getFileLauncher.launch("image/*")
                    return true
                }
            }

            loadUrl("file:///android_asset/index.html")
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // întâi se întoarce în aplicație (ferestre deschise, pagina anterioară); doar de pe Acasă iese
                binding.webView.evaluateJavascript("(function(){try{return !!(window.rgBack&&window.rgBack());}catch(e){return false;}})()") { handled ->
                    if (handled == "true") return@evaluateJavascript
                    if (binding.webView.canGoBack()) {
                        binding.webView.goBack()
                    } else {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                    }
                }
            }
        })
    }

    private fun syncUserToWebView(pageLoaded: Boolean = binding.webView.progress >= 100) {
        val authManager = (application as RgdbetApplication).authManager
        val currentUser = authManager.authState.value
        
        if (currentUser is AuthState.SignedIn) {
            val email = currentUser.email ?: ""
            val username = currentUser.displayName ?: email.substringBefore("@")
            // Valori escape-uite JSON/JS, ca un nume cu ghilimele să nu spargă scriptul (injecție JS)
            val jsUser = JSONObject.quote(username)
            val jsEmail = JSONObject.quote(email)

            val js = """
                (function() {
                    const read = function (k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
                    // numele revendicat în cloud (poate fi altul decât cel din Google; vezi identity.js → adopt)
                    const cloud = read('rgd_cloud_name');
                    const name = cloud.display && cloud.email === $jsEmail.toLowerCase() ? cloud.display : $jsUser;
                    const key = name.toLowerCase();
                    const users = read('rgb_users_db');
                    const last = read('rgb_user');
                    // profilul contului rămâne întreg (bio, avatar…): altfel lipsa lui s-ar sincroniza ca o ștergere
                    const existingUser = String(last.username || '').toLowerCase() === key ? last : (users[key] || {});
                    const savedAvatar = localStorage.getItem('rgd_persistent_avatar_' + key);

                    const user = Object.assign({}, existingUser, {
                        username: name,
                        email: $jsEmail,
                        passwordHash: "firebase_auth",
                        provider: ${JSONObject.quote(if (authManager.isGoogleOnlyUser()) "google.com" else "password")},
                        createdAt: existingUser.createdAt || "${System.currentTimeMillis()}",
                        avatar: existingUser.avatar && existingUser.avatar !== '👤' ? existingUser.avatar : (savedAvatar || "👤"),
                        theme: existingUser.theme || "neon",
                        language: existingUser.language || "ro"
                    });
                    
                    // Salvăm în toate locațiile posibile folosite de scripturile web
                    users[key] = user;
                    localStorage.setItem('rgb_users_db', JSON.stringify(users));
                    localStorage.setItem('rgd_users', JSON.stringify(users));
                    
                    const session = {
                        username: name,
                        email: $jsEmail,
                        loginAt: new Date().toISOString()
                    };
                    localStorage.setItem('rgd_session', JSON.stringify(session));
                    localStorage.setItem('rgb_session', JSON.stringify(session));
                    
                    localStorage.setItem('rgb_user', JSON.stringify(user));
                    localStorage.setItem('rgd_user', JSON.stringify(user));

                    if (typeof authUpdateTopBar === 'function') {
                        authUpdateTopBar(user);
                    }

                    const authScreen = document.getElementById('auth-screen');
                    if (authScreen) authScreen.style.display = 'none';
                    const ageGate = document.getElementById('age-gate');
                    if (ageGate) ageGate.style.display = 'none';
                    
                    if (typeof buildProfileUI === 'function') {
                        buildProfileUI(user);
                    } else if (typeof buildProfilePage === 'function') {
                        buildProfilePage();
                    }
                    
                    const topBtn = document.getElementById('topUserBtn');
                    if (topBtn) topBtn.style.display = 'flex';
                    const nameEl = document.getElementById('topUsername');
                    if (nameEl) nameEl.textContent = name.toUpperCase().substring(0, 12);

                    const topAv = document.getElementById('topAvatar');
                    if (topAv) topAv.innerHTML = typeof renderAvatarContent === 'function' ? renderAvatarContent(user.avatar) : "👤";

                    const notifBtn = document.getElementById('topNotifBtn');
                    if (notifBtn) notifBtn.style.display = 'flex';
                    
                    // Datele locale trec pe contul conectat (user-data.js); dacă s-au schimbat, pagina se reîncarcă pe ele
                    if (window.__rgReloading) return 'reload';
                    if (typeof window.rgAdoptSession === 'function' && window.rgAdoptSession()) {
                        window.__rgReloading = true;
                        setTimeout(function () { location.reload(); }, 60);
                        return 'reload';
                    }
                    if (typeof render === 'function') render();
                    return '';
                })();
            """.trimIndent()
            
            binding.webView.evaluateJavascript(js) { result ->
                // la reîncărcare, onPageFinished reia apelul: parola nu se consumă pe o pagină care dispare
                if (!isDestroyed && result?.contains("reload") != true) handOffIdentity(authManager, jsUser, pageLoaded)
            }
        }
    }

    private fun handOffIdentity(authManager: com.rgdbet.app.auth.AuthManager, jsUser: String, pageLoaded: Boolean) {

            // Activăm contul social fără să mai cerem parola: parola/tokenul de la autentificarea nativă
            // (doar în memorie) se predă o singură dată paginii; identity.js face autentificarea în cloud.
            // doar când pagina e încărcată (altfel scriptul s-ar pierde la navigare și parola ar fi consumată degeaba)
            val pw = if (pageLoaded) authManager.takeHandoffPassword() else null
            val g = if (pageLoaded) authManager.takeHandoffGoogle() else null
            // numele din sesiunea paginii (poate fi cel din cloud), nu cel din contul Google
            val who = "((window.getCurrentUser && getCurrentUser() || {}).username || $jsUser)"
            val call = when {
                g != null && (g.first != null || g.second != null) ->
                    "window.rgIdentityLoginGoogle($who, ${JSONObject.quote(g.first ?: "")}, ${JSONObject.quote(g.second ?: "")})"
                pw != null -> "window.rgIdentityLogin($who, ${JSONObject.quote(pw)})"
                else -> null
            }
            if (call != null) {
                val fn = if (g != null) "rgIdentityLoginGoogle" else "rgIdentityLogin"
                binding.webView.evaluateJavascript(
                    "(function(){var n=0,t=setInterval(function(){ if(window.$fn){clearInterval(t);try{ $call }catch(e){}} else if(++n>80){clearInterval(t);} },500);})();", null)
            }
    }

    private fun processImageForOCR(uri: Uri) {
        try {
            val image = InputImage.fromFilePath(this, uri)
            recognizer.process(image)
                .addOnSuccessListener { visionText ->
                    val result = parseTicketText(visionText.text)
                    binding.webView.evaluateJavascript("if(window.onOCRResult) window.onOCRResult(${result.toString()});", null)
                }
                .addOnFailureListener { e ->
                    Toast.makeText(this, "Eroare scanare: ${e.message}", Toast.LENGTH_SHORT).show()
                    binding.webView.evaluateJavascript("if(window.onOCRResult) window.onOCRResult(null);", null)
                }
        } catch (e: IOException) {
            e.printStackTrace()
            Toast.makeText(this, "Nu s-a putut citi imaginea", Toast.LENGTH_SHORT).show()
            binding.webView.evaluateJavascript("if(window.onOCRResult) window.onOCRResult(null);", null)
        }
    }

    /** Redimensionează imaginea (max `maxSide` px) și o returnează ca JPEG, ca să nu depășească limitele WebView. */
    private fun downscaleImage(uri: Uri, maxSide: Int): ByteArray? {
        val bounds = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
        contentResolver.openInputStream(uri)?.use { android.graphics.BitmapFactory.decodeStream(it, null, bounds) }
        var sample = 1
        while (bounds.outWidth / (sample * 2) >= maxSide || bounds.outHeight / (sample * 2) >= maxSide) sample *= 2
        val opts = android.graphics.BitmapFactory.Options().apply { inSampleSize = sample }
        val bmp = contentResolver.openInputStream(uri)?.use { android.graphics.BitmapFactory.decodeStream(it, null, opts) } ?: return null
        val out = java.io.ByteArrayOutputStream()
        bmp.compress(android.graphics.Bitmap.CompressFormat.JPEG, 85, out)
        bmp.recycle()
        return out.toByteArray()
    }

    private fun convertUriToBase64AndSendToWeb(uri: Uri, target: String = "avatar") {
        try {
            val bytes = downscaleImage(uri, 1280)

            if (bytes != null) {
                val base64 = android.util.Base64.encodeToString(bytes, android.util.Base64.DEFAULT)
                val dataUrl = "data:image/jpeg;base64,${base64.replace("\n", "").replace("\r", "")}"

                runOnUiThread {
                    val js = if (target == "avatar") {
                        "if(typeof window.onAvatarUploaded === 'function') window.onAvatarUploaded('$dataUrl');"
                    } else {
                        "if(typeof window.onChatImageUploaded === 'function') window.onChatImageUploaded('$dataUrl');"
                    }
                    binding.webView.evaluateJavascript(js, null)
                }
            }
        } catch (e: Exception) {
            e.printStackTrace()
            Toast.makeText(this, "Eroare procesare imagine", Toast.LENGTH_SHORT).show()
        }
    }

    private fun parseTicketText(text: String): JSONObject {
        val t = TicketParser.parse(text)
        val events = JSONArray()
        t.events.forEach { events.put(JSONObject().put("name", it.name).put("odds", it.odds ?: JSONObject.NULL)) }
        return JSONObject().put("events", events).put("stake", t.stake).put("totalWon", t.totalWon)
            .put("totalOdds", t.totalOdds).put("rawText", text)
    }

    /** Interfață pentru a fi apelată din JavaScript (WebView) */
    inner class WebAppInterface(private val mContext: Context) {

        private fun accountJson(note: String = "", ok: Boolean = true): String {
            val am = (mContext.applicationContext as RgdbetApplication).authManager
            val email = am.currentEmail().orEmpty()
            return JSONObject()
                .put("state", am.verificationState())
                .put("email", email)
                .put("pending", am.pendingEmail().orEmpty())
                .put("password", am.hasPassword())
                .put("cooldown", (am.verificationCooldownMs() + 999) / 1000)
                .put("note", note).put("ok", ok).toString()
        }

        private fun pushAccount(note: String, ok: Boolean) {
            val act = mContext as? MainActivity ?: return
            act.runOnUiThread {
                act.binding.webView.evaluateJavascript("window.rgAccountUpdate && window.rgAccountUpdate(${JSONObject.quote(accountJson(note, ok))})", null)
            }
        }

        /**
         * Exportul de date: utilizatorul alege unde se salvează (selectorul de fișiere al sistemului).
         * Răspunsul ajunge asincron în pagină prin window.rgExportResult({ok, where | error | cancelled}).
         * Întoarce imediat {"pending":true} sau {"ok":false,"error":…}.
         */
        @JavascriptInterface
        fun saveExportFile(fileName: String, content: String): String {
            val act = mContext as? MainActivity ?: return JSONObject().put("ok", false).put("error", "Indisponibil").toString()
            if (content.length > 20_000_000) return JSONObject().put("ok", false).put("error", "Datele sunt prea mari.").toString()
            val safe = fileName.replace(Regex("[^A-Za-z0-9._-]"), "_").take(80).ifBlank { "rGdbet_export.json" }
            act.runOnUiThread {
                act.pendingExport = content
                try { act.exportLauncher.launch(safe) }
                catch (e: Exception) { act.pendingExport = null; act.reportExport(JSONObject().put("ok", false).put("error", "Nu pot deschide selectorul de fișiere.")) }
            }
            return JSONObject().put("pending", true).toString()
        }

        /** Sesiunea cloud din pagină s-a pierdut la un cont Google: conectarea se reia fără deconectare, iar tokenul se predă paginii. */
        @JavascriptInterface
        fun reconnectGoogle() {
            val act = mContext as? MainActivity ?: return
            act.lifecycleScope.launch {
                val am = (act.application as RgdbetApplication).authManager
                when (val r = am.signInWithProvider(act, "google.com")) {
                    is com.rgdbet.app.auth.AuthResult.Success -> act.syncUserToWebView(pageLoaded = true)
                    is com.rgdbet.app.auth.AuthResult.Error -> Toast.makeText(act, r.message, Toast.LENGTH_LONG).show()
                }
            }
        }

        /** Starea verificării contului (sincron, din sesiunea Firebase curentă). */
        @JavascriptInterface
        fun getAccountStatus(): String = accountJson()

        /** Reîncarcă utilizatorul de la Firebase (după ce a apăsat linkul din email). */
        @JavascriptInterface
        fun refreshAccountStatus() {
            val act = mContext as? MainActivity ?: return
            val am = (mContext.applicationContext as RgdbetApplication).authManager
            act.lifecycleScope.launch {
                val before = am.currentEmail()
                val r = am.reloadUser()
                when {
                    r is com.rgdbet.app.auth.AuthResult.Error && r.signedOut -> { act.startActivity(LoginActivity.again(act, r.message, r.email)); act.finish() }
                    r is com.rgdbet.app.auth.AuthResult.Error -> pushAccount(r.message, false)
                    else -> {
                        if (before != am.currentEmail()) act.syncUserToWebView(pageLoaded = true)     // am intrat singuri cu adresa nouă: și sesiunea din pagină
                        pushAccount("", true)                                                         // explicația o pune pagina (account-verify.js)
                    }
                }
            }
        }

        /** Ecranul nativ de confirmare, peste aplicație: acolo se schimbă și adresa scrisă greșit. */
        @JavascriptInterface
        fun openVerifyScreen() {
            val act = mContext as? MainActivity ?: return
            act.runOnUiThread { act.startActivity(Intent(act, VerifyEmailActivity::class.java).putExtra(VerifyEmailActivity.EXTRA_FROM_APP, true)) }
        }

        /** Trimite emailul de verificare (respectă pauza impusă de Firebase). */
        @JavascriptInterface
        fun sendAccountVerification() {
            val act = mContext as? MainActivity ?: return
            val am = (mContext.applicationContext as RgdbetApplication).authManager
            act.lifecycleScope.launch {
                when (val r = am.resendVerificationEmail()) {
                    is com.rgdbet.app.auth.AuthResult.Success -> pushAccount("Linkul a plecat. Caută și în Spam.", true)
                    is com.rgdbet.app.auth.AuthResult.Error -> pushAccount(r.message, false)
                }
            }
        }

        
        @JavascriptInterface
        fun logout() {
            val app = mContext.applicationContext as RgdbetApplication
            // scoatem tokenul FCM cât timp mai suntem autentificați (max 3 s), apoi ieșim din cont
            kotlinx.coroutines.runBlocking {
                kotlinx.coroutines.withTimeoutOrNull(3000) { com.rgdbet.app.push.PushTokens.unregisterCurrent() }
            }
            app.authManager.logout()
            
            if (mContext is MainActivity) {
                mContext.runOnUiThread {
                    mContext.binding.webView.evaluateJavascript(
                        "(function() { " +
                                "localStorage.removeItem('rgd_session'); " +
                                "localStorage.removeItem('rgb_session'); " +
                                "localStorage.removeItem('rgb_user'); " +
                                "localStorage.removeItem('rgd_user'); " +
                                "})();",
                        null
                    )
                }
            }

            val intent = Intent(mContext, LoginActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
            }
            mContext.startActivity(intent)
        }

        /** Vârsta confirmată la prima pornire (ConsentActivity): ecranul web de vârstă nu mai întreabă. */
        @JavascriptInterface
        fun isAgeConfirmed(): Boolean = com.rgdbet.app.legal.Consent.isGiven(mContext)

        /** Meniul nativ de share (WhatsApp, Facebook, Mesaje etc.) */
        @JavascriptInterface
        fun shareText(text: String) {
            runOnUiThread {
                val send = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, text.take(2000))
                }
                try {
                    mContext.startActivity(Intent.createChooser(send, "Distribuie").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } catch (e: Exception) { /* nicio aplicație disponibilă */ }
            }
        }

        /** Deschide extern doar linkuri https către WhatsApp / Facebook */
        @JavascriptInterface
        fun openExternal(url: String) {
            val uri = try { Uri.parse(url) } catch (e: Exception) { return }
            val host = uri.host?.lowercase() ?: return
            val allowed = listOf("wa.me", "api.whatsapp.com", "www.facebook.com", "m.facebook.com", "facebook.com")
            if (uri.scheme != "https" || host !in allowed) return
            runOnUiThread {
                try {
                    mContext.startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } catch (e: Exception) { /* nicio aplicație disponibilă */ }
            }
        }

        @JavascriptInterface
        fun startOCRScan() {
            runOnUiThread {
                scanTicketLauncher.launch("image/*")
            }
        }

        /** Scanare cu camera: face poza biletului, apoi o citește cu ML Kit. */
        @JavascriptInterface
        fun startOCRCamera() {
            runOnUiThread { launchTicketCamera() }
        }

        @JavascriptInterface
        fun selectAvatarFromPhone() {
            runOnUiThread {
                pickAvatarLauncher.launch("image/*")
            }
        }

        @JavascriptInterface
        fun selectChatImageFromPhone() {
            runOnUiThread {
                pickChatImageLauncher.launch("image/*")
            }
        }

        @JavascriptInterface
        fun vibrate(milliseconds: Long) {
            val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vibratorManager = mContext.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
                vibratorManager.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                mContext.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(milliseconds, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(milliseconds)
            }
        }

        @JavascriptInterface
        fun purchasePremium() {
            val app = mContext.applicationContext as RgdbetApplication
            runOnUiThread {
                app.billingManager.launchBillingFlow(this@MainActivity)
            }
        }

        /** Verdictul serverului despre abonament (pentru bifa publică): "1" activ, "0" inactiv, "" încă necunoscut. */
        @JavascriptInterface
        fun getProVerified(): String {
            val app = mContext.applicationContext as RgdbetApplication
            return when (app.billingManager.proVerified.value) { true -> "1"; false -> "0"; null -> "" }
        }

        /** Prețul real al abonamentului, cum îl afișează Google Play (moneda utilizatorului, taxe incluse); gol dacă încă nu s-a încărcat. */
        @JavascriptInterface
        fun getPremiumPrice(): String {
            val app = mContext.applicationContext as RgdbetApplication
            val phase = app.billingManager.premiumDetails.value?.subscriptionOfferDetails?.firstOrNull()
                ?.pricingPhases?.pricingPhaseList?.lastOrNull()
            return phase?.formattedPrice ?: ""
        }

        /** Starea reală de Premium: Google Play Billing / Firestore. Build-urile de debug (dezvoltare) rămân deblocate. */
        @JavascriptInterface
        fun isPremiumUser(): Boolean {
            val act = mContext as? MainActivity ?: return false
            return act.premiumNow || act.isDebuggableBuild
        }

        /** Deblocat doar fiindcă e build de debug, fără abonament: fereastra Premium scrie „Mod test”, nu „Premium este activ”. */
        @JavascriptInterface
        fun isTestUnlock(): Boolean {
            val act = mContext as? MainActivity ?: return false
            return act.isDebuggableBuild && !act.premiumNow
        }

        /** Notificările sistemului: pe Android 13+ cer permisiunea POST_NOTIFICATIONS. */
        @JavascriptInterface
        fun notificationsEnabled(): Boolean = AppNotifier.canNotify(mContext)

        @JavascriptInterface
        fun requestNotificationPermission() {
            val act = mContext as? MainActivity ?: return
            act.runOnUiThread {
                if (Build.VERSION.SDK_INT >= 33 &&
                    act.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    act.notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                } else {
                    act.binding.webView.evaluateJavascript("window.onNotificationPermission && window.onNotificationPermission(true)", null)
                }
            }
        }

        @JavascriptInterface
        fun showNotification(title: String, body: String) {
            AppNotifier.show(mContext, title.take(80), body.take(200))
        }
    }
}
