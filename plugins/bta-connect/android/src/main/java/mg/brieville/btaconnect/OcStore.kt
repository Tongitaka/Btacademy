package mg.brieville.btaconnect

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** Boîte de réception native : messages reçus pendant que l'interface web est en pause. */
object OcStore {
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("bta_oc", Context.MODE_PRIVATE)

    @Synchronized
    fun addMsg(ctx: Context, id: String, name: String, text: String, ts: Long) {
        val src = try {
            JSONArray(prefs(ctx).getString("inbox", "[]"))
        } catch (e: Exception) {
            JSONArray()
        }
        val a = JSONArray()
        val start = if (src.length() >= 300) src.length() - 299 else 0
        for (i in start until src.length()) a.put(src.get(i))
        val o = JSONObject()
        o.put("id", id)
        o.put("name", name)
        o.put("text", text)
        o.put("ts", ts)
        a.put(o)
        prefs(ctx).edit().putString("inbox", a.toString()).apply()
    }

    @Synchronized
    fun drain(ctx: Context): JSONArray {
        val a = try {
            JSONArray(prefs(ctx).getString("inbox", "[]"))
        } catch (e: Exception) {
            JSONArray()
        }
        prefs(ctx).edit().remove("inbox").apply()
        return a
    }
}
