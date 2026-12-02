// Edge Function « push-notify » : envoie une notification PUSH au téléphone du destinataire
// à chaque nouvelle ligne de la table notifs (via Database Webhook).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";
import { SignJWT, importPKCS8 } from "npm:jose@5";

const txt = (n: any) => {
  const by = n.by_name || "Admin", sn = n.snippet || "";
  switch (n.kind) {
    case "admin": return `📢 ${by} : ${sn}`;
    case "mention": return `@ ${by} nanonona anao : ${sn}`;
    case "reply": return `💬 ${by} namaly ny lahatsoratrao : ${sn}`;
    case "thread": return `💬 ${by} koa nanao commentaire : ${sn}`;
    case "dm": return `✉️ ${by} : ${sn}`;
    case "reg": return `🆕 Mpianatra vaovao : ${by}${sn ? " · " + sn : ""}`;
    case "ok": return "✅ Nekena ny kaontinao. Afaka mianatra ianao izao !";
    case "no": return `⚠ Tsy nekena ny kaontinao${sn ? " : " + sn : ""}`;
    case "ann": return `📣 Fanambarana vaovao : ${sn}`;
    case "req": return `🔔 Fangatahana fanamarinana : ${by}${sn ? " · " + sn : ""}`;
    case "cert_req": return `🎓 Demande certificat (${by}) : ${sn}`;
    case "cert_ready": return `📜 Vonona ny certificat-nao : ${sn}`;
    default: return sn;
  }
};

// ---- FCM (APK Android) : HTTP v1, compte de service Firebase dans le secret FCM_SERVICE_ACCOUNT ----
let fcmTok: { t: string; exp: number } | null = null;
async function fcmAccess(sa: any): Promise<string> {
  if (fcmTok && fcmTok.exp > Date.now() + 60000) return fcmTok.t;
  const key = await importPKCS8(sa.private_key, "RS256");
  const jwt = await new SignJWT({ scope: "https://www.googleapis.com/auth/firebase.messaging" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" }).setIssuer(sa.client_email).setSubject(sa.client_email)
    .setAudience("https://oauth2.googleapis.com/token").setIssuedAt().setExpirationTime("55m").sign(key);
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }) });
  const j = await r.json();
  if (!j.access_token) throw new Error("fcm oauth: " + JSON.stringify(j));
  fcmTok = { t: j.access_token, exp: Date.now() + 3300000 };
  return j.access_token;
}
async function fcmSend(sa: any, token: string, title: string, body: string, nid: any): Promise<"ok" | "dead" | "err"> {
  const at = await fcmAccess(sa);
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
    method: "POST", headers: { Authorization: "Bearer " + at, "Content-Type": "application/json" },
    body: JSON.stringify({ message: { token, notification: { title, body }, data: { nid: String(nid) },
      android: { priority: "HIGH", ttl: "86400s", notification: { channel_id: "bta", sound: "default", default_sound: true, default_vibrate_timings: true, notification_priority: "PRIORITY_MAX", visibility: "PUBLIC" } } } }) });
  if (r.ok) return "ok";
  const t = await r.text();
  console.log("fcm error", r.status, t);
  return (r.status === 404 || t.includes("UNREGISTERED")) ? "dead" : "err";
}

Deno.serve(async (req) => {
  if (req.headers.get("x-push-secret") !== Deno.env.get("PUSH_SECRET")) return new Response("forbidden", { status: 403 });
  const body = await req.json();
  const n = body.record;
  if (!n || n.read) return new Response("skip");
  // mise à jour d'une notif MP déjà envoyée : on ne pousse que si le texte a changé
  if (body.type === "UPDATE" && body.old_record && body.old_record.snippet === n.snippet) return new Response("skip");

  const hasVapid = !!Deno.env.get("VAPID_PRIVATE");
  if (hasVapid) webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT")!, Deno.env.get("VAPID_PUBLIC")!, Deno.env.get("VAPID_PRIVATE")!);
  const saRaw = Deno.env.get("FCM_SERVICE_ACCOUNT");
  const sa = saRaw ? JSON.parse(saRaw) : null;
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: subs } = await sb.from("push_subs").select("id,sub").eq("uid", n.uid);
  const title = "Brieville Tech Academy", text = txt(n);
  const payload = JSON.stringify({ title, body: text, nid: n.id });
  let sent = 0;
  await Promise.all((subs || []).map(async (s: any) => {
    try {
      if (s.sub && s.sub.fcm) {
        if (!sa) return;
        const r = await fcmSend(sa, s.sub.fcm, title, text, n.id);
        if (r === "ok") sent++; else if (r === "dead") await sb.from("push_subs").delete().eq("id", s.id);
      } else if (hasVapid) {
        await webpush.sendNotification(s.sub, payload, { TTL: 86400, urgency: "high" }); sent++;
      }
    } catch (e: any) { console.log("push error", e && (e.statusCode || e.message)); if (e.statusCode === 404 || e.statusCode === 410) await sb.from("push_subs").delete().eq("id", s.id); }
  }));
  return new Response(JSON.stringify({ sent }), { headers: { "Content-Type": "application/json" } });
});
