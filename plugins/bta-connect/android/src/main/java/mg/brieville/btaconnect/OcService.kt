package mg.brieville.btaconnect

import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder

/**
 * Service au premier plan : garde le processus (et donc la liaison Nearby) en vie quand l'application passe en arrière-plan.
 * Il ne contient aucune logique : le moteur reste dans BtaConnectPlugin.
 */
class OcService : Service() {
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        try {
            val call = intent?.getBooleanExtra("call", false) == true
            val n = if (call) OcNotif.ongoingCall(this) else OcNotif.ongoing(this)
            if (Build.VERSION.SDK_INT >= 29) {
                var types = ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE
                if (call && Build.VERSION.SDK_INT >= 30) types = types or ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
                try {
                    startForeground(OcNotif.ONGOING_ID, n, types)
                } catch (e: SecurityException) {
                    // micro refusé en arrière-plan : on garde au moins la liaison de proximité
                    startForeground(OcNotif.ONGOING_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE)
                }
            } else {
                startForeground(OcNotif.ONGOING_ID, n)
            }
        } catch (e: Exception) {
            stopSelf()
        }
        return START_NOT_STICKY
    }
}
