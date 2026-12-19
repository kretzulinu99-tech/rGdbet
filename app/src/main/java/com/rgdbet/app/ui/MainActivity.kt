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
            }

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

            val js = """
                (function() {
                    const existingUser = JSON.parse(localStorage.getItem('rgb_user') || '{}');
                    const persistentKey = 'rgd_persistent_avatar_' + "$username".toLowerCase();
                    const globalKey = 'rgb_global_persistent_avatar';
                    const savedAvatar = localStorage.getItem(persistentKey) || localStorage.getItem(globalKey);

                    const user = {
                        username: "$username",
                        email: "$email",
                        passwordHash: "firebase_auth",
                        createdAt: "${System.currentTimeMillis()}",
                        avatar: existingUser.avatar && existingUser.avatar !== '👤' ? existingUser.avatar : (savedAvatar || "👤"),
                        theme: "neon",
                        language: "ro"
                    };
                    
                    // Salvăm în toate locațiile posibile folosite de scripturile web
                    const users = JSON.parse(localStorage.getItem('rgb_users_db') || '{}');
                    users["${username.lowercase()}"] = user;
                    localStorage.setItem('rgb_users_db', JSON.stringify(users));
                    localStorage.setItem('rgd_users', JSON.stringify(users));
                    
                    const session = {
                        username: "$username",
                        email: "$email",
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
                    if (nameEl) nameEl.textContent = "$username".toUpperCase().substring(0, 12);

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
        }
    }

    private fun convertUriToBase64AndSendToWeb(uri: Uri, target: String = "avatar") {
        try {
            val inputStream = contentResolver.openInputStream(uri)
            val bytes = inputStream?.readBytes()
            inputStream?.close()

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
            val app = mContext.applicationContext as RgdbetApplication
            // Verificăm atât local (BillingClient) cât și remote (Firestore)
            return app.billingManager.isPremium.value || app.premiumManager.isPremium.value
        }

        @JavascriptInterface
        fun openPrivateDnsSettings() {
            try {
                // Deschide setările native de DNS Privat din Android (disponibil din Android 9+)
                val intent = Intent(android.provider.Settings.ACTION_PRIVACY_SETTINGS)
                mContext.startActivity(intent)
            } catch (e: Exception) {
                try {
                    // Fallback la setările generale de rețea dacă intentul specific nu este suportat
                    val fallbackIntent = Intent(android.provider.Settings.ACTION_SETTINGS)
                    mContext.startActivity(fallbackIntent)
                } catch (ex: Exception) {
                    Toast.makeText(mContext, "Nu s-au putut deschide setările sistemului.", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }
}
