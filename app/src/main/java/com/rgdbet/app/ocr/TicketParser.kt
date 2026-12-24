package com.rgdbet.app.ocr

/** Un eveniment găsit pe bilet. `odds` e null când cota nu a putut fi citită. */
data class ParsedEvent(val name: String, val odds: Double?)

data class ParsedTicket(
    val events: List<ParsedEvent>,
    val stake: Double,
    val totalWon: Double,
    val totalOdds: Double
)

/**
 * Extrage dintr-un text OCR de bilet: evenimentele (cota pe aceeași linie sau pe următoarele 2), cota totală,
 * miza și câștigul potențial. Valorile negăsite rămân null / 0, ca interfața să le ceară utilizatorului
 * în loc să inventeze cifre.
 */
object TicketParser {
    private val oddsRegex = Regex("""(?<![\d.,])(\d{1,3}[.,]\d{2})(?!\d)""")
    private val moneyRegex = Regex("""(\d+(?:[.,]\d{1,2})?)\s*(RON|LEI)""", RegexOption.IGNORE_CASE)
    private val matchRegex = Regex("""\S\s(-|–|vs?\.?)\s\S""", RegexOption.IGNORE_CASE)

    private fun num(s: String) = s.replace(",", ".").toDoubleOrNull()
    private fun oddsIn(line: String) =
        oddsRegex.findAll(line).mapNotNull { num(it.groupValues[1]) }.filter { it in 1.01..1000.0 }.toList()
    private fun isMatchLine(l: String) = matchRegex.containsMatchIn(l) && l.count { it.isLetter() } >= 5

    fun parse(text: String): ParsedTicket {
        val lines = text.split("\n").map { it.trim() }.filter { it.isNotEmpty() }
        val events = mutableListOf<ParsedEvent>()
        var stake = 0.0
        var win = 0.0
        var totalOdds = 0.0

        fun moneyAt(idx: Int): Double? {
            for (j in idx..minOf(idx + 1, lines.lastIndex)) {
                moneyRegex.find(lines[j])?.let { m -> num(m.groupValues[1])?.let { return it } }
            }
            return null
        }

        lines.forEachIndexed { i, line ->
            val low = line.lowercase()
            when {
                low.contains("miza") || low.contains("stake") -> moneyAt(i)?.let { stake = it }
                low.contains("castig") || low.contains("câștig") || low.contains("potential") || low.contains("potențial") ->
                    moneyAt(i)?.let { win = it }
                low.contains("cota total") || low.contains("cotă total") || low.contains("total odds") ->
                    (oddsIn(line) + lines.getOrNull(i + 1)?.let { oddsIn(it) }.orEmpty()).firstOrNull()?.let { totalOdds = it }
                isMatchLine(line) -> {
                    val odds = oddsIn(line).lastOrNull()
                        ?: (1..2).firstNotNullOfOrNull { k ->
                            lines.getOrNull(i + k)?.takeIf { !isMatchLine(it) }?.let { oddsIn(it).firstOrNull() }
                        }
                    val name = line.replace(oddsRegex, "").trim().trimEnd('-', '–', ':', ' ')
                    if (name.isNotBlank()) events.add(ParsedEvent(name, odds))
                }
            }
        }
        return ParsedTicket(events, stake, win, totalOdds)
    }
}
