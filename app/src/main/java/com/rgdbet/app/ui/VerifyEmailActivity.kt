package com.rgdbet.app.ui

import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.CountDownTimer
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import com.rgdbet.app.RgdbetApplication
import com.rgdbet.app.auth.AuthResult
import com.rgdbet.app.auth.AuthValidator
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Confirmarea adresei de email (conturi cu parolă). Se verifică singură la câteva secunde și la întoarcerea în aplicație.
 * Dacă emailul nu ajunge, se retrimite, se schimbă adresa greșită sau se continuă fără confirmare. Fără confirmare,
 * serverul (firestore.rules) nu primește nimic care ajunge la alți oameni: postări, comentarii, mesaje, cereri de prietenie.
 */
class VerifyEmailActivity : AppCompatActivity() {

    private lateinit var tvInfo: TextView
    private lateinit var tvHint: TextView
    private lateinit var tvStatus: TextView
    private lateinit var btnCheck: Button
    private lateinit var btnResend: Button
    private lateinit var progress: ProgressBar
    private var timer: CountDownTimer? = null
    private var leaving = false
    /** Deschis din profil, peste aplicație: la final ne întoarcem la ea, nu pornim încă una. */
    private val fromApp get() = intent.getBooleanExtra(EXTRA_FROM_APP, false)
    private val authManager get() = (application as RgdbetApplication).authManager

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    private fun styledButton(text: String, fill: Int, textColor: Int, stroke: Int? = null) = Button(this).apply {
        this.text = text
        isAllCaps = false
        setTextColor(textColor)
        typeface = Typeface.DEFAULT_BOLD
        background = GradientDrawable().apply {
            cornerRadius = dp(12).toFloat()
            setColor(fill)
            if (stroke != null) setStroke(dp(1), stroke)
        }
        layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(52)).apply { topMargin = dp(12) }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(dp(28), dp(48), dp(28), dp(28))
            setBackgroundColor(Color.parseColor("#0A0E1A"))
        }

        root.addView(TextView(this).apply { text = "✉️"; textSize = 52f; gravity = Gravity.CENTER })
        root.addView(TextView(this).apply {
            text = "CONFIRMĂ ADRESA DE EMAIL"
            setTextColor(Color.parseColor("#FFCC00")); textSize = 18f; typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER; setPadding(0, dp(14), 0, dp(10))
        })
        tvInfo = TextView(this).apply { setTextColor(Color.parseColor("#AAB2C0")); textSize = 14f; gravity = Gravity.CENTER }
        root.addView(tvInfo)
        tvHint = TextView(this).apply {
            setTextColor(Color.parseColor("#FFCC00")); textSize = 13f; gravity = Gravity.CENTER
            setPadding(0, dp(10), 0, 0); visibility = View.GONE
        }
        root.addView(tvHint)
        tvStatus = TextView(this).apply { textSize = 13f; gravity = Gravity.CENTER; setPadding(0, dp(12), 0, 0) }
        root.addView(tvStatus)
        progress = ProgressBar(this).apply { visibility = View.GONE }
        root.addView(progress, LinearLayout.LayoutParams(dp(36), dp(36)).apply { topMargin = dp(12); gravity = Gravity.CENTER_HORIZONTAL })

        val cyan = Color.parseColor("#00E5FF"); val white = Color.WHITE; val pale = Color.parseColor("#66FFFFFF")
        val btnMail = styledButton("Deschide emailul", cyan, Color.parseColor("#02050A"))
        btnCheck = styledButton("Am apăsat linkul, continuă", Color.TRANSPARENT, cyan, cyan)
        btnResend = styledButton(RESEND, Color.TRANSPARENT, white, pale)
        val btnChange = styledButton("Am greșit adresa, o schimb", Color.TRANSPARENT, white, pale)
        val btnLater = styledButton(if (fromApp) "Înapoi în aplicație" else "Continuă fără confirmare", Color.TRANSPARENT, white, pale)
        val btnSwitch = styledButton("Folosește alt cont", Color.TRANSPARENT, Color.parseColor("#FF3366"), Color.parseColor("#55FF3366"))
        listOf(btnMail, btnCheck, btnResend, btnChange, btnLater).forEach { root.addView(it) }
        if (!fromApp) root.addView(btnSwitch)
        setContentView(ScrollView(this).apply { isFillViewport = true; setBackgroundColor(Color.parseColor("#0A0E1A")); addView(root) })

        refreshInfo()
        authManager.lastVerificationError?.let { show("$it\nApasă „$RESEND” sau schimbă adresa.", error = true); authManager.lastVerificationError = null }

        btnMail.setOnClickListener { openEmailApp(this) }
        btnCheck.setOnClickListener { checkVerified(manual = true) }
        btnResend.setOnClickListener { resend() }
        btnChange.setOnClickListener { askNewEmail() }
        btnLater.setOnClickListener { if (fromApp) finish() else askLater() }
        btnSwitch.setOnClickListener {
            lifecycleScope.launch {
                kotlinx.coroutines.withTimeoutOrNull(3000) { com.rgdbet.app.push.PushTokens.unregisterCurrent() }
                authManager.logout()
                goLogin(null, null)
            }
        }

        // cât timp ecranul e vizibil, întrebăm Firebase la fiecare 5 secunde; la întoarcerea din email, imediat
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.RESUMED) {
                while (true) { checkVerified(manual = false); delay(5_000) }
            }
        }
        startCooldown()      // dacă tocmai a plecat un email, retrimiterea începe cu pauză
    }

    /** Adresa curentă (sau cea nouă, care își așteaptă confirmarea) și un avertisment dacă pare scrisă greșit. */
    private fun refreshInfo() {
        val email = authManager.pendingEmail() ?: authManager.currentEmail().orEmpty()
        tvInfo.text = "Apasă linkul trimis la:\n\n$email\n\nApoi revino aici: continuăm singuri. Nu găsești emailul? Caută în Spam sau Promoții, ori cere altul."
        val sug = AuthValidator.suggestEmail(email)
        if (sug != null) { tvHint.text = "⚠ Adresa pare scrisă greșit. Ai vrut $sug ?\nApasă „Am greșit adresa, o schimb”."; tvHint.visibility = View.VISIBLE }
        else tvHint.visibility = View.GONE
    }

    override fun onResume() {
        super.onResume()
        refreshInfo()
    }

    private fun setBusy(on: Boolean) {
        progress.visibility = if (on) View.VISIBLE else View.GONE
        btnCheck.isEnabled = !on
    }

    private fun goHome() {
        if (leaving) return
        leaving = true
        if (!fromApp) startActivity(Intent(this, MainActivity::class.java))
        finish()
    }

    private fun goLogin(notice: String?, email: String?) {
        if (leaving) return
        leaving = true
        startActivity(LoginActivity.again(this, notice, email))
        finish()
    }

    private fun checkVerified(manual: Boolean) {
        if (authManager.currentUserId() == null) { goLogin(null, null); return }
        if (manual) setBusy(true)
        lifecycleScope.launch {
            val r = authManager.reloadUser()
            if (manual) setBusy(false)
            when {
                r is AuthResult.Error && r.signedOut -> goLogin(r.message, r.email)
                r is AuthResult.Error -> if (manual) show(r.message, error = true)
                authManager.verificationState() == "verified" -> goHome()
                manual -> show("Adresa nu este confirmată încă. Apasă linkul din email, apoi încearcă din nou.", error = true)
            }
        }
    }

    private fun resend() {
        btnResend.isEnabled = false
        lifecycleScope.launch {
            when (val r = authManager.resendVerificationEmail()) {
                is AuthResult.Success -> show("Linkul a plecat din nou. Caută și în Spam sau Promoții.", error = false)
                is AuthResult.Error -> show(r.message, error = true)
            }
            startCooldown()
        }
    }

    private fun startCooldown() {
        timer?.cancel()
        val ms = authManager.verificationCooldownMs()
        btnResend.isEnabled = ms <= 0
        btnResend.text = RESEND
        if (ms > 0) timer = object : CountDownTimer(ms, 1_000) {
            override fun onTick(left: Long) { btnResend.text = "$RESEND (${(left + 999) / 1000} s)" }
            override fun onFinish() { btnResend.text = RESEND; btnResend.isEnabled = true }
        }.start()
    }

    /** Nimeni nu rămâne blocat dacă emailul nu ajunge, dar află ce nu merge până la confirmare. */
    private fun askLater() {
        AlertDialog.Builder(this)
            .setTitle("Continui fără confirmare?")
            .setMessage("Biletele, statisticile și sincronizarea merg. Nu poți posta, comenta sau trimite mesaje, iar dacă uiți parola și adresa e greșită, contul nu se mai poate recupera.\n\nConfirmi oricând din Profil, la Setări cont.")
            .setNegativeButton("Înapoi", null)
            .setPositiveButton("Continuă") { _, _ -> authManager.postponeVerification(); goHome() }
            .show()
    }

    /** Adresa a fost scrisă greșit: o schimbăm (cere parola contului; linkul ajunge la adresa nouă). */
    private fun askNewEmail() {
        val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(8), dp(20), 0) }
        val etEmail = EditText(this).apply {
            hint = "Adresa corectă (ex: nume@gmail.com)"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS
            setText(authManager.currentEmail()?.let { AuthValidator.suggestEmail(it) } ?: "")
        }
        val etPass = EditText(this).apply {
            hint = "Parola contului"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
        }
        box.addView(etEmail); box.addView(etPass)
        val dlg = AlertDialog.Builder(this)
            .setTitle("Schimbă adresa de email")
            .setView(box)
            .setNegativeButton("Anulează", null)
            .setPositiveButton("Trimite linkul", null)
            .create()
        dlg.setOnShowListener {
            val send = dlg.getButton(AlertDialog.BUTTON_POSITIVE)
            send.setOnClickListener {
                val ne = AuthValidator.normalizeEmail(etEmail.text.toString())
                AuthValidator.newEmail(ne)?.let { etEmail.error = it; return@setOnClickListener }
                if (etPass.text.isNullOrEmpty()) { etPass.error = "Scrie parola contului."; return@setOnClickListener }
                send.isEnabled = false
                lifecycleScope.launch {
                    when (val r = authManager.changeUnverifiedEmail(ne, etPass.text.toString())) {
                        is AuthResult.Success -> {
                            dlg.dismiss()
                            show("Linkul a plecat la $ne. Dacă nu ajunge în câteva minute, adresa are deja alt cont sau este scrisă greșit.", error = false)
                        }
                        is AuthResult.Error -> { etPass.error = r.message; send.isEnabled = true }
                    }
                    refreshInfo(); startCooldown()
                }
            }
        }
        dlg.show()
    }

    private fun show(msg: String, error: Boolean) {
        tvStatus.setTextColor(Color.parseColor(if (error) "#FF6B8C" else "#00FF88"))
        tvStatus.text = msg
    }

    override fun onDestroy() { timer?.cancel(); super.onDestroy() }

    companion object {
        const val EXTRA_FROM_APP = "fromApp"
        private const val RESEND = "Trimite din nou linkul"
    }
}
