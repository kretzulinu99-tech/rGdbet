package com.rgdbet.app.ui

import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.CountDownTimer
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.appcompat.app.AlertDialog
import android.text.InputType
import android.view.View
import android.widget.EditText
import kotlinx.coroutines.delay
import com.rgdbet.app.auth.AuthValidator
import com.rgdbet.app.RgdbetApplication
import com.rgdbet.app.auth.AuthResult
import kotlinx.coroutines.launch

/**
 * Ecran de confirmare a adresei de email (conturi email+parolă). Se verifică singur la câteva secunde și la întoarcerea
 * în aplicație. Dacă emailul nu ajunge: retrimitere (cu pauză), schimbarea adresei greșite, iar după un timp
 * rezonabil utilizatorul poate declara el adresa (ca să nu rămână blocat din cauza livrării emailurilor).
 */
class VerifyEmailActivity : AppCompatActivity() {

    private lateinit var tvInfo: TextView
    private lateinit var tvHint: TextView
    private lateinit var tvStatus: TextView
    private lateinit var btnCheck: Button
    private lateinit var btnResend: Button
    private lateinit var btnSkip: Button
    private lateinit var progress: ProgressBar
    private var timer: CountDownTimer? = null
    private var ticker: CountDownTimer? = null
    private var navigating = false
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

        btnCheck = styledButton("AM CONFIRMAT — CONTINUĂ", Color.parseColor("#00E5FF"), Color.parseColor("#02050A"))
        btnResend = styledButton("Trimite din nou emailul", Color.TRANSPARENT, Color.parseColor("#00E5FF"), Color.parseColor("#00E5FF"))
        val btnChange = styledButton("Am greșit adresa — o schimb", Color.TRANSPARENT, Color.parseColor("#FFFFFF"), Color.parseColor("#66FFFFFF"))
        btnSkip = styledButton("Nu primesc emailul — confirm eu adresa", Color.TRANSPARENT, Color.parseColor("#FFCC00"), Color.parseColor("#88FFCC00"))
        val btnSwitch = styledButton("Folosește alt cont", Color.TRANSPARENT, Color.parseColor("#FF3366"), Color.parseColor("#55FF3366"))
        root.addView(btnCheck); root.addView(btnResend); root.addView(btnChange); root.addView(btnSkip); root.addView(btnSwitch)

        progress = ProgressBar(this).apply { visibility = View.GONE }
        root.addView(progress, LinearLayout.LayoutParams(dp(36), dp(36)).apply { topMargin = dp(16); gravity = Gravity.CENTER_HORIZONTAL })
        tvStatus = TextView(this).apply {
            setTextColor(Color.parseColor("#FF3366")); textSize = 13f; gravity = Gravity.CENTER
            setPadding(0, dp(12), 0, 0)
        }
        root.addView(tvStatus)
        setContentView(ScrollView(this).apply { isFillViewport = true; setBackgroundColor(Color.parseColor("#0A0E1A")); addView(root) })

        refreshInfo()
        authManager.lastVerificationError?.let { show(it + "\nApasă „Trimite din nou emailul” sau schimbă adresa.", error = true); authManager.lastVerificationError = null }

