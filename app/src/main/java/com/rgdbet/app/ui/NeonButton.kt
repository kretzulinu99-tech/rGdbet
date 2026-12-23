package com.rgdbet.app.ui

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.*
import android.util.AttributeSet
import android.view.animation.LinearInterpolator
import androidx.appcompat.widget.AppCompatButton

/** Buton neon 3D: degrade albastru→violet, reflexie de sticlă, margine luminoasă și o rază de lumină care îl traversează periodic. */
class NeonButton @JvmOverloads constructor(
    context: Context, attrs: AttributeSet? = null, defStyle: Int = androidx.appcompat.R.attr.buttonStyle
) : AppCompatButton(context, attrs, defStyle) {

    private val d = resources.displayMetrics.density
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val r = RectF()
    private val shineM = Matrix()
    private var shine: LinearGradient? = null
    private var t = 0f
    private var anim: ValueAnimator? = null

    init {
        background = null
        stateListAnimator = null
        setShadowLayer(14f, 0f, 0f, Color.parseColor("#00D4FF"))
    }

    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) {
        super.onSizeChanged(w, h, ow, oh)
        shine = LinearGradient(0f, 0f, 70 * d, 0f,
            intArrayOf(Color.TRANSPARENT, Color.parseColor("#99FFFFFF"), Color.TRANSPARENT), null, Shader.TileMode.CLAMP)
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        anim = ValueAnimator.ofFloat(0f, 1f).apply {
            duration = 5000; repeatCount = ValueAnimator.INFINITE; interpolator = LinearInterpolator()
            addUpdateListener { t = it.animatedValue as Float; if (t < 0.3f) invalidate() }
            start()
        }
    }

    override fun onDetachedFromWindow() { anim?.cancel(); anim = null; super.onDetachedFromWindow() }

    override fun onDraw(c: Canvas) {
        val w = width.toFloat(); val h = height.toFloat()
        val m = 3 * d
        r.set(m, m, w - m, h - m)
        val rad = h / 2f - m
        val dim = if (isEnabled) 1f else 0.5f
        val press = if (isPressed) 0.82f else 1f
        c.save()
        c.scale(press, press, w / 2f, h / 2f)
        // halo exterior
        p.reset(); p.isAntiAlias = true; p.style = Paint.Style.STROKE
        p.shader = LinearGradient(0f, 0f, w, 0f, Color.parseColor("#00D4FF"), Color.parseColor("#7B5CFF"), Shader.TileMode.CLAMP)
        p.alpha = (50 * dim).toInt(); p.strokeWidth = 9 * d; c.drawRoundRect(r, rad, rad, p)
        // corp
        p.reset(); p.isAntiAlias = true
        p.shader = LinearGradient(0f, 0f, w, h,
            intArrayOf(Color.parseColor("#00C2FF"), Color.parseColor("#1F6BFF"), Color.parseColor("#6A3DFF")), null, Shader.TileMode.CLAMP)
        p.alpha = (255 * dim).toInt(); c.drawRoundRect(r, rad, rad, p)
        // adâncime (umbră jos) + reflexie sus
        p.shader = LinearGradient(0f, r.top, 0f, r.bottom, intArrayOf(Color.TRANSPARENT, Color.TRANSPARENT, Color.parseColor("#66000A33")), floatArrayOf(0f, 0.5f, 1f), Shader.TileMode.CLAMP)
        c.drawRoundRect(r, rad, rad, p)
        c.save(); c.clipRect(r.left, r.top, r.right, r.top + (r.height() * 0.5f))
        p.shader = LinearGradient(0f, r.top, 0f, r.top + r.height() * 0.5f, Color.parseColor("#66FFFFFF"), Color.parseColor("#05FFFFFF"), Shader.TileMode.CLAMP)
        c.drawRoundRect(r, rad, rad, p); c.restore()
        // rază de lumină
        val sweepT = (t / 0.3f).coerceAtMost(1f)
        if (sweepT < 1f && isEnabled) {
            c.save(); val clip = Path().apply { addRoundRect(r, rad, rad, Path.Direction.CW) }; c.clipPath(clip)
            shineM.setTranslate(-70 * d + (w + 70 * d) * sweepT, 0f); shine?.setLocalMatrix(shineM)
            p.shader = shine; c.drawRect(r, p); c.restore()
        }
        // contur luminos
        p.reset(); p.isAntiAlias = true; p.style = Paint.Style.STROKE; p.strokeWidth = 1.6f * d
        p.color = Color.WHITE; p.alpha = (200 * dim).toInt(); c.drawRoundRect(r, rad, rad, p)
        c.restore()
        super.onDraw(c)
    }
}
