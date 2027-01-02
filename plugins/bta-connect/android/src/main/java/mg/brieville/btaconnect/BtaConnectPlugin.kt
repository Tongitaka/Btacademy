package mg.brieville.btaconnect

import android.Manifest
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.Intent
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.net.wifi.WifiManager
import android.media.AudioManager
import android.media.Ringtone
import android.media.RingtoneManager
import android.media.ToneGenerator
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.app.NotificationManager
import android.provider.Settings
import androidx.core.content.ContextCompat
import androidx.activity.result.ActivityResult
import android.util.Base64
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
import org.json.JSONObject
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
    name = "BtaOc",
    permissions = [
        Permission(alias = "legacy", strings = [Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION]),
        Permission(alias = "bt", strings = ["android.permission.BLUETOOTH_SCAN", "android.permission.BLUETOOTH_ADVERTISE", "android.permission.BLUETOOTH_CONNECT"]),
        Permission(alias = "wifi", strings = ["android.permission.NEARBY_WIFI_DEVICES"]),
        Permission(alias = "notif", strings = ["android.permission.POST_NOTIFICATIONS"]),
        Permission(alias = "mic", strings = ["android.permission.RECORD_AUDIO"]),
        Permission(alias = "geo", strings = [Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION])
    ]
)
class BtaConnectPlugin : Plugin() {

    companion object {
        @Volatile
        var current: BtaConnectPlugin? = null
        const val CTL: Byte = 0x01
        const val ROOM: Byte = 0x02
        const val POS: Byte = 0x03
        const val APP: Byte = 0x04
    }

    private val serviceId = "mg.brieville.bta.connect"
    private val audio = OcAudio()
    private var callState = "idle"
    private var callPeer: String? = null
    private var callStartedAt = 0L
    private var callAction: String? = null
    private val handler = Handler(Looper.getMainLooper())
    private var ringtone: Ringtone? = null
    private var tone: ToneGenerator? = null
    private var wake: PowerManager.WakeLock? = null
    private val callTimeout = Runnable { onCallTimeout() }
    private val audioSent = java.util.concurrent.ConcurrentHashMap<Long, Long>()

    // identité BTA des pairs connectés
    private class PeerHello(val info: OcIdentity.CertInfo, val sigKey: String, val name: String)
    private val hellos = HashMap<String, PeerHello>()
    private val myNonces = HashMap<String, ByteArray>()
    private val pendingProofs = HashMap<String, String>()
    private val verified = HashMap<String, PeerHello>()
    private var trusted: List<String> = emptyList()
    private var myName = "BTA"
    private val seenIds = LinkedHashSet<String>()

    // GEO CONNECT : position GPS, partagée seulement avec le consentement de l'utilisateur et seulement avec des pairs vérifiés
    private var geoOn = false
    private var geoWanted = false
    private var shareUntil = 0L
    private var lastSent = 0L
    private var lastFix: Location? = null
    private val peerPos = HashMap<String, JSObject>()
    private val shareExpiry = Runnable { setShare(false, 0) }
    private val geoListener = object : LocationListener {
        override fun onLocationChanged(l: Location) {
            val prev = lastFix
            if (prev == null || l.accuracy <= prev.accuracy + 20f || l.time - prev.time > 15000L) lastFix = l
            val o = JSObject()
            o.put("lat", l.latitude)
            o.put("lon", l.longitude)
            o.put("acc", l.accuracy.toDouble())
            o.put("ts", l.time)
            notifyListeners("geoFix", o)
            broadcastPos(l)
        }

        override fun onProviderEnabled(provider: String) {}
        override fun onProviderDisabled(provider: String) {}
        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
    }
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
        r.put("notifications", Build.VERSION.SDK_INT < 33 || getPermissionState("notif") == PermissionState.GRANTED)
        r.put("mic", getPermissionState("mic") == PermissionState.GRANTED)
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




    /* ---------- identité BTA : certificat signé + preuve de possession de la clé ---------- */

    private fun ownCert(): Triple<String, String, OcIdentity.CertInfo>? {
        val c = OcIdentity.loadCert(context) ?: return null
        val info = OcIdentity.parseCert(c.first, c.second, trusted) ?: return null
        val me = OcIdentity.ensure(context)
        if (info.deviceId != me.deviceId || !OcIdentity.fpMatches(info.keyFp, me.encKey, me.sigKey)) return null
        return Triple(c.first, c.second, info)
    }

