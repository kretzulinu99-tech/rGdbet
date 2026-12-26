package com.rgdbet.app.auth

/**
 * Validarea câmpurilor de cont. Cod pur Kotlin (fără dependențe Android) ca să poată fi testat pe JVM.
 * Aceleași reguli există în web (`utils.js` → rgEmailCheck / rgNameCheck).
 */
object AuthValidator {

    /** Forma canonică a unei adrese: fără spații/caractere invizibile, litere mici, fără punct final. */
    fun normalizeEmail(v: String): String =
        v.filter { !it.isWhitespace() && it != '\u200B' && it != '\u200C' && it != '\u200D' && it != '\uFEFF' && it != '\u00A0' }
            .lowercase()
            .trimEnd('.', ',', ';')

    // local@domeniu.tld — fără puncte consecutive/la margine, etichete de domeniu valide, TLD doar litere (≥2)
    private val EMAIL_RE = Regex(
        "^(?!\\.)(?!.*\\.\\.)[a-z0-9!#$%&'*+/=?^_`{|}~.-]{1,64}(?<!\\.)@" +
        "(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,24}$"
    )

    /** Domenii frecvente — pentru sugestii la greșeli de scriere (gmial.com → gmail.com). */
    private val COMMON_DOMAINS = listOf(
        "gmail.com", "yahoo.com", "yahoo.ro", "outlook.com", "hotmail.com", "live.com", "icloud.com",
        "protonmail.com", "proton.me", "mail.com", "yandex.com", "gmx.com", "aol.com", "me.com",
        "outlook.ro", "hotmail.ro", "rdslink.ro", "clicknet.ro", "email.ro"
    )
    private val COMMON_TLD_FIXES = mapOf(
        "con" to "com", "cmo" to "com", "ocm" to "com", "vom" to "com", "xom" to "com", "comm" to "com",
        "co" to "com", "cm" to "com", "om" to "com", "coom" to "com", "rp" to "ro", "rro" to "ro", "roo" to "ro"
    )

    /** Distanța de editare cu transpoziții (gmial ↔ gmail = 1). */
    private fun levenshtein(a: String, b: String): Int {
        val d = Array(a.length + 1) { IntArray(b.length + 1) }
        for (i in 0..a.length) d[i][0] = i
        for (j in 0..b.length) d[0][j] = j
        for (i in 1..a.length) for (j in 1..b.length) {
            val cost = if (a[i - 1] == b[j - 1]) 0 else 1
            d[i][j] = minOf(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
            if (i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1]) d[i][j] = minOf(d[i][j], d[i - 2][j - 2] + 1)
        }
        return d[a.length][b.length]
    }

    /** Sugerează o adresă corectată dacă domeniul seamănă cu unul cunoscut; null dacă adresa pare în regulă. */
    fun suggestEmail(raw: String): String? {
        val e = normalizeEmail(raw)
        val at = e.lastIndexOf('@')
        if (at < 1 || at == e.length - 1) return null
        val local = e.substring(0, at); val domain = e.substring(at + 1)
        if (domain in COMMON_DOMAINS) return null
        // 1) tld greșit pe un domeniu cunoscut (gmail.con)
        val dot = domain.lastIndexOf('.')
        if (dot > 0) {
            val base = domain.substring(0, dot); val tld = domain.substring(dot + 1)
            COMMON_TLD_FIXES[tld]?.let { fixed ->
                val cand = "$base.$fixed"
                if (cand in COMMON_DOMAINS) return "$local@$cand"
            }
        }
        // 2) domeniu apropiat de unul cunoscut (distanță ≤ 2, ≤ 1 pentru domenii scurte)
        var best: String? = null; var bestD = Int.MAX_VALUE
        for (d in COMMON_DOMAINS) {
            val dist = levenshtein(domain, d)
            val limit = if (d.length <= 9) 1 else 2
            if (dist in 1..limit && dist < bestD) { best = d; bestD = dist }
        }
        // 3) „gmail" fără extensie / „gmail.ro" etc.
        if (best == null && dot > 0) {
            val base = domain.substring(0, dot)
            for (d in COMMON_DOMAINS) if (d.substringBefore('.') == base && d != domain && base.length >= 5 && base in listOf("gmail", "yahoo", "outlook", "hotmail", "icloud")) { best = d; break }
        }
        return best?.let { "$local@$it" }
    }

