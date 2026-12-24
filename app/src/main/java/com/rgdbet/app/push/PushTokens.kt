package com.rgdbet.app.push

import android.util.Log
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import com.google.firebase.messaging.FirebaseMessaging
import kotlinx.coroutines.tasks.await

/**
 * Tokenul FCM al telefonului se păstrează în `push_tokens/{uid}` (listă, pentru mai multe dispozitive).
 * Cloud Functions îl citesc ca să trimită notificarea către utilizatorul potrivit.
 */
object PushTokens {
    private const val TAG = "PushTokens"

    /** Înregistrează tokenul curent pentru utilizatorul autentificat (apelat la login și când FCM schimbă tokenul). */
    suspend fun registerCurrent() {
        val uid = FirebaseAuth.getInstance().currentUser?.uid ?: return
        try {
            save(uid, FirebaseMessaging.getInstance().token.await())
        } catch (e: Exception) { Log.w(TAG, "register: ${e.message}") }
    }

    suspend fun save(uid: String, token: String) {
        FirebaseFirestore.getInstance().collection("push_tokens").document(uid)
            .set(mapOf("tokens" to FieldValue.arrayUnion(token), "updatedAt" to System.currentTimeMillis()), SetOptions.merge())
            .await()
    }

    /** La delogare: scoatem tokenul acestui telefon, ca următorul utilizator să nu primească notificările precedentului. */
    suspend fun unregisterCurrent() {
        val uid = FirebaseAuth.getInstance().currentUser?.uid ?: return
        try {
            val token = FirebaseMessaging.getInstance().token.await()
            FirebaseFirestore.getInstance().collection("push_tokens").document(uid)
                .set(mapOf("tokens" to FieldValue.arrayRemove(token), "updatedAt" to System.currentTimeMillis()), SetOptions.merge())
                .await()
            FirebaseMessaging.getInstance().deleteToken().await()   // la următorul login se emite un token nou
        } catch (e: Exception) { Log.w(TAG, "unregister: ${e.message}") }
    }
}
