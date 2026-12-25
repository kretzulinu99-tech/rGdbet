package com.rgdbet.app.legal

import android.content.Context
import android.content.Intent
import android.text.Spannable
import android.text.SpannableString
import android.text.method.LinkMovementMethod
import android.text.style.ClickableSpan
import android.view.View
import android.widget.TextView
import com.rgdbet.app.ui.LegalActivity

/**
 * Vârsta (18+) și acceptarea termenilor, cerute o singură dată pe telefon, ÎNAINTE de autentificare
 * (acoperă și „Continuă cu Google”, care poate crea un cont nou). Data nașterii nu se salvează.
 */
object Consent {
    /** Se mărește la o schimbare importantă a termenilor: utilizatorii îi acceptă din nou. */
    private const val TERMS_VERSION = 1
    private const val PREFS = "rg_consent"

    private fun prefs(c: Context) = c.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun isGiven(c: Context): Boolean = !isUnderage(c) && prefs(c).getInt("termsVersion", 0) >= TERMS_VERSION

    fun isUnderage(c: Context): Boolean = prefs(c).getLong("adultFrom", 0L) > System.currentTimeMillis()

    fun accept(c: Context) {
        prefs(c).edit().remove("adultFrom").putInt("termsVersion", TERMS_VERSION)
            .putLong("acceptedAt", System.currentTimeMillis()).commit()
    }

    /** Sub 18 ani: aplicația rămâne blocată până la împlinirea vârstei, fără posibilitatea de a reîncerca cu altă dată. */
    fun markUnderage(c: Context, adultFrom: Long) {
        prefs(c).edit().putLong("adultFrom", adultFrom).commit()
    }

    /** Transformă „Termenii și Condițiile” / „Politica de Confidențialitate” din text în linkuri către documentele din aplicație. */
    fun linkify(tv: TextView) {
        val text = tv.text.toString()
        val s = SpannableString(text)
        listOf("Termenii și Condițiile" to LegalActivity.TERMS, "Politica de Confidențialitate" to LegalActivity.PRIVACY).forEach { (label, page) ->
            val i = text.indexOf(label)
            if (i >= 0) s.setSpan(object : ClickableSpan() {
                override fun onClick(widget: View) {
                    // apăsarea linkului nu trebuie să schimbe bifa
                    widget.cancelPendingInputEvents()
                    widget.context.startActivity(Intent(widget.context, LegalActivity::class.java).putExtra(LegalActivity.EXTRA_PAGE, page))
                }
            }, i, i + label.length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
        }
        tv.text = s
        tv.setLinkTextColor(0xFF00D4FF.toInt())
        tv.movementMethod = LinkMovementMethod.getInstance()
    }
}