    fun email(v: String): String? {
        if (v.isBlank()) return "Emailul este obligatoriu."
        val e = normalizeEmail(v)
        if (e.length > 254) return "Adresa de email este prea lungă."
        if (!e.contains('@')) return "Adresa trebuie să conțină @ (ex: nume@gmail.com)."
        if (e.count { it == '@' } > 1) return "Adresa conține mai multe @."
        if (!EMAIL_RE.matches(e)) {
            val domain = e.substringAfter('@', "")
            return when {
                domain.isEmpty() -> "Lipsește domeniul (ex: gmail.com)."
                !domain.contains('.') -> "Domeniul pare incomplet (ex: $domain.com)."
                else -> "Adresă de email invalidă."
            }
        }
        return null
    }

    /**
     * Căsuțe de unică folosință. Cele mai multe se deschid fără parolă, deci oricine ar putea cere acolo o parolă nouă
     * pentru cont. Aceeași listă este în utils.js (rgEmailNew); tools/test-cont.mjs verifică să rămână la fel.
     */
    private val DISPOSABLE = setOf(
        "10minutemail.com", "10minutemail.net", "1secmail.com", "1secmail.net", "1secmail.org", "burnermail.io", "discard.email",
        "dispostable.com", "dropmail.me", "emailondeck.com", "fakeinbox.com", "getnada.com", "grr.la", "guerrillamail.com",
        "guerrillamail.net", "guerrillamail.org", "inboxkitten.com", "mailcatch.com", "maildrop.cc", "mailinator.com",
        "mailnesia.com", "minuteinbox.com", "mintemail.com", "moakt.com", "mohmal.com", "mytemp.email", "nada.email",
        "sharklasers.com", "spam4.me", "spamgourmet.com", "temp-mail.io", "temp-mail.org", "tempail.com", "tempinbox.com",
        "tempmail.com", "tempmailo.com", "throwawaymail.com", "trashmail.com", "trashmail.de", "yopmail.com", "yopmail.fr", "yopmail.net"
    )

    /** Adresa unui cont nou sau o adresă nouă pentru cont: validă și permanentă. La conectare se folosește doar [email]. */
    fun newEmail(v: String): String? = email(v) ?: normalizeEmail(v).substringAfter('@').let { d ->
        if (DISPOSABLE.any { d == it || d.endsWith(".$it") }) "Folosește o adresă permanentă: pe ea îți recuperezi contul dacă uiți parola." else null
    }

    private val COMMON_PASSWORDS = setOf(
        "123456", "1234567", "12345678", "123456789", "000000", "111111", "password", "parola", "parola1",
        "qwerty", "qwerty123", "abc123", "iloveyou", "football", "fotbal", "rgdbet"
    )

    fun password(v: String): String? = when {
        v.isBlank()                          -> "Parola este obligatorie."
        v.length < 6                         -> "Parola trebuie să aibă minim 6 caractere."
        v.length > 128                       -> "Parola este prea lungă (maxim 128)."
        v.trim().length != v.length          -> "Parola nu poate începe sau se termina cu spațiu."
        v.lowercase() in COMMON_PASSWORDS    -> "Parola este prea ușor de ghicit. Alege alta."
        else                                 -> null
    }

    fun confirmPassword(p: String, c: String): String? =
        if (p != c) "Parolele nu coincid." else null

    private val NAME_RE = Regex("^[A-Za-z0-9][A-Za-z0-9_.-]{2,23}$")
    private val RESERVED = setOf("admin", "administrator", "support", "rgdbet", "moderator", "root", "system", "null", "undefined")

    /**
     * Numele de utilizator (apare în clasament, mesaje, feed). Doar litere/cifre/._-, 3–24 caractere,
     * ca să fie identic în cloud (regulile Firestore) și pe ecran.
     */
    fun displayName(v: String): String? {
        val n = v.trim()
        return when {
            n.isEmpty()                       -> "Numele de utilizator este obligatoriu."
            n.length < 3                      -> "Numele trebuie să aibă minim 3 caractere."
            n.length > 24                     -> "Numele poate avea cel mult 24 de caractere."
            n.contains(' ')                   -> "Fără spații în nume (folosește _ sau .)."
            !NAME_RE.matches(n)               -> "Folosește doar litere, cifre și _ . - (să înceapă cu literă sau cifră)."
            n.lowercase() in RESERVED         -> "Acest nume este rezervat."
            else                              -> null
        }
    }

    /** Numele sub care contul apare în cloud (litere mici, doar [a-z0-9_.-], max 32). */
    fun cloudName(v: String): String = v.filter { it.isLetterOrDigit() && it.code < 128 || it in "_.-" }.take(32).lowercase()
}
