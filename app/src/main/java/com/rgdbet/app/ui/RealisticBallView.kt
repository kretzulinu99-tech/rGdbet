package com.rgdbet.app.ui

import android.content.Context
import android.graphics.*
import android.util.AttributeSet
import android.view.View
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/** Minge de fotbal realistă desenată din cod: sferă 3D, pentagoane albastre care se rotesc, lumină fixă și umbră de contact. */
class RealisticBallView @JvmOverloads constructor(
    context: Context, attrs: AttributeSet? = null, defStyle: Int = 0
) : View(context, attrs, defStyle) {

    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val clip = Path()
    private val patch = Path()
    private val seam = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; color = Color.parseColor("#55333333") }

    private fun pentagon(path: Path, cx: Float, cy: Float, r: Float, rot: Float) {
        path.reset()
        for (i in 0 until 5) {
            val a = Math.toRadians((rot + i * 72).toDouble())
            val x = cx + (r * cos(a)).toFloat(); val y = cy + (r * sin(a)).toFloat()
            if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
        }
        path.close()
    }

    override fun onDraw(c: Canvas) {
        val w = width.toFloat(); val h = height.toFloat()
        val cx = w / 2f; val cy = h / 2f
        val r = min(w, h) / 2f * 0.86f

        // umbră moale sub minge
        p.reset(); p.isAntiAlias = true
        p.shader = RadialGradient(cx, cy + r * 1.05f, r, intArrayOf(Color.parseColor("#66000000"), Color.TRANSPARENT), null, Shader.TileMode.CLAMP)
        c.save(); c.rotate(-rotation, cx, cy); c.scale(1f, 0.28f, cx, cy + r * 1.05f); c.drawCircle(cx, cy + r * 1.05f, r, p); c.restore()

        clip.reset(); clip.addCircle(cx, cy, r, Path.Direction.CW)
        c.save(); c.clipPath(clip)

        // corp alb cu volum
        p.reset(); p.isAntiAlias = true
        p.shader = RadialGradient(cx - r * 0.35f, cy - r * 0.4f, r * 1.6f,
            intArrayOf(Color.WHITE, Color.parseColor("#F1F1F1"), Color.parseColor("#B9B9BD"), Color.parseColor("#6E6E76")),
            floatArrayOf(0f, 0.35f, 0.75f, 1f), Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, r, p)

        // pentagoane (se rotesc odată cu mingea)
        p.shader = null; p.style = Paint.Style.FILL; p.color = Color.parseColor("#111111")
        seam.strokeWidth = r * 0.03f
        pentagon(patch, cx, cy, r * 0.32f, -90f); c.drawPath(patch, p)
        for (i in 0 until 5) {
            val a = Math.toRadians((-90 + i * 72 + 36).toDouble())
            val ox = cx + (r * 0.86f * cos(a)).toFloat(); val oy = cy + (r * 0.86f * sin(a)).toFloat()
            pentagon(patch, ox, oy, r * 0.30f, Math.toDegrees(a).toFloat() + 180f); c.drawPath(patch, p)
            val vx = cx + (r * 0.32f * cos(Math.toRadians((-90 + i * 72).toDouble()))).toFloat()
            val vy = cy + (r * 0.32f * sin(Math.toRadians((-90 + i * 72).toDouble()))).toFloat()
            val a2 = Math.toRadians((-90 + i * 72).toDouble())
            c.drawLine(vx, vy, cx + (r * 0.62f * cos(a2)).toFloat(), cy + (r * 0.62f * sin(a2)).toFloat(), seam)
        }
        c.restore()

        // iluminare fixă (nu se rotește): umbră pe margine + luciu
        c.save(); c.rotate(-rotation, cx, cy)
        p.reset(); p.isAntiAlias = true
        p.shader = RadialGradient(cx - r * 0.3f, cy - r * 0.35f, r * 1.25f,
            intArrayOf(Color.TRANSPARENT, Color.TRANSPARENT, Color.parseColor("#88000000")), floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, r, p)
        p.shader = RadialGradient(cx - r * 0.38f, cy - r * 0.42f, r * 0.38f,
            intArrayOf(Color.parseColor("#CCFFFFFF"), Color.TRANSPARENT), null, Shader.TileMode.CLAMP)
        c.drawCircle(cx - r * 0.38f, cy - r * 0.42f, r * 0.38f, p)
        c.restore()
    }
}
