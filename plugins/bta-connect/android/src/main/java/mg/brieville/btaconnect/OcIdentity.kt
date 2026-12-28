package mg.brieville.btaconnect

import android.content.Context
import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONObject
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.MessageDigest
import java.security.PrivateKey
import java.security.SecureRandom
import java.security.Signature
import java.security.spec.ECGenParameterSpec
import java.security.spec.X509EncodedKeySpec

/**
 * Identité de l'appareil pour BTA : deux paires de clés ECDSA P-256 dans l'Android Keystore (la clé privée ne quitte jamais le téléphone),
 * un identifiant d'appareil aléatoire, et le certificat signé par le serveur BTA (fonction bta-device-cert, valable 90 jours).
 * La vérification d'un certificat se fait entièrement hors ligne avec la/les clé(s) publique(s) de confiance fournie(s) par l'application.
 */
object OcIdentity {
    private const val SIG_ALIAS = "bta_oc_sig"
    private const val ENC_ALIAS = "bta_oc_enc"
    private const val PROOF_TAG = "BTAOC1"

    class Ident(val deviceId: String, val encKey: String, val sigKey: String)
    class CertInfo(val studentId: String, val deviceId: String, val keyFp: String, val role: String, val iat: Long, val exp: Long)

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("bta_oc", Context.MODE_PRIVATE)

    private fun keystore(): KeyStore {
        val ks = KeyStore.getInstance("AndroidKeyStore")
        ks.load(null)
        return ks
    }

    private fun ensureKey(alias: String, agree: Boolean) {
        val ks = keystore()
        if (ks.containsAlias(alias)) return
        var purposes = KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY
        if (agree && Build.VERSION.SDK_INT >= 31) purposes = purposes or KeyProperties.PURPOSE_AGREE_KEY
        val spec = KeyGenParameterSpec.Builder(alias, purposes)
            .setAlgorithmParameterSpec(ECGenParameterSpec("secp256r1"))
            .setDigests(KeyProperties.DIGEST_SHA256)
            .build()
        val g = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, "AndroidKeyStore")
        g.initialize(spec)
        g.generateKeyPair()
    }

    private fun pubB64(alias: String): String =
        Base64.encodeToString(keystore().getCertificate(alias).publicKey.encoded, Base64.NO_WRAP)

    fun ensure(ctx: Context): Ident {
        ensureKey(SIG_ALIAS, false)
        ensureKey(ENC_ALIAS, true)
        val p = prefs(ctx)
        var id = p.getString("device_id", null)
        if (id == null) {
            val b = ByteArray(16)
            SecureRandom().nextBytes(b)
            id = b.joinToString("") { "%02x".format(it) }
            p.edit().putString("device_id", id).apply()
        }
        return Ident(id, pubB64(ENC_ALIAS), pubB64(SIG_ALIAS))
    }

    /** Signature ECDSA/SHA-256 au format DER (celui que Java et le serveur attendent). */
    fun sign(data: ByteArray): ByteArray {
        val key = keystore().getKey(SIG_ALIAS, null) as PrivateKey
        val s = Signature.getInstance("SHA256withECDSA")
        s.initSign(key)
        s.update(data)
        return s.sign()
    }

    fun decodeAny(s: String): ByteArray {
        var t = s.trim().replace('-', '+').replace('_', '/')
        while (t.length % 4 != 0) t += "="
        return Base64.decode(t, Base64.DEFAULT)
    }

    fun verifySig(pubSpkiB64: String, data: ByteArray, sigDer: ByteArray): Boolean = try {
        val pk = KeyFactory.getInstance("EC").generatePublic(X509EncodedKeySpec(decodeAny(pubSpkiB64)))
        val s = Signature.getInstance("SHA256withECDSA")
        s.initVerify(pk)
        s.update(data)
        s.verify(sigDer)
    } catch (e: Exception) {
        false
    }

    /** Empreinte des deux clés publiques, identique à celle calculée par le serveur : SHA-256(encKey + "\n" + sigKey). */
    fun fingerprint(encKey: String, sigKey: String): ByteArray =
        MessageDigest.getInstance("SHA-256").digest((encKey + "\n" + sigKey).toByteArray(Charsets.UTF_8))

    /** Vérifie signature + version + date d'expiration. Renvoie null si le certificat n'est pas valable. */
    fun parseCert(certB64: String, sigB64: String, trusted: List<String>): CertInfo? {
        return try {
            val payload = decodeAny(certB64)
            val sig = decodeAny(sigB64)
            if (trusted.none { verifySig(it, payload, sig) }) return null
            val o = JSONObject(String(payload, Charsets.UTF_8))
            if (o.optInt("v") != 1) return null
            val info = CertInfo(
                o.getString("student_id"), o.getString("device_id"), o.getString("key_fp"),
                o.optString("role", "etudiant"), o.optLong("iat"), o.optLong("exp")
            )
            if (info.exp * 1000 < System.currentTimeMillis()) null else info
        } catch (e: Exception) {
            null
        }
    }

    fun fpMatches(certFp: String, encKey: String, sigKey: String): Boolean = try {
        MessageDigest.isEqual(decodeAny(certFp), fingerprint(encKey, sigKey))
    } catch (e: Exception) {
        false
    }

    fun proofData(nonce: ByteArray): ByteArray = nonce + PROOF_TAG.toByteArray(Charsets.UTF_8)

    fun saveCert(ctx: Context, cert: String, sig: String) {
        prefs(ctx).edit().putString("cert", cert).putString("cert_sig", sig).apply()
    }

    fun loadCert(ctx: Context): Pair<String, String>? {
        val c = prefs(ctx).getString("cert", null) ?: return null
        val s = prefs(ctx).getString("cert_sig", null) ?: return null
        return Pair(c, s)
    }

    fun saveTrusted(ctx: Context, keys: List<String>) {
        prefs(ctx).edit().putString("trusted", keys.joinToString(",")).apply()
    }

    fun loadTrusted(ctx: Context): List<String> =
        (prefs(ctx).getString("trusted", "") ?: "").split(",").map { it.trim() }.filter { it.isNotEmpty() }
}
