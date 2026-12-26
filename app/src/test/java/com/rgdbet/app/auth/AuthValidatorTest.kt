package com.rgdbet.app.auth

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class AuthValidatorTest {
    @Test fun validEmails() {
        listOf("ion.popescu@gmail.com", "a_b-c+tag@sub.domeniu.ro", "x@yahoo.ro", "Ion@Gmail.com", "  ion@gmail.com  ", "ion@gmail.com.")
            .forEach { assertNull(it, AuthValidator.email(it)) }
    }
    @Test fun invalidEmails() {
        listOf("", "ion", "ion@", "@gmail.com", "ion@gmail", "ion@@gmail.com", "i on@gmail.com".replace(" ", "") + "x@x", "ion..x@gmail.com", ".ion@gmail.com", "ion.@gmail.com",
            "ion@-gmail.com", "ion@gmail..com", "ion@gmail.c", "ion@gmail.123")
            .forEach { assertNotNull("trebuia respins: $it", AuthValidator.email(it)) }
    }
    /** Un cont nou cere o adresă permanentă; un cont vechi se poate conecta în continuare cu orice adresă validă. */
    @Test fun disposableOnlyRefusedForNewAddresses() {
        listOf("ion@mailinator.com", "ion@YOPMAIL.com", "ion@alt.guerrillamail.com").forEach {
            assertNotNull("trebuia refuzată la cont nou: $it", AuthValidator.newEmail(it))
            assertNull("trebuia acceptată la conectare: $it", AuthValidator.email(it))
        }
        listOf("ion@gmail.com", "ion@yahoo.ro", "ion@nomailinator.com", "ion@firma.ro").forEach { assertNull(it, AuthValidator.newEmail(it)) }
        assertNotNull("adresele greșite rămân greșite", AuthValidator.newEmail("ion@"))
    }
    @Test fun normalize() {
        assertEquals("ion@gmail.com", AuthValidator.normalizeEmail("  Ion@GMAIL.com \u200B"))
        assertEquals("ion@gmail.com", AuthValidator.normalizeEmail("ion@gmail.com."))
    }
    @Test fun typoSuggestions() {
        assertEquals("ion@gmail.com", AuthValidator.suggestEmail("ion@gmial.com"))
        assertEquals("ion@gmail.com", AuthValidator.suggestEmail("ion@gmai.com"))
        assertEquals("ion@gmail.com", AuthValidator.suggestEmail("ion@gmail.con"))
        assertEquals("ion@gmail.com", AuthValidator.suggestEmail("ion@gmail.co"))
        assertEquals("ion@gmail.com", AuthValidator.suggestEmail("ion@gamil.com"))
        assertEquals("ion@yahoo.com", AuthValidator.suggestEmail("ion@yahooo.com"))
        assertEquals("ion@hotmail.com", AuthValidator.suggestEmail("ion@hotmial.com"))
        assertEquals("ion@outlook.com", AuthValidator.suggestEmail("ion@outlok.com"))
        assertEquals("ion@yahoo.ro", AuthValidator.suggestEmail("ion@yahoo.rro"))
    }
    @Test fun noFalseSuggestions() {
        listOf("ion@gmail.com", "ion@firma.ro", "ion@universitate.edu.ro", "ion@yahoo.com", "ion@proton.me", "ion@mycompany.com", "ion@cs.ubbcluj.ro")
            .forEach { assertNull("fără sugestie pentru $it", AuthValidator.suggestEmail(it)) }
    }
    @Test fun passwords() {
        assertNull(AuthValidator.password("Parola-Buna9"))
        assertNotNull(AuthValidator.password("12345"))
        assertNotNull(AuthValidator.password("123456"))
        assertNotNull(AuthValidator.password("qwerty"))
        assertNotNull(AuthValidator.password(" abcdef"))
        assertNotNull(AuthValidator.password(""))
        assertNotNull(AuthValidator.password("a".repeat(129)))
    }
    @Test fun names() {
        listOf("calin", "Calin_A", "ion.pop-22", "abc").forEach { assertNull(it, AuthValidator.displayName(it)) }
        listOf("", "ab", "calin alexandru", "a".repeat(25), "_calin", "ion@pop", "Admin", "ion pop", "ñandú", "x\ty").forEach { assertNotNull("trebuia respins: $it", AuthValidator.displayName(it)) }
    }
    @Test fun cloudName() {
        assertEquals("calinalexandru", AuthValidator.cloudName("Calin Alexandru"))
        assertEquals("ion.pop_1", AuthValidator.cloudName("Ion.Pop_1"))
        assertEquals("and", AuthValidator.cloudName("ñandú"))
    }
}
