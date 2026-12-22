package mg.brieville.btaconnect

import android.Manifest
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.Intent
import android.location.LocationManager
import android.net.wifi.WifiManager
import android.os.Build
import android.provider.Settings
import androidx.core.content.ContextCompat
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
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
import com.google.android.gms.nearby.connection.Payload
import com.google.android.gms.nearby.connection.PayloadCallback
import com.google.android.gms.nearby.connection.PayloadTransferUpdate
import com.google.android.gms.nearby.connection.Strategy

/**
 * BTA Connect, étape 2 : découverte + connexion confirmée par code + messages texte directs.
 * Pas encore : identité BTA/certificat, groupes, mesh, appels, service au premier plan.
 */
@CapacitorPlugin(
    name = "BtaConnect",
    permissions = [
        Permission(alias = "legacy", strings = [Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION]),
        Permission(alias = "bt", strings = ["android.permission.BLUETOOTH_SCAN", "android.permission.BLUETOOTH_ADVERTISE", "android.permission.BLUETOOTH_CONNECT"]),
        Permission(alias = "wifi", strings = ["android.permission.NEARBY_WIFI_DEVICES"]),
        Permission(alias = "notif", strings = ["android.permission.POST_NOTIFICATIONS"])
    ]
)
class BtaConnectPlugin : Plugin() {

    private val serviceId = "mg.brieville.bta.connect"
    private var running = false
    private var client: ConnectionsClient? = null
    private val peers = HashMap<String, String>()
    private val names = HashMap<String, String>()
    private val connected = HashSet<String>()
    private val pending = HashMap<String, JSObject>()
    private var visible = true

    private fun aliases(): Array<String> = when {
        Build.VERSION.SDK_INT >= 33 -> arrayOf("bt", "wifi")
        Build.VERSION.SDK_INT >= 31 -> arrayOf("legacy", "bt")
        else -> arrayOf("legacy")
    }

    private fun granted(): Boolean = aliases().all { getPermissionState(it) == PermissionState.GRANTED }

