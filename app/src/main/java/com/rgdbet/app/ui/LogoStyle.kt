package com.rgdbet.app.ui

import android.graphics.Color
import android.widget.TextView

/** Logo identic cu cel din pagina Acasă: „rGd” cyan neon, „bet” alb, ambele cu strălucire (font Rajdhani bold). */
fun styleLogoLetter(tv: TextView, index: Int) {
    val cyan = Color.parseColor("#00C8FF")
    tv.typeface = androidx.core.content.res.ResourcesCompat.getFont(tv.context, com.rgdbet.app.R.font.rajdhani_bold) ?: tv.typeface
    tv.textSize = 58f
    tv.includeFontPadding = false
    if (index < 3) { tv.setTextColor(cyan); tv.setShadowLayer(26f, 0f, 0f, cyan) }
    else { tv.setTextColor(Color.WHITE); tv.setShadowLayer(26f, 0f, 0f, Color.WHITE) }
}

/** Pulsul logo-ului (scală 1→1.1, opacitate 1→.8, 2 s) și linia neon de sub el (scaleX .4↔1, 3,5 s), ca în Acasă. */
fun startLogoPulse(container: android.view.View, underline: android.view.View): List<android.animation.ObjectAnimator> {
    fun inf(o: android.animation.ObjectAnimator) = o.apply {
        repeatCount = android.animation.ValueAnimator.INFINITE; repeatMode = android.animation.ValueAnimator.REVERSE
        interpolator = android.view.animation.AccelerateDecelerateInterpolator(); start()
    }
    container.pivotX = container.width / 2f; container.pivotY = container.height / 2f
    underline.scaleX = 0.4f
    return listOf(
        inf(android.animation.ObjectAnimator.ofPropertyValuesHolder(container,
            android.animation.PropertyValuesHolder.ofFloat(android.view.View.SCALE_X, 1f, 1.08f),
            android.animation.PropertyValuesHolder.ofFloat(android.view.View.SCALE_Y, 1f, 1.08f),
            android.animation.PropertyValuesHolder.ofFloat(android.view.View.ALPHA, 1f, 0.85f)).setDuration(2000)),
        inf(android.animation.ObjectAnimator.ofFloat(underline, android.view.View.SCALE_X, 0.4f, 1f).setDuration(1750))
    )
}

private var whistlePlayer: android.media.MediaPlayer? = null

/** Fluier de arbitru: referință directă la resursă (getIdentifier era eliminat de shrinker), 1 singur player, oprit după 2,2 s. */
fun playWhistleSound(ctx: android.content.Context) {
    try {
        whistlePlayer?.let { try { it.stop() } catch (_: Exception) {}; it.release() }
        whistlePlayer = null
        val mp = android.media.MediaPlayer()
        val afd = ctx.resources.openRawResourceFd(com.rgdbet.app.R.raw.referee_whistle) ?: return
        mp.setAudioAttributes(android.media.AudioAttributes.Builder()
            .setUsage(android.media.AudioAttributes.USAGE_MEDIA)
            .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
        mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length); afd.close()
        mp.setVolume(1f, 1f)
        mp.setOnPreparedListener { it.start(); android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
            try { if (whistlePlayer === it) { it.stop(); it.release(); whistlePlayer = null } } catch (_: Exception) {} }, 2200) }
        mp.setOnErrorListener { p, _, _ -> try { p.release() } catch (_: Exception) {}; whistlePlayer = null; true }
        whistlePlayer = mp
        mp.prepareAsync()
    } catch (e: Exception) { e.printStackTrace() }
}

/** Aplicația de email a telefonului, la căsuța de primire. */
fun openEmailApp(ctx: android.content.Context) {
    val i = android.content.Intent.makeMainSelectorActivity(android.content.Intent.ACTION_MAIN, android.content.Intent.CATEGORY_APP_EMAIL)
        .addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
    try { ctx.startActivity(i) }
    catch (_: android.content.ActivityNotFoundException) { android.widget.Toast.makeText(ctx, "Nu găsesc o aplicație de email. Deschide-ți emailul din browser.", android.widget.Toast.LENGTH_LONG).show() }
}