    private fun sendHello(id: String) {
        try {
            val own = ownCert() ?: return
            val me = OcIdentity.ensure(context)
            val nonce = ByteArray(16)
            java.security.SecureRandom().nextBytes(nonce)
            myNonces[id] = nonce
            val o = JSONObject()
            o.put("cert", own.first)
            o.put("sig", own.second)
            o.put("encKey", me.encKey)
            o.put("sigKey", me.sigKey)
            o.put("nonce", Base64.encodeToString(nonce, Base64.NO_WRAP))
            o.put("name", myName)
            sendCtl(id, "HELLO:" + o.toString())
        } catch (e: Exception) {
        }
    }

    private fun emitIdentity(id: String, ok: Boolean, reason: String?, h: PeerHello?) {
        val o = JSObject()
        o.put("id", id)
        o.put("ok", ok)
        if (reason != null) o.put("reason", reason)
        if (h != null) {
            o.put("studentId", h.info.studentId)
            o.put("deviceId", h.info.deviceId)
            o.put("role", h.info.role)
            o.put("exp", h.info.exp)
            o.put("name", h.name)
        }
        notifyListeners("peerIdentity", o)
    }

    private fun onHello(id: String, json: String) {
        try {
            val o = JSONObject(json)
            val info = OcIdentity.parseCert(o.getString("cert"), o.getString("sig"), trusted)
            if (info == null) {
                emitIdentity(id, false, "certificat_invalide", null)
                return
            }
            val enc = o.getString("encKey")
            val sigk = o.getString("sigKey")
            if (!OcIdentity.fpMatches(info.keyFp, enc, sigk)) {
                emitIdentity(id, false, "cles_incoherentes", null)
                return
            }
            val nonce = OcIdentity.decodeAny(o.getString("nonce"))
            val h = PeerHello(info, sigk, o.optString("name", "").take(40))
            hellos[id] = h
            val proof = OcIdentity.sign(OcIdentity.proofData(nonce))
            sendCtl(id, "PROOF:" + Base64.encodeToString(proof, Base64.NO_WRAP))
            pendingProofs.remove(id)?.let { onProof(id, it) }
        } catch (e: Exception) {
            emitIdentity(id, false, "hello_invalide", null)
        }
    }

    private fun onProof(id: String, b64: String) {
        val h = hellos[id]
        val nonce = myNonces[id]
        if (h == null) {
            pendingProofs[id] = b64
            return
        }
        if (nonce == null) {
            emitIdentity(id, false, "pas_de_defi", null)
            return
        }
        val ok = OcIdentity.verifySig(h.sigKey, OcIdentity.proofData(nonce), OcIdentity.decodeAny(b64))
        if (ok) {
            verified[id] = h
            emitIdentity(id, true, null, h)
        } else {
            emitIdentity(id, false, "preuve_invalide", null)
        }
    }

    private fun forgetIdentity(id: String) {
        hellos.remove(id)
        myNonces.remove(id)
        pendingProofs.remove(id)
        verified.remove(id)
    }

    @PluginMethod
    fun setTrustedKeys(call: PluginCall) {
        val arr = call.getArray("keys")
        val list = ArrayList<String>()
        if (arr != null) for (i in 0 until arr.length()) {
            val k = arr.optString(i, "")
            if (k.isNotEmpty()) list.add(k)
        }
        trusted = list
        OcIdentity.saveTrusted(context, list)
        val r = JSObject()
        r.put("count", list.size)
        call.resolve(r)
    }

    @PluginMethod
    fun identity(call: PluginCall) {
        try {
            if (trusted.isEmpty()) trusted = OcIdentity.loadTrusted(context)
            val me = OcIdentity.ensure(context)
            val r = JSObject()
            r.put("deviceId", me.deviceId)
            r.put("encKey", me.encKey)
            r.put("sigKey", me.sigKey)
            r.put("trusted", trusted.size)
            val own = ownCert()
            if (own != null) {
                val c = JSObject()
                c.put("studentId", own.third.studentId)
                c.put("role", own.third.role)
                c.put("exp", own.third.exp)
                r.put("cert", c)
            }
            call.resolve(r)
        } catch (e: Exception) {
            call.reject("identite: " + (e.message ?: "?"))
        }
    }

    @PluginMethod
    fun setCert(call: PluginCall) {
        val cert = call.getString("cert")
        val sig = call.getString("sig")
        if (cert == null || sig == null) {
            call.reject("certificat_vide")
            return
        }
        if (trusted.isEmpty()) trusted = OcIdentity.loadTrusted(context)
        val info = OcIdentity.parseCert(cert, sig, trusted)
        if (info == null) {
            call.reject(if (trusted.isEmpty()) "cle_publique_absente" else "certificat_invalide")
            return
        }
        val me = OcIdentity.ensure(context)
        if (info.deviceId != me.deviceId || !OcIdentity.fpMatches(info.keyFp, me.encKey, me.sigKey)) {
            call.reject("certificat_autre_appareil")
            return
        }
        OcIdentity.saveCert(context, cert, sig)
        val r = JSObject()
        r.put("studentId", info.studentId)
        r.put("role", info.role)
        r.put("exp", info.exp)
        call.resolve(r)
    }

