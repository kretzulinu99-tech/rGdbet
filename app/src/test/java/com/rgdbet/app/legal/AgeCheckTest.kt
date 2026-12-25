package com.rgdbet.app.legal

import java.util.Calendar
import java.util.GregorianCalendar
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class AgeCheckTest {
    private fun at(y: Int, m: Int, d: Int) = GregorianCalendar(y, m, d, 12, 0).timeInMillis

    @Test fun adultExactlyOnBirthday() = assertTrue(AgeCheck.isAdult(2008, Calendar.DECEMBER, 25, at(2026, Calendar.DECEMBER, 25)))
    @Test fun minorOneDayBefore() = assertFalse(AgeCheck.isAdult(2008, Calendar.DECEMBER, 26, at(2026, Calendar.DECEMBER, 25)))
    @Test fun leapDayBirth() {
        assertFalse(AgeCheck.isAdult(2008, Calendar.FEBRUARY, 29, at(2026, Calendar.FEBRUARY, 28)))
        assertTrue(AgeCheck.isAdult(2008, Calendar.FEBRUARY, 29, at(2026, Calendar.MARCH, 1)))
    }
    @Test fun implausibleDates() {
        val now = at(2026, Calendar.DECEMBER, 25)
        assertFalse(AgeCheck.isPlausible(2027, Calendar.JANUARY, 1, now))
        assertFalse(AgeCheck.isPlausible(1900, Calendar.JANUARY, 1, now))
        assertTrue(AgeCheck.isPlausible(1990, Calendar.JUNE, 15, now))
    }

    @org.junit.Test
    fun parseDate_acceptsRealDates() {
        org.junit.Assert.assertEquals(Triple(1990, 2, 15), AgeCheck.parseDate("15.03.1990"))
        org.junit.Assert.assertEquals(Triple(2000, 1, 29), AgeCheck.parseDate("29.02.2000"))
    }

    @org.junit.Test
    fun parseDate_rejectsInvalid() {
        for (bad in listOf("", "31.02.2000", "29.02.2001", "00.01.2000", "10.13.2000", "1.1.99", "15-03-1990", "ab.cd.efgh", "15.03.19900", "15.03"))
            org.junit.Assert.assertNull(bad, AgeCheck.parseDate(bad))
    }
}
