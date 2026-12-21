package mg.brieville.btaconnect

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

/** Notifications d'Offline Connect : service actif, messages reçus et demandes de connexion (app en arrière-plan). */
object OcNotif {
    const val CH_ON = "oc_active"
    const val CH_MSG = "oc_msg"
    const val ONGOING_ID = 7101
    private val ids = HashSet<Int>()

    fun ensureChannels(ctx: Context) {
        if (Build.VERSION.SDK_INT < 26) return
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.createNotificationChannel(NotificationChannel(CH_ON, "Offline Connect actif", NotificationManager.IMPORTANCE_LOW))
        nm.createNotificationChannel(NotificationChannel(CH_MSG, "Messages Offline Connect", NotificationManager.IMPORTANCE_HIGH))
    }

    private fun icon(ctx: Context): Int {
        val r = ctx.resources.getIdentifier("ic_stat_bta", "drawable", ctx.packageName)
        return if (r != 0) r else android.R.drawable.stat_notify_chat
    }

    private fun openApp(ctx: Context): PendingIntent? {
        val i = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: return null
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        return PendingIntent.getActivity(ctx, 0, i, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

    fun ongoing(ctx: Context): Notification {
        ensureChannels(ctx)
        return NotificationCompat.Builder(ctx, CH_ON)
            .setSmallIcon(icon(ctx))
            .setContentTitle("Offline Connect")
            .setContentText("Fifandraisana akaiky mandeha · Liaison de proximité active")
            .setOngoing(true)
            .setContentIntent(openApp(ctx))
            .build()
    }

    private fun canPost(ctx: Context): Boolean =
        Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    private fun post(ctx: Context, id: Int, title: String, text: String) {
        if (!canPost(ctx)) return
        ensureChannels(ctx)
        val n = NotificationCompat.Builder(ctx, CH_MSG)
            .setSmallIcon(icon(ctx))
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setContentIntent(openApp(ctx))
            .build()
        try {
            NotificationManagerCompat.from(ctx).notify(id, n)
            ids.add(id)
        } catch (e: SecurityException) {
        }
    }

    fun message(ctx: Context, from: String, text: String) = post(ctx, 8000 + (from.hashCode() and 0xFFF), from, text)

    fun request(ctx: Context, from: String) = post(ctx, 9000 + (from.hashCode() and 0xFFF), from, "Mangataka hifandray aminao · Demande de connexion")

    fun clearAll(ctx: Context) {
        val nm = NotificationManagerCompat.from(ctx)
        for (i in ids) nm.cancel(i)
        ids.clear()
    }
}