    @PluginMethod
    fun peerIdentities(call: PluginCall) {
        val arr = JSArray()
        for ((id, h) in verified) {
            val o = JSObject()
            o.put("id", id)
            o.put("studentId", h.info.studentId)
            o.put("role", h.info.role)
            o.put("name", h.name)
            arr.put(o)
        }
        val r = JSObject()
        r.put("items", arr)
        call.resolve(r)
    }


    /* ---------- salon de proximité : messages signés, relayés de proche en proche (TTL 4) ---------- */

    private fun markSeen(id: String): Boolean {
        return synchronized(seenIds) {
            val added = seenIds.add(id)
            if (added && seenIds.size > 500) {
                val iter = seenIds.iterator()
                iter.next()
                iter.remove()
            }
            added
        }
    }

    private fun relayRoom(json: String, except: String?): Int {
        val body = json.toByteArray(Charsets.UTF_8)
        val pkt = ByteArray(body.size + 1)
        pkt[0] = ROOM
        System.arraycopy(body, 0, pkt, 1, body.size)
        var n = 0
        for (id in connected) {
            if (id == except) continue
            client?.sendPayload(id, Payload.fromBytes(pkt))
            n++
        }
        return n
    }

    private fun signedData(id: String, y: String?, sid: String, ts: Long, th: String, ti: String, text: String): ByteArray =
        (if (y == null) id + "|" + sid + "|" + ts + "|" + text
        else id + "|" + y + "|" + sid + "|" + ts + "|" + th + "|" + ti + "|" + text).toByteArray(Charsets.UTF_8)

    /** Salon (y = "m"), lohahevitra du forum (y = "th") et valiny (y = "rp") : même enveloppe signée, même relais. */
    private fun handleRoom(from: String, json: String) {
        try {
            val o = JSONObject(json)
            val id = o.getString("i")
            if (id.length > 40 || !markSeen(id)) return
            val sid = o.getString("s")
            val ts = o.getLong("ts")
            val text = o.getString("b")
            val y: String? = if (o.has("y")) o.getString("y") else null
            val type = y ?: "m"
            if (type != "m" && type != "th" && type != "rp") return
            val th = o.optString("th", "")
            val ti = o.optString("ti", "")
            if (text.isEmpty() || text.length > (if (type == "m") 500 else 1200)) return
            if (th.length > 40 || ti.length > 80) return
            if (type == "th" && ti.isEmpty()) return
            if (type == "rp" && th.isEmpty()) return
            val now = System.currentTimeMillis()
            val window = if (type == "m") 86400000L else 30L * 86400000L
            if (ts < now - window || ts > now + 86400000L) return
            val info = OcIdentity.parseCert(o.getString("c"), o.getString("cs"), trusted) ?: return
            val ek = o.getString("ek")
            val sk = o.getString("sk")
            if (info.studentId != sid || !OcIdentity.fpMatches(info.keyFp, ek, sk)) return
            if (!OcIdentity.verifySig(sk, signedData(id, y, sid, ts, th, ti, text), OcIdentity.decodeAny(o.getString("sg")))) return
            val name = o.optString("n", "").take(40)
            val ev = JSObject()
            ev.put("id", id)
            ev.put("studentId", sid)
            ev.put("name", name)
            ev.put("text", text)
            ev.put("ts", ts)
            ev.put("y", type)
            ev.put("th", th)
            ev.put("ti", ti)
            val fresh = ts > now - 600000L
            if (type == "m") {
                if (visible) {
                    notifyListeners("roomMsg", ev)
                } else {
                    OcStore.addMsg(context, "room", sid, text, ts)
                    OcNotif.message(context, "Salon" + (if (name.isNotEmpty()) " · " + name else ""), text)
                }
            } else {
                ev.put("raw", json)
                if (visible) {
                    notifyListeners("roomMsg", ev)
                } else {
                    OcStore.addRaw(context, json)
                    if (fresh) {
                        val head = if (type == "th") "Forum · " + ti else "Forum · valiny"
                        OcNotif.message(context, head, (if (name.isNotEmpty()) name + ": " else "") + text)
                    }
                }
            }
            val hops = o.optInt("h", 0)
            if (hops > 1) {
                o.put("h", hops - 1)
                relayRoom(o.toString(), from)
            }
        } catch (e: Exception) {
        }
    }

