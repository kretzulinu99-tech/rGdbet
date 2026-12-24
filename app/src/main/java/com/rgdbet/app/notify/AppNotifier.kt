package com.rgdbet.app.notify

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.rgdbet.app.R
import com.rgdbet.app.ui.MainActivity

/**
 * Notificări native. WebView-ul din aplicație nu poate folosi Notification API / Service Worker
 * (pagina rulează din file:///android_asset), așa că JS le cere prin podul `Android.showNotification`.
 */
object AppNotifier {
    private const val CHANNEL_ID = "rgdbet_social"

    fun createChannel(ctx: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val ch = NotificationChannel(CHANNEL_ID, "Social și mesaje", NotificationManager.IMPORTANCE_DEFAULT)
        ctx.getSystemService(NotificationManager::class.java).createNotificationChannel(ch)
    }

    fun canNotify(ctx: Context): Boolean {
        if (Build.VERSION.SDK_INT >= 33 &&
            ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false
        return NotificationManagerCompat.from(ctx).areNotificationsEnabled()
    }

    /** `type` ("message" / "friend") deschide direct pagina potrivită când utilizatorul atinge notificarea. */
    fun show(ctx: Context, title: String, body: String, type: String? = null) {
        if (!canNotify(ctx)) return
        val open = PendingIntent.getActivity(
            ctx, (type ?: "").hashCode(),
            Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra(MainActivity.EXTRA_OPEN, type),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val n = NotificationCompat.Builder(ctx, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setContentIntent(open)
            .build()
        // id din conținut: aceeași notificare (push + locală) se înlocuiește, nu se dublează
        try { NotificationManagerCompat.from(ctx).notify((title + "|" + body).hashCode(), n) }
        catch (_: SecurityException) { /* permisiune retrasă între timp */ }
    }
}
