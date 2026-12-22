package com.rgdbet.app.ui

import android.content.Context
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
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException

class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    private val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)

    private val getFileLauncher = registerForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (filePathCallback != null) {
            val results = if (uri != null) arrayOf(uri) else null
            filePathCallback?.onReceiveValue(results)
            filePathCallback = null
        }
    }

    private val scanTicketLauncher = registerForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        uri?.let { processImageForOCR(it) }
    }

    private val pickAvatarLauncher = registerForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        uri?.let { convertUriToBase64AndSendToWeb(it, "avatar") }
    }

    private val pickChatImageLauncher = registerForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        uri?.let { convertUriToBase64AndSendToWeb(it, "chat") }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if ((application as RgdbetApplication).authManager.needsEmailVerification()) {
            startActivity(Intent(this, VerifyEmailActivity::class.java)); finish(); return
        }
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        setupWebView()
        setupBackNavigation()
        observePremiumStatus()
    }

    private fun observePremiumStatus() {
        val app = application as RgdbetApplication
        lifecycleScope.launch {
            combine(
                app.billingManager.isPremium,
                app.premiumManager.isPremium
            ) { billing, firestore ->
                billing || firestore
            }.collect { isPremium ->
                binding.webView.evaluateJavascript(
                    "if(typeof window.onPremiumStatusChanged === 'function') window.onPremiumStatusChanged($isPremium);",
                    null
                )
            }
        }
    }

    override fun onDestroy() {
        recognizer.close()
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        binding.webView.apply {
            stopLoading()
            removeJavascriptInterface("Android")
            destroy()
        }
        super.onDestroy()
    }

    override fun onResume() {
        super.onResume()
        syncUserToWebView()
        (application as RgdbetApplication).billingManager.checkCurrentPurchases()
    }

    private fun setupWebView() {
        binding.webView.apply {
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = true
                allowContentAccess = true
                mediaPlaybackRequiresUserGesture = false
                mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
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
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    syncUserToWebView()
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
                if (binding.webView.canGoBack()) {
                    binding.webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })
    }

    private fun syncUserToWebView() {
        val authManager = (application as RgdbetApplication).authManager
        val currentUser = authManager.authState.value
        
        if (currentUser is AuthState.SignedIn) {
            val email = currentUser.email ?: ""
            val username = currentUser.displayName ?: email.substringBefore("@")
            // Valori escape-uite JSON/JS, ca un nume cu ghilimele să nu spargă scriptul (injecție JS)
            val jsUser = JSONObject.quote(username)
            val jsEmail = JSONObject.quote(email)
            val jsUserKey = JSONObject.quote(username.lowercase())

            val js = """
                (function() {
                    const existingUser = JSON.parse(localStorage.getItem('rgb_user') || '{}');
                    const persistentKey = 'rgd_persistent_avatar_' + $jsUser.toLowerCase();
                    const globalKey = 'rgb_global_persistent_avatar';
                    const savedAvatar = localStorage.getItem(persistentKey) || localStorage.getItem(globalKey);

                    const user = {
                        username: $jsUser,
                        email: $jsEmail,
                        passwordHash: "firebase_auth",
                        createdAt: existingUser.createdAt || "${System.currentTimeMillis()}",
                        avatar: existingUser.avatar && existingUser.avatar !== '👤' ? existingUser.avatar : (savedAvatar || "👤"),
                        theme: "neon",
                        language: "ro"
                    };
                    
                    // Salvăm în toate locațiile posibile folosite de scripturile web
                    const users = JSON.parse(localStorage.getItem('rgb_users_db') || '{}');
                    users[$jsUserKey] = user;
                    localStorage.setItem('rgb_users_db', JSON.stringify(users));
                    localStorage.setItem('rgd_users', JSON.stringify(users));
                    
                    const session = {
                        username: $jsUser,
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
                    if (nameEl) nameEl.textContent = $jsUser.toUpperCase().substring(0, 12);

                    const topAv = document.getElementById('topAvatar');
                    if (topAv) topAv.innerHTML = typeof renderAvatarContent === 'function' ? renderAvatarContent(user.avatar) : "👤";

                    const notifBtn = document.getElementById('topNotifBtn');
                    if (notifBtn) notifBtn.style.display = 'flex';
                    
                    if (typeof render === 'function') render();
                })();
            """.trimIndent()
            
            binding.webView.evaluateJavascript(js, null)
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
                }
        } catch (e: IOException) {
            e.printStackTrace()
            Toast.makeText(this, "Nu s-a putut citi imaginea", Toast.LENGTH_SHORT).show()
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
        val json = JSONObject()
        val lines = text.split("\n")

        var totalOdds = 1.0
        var stake = 0.0
        var win = 0.0
        val events = JSONArray()

        // Regex simple pentru detecție (Superbet, Casa, etc.)
        val oddsRegex = Regex("""\b(\d+[\.,]\d{2})\b""")
        val moneyRegex = Regex("""(\d+[\.,]\d{2})\s*(RON|LEI|Lei)""", RegexOption.IGNORE_CASE)

        lines.forEach { line ->
            // Detecție meciuri (Linii care conțin " - " sau " v ")
            if (line.contains(" - ") || line.contains(" v ")) {
                val event = JSONObject()
                event.put("name", line.trim())
                event.put("odds", 1.85) // Default if not found on same line
                events.put(event)
            }

            // Căutăm miza
            if (line.contains("Miza", true) || line.contains("Suma", true)) {
                moneyRegex.find(line)?.let {
                    stake = it.groupValues[1].replace(",", ".").toDoubleOrNull() ?: 0.0
                }
            }

            // Căutăm câștig potențial
            if (line.contains("Castig", true) || line.contains("Potential", true)) {
                moneyRegex.find(line)?.let {
                    win = it.groupValues[1].replace(",", ".").toDoubleOrNull() ?: 0.0
                }
            }
        }

        // Dacă nu am găsit miza prin cuvinte cheie, căutăm ultima sumă mare
        if (stake == 0.0) stake = 10.0 // Default fallback

        json.put("events", events)
        json.put("stake", stake)
        json.put("totalWon", win)
        json.put("rawText", text) // Pentru debug sau rafinare in JS

        return json
    }

    /** Interfață pentru a fi apelată din JavaScript (WebView) */
    inner class WebAppInterface(private val mContext: Context) {
        
        @JavascriptInterface
        fun logout() {
            val app = mContext.applicationContext as RgdbetApplication
            app.authManager.logout()
            
            if (mContext is MainActivity) {
                mContext.runOnUiThread {
                    mContext.binding.webView.evaluateJavascript(
                        "(function() { " +
                                "localStorage.removeItem('rgd_session'); " +
                                "localStorage.removeItem('rgb_session'); " +
                                "localStorage.removeItem('rgb_user'); " +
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

        @JavascriptInterface
        fun getAiKey(): String {
            // Returnăm cheia validă din proiect
            return "AIzaSyCxhvk4QcFsdP9yZdJzjvQ6uAUo1Qv7rXc"
        }

        @JavascriptInterface
        fun isPremiumUser(): Boolean {
            // Deblocat complet la cererea ta
            return true
        }
    }
}
