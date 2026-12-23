package com.rgdbet.app.ui

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.*
import android.util.AttributeSet
import android.view.View
import android.view.animation.AccelerateDecelerateInterpolator
import android.view.animation.LinearInterpolator

/**
 * Bară futuristă neon cyan + magenta, cu două efecte de încărcare (se alege din android:tag):
 *  "charge" – se umple periodic de la 0 la 100% cu vârf alb strălucitor și bliț la final;
 *  "comet"  – o cometă cyan cu coadă magenta face ping-pong pe bară.
 * Se redesenează doar bara (înălțime mică) și se oprește când ecranul dispare.
 */
class NeonProgressBar @JvmOverloads constructor(
    context: Context, attrs: AttributeSet? = null, defStyle: Int = 0
) : View(context, attrs, defStyle) {

    private val d = resources.displayMetrics.density
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val track = RectF()
    private val clip = Path()
    private var f = 0f
    private var lastF = 0f
    private var forward = true
    private var anim: ValueAnimator? = null
    private val cyan = Color.parseColor("#00F0FF")
    private val magenta = Color.parseColor("#FF2BD6")
    private val cyanSoft = Color.parseColor("#9900F0FF")
    private val comet get() = tag == "comet"

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        anim = ValueAnimator.ofFloat(0f, 1f).apply {
            if (comet) { duration = 1700; repeatMode = ValueAnimator.REVERSE; interpolator = AccelerateDecelerateInterpolator() }
            else { duration = 3000; repeatMode = ValueAnimator.RESTART; interpolator = LinearInterpolator() }
            repeatCount = ValueAnimator.INFINITE
            addUpdateListener { lastF = f; f = it.animatedValue as Float; forward = f >= lastF; invalidate() }
            start()
        }
    }

    override fun onDetachedFromWindow() { anim?.cancel(); anim = null; super.onDetachedFromWindow() }

    override fun onDraw(c: Canvas) {
        val w = width.toFloat(); val h = height.toFloat()
        val m = 1.5f * d
        track.set(m, m, w - m, h - m)
        val rad = track.height() / 2f
        clip.reset(); clip.addRoundRect(track, rad, rad, Path.Direction.CW)

        // fundal bară
        p.reset(); p.isAntiAlias = true; p.color = cyan; p.alpha = 34
        c.drawRoundRect(track, rad, rad, p)

        c.save(); c.clipPath(clip)
        if (comet) drawComet(c, w, h) else drawCharge(c, w, h)
        // gradații fine (aspect de instrument)
        p.reset(); p.color = Color.parseColor("#66050810"); p.strokeWidth = 1f * d
        var x = track.left + 9 * d
        while (x < track.right) { c.drawLine(x, track.top, x, track.bottom, p); x += 9 * d }
        c.restore()

        // contur subțire alb
        p.reset(); p.isAntiAlias = true; p.style = Paint.Style.STROKE; p.strokeWidth = 0.8f * d; p.color = cyan; p.alpha = 110
        c.drawRoundRect(track, rad, rad, p)
    }

    private fun drawCharge(c: Canvas, w: Float, h: Float) {
        val prog = (f / 0.85f).coerceAtMost(1f)           // 85% umplere, 15% bliț/pauză
        val x = track.left + track.width() * prog
        p.reset(); p.isAntiAlias = true
        p.shader = LinearGradient(track.left, 0f, x.coerceAtLeast(track.left + 1f), 0f, magenta, cyan, Shader.TileMode.CLAMP)
        c.drawRect(track.left, track.top, x, track.bottom, p)
        // reflexie sus
        p.shader = null; p.color = Color.WHITE; p.alpha = 70
        c.drawRect(track.left, track.top, x, track.top + track.height() * 0.4f, p)
        // vârf alb strălucitor
        if (prog in 0.01f..0.999f) {
            p.shader = RadialGradient(x, h / 2f, 16 * d, intArrayOf(Color.WHITE, cyanSoft, Color.TRANSPARENT), floatArrayOf(0f, 0.35f, 1f), Shader.TileMode.CLAMP)
            c.drawCircle(x, h / 2f, 16 * d, p)
        }
        // bliț la final
        if (f > 0.85f) {
            val k = (f - 0.85f) / 0.15f
            p.reset(); p.color = magenta; p.alpha = (170 * (1f - k)).toInt().coerceAtLeast(0)
            c.drawRect(track, p)
        }
    }

    private fun drawComet(c: Canvas, w: Float, h: Float) {
        val len = track.width() * 0.45f
        val x = track.left + track.width() * f
        val tail = if (forward) x - len else x + len
        val l = minOf(x, tail); val r = maxOf(x, tail)
        val colors = if (forward) intArrayOf(Color.TRANSPARENT, magenta, cyan, Color.WHITE) else intArrayOf(Color.WHITE, cyan, magenta, Color.TRANSPARENT)
        p.reset(); p.isAntiAlias = true
        p.shader = LinearGradient(l, 0f, r, 0f, colors, floatArrayOf(0f, 0.45f, 0.85f, 1f), Shader.TileMode.CLAMP)
        c.drawRect(l, track.top, r, track.bottom, p)
        p.shader = RadialGradient(x, h / 2f, 14 * d, intArrayOf(Color.WHITE, cyanSoft, Color.TRANSPARENT), floatArrayOf(0f, 0.4f, 1f), Shader.TileMode.CLAMP)
        c.drawCircle(x, h / 2f, 14 * d, p)
    }
}