    private fun buildPost(type: String, thIn: String, ti: String, text: String): JSONObject? {
        val own = ownCert() ?: return null
        val me = OcIdentity.ensure(context)
        val idb = ByteArray(8)
        java.security.SecureRandom().nextBytes(idb)
        val id = idb.joinToString("") { "%02x".format(it) }
        val th = if (type == "th") id else thIn
        val ts = System.currentTimeMillis()
        val sid = own.third.studentId
        val sg = OcIdentity.sign(signedData(id, type, sid, ts, th, ti, text))
        val o = JSONObject()
        o.put("i", id)
        o.put("s", sid)
        o.put("n", myName)
        o.put("ts", ts)
        o.put("b", text)
        o.put("y", type)
        if (th.isNotEmpty()) o.put("th", th)
        if (ti.isNotEmpty()) o.put("ti", ti)
        o.put("h", 4)
        o.put("c", own.first)
        o.put("cs", own.second)
        o.put("ek", me.encKey)
        o.put("sk", me.sigKey)
        o.put("sg", Base64.encodeToString(sg, Base64.NO_WRAP))
        return o
    }

    private fun sendPost(call: PluginCall, type: String, th: String, ti: String, text: String) {
        val maxLen = if (type == "m") 500 else 1200
        val body = text.trim().take(maxLen)
        if (body.isEmpty()) {
            call.reject("vide")
            return
        }
        if (type == "th" && ti.trim().isEmpty()) {
            call.reject("titre_vide")
            return
        }
        try {
            val o = buildPost(type, th.take(40), ti.trim().take(80), body)
            if (o == null) {
                call.reject("pas_de_certificat")
                return
            }
            val id = o.getString("i")
            markSeen(id)
            val n = relayRoom(o.toString(), null)
            val r = JSObject()
            r.put("id", id)
            r.put("ts", o.getLong("ts"))
            r.put("sent", n)
            r.put("raw", o.toString())
            call.resolve(r)
        } catch (e: Exception) {
            call.reject("salon: " + (e.message ?: "?"))
        }
    }

    @PluginMethod
    fun roomSend(call: PluginCall) {
        sendPost(call, "m", "", "", call.getString("text") ?: "")
    }

    /** Publication du forum : y = "th" (lohahevitra, ti = titre) ou "rp" (valiny, th = identifiant du fil). */
    @PluginMethod
    fun postSend(call: PluginCall) {
        val y = call.getString("y") ?: "m"
        if (y != "m" && y != "th" && y != "rp") {
            call.reject("type_invalide")
            return
        }
        if (y == "rp" && (call.getString("th") ?: "").isEmpty()) {
            call.reject("fil_manquant")
            return
        }
        sendPost(call, y, call.getString("th") ?: "", call.getString("ti") ?: "", call.getString("text") ?: "")
    }

    /** Envoie une publication déjà signée à UN pair (rattrapage à la connexion). Pas de relais (h = 0). */
    @PluginMethod
    fun peerPost(call: PluginCall) {
        val id = call.getString("id")
        val json = call.getString("json")
        if (id == null || json == null || !connected.contains(id)) {
            call.reject("non_connecte")
            return
        }
        try {
            val o = JSONObject(json)
            o.put("h", 0)
            val body = o.toString().toByteArray(Charsets.UTF_8)
            val pkt = ByteArray(body.size + 1)
            pkt[0] = ROOM
            System.arraycopy(body, 0, pkt, 1, body.size)
            client?.sendPayload(id, Payload.fromBytes(pkt))
            call.resolve()
        } catch (e: Exception) {
            call.reject("json_invalide")
        }
    }

    /** Message applicatif court (≤ 24 ko) vers un pair vérifié : protocole du forum (HAVE…). */
    @PluginMethod
    fun appSend(call: PluginCall) {
        val id = call.getString("id")
        val text = call.getString("text")
        if (id == null || text == null || !connected.contains(id) || !verified.containsKey(id)) {
            call.reject("non_connecte")
            return
        }
        val body = text.toByteArray(Charsets.UTF_8)
        if (body.size > 24000) {
            call.reject("trop_long")
            return
        }
        val pkt = ByteArray(body.size + 1)
        pkt[0] = APP
        System.arraycopy(body, 0, pkt, 1, body.size)
        client?.sendPayload(id, Payload.fromBytes(pkt))
        call.resolve()
    }

    /* ---------- GEO CONNECT : GPS local, partage consenti, positions des pairs vérifiés ---------- */

    private fun geoGranted(): Boolean =
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED

