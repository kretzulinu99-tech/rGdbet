package com.rgdbet.app.ui

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.AnimatorSet
import android.animation.ObjectAnimator
import android.animation.PropertyValuesHolder
import android.animation.ValueAnimator
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.media.MediaPlayer
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.View
import android.view.animation.AccelerateDecelerateInterpolator
import android.view.animation.DecelerateInterpolator
import android.view.animation.LinearInterpolator
import android.view.animation.OvershootInterpolator
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.widget.doAfterTextChanged
import androidx.lifecycle.lifecycleScope
import com.rgdbet.app.RgdbetApplication
import com.rgdbet.app.auth.AuthResult
import com.rgdbet.app.databinding.ActivityLoginBinding
import kotlinx.coroutines.launch
import java.util.Random

class LoginActivity : AppCompatActivity() {

    private lateinit var binding: ActivityLoginBinding
    private val random = Random()
    private val letterViews = mutableListOf<TextView>()
    private var whistleView: android.widget.ImageView? = null
    private val logoAnimators = mutableListOf<ObjectAnimator>()
    private val infiniteAnimators = mutableListOf<ObjectAnimator>()
    private var destroyed = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityLoginBinding.inflate(layoutInflater)
        setContentView(binding.root)

        setupInteractiveLogo()
        applyHdEffect()
        startAnimations()
        fetchRealLotCount()

        binding.btnLogin.setOnClickListener { doLogin() }
        binding.tvForgot.paintFlags = binding.tvForgot.paintFlags or android.graphics.Paint.UNDERLINE_TEXT_FLAG
        binding.logoWrapper.setOnClickListener { playWhistleEffect() }
        binding.btnGoogle.setOnTouchListener { v, e ->
            when (e.action) {
                android.view.MotionEvent.ACTION_DOWN -> v.animate().scaleX(0.97f).scaleY(0.97f).setDuration(90).start()
                android.view.MotionEvent.ACTION_UP, android.view.MotionEvent.ACTION_CANCEL -> v.animate().scaleX(1f).scaleY(1f).setDuration(140).start()
            }
            false
        }
        binding.tvForgot.setOnClickListener { doForgotPassword() }
        binding.btnGoogle.setOnClickListener { doSocialLogin("google.com") }
        binding.tvGoRegister.setOnClickListener {
            startActivity(Intent(this, RegisterActivity::class.java))
        }

