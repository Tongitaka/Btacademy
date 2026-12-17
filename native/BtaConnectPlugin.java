package mg.brieville.academy;

import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "BtaConnect")
public class BtaConnectPlugin extends Plugin {
    @PluginMethod
    public void getIdentity(PluginCall call) {
        Intent i = new Intent().setClassName("mg.offlineconnect.app", "mg.offlineconnect.app.IdentityActivity");
        try {
            startActivityForResult(call, i, "identity");
        } catch (Exception e) {
            call.reject("oc_absent");
        }
    }

    @ActivityCallback
    private void identity(PluginCall call, ActivityResult r) {
        if (call == null) return;
        Intent d = r.getData();
        if (r.getResultCode() != Activity.RESULT_OK || d == null) { call.reject("oc_refus"); return; }
        JSObject o = new JSObject();
        o.put("nodeId", d.getStringExtra("nodeId"));
        o.put("encKey", d.getStringExtra("encKey"));
        o.put("sigKey", d.getStringExtra("sigKey"));
        call.resolve(o);
    }
}
