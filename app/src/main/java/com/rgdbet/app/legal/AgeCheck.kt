package com.rgdbet.app.legal

import java.util.Calendar
import java.util.GregorianCalendar

/** Calculul vârstei din data nașterii (fără java.time, pentru minSdk 24). Luna este 0..11, ca în Calendar. */
object AgeCheck {
    const val MIN_AGE = 18

    /** Momentul (ora 00:00, fusul telefonului) de la care persoana are 18 ani. 29 februarie → 1 martie în anii obișnuiți. */
    fun adultFrom(year: Int, month: Int, day: Int): Long =
        GregorianCalendar(year + MIN_AGE, month, day).timeInMillis

    fun isAdult(year: Int, month: Int, day: Int, now: Long = System.currentTimeMillis()): Boolean =
        now >= adultFrom(year, month, day)

    /** „ZZ.LL.AAAA" → (an, lună 0..11, zi); null dacă formatul sau data (ex. 31.02.2000) nu sunt valide. */
    fun parseDate(text: String): Triple<Int, Int, Int>? {
        val p = text.trim().split('.')
        if (p.size != 3 || p[2].length != 4 || p.any { it.isEmpty() || !it.all(Char::isDigit) }) return null
        val d = p[0].toInt(); val m = p[1].toInt(); val y = p[2].toInt()
        if (m !in 1..12 || d < 1) return null
        val cal = GregorianCalendar(y, m - 1, 1)
        if (d > cal.getActualMaximum(Calendar.DAY_OF_MONTH)) return null
        return Triple(y, m - 1, d)
    }

    /** Data e plauzibilă: nu e în viitor și nu e mai veche de 120 de ani. */
    fun isPlausible(year: Int, month: Int, day: Int, now: Long = System.currentTimeMillis()): Boolean {
        val oldest = Calendar.getInstance().apply { timeInMillis = now; add(Calendar.YEAR, -120) }.timeInMillis
        val born = GregorianCalendar(year, month, day).timeInMillis
        return born in oldest..now
    }
}