        btnCheck.setOnClickListener { checkVerified(manual = true) }
        btnResend.setOnClickListener { resend() }
        btnChange.setOnClickListener { askNewEmail() }
        btnSkip.setOnClickListener { confirmSelf() }
        btnSwitch.setOnClickListener {
            lifecycleScope.launch {
                kotlinx.coroutines.withTimeoutOrNull(3000) { com.rgdbet.app.push.PushTokens.unregisterCurrent() }
                authManager.logout()
                startActivity(Intent(this@VerifyEmailActivity, LoginActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
                finish()
            }
        }

        // Verificare automată la fiecare 5 secunde cât timp ecranul e vizibil
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.RESUMED) {
                while (true) { checkVerified(manual = false); delay(5_000) }
            }
        }
        startSkipTicker()
        // dacă tocmai s-a trimis un email, butonul de retrimitere începe cu pauză
        val left = authManager.verificationCooldownMs()
        if (left > 0) startCooldown(left)
    }

    /** Afișează adresa curentă (sau cea în curs de schimbare) și avertizează dacă pare scrisă greșit. */
    private fun refreshInfo() {
        val email = authManager.currentEmail().orEmpty()
        val pending = authManager.pendingEmail()
        tvInfo.text = if (pending != null)
            "Ți-am trimis un link de confirmare la adresa nouă:\n\n$pending\n\nDeschide emailul (verifică și Spam), apasă linkul, apoi revino aici."
        else
            "Ți-am trimis un email cu un link de confirmare la:\n\n$email\n\nDeschide emailul (verifică și Spam / Promoții), apasă linkul, apoi revino aici — continuăm automat."
        val sug = AuthValidator.suggestEmail(pending ?: email)
        if (sug != null) { tvHint.text = "⚠ Adresa pare scrisă greșit. Ai vrut $sug ?\nApasă „Am greșit adresa”."; tvHint.visibility = View.VISIBLE }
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
        if (navigating) return
        navigating = true
        startActivity(Intent(this, MainActivity::class.java))
        finish()
    }

    private fun checkVerified(manual: Boolean) {
        if (authManager.currentUserId() == null) {
            startActivity(Intent(this, LoginActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
            finish(); return
        }
        if (manual) setBusy(true)
        lifecycleScope.launch {
            val r = authManager.reloadUser()
            if (manual) setBusy(false)
            when {
                r is AuthResult.Error -> if (manual) show(r.message, error = true)
                !authManager.needsEmailVerification() -> goHome()
                manual -> show("Adresa încă nu este confirmată. Apasă linkul din email, apoi încearcă din nou.", error = true)
            }
        }
    }

    private fun resend() {
        btnResend.isEnabled = false
        lifecycleScope.launch {
            when (val r = authManager.resendVerificationEmail()) {
                is AuthResult.Success -> { show("Email trimis din nou. Verifică și Spam / Promoții.", error = false); startCooldown(60_000) }
                is AuthResult.Error -> {
                    show(r.message, error = true)
                    val left = authManager.verificationCooldownMs()
                    if (left > 0) startCooldown(left) else btnResend.isEnabled = true
                }
            }
        }
    }

    private fun startCooldown(ms: Long) {
        timer?.cancel()
        btnResend.isEnabled = false
        timer = object : CountDownTimer(ms, 1_000) {
            override fun onTick(left: Long) { btnResend.text = "Trimite din nou (${(left + 999) / 1000}s)" }
            override fun onFinish() { btnResend.text = "Trimite din nou emailul"; btnResend.isEnabled = true }
        }.start()
    }

    /** „Nu primesc emailul” apare după ~45 s de la trimitere (sau imediat dacă trimiterea a eșuat). */
    private fun startSkipTicker() {
        val wait = 45_000L
        fun update() {
            val since = authManager.msSinceVerificationSent()
            val left = wait - since
            if (left > 0) { btnSkip.isEnabled = false; btnSkip.alpha = 0.45f; btnSkip.text = "Nu primesc emailul… (disponibil în ${(left + 999) / 1000}s)" }
            else { btnSkip.isEnabled = true; btnSkip.alpha = 1f; btnSkip.text = "Nu primesc emailul — confirm eu adresa" }
        }
        update()
        ticker?.cancel()
        ticker = object : CountDownTimer(Long.MAX_VALUE, 1_000) { override fun onTick(l: Long) = update(); override fun onFinish() {} }.start()
    }

    private fun confirmSelf() {
        AlertDialog.Builder(this)
            .setTitle("Confirmi adresa?")
            .setMessage("Declari că adresa ${authManager.currentEmail().orEmpty()} este a ta și continui fără link. O poți confirma oricând din setările contului.")
            .setNegativeButton("Anulează", null)
            .setPositiveButton("Confirm") { _, _ ->
                setBusy(true)
                lifecycleScope.launch { authManager.confirmEmailManually(); setBusy(false); goHome() }
            }.show()
    }

    /** Adresa a fost scrisă greșit: o schimbăm (cere parola contului; linkul de confirmare ajunge la adresa nouă). */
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
            .setPositiveButton("Trimite link", null)
            .create()
        dlg.setOnShowListener {
            dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                val ne = AuthValidator.normalizeEmail(etEmail.text.toString())
                AuthValidator.email(ne)?.let { etEmail.error = it; return@setOnClickListener }
                if (etPass.text.isNullOrEmpty()) { etPass.error = "Introdu parola"; return@setOnClickListener }
                dlg.getButton(AlertDialog.BUTTON_POSITIVE).isEnabled = false
                lifecycleScope.launch {
                    when (val r = authManager.changeUnverifiedEmail(ne, etPass.text.toString())) {
                        is AuthResult.Success -> { dlg.dismiss(); refreshInfo(); show("Am trimis linkul de confirmare la $ne.", error = false); startCooldown(60_000); startSkipTicker() }
                        is AuthResult.Error -> { etPass.error = r.message; dlg.getButton(AlertDialog.BUTTON_POSITIVE).isEnabled = true }
                    }
                }
            }
        }
        dlg.show()
    }

    private fun show(msg: String, error: Boolean) {
        tvStatus.setTextColor(Color.parseColor(if (error) "#FF3366" else "#00FF88"))
        tvStatus.text = msg
    }

    override fun onDestroy() { timer?.cancel(); ticker?.cancel(); super.onDestroy() }
}