        binding.etPassword.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == android.view.inputmethod.EditorInfo.IME_ACTION_DONE) { doLogin(); true } else false
        }
        binding.etEmail.doAfterTextChanged { binding.tilEmail.error = null }
        binding.etPassword.doAfterTextChanged { binding.tilPassword.error = null }

        // întors aici după o adresă sau o parolă schimbată prin email: spunem de ce și completăm adresa
        intent.getStringExtra(EXTRA_EMAIL)?.let { binding.etEmail.setText(it) }
        if (savedInstanceState == null) intent.getStringExtra(EXTRA_NOTICE)?.let {
            AlertDialog.Builder(this).setTitle("Intră din nou în cont").setMessage(it).setPositiveButton("Am înțeles", null).show()
        }
    }

    companion object {
        private const val EXTRA_NOTICE = "notice"
        private const val EXTRA_EMAIL = "email"
        /** Ecranul de conectare, singur în aplicație, cu explicația și adresa deja completate. */
        fun again(ctx: Context, notice: String?, email: String?): Intent = Intent(ctx, LoginActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
            .putExtra(EXTRA_NOTICE, notice).putExtra(EXTRA_EMAIL, email)
    }

    private fun applyHdEffect() {
        val colorMatrix = ColorMatrix().apply {
            // Boost saturation and contrast for HD feel
            val contrast = 1.25f
            val brightness = 15f
            set(floatArrayOf(
                contrast, 0f, 0f, 0f, brightness,
                0f, contrast, 0f, 0f, brightness,
                0f, 0f, contrast, 0f, brightness,
                0f, 0f, 0f, 1f, 0f
            ))
            
            val saturationMatrix = ColorMatrix()
            saturationMatrix.setSaturation(1.3f)
            postConcat(saturationMatrix)
        }
        binding.bgGrass.colorFilter = ColorMatrixColorFilter(colorMatrix)
    }

    private var countReg: com.google.firebase.firestore.ListenerRegistration? = null
    private var shownCount = -1

    private fun fetchRealLotCount() {
        val authManager = (application as RgdbetApplication).authManager
        countReg = authManager.observeUserCount { target ->
            if (destroyed) return@observeUserCount
            val from = if (shownCount < 0) 0 else shownCount
            shownCount = target
            ValueAnimator.ofInt(from, target).apply {
                duration = if (from == target) 0 else 900
                addUpdateListener { binding.tvUserCount.text = "JUCĂTORI: " + java.text.NumberFormat.getIntegerInstance(java.util.Locale("ro", "RO")).format(it.animatedValue as Int) }
                start()
            }
        }
    }

    private fun setupInteractiveLogo() {
        val text = "rGdbet"
        binding.letterContainer.removeAllViews()
        letterViews.clear()

        val goldColor = Color.WHITE

        for ((idx, char) in text.withIndex()) {
            val tv = TextView(this).apply {
                this.text = char.toString()
                this.setTextColor(goldColor)
                this.typeface = binding.tvTitle.typeface
            }
            styleLogoLetter(tv, idx)
            binding.letterContainer.addView(tv)
            letterViews.add(tv)
        }
        
        startGoldShineAnimation()
    }

    private fun startGoldShineAnimation() {
        lifecycleScope.launch {
            while (true) {
                kotlinx.coroutines.delay(3000)
                letterViews.forEachIndexed { index, tv ->
                    val shine = ObjectAnimator.ofFloat(tv, View.ALPHA, 1f, 0.6f, 1f).apply {
                        duration = 400
                        startDelay = index * 50L
                    }
                    val scale = ObjectAnimator.ofPropertyValuesHolder(
                        tv,
                        PropertyValuesHolder.ofFloat(View.SCALE_X, 1f, 1.1f, 1f),
                        PropertyValuesHolder.ofFloat(View.SCALE_Y, 1f, 1.1f, 1f)
                    ).apply {
                        duration = 400
                        startDelay = index * 50L
                    }
                    shine.start()
                    scale.start()
                }
            }
        }
    }

    private fun startAnimations() {
        // Spotlight intensity pulse
        ObjectAnimator.ofFloat(binding.floodlightView, "alpha", 0.6f, 1f).apply {
            duration = 3000
            repeatCount = ValueAnimator.INFINITE
            repeatMode = ValueAnimator.REVERSE
            infiniteAnimators += this
            start()
        }

        binding.floodlightView.setTargetPosition(215f)

        ObjectAnimator.ofFloat(binding.tvGoRegister, "translationX", -5f, 5f).apply {
            duration = 2000
            repeatCount = ValueAnimator.INFINITE
            repeatMode = ValueAnimator.REVERSE
            interpolator = AccelerateDecelerateInterpolator()
            infiniteAnimators += this
            start()
        }

        val views = listOf(binding.logoWrapper, binding.titleUnderline, binding.glassCard, binding.tvGoRegister, binding.googleDivider, binding.btnGoogle, binding.btnLogin)
        views.forEachIndexed { i, view ->
            view.alpha = 0f
            view.translationY = 80f
            view.animate()
                .alpha(1f)
                .translationY(0f)
                .setDuration(1200)
                .setStartDelay(250L * i)
                .setInterpolator(AccelerateDecelerateInterpolator())
                .start()
        }

        // Futuristic pulse for the new buttons
        listOf(binding.btnLogin, binding.tvGoRegister).forEach { button ->
            ObjectAnimator.ofFloat(button, View.ALPHA, 1f, 0.85f, 1f).apply {
                duration = 2000
                repeatCount = ValueAnimator.INFINITE
                repeatMode = ValueAnimator.REVERSE
                infiniteAnimators += this
                start()
            }
        }

        binding.root.post {
            logoAnimators += startLogoPulse(binding.letterContainer, binding.titleUnderline)
            startBallPhysicsEngine()
        }
    }

    private fun startBallPhysicsEngine() {
        val ball = binding.jugglingBall
        ball.visibility = View.VISIBLE

        fun juggleNext() {
            if (destroyed || letterViews.isEmpty()) return
            val targetIndex = random.nextInt(letterViews.size)
            val targetLetter = letterViews[targetIndex]

            val targetX = binding.letterContainer.x + targetLetter.x + (targetLetter.width / 2f) - (ball.width / 2f)
            val baselineY = binding.letterContainer.y - (ball.height / 2f)

            val moveX = ObjectAnimator.ofFloat(ball, "x", ball.x, targetX).apply {
                duration = 750
                interpolator = AccelerateDecelerateInterpolator()
            }

            val jumpUp = ObjectAnimator.ofFloat(ball, "y", baselineY, baselineY - 160f).apply {
                duration = 375
                interpolator = DecelerateInterpolator()
            }
            val fallDown = ObjectAnimator.ofFloat(ball, "y", baselineY - 160f, baselineY).apply {
                duration = 375
                interpolator = android.view.animation.AccelerateInterpolator()
            }

            val spin = ObjectAnimator.ofFloat(ball, "rotation", ball.rotation, ball.rotation + 360f).apply {
                duration = 750
                interpolator = LinearInterpolator()
            }

            val verticalSequence = AnimatorSet().apply {
                playSequentially(jumpUp, fallDown)
            }

            AnimatorSet().apply {
                playTogether(moveX, verticalSequence, spin)
                addListener(object : AnimatorListenerAdapter() {
                    override fun onAnimationEnd(animation: Animator) {
                        // Advanced physics: Squash and stretch for letter impact
                        val scaleX = PropertyValuesHolder.ofFloat(View.SCALE_X, 1f, 1.3f, 1f)
                        val scaleY = PropertyValuesHolder.ofFloat(View.SCALE_Y, 1f, 0.7f, 1f)
                        val translationY = PropertyValuesHolder.ofFloat(View.TRANSLATION_Y, 0f, -40f, 0f)
                        
                        ObjectAnimator.ofPropertyValuesHolder(targetLetter, scaleX, scaleY, translationY).apply {
                            duration = 400
                            interpolator = OvershootInterpolator()
                            start()
                        }
                        juggleNext()
                    }
                })
                start()
            }
        }

        juggleNext()
    }

    override fun onDestroy() {
        destroyed = true
        countReg?.remove(); countReg = null
        infiniteAnimators.forEach { it.cancel() }
        logoAnimators.forEach { it.cancel() }
        infiniteAnimators.clear()
        super.onDestroy()
    }

    private fun doLogin() {
        val email = com.rgdbet.app.auth.AuthValidator.normalizeEmail(binding.etEmail.text.toString())
        val pass = binding.etPassword.text.toString()

        var hasError = false
        val emailErr = com.rgdbet.app.auth.AuthValidator.email(email)
        if (emailErr != null) {
            binding.tilEmail.error = emailErr
            hasError = true
        }
        if (pass.isEmpty()) { 
            binding.tilPassword.error = "Parola este obligatorie."
            hasError = true
        }

        if (hasError) {
            playWhistleEffect()
            return
        }

        setLoading(true)
        val authManager = (application as RgdbetApplication).authManager

        lifecycleScope.launch {
            when (val result = authManager.login(email, pass)) {
                is AuthResult.Success -> {
                    startActivity(authManager.homeIntent(this@LoginActivity))
                    finish()
                }
                is AuthResult.Error -> {
                    setLoading(false)
                    // email scris greșit (gmial.com…) e cauza frecventă a „Email sau parolă incorectă”
                    val sug = com.rgdbet.app.auth.AuthValidator.suggestEmail(email)
                    showError(if (sug != null) result.message + "\nAi scris corect emailul? Poate ai vrut $sug" else result.message)
                }
            }
        }
    }

    private fun doForgotPassword() {
        val email = com.rgdbet.app.auth.AuthValidator.normalizeEmail(binding.etEmail.text.toString())
        val err = com.rgdbet.app.auth.AuthValidator.email(email)
        if (err != null) {
            binding.tilEmail.error = err
            showError("Scrie adresa contului în câmpul de email, apoi apasă din nou „Ai uitat parola?”.")
            return
        }
        setLoading(true)
        val authManager = (application as RgdbetApplication).authManager
        lifecycleScope.launch {
            val result = authManager.sendPasswordReset(email)
            setLoading(false)
            when (result) {
                is AuthResult.Success -> showResetSent(email)
                is AuthResult.Error -> showError(result.message)
            }
        }
    }

    /** Același răspuns dacă adresa are sau nu cont (vezi AuthManager.sendPasswordReset), plus ce e de verificat dacă emailul nu ajunge. */
    private fun showResetSent(email: String) {
        val sug = com.rgdbet.app.auth.AuthValidator.suggestEmail(email)
        val msg = StringBuilder("Dacă există un cont cu adresa\n\n$email\n\nprimești în câteva minute un link pentru parola nouă. Caută și în Spam sau Promoții.")
        if (sug != null) msg.append("\n\n⚠ Adresa pare scrisă greșit. Ai vrut $sug ?")
        msg.append("\n\nAi făcut contul cu Google? Nu ai parolă la noi: apasă „Continuă cu Google”.")
        AlertDialog.Builder(this)
            .setTitle("Caută în email")
            .setMessage(msg.toString())
            .setPositiveButton("Deschide emailul") { _, _ -> openEmailApp(this) }
            .setNegativeButton("Închide", null)
            .apply { if (sug != null) setNeutralButton("Folosește $sug") { _, _ -> binding.etEmail.setText(sug) } }
            .show()
    }

    private fun doSocialLogin(providerId: String) {
        setLoading(true)
        val authManager = (application as RgdbetApplication).authManager
        lifecycleScope.launch {
            when (val result = authManager.signInWithProvider(this@LoginActivity, providerId)) {
                is AuthResult.Success -> {
                    startActivity(authManager.homeIntent(this@LoginActivity))
                    finish()
                }
                is AuthResult.Error -> {
                    setLoading(false)
                    showError(result.message)
                }
            }
        }
    }

    private fun setLoading(on: Boolean) {
        binding.btnGoogle.isEnabled = !on
        binding.btnLogin.isEnabled = !on
        binding.progressBar.visibility = if (on) View.VISIBLE else View.GONE
        binding.tvError.visibility = View.GONE
    }

    private fun showError(msg: String) {
        binding.tvError.text = "> EROARE: $msg"
        binding.tvError.visibility = View.VISIBLE
        
        playWhistleEffect()

        ObjectAnimator.ofFloat(binding.glassCard, "translationX", 0f, 25f, -25f, 25f, -25f, 0f).apply {
            duration = 500
            start()
        }
    }

    private fun playWhistleEffect() {
        if (letterViews.size < 2) return
        val letterG = letterViews[1]

        if (whistleView == null) {
            whistleView = android.widget.ImageView(this).apply {
                setImageResource(com.rgdbet.app.R.drawable.ic_referee_whistle)
                layoutParams = android.view.ViewGroup.LayoutParams(
                    (42 * resources.displayMetrics.density).toInt(),
                    (42 * resources.displayMetrics.density).toInt()
                )
                visibility = View.GONE
                elevation = 40f
                binding.logoWrapper.addView(this)
            }
        }

        val whistle = whistleView!!
        whistle.visibility = View.VISIBLE
        whistle.alpha = 0f
        whistle.scaleX = 0f
        whistle.scaleY = 0f
        
        // Initial position: Deep "Inside" the G's opening for emergence effect
        val startX = binding.letterContainer.x + letterG.x + letterG.width * 0.45f
        val finalX = binding.letterContainer.x + letterG.x + letterG.width * 0.85f
        val posY = binding.letterContainer.y + letterG.y + letterG.height * 0.1f

        whistle.x = startX
        whistle.y = posY
        whistle.rotation = -45f // Start rotated inside the "mouth"

        // --- "ULTRA MOUTH EMERGENCE" ANIMATION SEQUENCE ---
        
        // Phase 1: G "takes a deep breath" (leans back and masively expands)
        val gInhaleX = ObjectAnimator.ofFloat(letterG, View.SCALE_X, 1f, 1.7f).setDuration(350)
        val gInhaleY = ObjectAnimator.ofFloat(letterG, View.SCALE_Y, 1f, 1.7f).setDuration(350)
        val gLeanBack = ObjectAnimator.ofFloat(letterG, View.ROTATION, 0f, -30f).setDuration(350)
        
        // Phase 2: Whistle SHOOTS OUT of the mouth with a spin
        val whistleSlideOut = ObjectAnimator.ofFloat(whistle, View.X, startX, finalX).setDuration(400)
        val whistlePopX = ObjectAnimator.ofFloat(whistle, View.SCALE_X, 0f, 1.5f).setDuration(400)
        val whistlePopY = ObjectAnimator.ofFloat(whistle, View.SCALE_Y, 0f, 1.5f).setDuration(400)
        val whistleFade = ObjectAnimator.ofFloat(whistle, View.ALPHA, 0f, 1f).setDuration(400)
        val whistleSpin = ObjectAnimator.ofFloat(whistle, View.ROTATION, -45f, 0f).setDuration(400)
        
        whistlePopX.interpolator = OvershootInterpolator(2.5f)
        whistlePopY.interpolator = OvershootInterpolator(2.5f)

        // Phase 3: G "BLOWS" with extreme energy (rotates forward, shakes violently)
        val gBlowRotate = ObjectAnimator.ofFloat(letterG, View.ROTATION, -30f, 20f).setDuration(150)
        val gViolentShake = ObjectAnimator.ofFloat(letterG, View.TRANSLATION_X, 0f, 35f, -35f, 35f, -35f, 35f, -35f, 0f).setDuration(1000)
        val whistleVibrate = ObjectAnimator.ofFloat(whistle, View.TRANSLATION_Y, 0f, -12f, 12f, -12f, 12f, 0f).setDuration(1000)
        
        val inhaleSet = AnimatorSet().apply {
            playTogether(gInhaleX, gInhaleY, gLeanBack)
        }

        val blowSet = AnimatorSet().apply {
            playTogether(whistleSlideOut, whistlePopX, whistlePopY, whistleFade, whistleSpin, gBlowRotate, gViolentShake, whistleVibrate)
            startDelay = 350
        }

        AnimatorSet().apply {
            playSequentially(inhaleSet, blowSet)
            addListener(object : AnimatorListenerAdapter() {
                override fun onAnimationStart(animation: Animator) {
                    // Precision sync for the whistle sound
                    binding.root.postDelayed({
                        playRefereeSound()
                        triggerVibration() 
                    }, 400) 
                }
                override fun onAnimationEnd(animation: Animator) {
                    lifecycleScope.launch {
                        kotlinx.coroutines.delay(3000)
                        // SPECTACULAR EXIT
                        whistle.animate()
                            .alpha(0f)
                            .scaleX(0f)
                            .scaleY(0f)
                            .rotation(180f)
                            .translationXBy(-30f)
                            .setDuration(600)
                            .withEndAction { whistle.visibility = View.GONE }
                            .start()
                        letterG.animate().scaleX(1f).scaleY(1f).rotation(0f).setDuration(600).start()
                    }
                }
            })
            start()
        }
    }

    private fun playRefereeSound() { playWhistleSound(this) }

    private fun triggerVibration() {
        try {
            val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 100, 50, 200), -1))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(500)
            }
        } catch (e: Exception) {}
    }
}