    private fun playServicesOk(): Boolean =
        GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context) == ConnectionResult.SUCCESS


    /* ---------- état des radios (Bluetooth / Wi-Fi / Localisation) ---------- */

    private fun btExists(): Boolean = try {
        (context.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager).adapter != null
    } catch (e: Exception) {
        false
    }

    private fun btOn(): Boolean = try {
        (context.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager).adapter?.isEnabled == true
    } catch (e: SecurityException) {
        true
    } catch (e: Exception) {
        false
    }

    private fun wifiOn(): Boolean = try {
        (context.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager).isWifiEnabled
    } catch (e: Exception) {
        false
    }

    private fun locOn(): Boolean = try {
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        if (Build.VERSION.SDK_INT >= 28) lm.isLocationEnabled
        else lm.isProviderEnabled(LocationManager.GPS_PROVIDER) || lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
    } catch (e: Exception) {
        false
    }

    @PluginMethod
    fun radios(call: PluginCall) {
        val r = JSObject()
        r.put("btExists", btExists())
        r.put("bluetooth", btOn())
        r.put("wifi", wifiOn())
        r.put("location", locOn())
        r.put("locationNeeded", Build.VERSION.SDK_INT <= 32)
        call.resolve(r)
    }

    /** Demande au système d'activer le Bluetooth (boîte de dialogue Android). */
    @PluginMethod
    fun enableBluetooth(call: PluginCall) {
        if (!btExists()) {
            call.reject("bluetooth_absent")
            return
        }
        if (btOn()) {
            val r = JSObject()
            r.put("enabled", true)
            call.resolve(r)
            return
        }
        if (Build.VERSION.SDK_INT >= 31 && getPermissionState("bt") != PermissionState.GRANTED) {
            requestPermissionForAliases(arrayOf("bt"), call, "btPermissionDone")
            return
        }
        launchBtEnable(call)
    }

    @PermissionCallback
    private fun btPermissionDone(call: PluginCall) {
        if (getPermissionState("bt") == PermissionState.GRANTED) launchBtEnable(call) else call.reject("permission_refusee")
    }

    private fun launchBtEnable(call: PluginCall) {
        startActivityForResult(call, Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), "btEnableDone")
    }

    @ActivityCallback
    private fun btEnableDone(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val r = JSObject()
        r.put("enabled", btOn())
        call.resolve(r)
    }

    /** Ouvre les réglages Android voulus : wifi, location, bluetooth. */
    @PluginMethod
    fun openSettings(call: PluginCall) {
        val action = when (call.getString("what")) {
            "wifi" -> if (Build.VERSION.SDK_INT >= 29) Settings.Panel.ACTION_WIFI else Settings.ACTION_WIFI_SETTINGS
            "location" -> Settings.ACTION_LOCATION_SOURCE_SETTINGS
            "bluetooth" -> Settings.ACTION_BLUETOOTH_SETTINGS
            else -> Settings.ACTION_SETTINGS
        }
        try {
            val i = Intent(action)
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(i)
            call.resolve()
        } catch (e: Exception) {
            call.reject("reglages")
        }
    }


    /* ---------- arrière-plan : boîte de réception, demandes en attente, notifications ---------- */

    override fun handleOnPause() {
        visible = false
        super.handleOnPause()
    }

    override fun handleOnResume() {
        visible = true
        super.handleOnResume()
    }

    /** Messages reçus pendant que l'interface était en pause. */
    @PluginMethod
    fun drainInbox(call: PluginCall) {
        val r = JSObject()
        r.put("items", OcStore.drain(context))
        call.resolve(r)
    }

    /** Demandes de connexion arrivées en arrière-plan et pas encore traitées. */
    @PluginMethod
    fun pendingRequests(call: PluginCall) {
        val arr = JSArray()
        for (o in pending.values) arr.put(o)
        val r = JSObject()
        r.put("items", arr)
        call.resolve(r)
    }

    @PluginMethod
    fun clearNotifications(call: PluginCall) {
        OcNotif.clearAll(context)
        call.resolve()
    }

    @PluginMethod
    fun requestNotifications(call: PluginCall) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notif") != PermissionState.GRANTED) {
            requestPermissionForAlias("notif", call, "notifDone")
            return
        }
        val r = JSObject()
        r.put("granted", true)
        call.resolve(r)
    }

    @PermissionCallback
    private fun notifDone(call: PluginCall) {
        val r = JSObject()
        r.put("granted", getPermissionState("notif") == PermissionState.GRANTED)
        call.resolve(r)
    }

    private fun startKeepAlive() {
        try {
            ContextCompat.startForegroundService(context, Intent(context, OcService::class.java))
        } catch (e: Exception) {
        }
    }

    private fun stopKeepAlive() {
        try {
            context.stopService(Intent(context, OcService::class.java))
        } catch (e: Exception) {
        }
    }

    @PluginMethod
    fun status(call: PluginCall) {
        val r = JSObject()
        r.put("sdk", Build.VERSION.SDK_INT)
        r.put("play", playServicesOk())
        r.put("permissions", granted())
        r.put("running", running)
        r.put("peers", peers.size)
        r.put("connected", connected.size)
        val cl = JSArray()
        for (id in connected) {
            val o = JSObject()
            o.put("id", id)
            o.put("name", names[id] ?: peers[id] ?: id)
            cl.put(o)
        }
        r.put("connectedList", cl)
        val pl = JSArray()
        for ((id, nm) in peers) {
            val o = JSObject()
            o.put("id", id)
            o.put("name", nm)
            pl.put(o)
        }
        r.put("peersList", pl)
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

    /** Demande de connexion à un appareil découvert. Le code de vérification arrive par l'événement connRequest. */
    @PluginMethod
    fun connect(call: PluginCall) {
        val c = client
        val id = call.getString("id")
        if (c == null || id == null) {
            call.reject("non_demarre")
            return
        }
        val name = (call.getString("name") ?: "BTA").take(40)
        c.requestConnection(name, id, lifecycle)
            .addOnSuccessListener { call.resolve() }
            .addOnFailureListener { call.reject("connexion: " + (it.message ?: "?")) }
    }

    @PluginMethod
    fun accept(call: PluginCall) {
        val c = client
        val id = call.getString("id")
        if (c == null || id == null) {
            call.reject("non_demarre")
            return
        }
        c.acceptConnection(id, payloads)
            .addOnSuccessListener { call.resolve() }
            .addOnFailureListener { call.reject("accept: " + (it.message ?: "?")) }
    }

    @PluginMethod
    fun reject(call: PluginCall) {
        val c = client
        val id = call.getString("id")
        if (c == null || id == null) {
            call.reject("non_demarre")
            return
        }
        c.rejectConnection(id)
            .addOnSuccessListener { call.resolve() }
            .addOnFailureListener { call.reject("refus: " + (it.message ?: "?")) }
    }

    @PluginMethod
    fun disconnect(call: PluginCall) {
        val id = call.getString("id")
        if (id != null) {
            client?.disconnectFromEndpoint(id)
            connected.remove(id)
        }
        call.resolve()
    }

    @PluginMethod
    fun send(call: PluginCall) {
        val c = client
        val id = call.getString("id")
        val text = call.getString("text")
        if (c == null || id == null || text == null || !connected.contains(id)) {
            call.reject("non_connecte")
            return
        }
        c.sendPayload(id, Payload.fromBytes(text.take(2000).toByteArray(Charsets.UTF_8)))
            .addOnSuccessListener { call.resolve() }
            .addOnFailureListener { call.reject("envoi: " + (it.message ?: "?")) }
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
        } catch (e: Exception) {
        }
        running = false
        peers.clear()
        names.clear()
        connected.clear()
        pending.clear()
        stopKeepAlive()
    }

    private val lifecycle = object : ConnectionLifecycleCallback() {
        override fun onConnectionInitiated(endpointId: String, info: ConnectionInfo) {
            names[endpointId] = info.endpointName
            val o = JSObject()
            o.put("id", endpointId)
            o.put("name", info.endpointName)
            o.put("code", info.authenticationDigits)
            o.put("incoming", info.isIncomingConnection)
            pending[endpointId] = o
            if (visible) notifyListeners("connRequest", o)
            else if (info.isIncomingConnection) OcNotif.request(context, info.endpointName)
        }

        override fun onConnectionResult(endpointId: String, result: ConnectionResolution) {
            pending.remove(endpointId)
            val ok = result.status.isSuccess
            if (ok) connected.add(endpointId)
            val o = JSObject()
            o.put("id", endpointId)
            o.put("name", names[endpointId] ?: peers[endpointId] ?: endpointId)
            o.put("ok", ok)
            o.put("code", result.status.statusCode)
            notifyListeners("connResult", o)
        }

        override fun onDisconnected(endpointId: String) {
            pending.remove(endpointId)
            connected.remove(endpointId)
            val o = JSObject()
            o.put("id", endpointId)
            o.put("name", names[endpointId] ?: peers[endpointId] ?: endpointId)
            notifyListeners("disconnected", o)
        }
    }

    private val payloads = object : PayloadCallback() {
        override fun onPayloadReceived(endpointId: String, payload: Payload) {
            if (payload.type != Payload.Type.BYTES) return
            val bytes = payload.asBytes() ?: return
            val o = JSObject()
            o.put("id", endpointId)
            o.put("name", names[endpointId] ?: peers[endpointId] ?: endpointId)
            o.put("text", String(bytes, Charsets.UTF_8))
            val ts = System.currentTimeMillis()
            o.put("ts", ts)
            if (visible) {
                notifyListeners("message", o)
            } else {
                val nm = names[endpointId] ?: peers[endpointId] ?: endpointId
                val tx = String(bytes, Charsets.UTF_8)
                OcStore.addMsg(context, endpointId, nm, tx, ts)
                OcNotif.message(context, nm, tx)
            }
        }

        override fun onPayloadTransferUpdate(endpointId: String, update: PayloadTransferUpdate) {}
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
                startKeepAlive()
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
