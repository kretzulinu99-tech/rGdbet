package com.rgdbet.app.ocr

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class TicketParserTest {
    private val sample = """
        Superbet Bilet
        Barcelona - Real Madrid
        1  2,10
        Arsenal - Chelsea 1.85
        Cota totala 3.89
        Miza 20.00 RON
        Castig potential 77,80 RON
    """.trimIndent()

    @Test fun readsEventsWithOddsOnSameOrNextLine() {
        val t = TicketParser.parse(sample)
        assertEquals(2, t.events.size)
        assertEquals("Barcelona - Real Madrid", t.events[0].name)
        assertEquals(2.10, t.events[0].odds!!, 0.001)
        assertEquals(1.85, t.events[1].odds!!, 0.001)
        assertEquals("Arsenal - Chelsea", t.events[1].name)
    }

    @Test fun readsTotalsAndStake() {
        val t = TicketParser.parse(sample)
        assertEquals(3.89, t.totalOdds, 0.001)
        assertEquals(20.0, t.stake, 0.001)
        assertEquals(77.80, t.totalWon, 0.001)
    }

    @Test fun missingOddsStayNullInsteadOfInventedValues() {
        val t = TicketParser.parse("Rapid - Dinamo")
        assertNull(t.events.single().odds)
        assertEquals(0.0, t.stake, 0.0)
    }
}
