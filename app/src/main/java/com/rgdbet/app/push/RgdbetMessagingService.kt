package com.rgdbet.app.push

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import com.rgdbet.app.notify.AppNotifier
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/**
 * Mesajele FCM trimise de Cloud Functions sunt „data-only" ({title, body, type}), ca aplicația să controleze
 * afișarea: aceeași notificare apare indiferent dacă aplicația e deschisă, în fundal sau închisă.
 */
class RgdbetMessagingService : FirebaseMessagingService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onNewToken(token: String) {
        val uid = FirebaseAuth.getInstance().currentUser?.uid ?: return
        scope.launch { try { PushTokens.save(uid, token) } catch (_: Exception) { } }
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val d = message.data
        val title = d["title"] ?: message.notification?.title ?: return
        val body = d["body"] ?: message.notification?.body ?: ""
        AppNotifier.show(applicationContext, title.take(80), body.take(200), d["type"])
    }
}
