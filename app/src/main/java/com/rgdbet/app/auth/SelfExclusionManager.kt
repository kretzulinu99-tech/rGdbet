package com.rgdbet.app.auth

import android.content.Context
import android.content.SharedPreferences
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.tasks.await

class SelfExclusionManager(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences("rgd_self_exclusion", Context.MODE_PRIVATE)
    private val db: FirebaseFirestore = FirebaseFirestore.getInstance()
    private val auth: FirebaseAuth = FirebaseAuth.getInstance()

    companion object {
        private const val KEY_IS_EXCLUDED = "is_excluded"
        private const val KEY_EXCLUDE_UNTIL = "exclude_until"
        private const val KEY_IS_PERMANENT = "is_permanent"
    }

    fun isSelfExcluded(): Boolean {
        val isPermanent = prefs.getBoolean(KEY_IS_PERMANENT, false)
        if (isPermanent) return true

        val isExcluded = prefs.getBoolean(KEY_IS_EXCLUDED, false)
        if (!isExcluded) return false

        val excludeUntil = prefs.getLong(KEY_EXCLUDE_UNTIL, 0L)
        if (System.currentTimeMillis() > excludeUntil) {
            // Perioada a expirat
            clearExclusion()
            return false
        }
        return true
    }

    fun getRemainingTimeMillis(): Long {
        if (prefs.getBoolean(KEY_IS_PERMANENT, false)) return -1L
        val excludeUntil = prefs.getLong(KEY_EXCLUDE_UNTIL, 0L)
        val diff = excludeUntil - System.currentTimeMillis()
        return if (diff > 0) diff else 0L
    }

    suspend fun setSelfExclusion(durationMillis: Long, permanent: Boolean) {
        val editor = prefs.edit()
        editor.putBoolean(KEY_IS_PERMANENT, permanent)
        editor.putBoolean(KEY_IS_EXCLUDED, true)
        
        val until = if (permanent) Long.MAX_VALUE else System.currentTimeMillis() + durationMillis
        editor.putLong(KEY_EXCLUDE_UNTIL, until)
        editor.apply()

        // Sincronizare cu Firebase Firestore
        val user = auth.currentUser
        if (user != null) {
            try {
                val data = mapOf(
                    "isExcluded" to true,
                    "isPermanent" to permanent,
                    "excludeUntil" to until
                )
                db.collection("users").document(user.uid).update(data).await()
            } catch (e: Exception) {
                // Dacă documentul nu există sau apare eroare, încercăm set cu merge
                try {
                    val data = mapOf(
                        "isExcluded" to true,
                        "isPermanent" to permanent,
                        "excludeUntil" to until
                    )
                    db.collection("users").document(user.uid).set(data, com.google.firebase.firestore.SetOptions.merge()).await()
                } catch (_: Exception) {}
            }
        }
    }

    fun clearExclusion() {
        prefs.edit().clear().apply()
    }
}
