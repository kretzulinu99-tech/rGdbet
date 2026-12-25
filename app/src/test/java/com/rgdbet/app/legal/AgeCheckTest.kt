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
}
