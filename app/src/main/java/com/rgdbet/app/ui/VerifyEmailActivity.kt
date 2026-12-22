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
import androidx.lifecycle.lifecycleScope
import com.rgdbet.app.RgdbetApplication
import com.rgdbet.app.auth.AuthResult
import kotlinx.coroutines.launch

/**
 * Ecran de confirmare a adresei de email. Utilizatorii înregistrați cu email+parolă nu pot intra în aplicație
 * până nu apasă linkul din emailul primit. Se verifică automat la întoarcerea în aplicație.
 */
class VerifyEmailActivity : AppCompatActivity() {

    private lateinit var tvInfo: TextView
    private lateinit var tvStatus: TextView
    private lateinit var btnCheck: Button
    private lateinit var btnResend: Button
    private lateinit var progress: ProgressBar
    private var timer: CountDownTimer? = null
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

        val email = authManager.currentEmail().orEmpty()
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(dp(28), dp(60), dp(28), dp(28))
            setBackgroundColor(Color.parseColor("#0A0E1A"))
        }

        root.addView(TextView(this).apply {
            text = "✉️"; textSize = 56f; gravity = Gravity.CENTER
        })
        root.addView(TextView(this).apply {
            text = "CONFIRMĂ ADRESA DE EMAIL"
            setTextColor(Color.parseColor("#FFCC00")); textSize = 18f; typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER; setPadding(0, dp(16), 0, dp(12))
        })
        tvInfo = TextView(this).apply {
            text = "Ți-am trimis un email cu un link de confirmare la:\n\n$email\n\nDeschide emailul (verifică și Spam), apasă linkul, apoi revino aici și apasă „AM CONFIRMAT”."
            setTextColor(Color.parseColor("#AAB2C0")); textSize = 14f; gravity = Gravity.CENTER
        }
        root.addView(tvInfo)

        btnCheck = styledButton("AM CONFIRMAT — CONTINUĂ", Color.parseColor("#00E5FF"), Color.parseColor("#02050A"))
        btnResend = styledButton("Trimite din nou emailul", Color.TRANSPARENT, Color.parseColor("#00E5FF"), Color.parseColor("#00E5FF"))
        val btnSwitch = styledButton("Folosește alt cont", Color.TRANSPARENT, Color.parseColor("#FF3366"), Color.parseColor("#55FF3366"))
        root.addView(btnCheck); root.addView(btnResend); root.addView(btnSwitch)

        progress = ProgressBar(this).apply { visibility = android.view.View.GONE }
        root.addView(progress, LinearLayout.LayoutParams(dp(36), dp(36)).apply { topMargin = dp(16); gravity = Gravity.CENTER_HORIZONTAL })
        tvStatus = TextView(this).apply {
            setTextColor(Color.parseColor("#FF3366")); textSize = 13f; gravity = Gravity.CENTER
            setPadding(0, dp(12), 0, 0)
        }
        root.addView(tvStatus)
        authManager.lastVerificationError?.let { show(it + "\nApasă „Trimite din nou emailul”.", error = true); authManager.lastVerificationError = null }

        setContentView(ScrollView(this).apply { isFillViewport = true; setBackgroundColor(Color.parseColor("#0A0E1A")); addView(root) })

        btnCheck.setOnClickListener { checkVerified(manual = true) }
        btnResend.setOnClickListener { resend() }
        btnSwitch.setOnClickListener {
            authManager.logout()
            startActivity(Intent(this, LoginActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
            finish()
        }
    }

    override fun onResume() {
        super.onResume()
        checkVerified(manual = false)   // utilizatorul s-ar putea întoarce din aplicația de email
    }

    private fun setBusy(on: Boolean) {
        progress.visibility = if (on) android.view.View.VISIBLE else android.view.View.GONE
        btnCheck.isEnabled = !on
    }

    private fun checkVerified(manual: Boolean) {
        if (authManager.currentUserId() == null) {
            startActivity(Intent(this, LoginActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
            finish(); return
        }
        setBusy(true)
        lifecycleScope.launch {
            val r = authManager.reloadUser()
            setBusy(false)
            when {
                r is AuthResult.Error -> if (manual) show(r.message, error = true)
                !authManager.needsEmailVerification() -> {
                    startActivity(Intent(this@VerifyEmailActivity, MainActivity::class.java))
                    finish()
                }
                manual -> show("Adresa încă nu este confirmată. Apasă linkul din email, apoi încearcă din nou.", error = true)
            }
        }
    }

    private fun resend() {
        btnResend.isEnabled = false
        lifecycleScope.launch {
            when (val r = authManager.resendVerificationEmail()) {
                is AuthResult.Success -> { show("Email trimis din nou. Verifică și folderul Spam.", error = false); startCooldown() }
                is AuthResult.Error -> { show(r.message, error = true); btnResend.isEnabled = true }
            }
        }
    }

    private fun startCooldown() {
        timer?.cancel()
        timer = object : CountDownTimer(60_000, 1_000) {
            override fun onTick(ms: Long) { btnResend.text = "Trimite din nou (${ms / 1000}s)" }
            override fun onFinish() { btnResend.text = "Trimite din nou emailul"; btnResend.isEnabled = true }
        }.start()
    }

    private fun show(msg: String, error: Boolean) {
        tvStatus.setTextColor(Color.parseColor(if (error) "#FF3366" else "#00FF88"))
        tvStatus.text = msg
    }

    override fun onDestroy() { timer?.cancel(); super.onDestroy() }
}
