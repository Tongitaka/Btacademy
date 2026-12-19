package mg.brieville.btaconnect

import android.Manifest
import android.os.Build
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.nearby.Nearby
import com.google.android.gms.nearby.connection.AdvertisingOptions
import com.google.android.gms.nearby.connection.ConnectionInfo
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback
import com.google.android.gms.nearby.connection.ConnectionResolution
import com.google.android.gms.nearby.connection.ConnectionsClient
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo
import com.google.android.gms.nearby.connection.DiscoveryOptions
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback
import com.google.android.gms.nearby.connection.Strategy

/**
 * Squelette BTA Connect (étape 1) : découverte de proximité uniquement.
 * Aucune connexion, aucun message, aucun appel : on vérifie d'abord que l'APK se construit
 * et que deux téléphones se voient. Le moteur complet d'OFFLINE CONNECT sera repris ensuite.
 */
@CapacitorPlugin(
    name = "BtaConnect",
    permissions = [
        Permission(alias = "legacy", strings = [Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION]),
        Permission(alias = "bt", strings = ["android.permission.BLUETOOTH_SCAN", "android.permission.BLUETOOTH_ADVERTISE", "android.permission.BLUETOOTH_CONNECT"]),
        Permission(alias = "wifi", strings = ["android.permission.NEARBY_WIFI_DEVICES"])
    ]
)
class BtaConnectPlugin : Plugin() {

    private val serviceId = "mg.brieville.bta.connect"
    private var running = false
    private var client: ConnectionsClient? = null
    private val peers = HashMap<String, String>()

    /** Permissions à demander selon la version d'Android (même logique que OC V11). */
    private fun aliases(): Array<String> = when {
        Build.VERSION.SDK_INT >= 33 -> arrayOf("bt", "wifi")
        Build.VERSION.SDK_INT >= 31 -> arrayOf("legacy", "bt")
        else -> arrayOf("legacy")
    }

    private fun granted(): Boolean = aliases().all { getPermissionState(it) == PermissionState.GRANTED }

    private fun playServicesOk(): Boolean =
        GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context) == ConnectionResult.SUCCESS

    @PluginMethod
    fun status(call: PluginCall) {
        val r = JSObject()
        r.put("sdk", Build.VERSION.SDK_INT)
        r.put("play", playServicesOk())
        r.put("permissions", granted())
        r.put("running", running)
        r.put("peers", peers.size)
        call.resolve(r)
    }

    @PluginMethod
    fun start(call: PluginCall) {
        if (!playServicesOk()) {
            call.reject("play_services_absents")
            return
        }
        if (!granted()) {
            requestPermissionForAliases(aliases(), call, "permissionsDone")
            return
        }
        begin(call)
    }

    @PermissionCallback
    private fun permissionsDone(call: PluginCall) {
        if (granted()) begin(call) else call.reject("permission_refusee")
    }

    @PluginMethod
    fun stop(call: PluginCall) {
        halt()
        val r = JSObject()
        r.put("running", false)
        call.resolve(r)
    }

    override fun handleOnDestroy() {
        halt()
        super.handleOnDestroy()
    }

    private fun halt() {
        try {
            client?.stopAdvertising()
            client?.stopDiscovery()
            client?.stopAllEndpoints()
        } catch (_: Exception) {
        }
        running = false
        peers.clear()
    }

    private val lifecycle = object : ConnectionLifecycleCallback() {
        // Étape 1 : on ne se connecte à personne.
        override fun onConnectionInitiated(endpointId: String, info: ConnectionInfo) {
            client?.rejectConnection(endpointId)
        }

        override fun onConnectionResult(endpointId: String, result: ConnectionResolution) {}
        override fun onDisconnected(endpointId: String) {}
    }

    private val discovery = object : EndpointDiscoveryCallback() {
        override fun onEndpointFound(endpointId: String, info: DiscoveredEndpointInfo) {
            peers[endpointId] = info.endpointName
            val o = JSObject()
            o.put("id", endpointId)
            o.put("name", info.endpointName)
            notifyListeners("peerFound", o)
        }

        override fun onEndpointLost(endpointId: String) {
            peers.remove(endpointId)
            val o = JSObject()
            o.put("id", endpointId)
            notifyListeners("peerLost", o)
        }
    }

    private fun begin(call: PluginCall) {
        halt()
        val name = (call.getString("name") ?: "BTA").take(40)
        val c = Nearby.getConnectionsClient(context)
        client = c
        c.startAdvertising(
            name, serviceId, lifecycle,
            AdvertisingOptions.Builder().setStrategy(Strategy.P2P_CLUSTER).build()
        ).addOnSuccessListener {
            c.startDiscovery(
                serviceId, discovery,
                DiscoveryOptions.Builder().setStrategy(Strategy.P2P_CLUSTER).build()
            ).addOnSuccessListener {
                running = true
                val r = JSObject()
                r.put("running", true)
                call.resolve(r)
            }.addOnFailureListener {
                halt()
                call.reject("decouverte: " + (it.message ?: "?"))
            }
        }.addOnFailureListener {
            halt()
            call.reject("annonce: " + (it.message ?: "?"))
        }
    }
}