    private fun startGeo(): Boolean {
        if (geoOn) return true
        if (!geoGranted()) return false
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        var any = false
        try {
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 4000L, 3f, geoListener, Looper.getMainLooper())
                any = true
            }
        } catch (e: SecurityException) {
        }
        try {
            if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 6000L, 10f, geoListener, Looper.getMainLooper())
                any = true
            }
        } catch (e: SecurityException) {
        }
        geoOn = any
        return any
    }

    private fun stopGeo() {
        try {
            (context.getSystemService(Context.LOCATION_SERVICE) as LocationManager).removeUpdates(geoListener)
        } catch (e: Exception) {
        }
        geoOn = false
    }

    private fun setShare(on: Boolean, minutes: Int) {
        handler.removeCallbacks(shareExpiry)
        if (on) {
            val now = System.currentTimeMillis()
            shareUntil = if (minutes > 0) now + minutes * 60000L else Long.MAX_VALUE
            if (minutes > 0) handler.postDelayed(shareExpiry, minutes * 60000L)
        } else {
            if (shareUntil != 0L) for (id in verified.keys) if (connected.contains(id)) sendCtl(id, "GEOOFF")
            shareUntil = 0L
        }
        notifyListeners("geoState", geoStateObj(false))
    }

    private fun broadcastPos(l: Location) {
        if (shareUntil == 0L) return
        val now = System.currentTimeMillis()
        if (now > shareUntil) {
            setShare(false, 0)
            return
        }
        if (now - lastSent < 8000L) return
        lastSent = now
        val o = JSONObject()
        o.put("lat", l.latitude)
        o.put("lon", l.longitude)
        o.put("acc", l.accuracy.toDouble())
        val body = o.toString().toByteArray(Charsets.UTF_8)
        val pkt = ByteArray(body.size + 1)
        pkt[0] = POS
        System.arraycopy(body, 0, pkt, 1, body.size)
        for (id in verified.keys) if (connected.contains(id)) client?.sendPayload(id, Payload.fromBytes(pkt))
    }

    /** On n'accepte une position que d'un pair dont l'identité BTA est vérifiée. L'heure de réception fait foi (pas l'horloge de l'émetteur). */
    private fun handlePos(from: String, json: String) {
        val h = verified[from] ?: return
        try {
            val o = JSONObject(json)
            val lat = o.getDouble("lat")
            val lon = o.getDouble("lon")
            if (lat < -90.0 || lat > 90.0 || lon < -180.0 || lon > 180.0) return
            val ev = JSObject()
            ev.put("id", from)
            ev.put("studentId", h.info.studentId)
            ev.put("lat", lat)
            ev.put("lon", lon)
            ev.put("acc", o.optDouble("acc", 0.0))
            ev.put("ts", System.currentTimeMillis())
            peerPos[from] = ev
            notifyListeners("geoPeer", ev)
        } catch (e: Exception) {
        }
    }

    private fun geoStateObj(withPeers: Boolean): JSObject {
        val r = JSObject()
        r.put("on", geoWanted)
        r.put("active", geoOn)
        r.put("sharing", shareUntil != 0L)
        r.put("until", if (shareUntil == Long.MAX_VALUE) 0L else shareUntil)
        r.put("granted", geoGranted())
        val f = lastFix
        if (f != null) {
            val o = JSObject()
            o.put("lat", f.latitude)
            o.put("lon", f.longitude)
            o.put("acc", f.accuracy.toDouble())
            o.put("ts", f.time)
            r.put("fix", o)
        }
        if (withPeers) {
            val arr = JSArray()
            for (v in peerPos.values) arr.put(v)
            r.put("peers", arr)
        }
        return r
    }

    @PluginMethod
    fun geoEnable(call: PluginCall) {
        if (!geoGranted()) {
            requestPermissionForAlias("geo", call, "geoPermDone")
            return
        }
        doGeoEnable(call)
    }

    @PermissionCallback
    private fun geoPermDone(call: PluginCall) {
        if (geoGranted()) doGeoEnable(call) else call.reject("permission_geo_refusee")
    }

    private fun doGeoEnable(call: PluginCall) {
        geoWanted = true
        if (!startGeo()) {
            geoWanted = false
            call.reject("gps_desactive")
            return
        }
        call.resolve(geoStateObj(true))
    }

    @PluginMethod
    fun geoDisable(call: PluginCall) {
        setShare(false, 0)
        geoWanted = false
        stopGeo()
        lastFix = null
        call.resolve(geoStateObj(true))
    }

    @PluginMethod
    fun geoShare(call: PluginCall) {
        val on = call.getBoolean("on") ?: false
        val minutes = call.getInt("minutes") ?: 0
        if (on && !geoWanted) {
            call.reject("geo_inactif")
            return
        }
        setShare(on, minutes)
        call.resolve(geoStateObj(true))
    }

    @PluginMethod
    fun geoState(call: PluginCall) {
        call.resolve(geoStateObj(true))
    }

    /* ---------- appels audio 1:1 ---------- */

    private fun peerName(id: String): String = names[id] ?: peers[id] ?: id

    private fun emitCall(reason: String?) {
        val o = JSObject()
        o.put("state", callState)
        o.put("id", callPeer)
        o.put("name", callPeer?.let { peerName(it) })
        o.put("startedAt", callStartedAt)
        if (reason != null) o.put("reason", reason)
        notifyListeners("callState", o)
    }

    private fun sendCtl(id: String, cmd: String) {
        val b = cmd.toByteArray(Charsets.UTF_8)
        val pkt = ByteArray(b.size + 1)
        pkt[0] = CTL
        System.arraycopy(b, 0, pkt, 1, b.size)
        client?.sendPayload(id, Payload.fromBytes(pkt))
    }

    private fun handleCtl(id: String, cmd: String) {
        if (cmd.startsWith("HELLO:")) {
            onHello(id, cmd.substring(6))
            return
        }
        if (cmd.startsWith("PROOF:")) {
            onProof(id, cmd.substring(6))
            return
        }
        when (cmd) {
            "RING" -> {
                if (callState != "idle") {
                    sendCtl(id, "BUSY")
                } else {
                    callPeer = id
                    callState = "incoming"
                    startRinging()
                    OcNotif.incomingCall(context, peerName(id))
                    wakeScreen(true)
                    handler.postDelayed(callTimeout, 45000)
                    emitCall(null)
                }
            }
            "ACCEPT" -> if (callState == "outgoing" && id == callPeer) {
                stopRingback()
                handler.removeCallbacks(callTimeout)
                beginAudio()
            }
            "GEOOFF" -> {
                peerPos.remove(id)
                val o = JSObject()
                o.put("id", id)
                o.put("off", true)
                notifyListeners("geoPeer", o)
            }
            "REJECT", "BUSY" -> if (callState == "outgoing" && id == callPeer) endCall(cmd.lowercase(), false)
            "END" -> if (id == callPeer && callState != "idle") {
                if (callState == "incoming") missedCall(id)
                endCall("distant", false)
            }
        }
    }

    private fun missedCall(id: String) {
        if (!visible) {
            val nm = peerName(id)
            val tx = "\uD83D\uDCDE Antso tsy voaly \u00B7 Appel manqu\u00E9"
            OcStore.addMsg(context, id, nm, tx, System.currentTimeMillis())
            OcNotif.message(context, nm, tx)
        }
    }

    private fun onCallTimeout() {
        val id = callPeer ?: return
        if (callState == "incoming") {
            missedCall(id)
            endCall("manque", true)
        } else if (callState == "outgoing") {
            endCall("sans_reponse", true)
        }
    }

    private fun startRinging() {
        try {
            val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val dnd = Build.VERSION.SDK_INT >= 23 && nm.currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL
            if (dnd || am.ringerMode == AudioManager.RINGER_MODE_SILENT) return
            if (am.ringerMode == AudioManager.RINGER_MODE_NORMAL) {
                val r = RingtoneManager.getRingtone(context, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE))
                if (Build.VERSION.SDK_INT >= 28) r.isLooping = true
                r.play()
                ringtone = r
            }
            val v = context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            val pattern = longArrayOf(0, 800, 800)
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(pattern, 0))
            else v.vibrate(pattern, 0)
        } catch (e: Exception) {
        }
    }

    private fun stopRinging() {
        try {
            ringtone?.stop()
        } catch (e: Exception) {
        }
        ringtone = null
        try {
            (context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator).cancel()
        } catch (e: Exception) {
        }
    }

    private fun startRingback() {
        try {
            val t = ToneGenerator(AudioManager.STREAM_VOICE_CALL, 70)
            t.startTone(ToneGenerator.TONE_SUP_RINGTONE)
            tone = t
        } catch (e: Exception) {
        }
    }

    private fun stopRingback() {
        try {
            tone?.stopTone()
            tone?.release()
        } catch (e: Exception) {
        }
        tone = null
    }

    private fun wakeScreen(on: Boolean) {
        val a = activity ?: return
        a.runOnUiThread {
            try {
                if (Build.VERSION.SDK_INT >= 27) {
                    a.setShowWhenLocked(on)
                    a.setTurnScreenOn(on)
                }
            } catch (e: Exception) {
            }
        }
    }

    private fun callService(call: Boolean) {
        try {
            val i = Intent(context, OcService::class.java)
            i.putExtra("call", call)
            ContextCompat.startForegroundService(context, i)
        } catch (e: Exception) {
        }
    }

    /**
     * Envoi d'un paquet audio avec limite de retard : si trop de paquets attendent encore d'être transmis
     * (liaison lente), on jette le nouveau au lieu d'accumuler du retard. Une entrée expire après 400 ms.
     */
    private fun sendAudio(id: String, pkt: ByteArray) {
        val now = System.currentTimeMillis()
        val it = audioSent.entries.iterator()
        while (it.hasNext()) if (now - it.next().value > 400) it.remove()
        if (audioSent.size >= 6) return
        val p = Payload.fromBytes(pkt)
        audioSent[p.id] = now
        client?.sendPayload(id, p)?.addOnFailureListener { audioSent.remove(p.id) }
    }

    private fun beginAudio() {
        val id = callPeer ?: return
        stopRinging()
        stopRingback()
        OcNotif.cancelCall(context)
        try {
            audioSent.clear()
            audio.start { pkt -> sendAudio(id, pkt) }
        } catch (e: Exception) {
            endCall("micro", true)
            return
        }
        try {
            val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            am.mode = AudioManager.MODE_IN_COMMUNICATION
            am.isSpeakerphoneOn = false
            val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
            val w = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bta:oc-call")
            w.acquire(2 * 60 * 60 * 1000L)
            wake = w
        } catch (e: Exception) {
        }
        callService(true)
        callState = "active"
        callStartedAt = System.currentTimeMillis()
        emitCall(null)
    }

    private fun endCall(reason: String, notifyPeer: Boolean) {
        val id = callPeer
        if (notifyPeer && id != null) sendCtl(id, "END")
        handler.removeCallbacks(callTimeout)
        stopRinging()
        stopRingback()
        audio.stop()
        audioSent.clear()
        try {
            val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            am.isSpeakerphoneOn = false
            am.mode = AudioManager.MODE_NORMAL
        } catch (e: Exception) {
        }
        try {
            if (wake?.isHeld == true) wake?.release()
        } catch (e: Exception) {
        }
        wake = null
        OcNotif.cancelCall(context)
        wakeScreen(false)
        val wasActive = callState == "active"
        callState = "idle"
        callStartedAt = 0L
        emitCall(reason)
        callPeer = null
        if (wasActive && running) callService(false)
    }

    fun rejectFromNotification() {
        val id = callPeer ?: return
        if (callState == "incoming") {
            sendCtl(id, "REJECT")
            endCall("refuse", false)
        }
    }

    @PluginMethod
    fun callStart(call: PluginCall) {
        val id = call.getString("id")
        if (client == null || id == null || !connected.contains(id)) {
            call.reject("non_connecte")
            return
        }
        if (callState != "idle") {
            call.reject("deja_en_appel")
            return
        }
        if (getPermissionState("mic") != PermissionState.GRANTED) {
            requestPermissionForAlias("mic", call, "micStartDone")
            return
        }
        doCallStart(call, id)
    }

    @PermissionCallback
    private fun micStartDone(call: PluginCall) {
        val id = call.getString("id")
        if (getPermissionState("mic") == PermissionState.GRANTED && id != null && callState == "idle" && connected.contains(id)) doCallStart(call, id)
        else call.reject("permission_micro_refusee")
    }

    private fun doCallStart(call: PluginCall, id: String) {
        callPeer = id
        callState = "outgoing"
        sendCtl(id, "RING")
        startRingback()
        handler.postDelayed(callTimeout, 45000)
        emitCall(null)
        call.resolve()
    }

    @PluginMethod
    fun callAccept(call: PluginCall) {
        if (callState != "incoming" || callPeer == null) {
            call.reject("pas_d_appel")
            return
        }
        if (getPermissionState("mic") != PermissionState.GRANTED) {
            requestPermissionForAlias("mic", call, "micAcceptDone")
            return
        }
        doAccept(call)
    }

    @PermissionCallback
    private fun micAcceptDone(call: PluginCall) {
        if (getPermissionState("mic") == PermissionState.GRANTED && callState == "incoming") {
            doAccept(call)
        } else {
            rejectFromNotification()
            call.reject("permission_micro_refusee")
        }
    }

    private fun doAccept(call: PluginCall) {
        val id = callPeer ?: return
        handler.removeCallbacks(callTimeout)
        stopRinging()
        sendCtl(id, "ACCEPT")
        beginAudio()
        call.resolve()
    }

    @PluginMethod
    fun callReject(call: PluginCall) {
        rejectFromNotification()
        call.resolve()
    }

    @PluginMethod
    fun callEnd(call: PluginCall) {
        if (callState != "idle") endCall("fin", true)
        call.resolve()
    }

    @PluginMethod
    fun callMute(call: PluginCall) {
        audio.muted = call.getBoolean("muted") ?: false
        call.resolve()
    }

    @PluginMethod
    fun callSpeaker(call: PluginCall) {
        try {
            val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            am.isSpeakerphoneOn = call.getBoolean("on") ?: false
        } catch (e: Exception) {
        }
        call.resolve()
    }

    /** État de l'appel + action demandée depuis la notification (accept / reject), lue une seule fois. */
    @PluginMethod
    fun callStatus(call: PluginCall) {
        val r = JSObject()
        r.put("state", callState)
        r.put("id", callPeer)
        r.put("name", callPeer?.let { peerName(it) })
        r.put("startedAt", callStartedAt)
        r.put("action", callAction)
        callAction = null
        call.resolve(r)
    }

    /* ---------- arrière-plan : boîte de réception, demandes en attente, notifications ---------- */

    override fun handleOnPause() {
        visible = false
        stopGeo()
        super.handleOnPause()
    }

    override fun handleOnResume() {
        visible = true
        if (geoWanted && !geoOn) startGeo()
        super.handleOnResume()
    }

    /** Messages reçus pendant que l'interface était en pause. */
    @PluginMethod
    fun drainInbox(call: PluginCall) {
        val r = JSObject()
        r.put("items", OcStore.drain(context))
        r.put("raws", OcStore.drainRaw(context))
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

    @PluginMethod
    fun requestMic(call: PluginCall) {
        if (getPermissionState("mic") == PermissionState.GRANTED) {
            val r = JSObject()
            r.put("granted", true)
            call.resolve(r)
            return
        }
        requestPermissionForAlias("mic", call, "micOnlyDone")
    }

    @PermissionCallback
    private fun micOnlyDone(call: PluginCall) {
        val r = JSObject()
        r.put("granted", getPermissionState("mic") == PermissionState.GRANTED)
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
        val clean = text.take(2000).trimStart { it.code < 32 || it.code == 127 }
        if (clean.isEmpty()) {
            call.reject("vide")
            return
        }
        c.sendPayload(id, Payload.fromBytes(clean.toByteArray(Charsets.UTF_8)))
            .addOnSuccessListener { call.resolve() }
            .addOnFailureListener { call.reject("envoi: " + (it.message ?: "?")) }
    }

    override fun load() {
        current = this
        trusted = OcIdentity.loadTrusted(context)
    }

    override fun handleOnNewIntent(intent: Intent) {
        val a = intent.getStringExtra("oc_action")
        if (a != null && a != "incoming") callAction = a
        super.handleOnNewIntent(intent)
    }

    override fun handleOnDestroy() {
        current = null
        halt()
        super.handleOnDestroy()
    }

    private fun halt() {
        if (callState != "idle") endCall("arret", true)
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
        stopGeo()
        geoWanted = false
        shareUntil = 0L
        handler.removeCallbacks(shareExpiry)
        peerPos.clear()
        lastFix = null
        pending.clear()
        seenIds.clear()
        hellos.clear()
        myNonces.clear()
        pendingProofs.clear()
        verified.clear()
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
            if (ok) {
                connected.add(endpointId)
                sendHello(endpointId)
            }
            val o = JSObject()
            o.put("id", endpointId)
            o.put("name", names[endpointId] ?: peers[endpointId] ?: endpointId)
            o.put("ok", ok)
            o.put("code", result.status.statusCode)
            notifyListeners("connResult", o)
        }

        override fun onDisconnected(endpointId: String) {
            if (callPeer == endpointId && callState != "idle") endCall("perdu", false)
            pending.remove(endpointId)
            connected.remove(endpointId)
            forgetIdentity(endpointId)
            peerPos.remove(endpointId)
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
            if (bytes.isNotEmpty() && bytes[0] == OcAudio.MAGIC) {
                if (callState == "active" && endpointId == callPeer) audio.enqueue(bytes)
                return
            }
            if (bytes.isNotEmpty() && bytes[0] == APP) {
                if (verified.containsKey(endpointId)) {
                    val ev = JSObject()
                    ev.put("id", endpointId)
                    ev.put("text", String(bytes, 1, bytes.size - 1, Charsets.UTF_8))
                    notifyListeners("appMsg", ev)
                }
                return
            }
            if (bytes.isNotEmpty() && bytes[0] == POS) {
                handlePos(endpointId, String(bytes, 1, bytes.size - 1, Charsets.UTF_8))
                return
            }
            if (bytes.isNotEmpty() && bytes[0] == ROOM) {
                handleRoom(endpointId, String(bytes, 1, bytes.size - 1, Charsets.UTF_8))
                return
            }
            if (bytes.isNotEmpty() && bytes[0] == CTL) {
                handleCtl(endpointId, String(bytes, 1, bytes.size - 1, Charsets.UTF_8))
                return
            }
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

        override fun onPayloadTransferUpdate(endpointId: String, update: PayloadTransferUpdate) {
            if (update.status != PayloadTransferUpdate.Status.IN_PROGRESS) audioSent.remove(update.payloadId)
        }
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
        myName = name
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
