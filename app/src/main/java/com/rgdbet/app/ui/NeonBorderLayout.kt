package com.rgdbet.app.ui

import android.content.Context
import android.graphics.*
import android.util.AttributeSet
import android.widget.FrameLayout

/** Card de sticlă întunecată cu margine neon statică și halo luminos (desenat o singură dată, fără animații continue → fără lag). */
class NeonBorderLayout @JvmOverloads constructor(
    context: Context, attrs: AttributeSet? = null, defStyle: Int = 0
) : FrameLayout(context, attrs, defStyle) {

    private val d = resources.displayMetrics.density
    private val rect = RectF()
    private val round = Path()
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val beam = Paint(Paint.ANTI_ALIAS_FLAG)
    private val sweepM = Matrix()
    private val beamM = Matrix()
    private var sweep: SweepGradient? = null
    private val radius = 26 * d

    init { setWillNotDraw(false); clipChildren = false; clipToPadding = false }

    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) {
        super.onSizeChanged(w, h, ow, oh)
        val m = 4 * d
        rect.set(m, m, w - m, h - m)
        round.reset(); round.addRoundRect(rect, radius, radius, Path.Direction.CW)
        fill.shader = LinearGradient(0f, 0f, 0f, h.toFloat(),
            intArrayOf(Color.parseColor("#4D0B1630"), Color.parseColor("#4D050A1A")), null, Shader.TileMode.CLAMP)
        sweep = SweepGradient(w / 2f, h / 2f,
            intArrayOf(Color.parseColor("#00D4FF"), Color.WHITE, Color.parseColor("#6A5CFF"), Color.parseColor("#0050FF"), Color.parseColor("#00D4FF")),
            floatArrayOf(0f, 0.25f, 0.5f, 0.75f, 1f))
        beam.shader = LinearGradient(0f, 0f, 0f, 90 * d,
            intArrayOf(Color.TRANSPARENT, Color.parseColor("#2600D4FF"), Color.TRANSPARENT), null, Shader.TileMode.CLAMP)
    }

    override fun dispatchDraw(c: Canvas) {
        c.drawPath(round, fill)
        super.dispatchDraw(c)
        // margine neon + halo
        edge.shader = sweep
        edge.alpha = 34; edge.strokeWidth = 12 * d; c.drawRoundRect(rect, radius, radius, edge)
        edge.alpha = 70; edge.strokeWidth = 6 * d; c.drawRoundRect(rect, radius, radius, edge)
        edge.alpha = 255; edge.strokeWidth = 2 * d; c.drawRoundRect(rect, radius, radius, edge)
    }
}
