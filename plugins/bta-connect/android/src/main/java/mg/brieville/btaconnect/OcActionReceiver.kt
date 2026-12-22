package mg.brieville.btaconnect

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Bouton « Refuser » de la notification d'appel entrant. */
class OcActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == "mg.brieville.btaconnect.REJECT") {
            BtaConnectPlugin.current?.rejectFromNotification()
        }
    }
}
