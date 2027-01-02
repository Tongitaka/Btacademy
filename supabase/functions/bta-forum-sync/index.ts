// Edge Function "bta-forum-sync" : tetezana Forum akaiky (OC) <-> forum Supabase.
//  action "up"   : mandray publication voasonia avy amin'ny finday (fanamarinana feno), dia apetraka ao amin'ny forum Supabase ho an'ny tompony.
//  action "down" : mamerina ny vaovao avy ao amin'ny forum Supabase, voasonia amin'ny clé BTA mba ho azon'ny finday manamarina tsy misy Internet.
// Secret : BTA_CERT_KEY (efa misy). Deploy SANS "Verify JWT" : ny function mihitsy no manamarina ny mpampiasa.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

// ---- CORE START ----
const alg = { name: "ECDSA", namedCurve: "P-256" };
const b64 = (u: Uint8Array) => { let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s); };
const unb64 = (s: string) => {
  let t = s.trim().replace(/-/g, "+").replace(/_/g, "/");
  while (t.length % 4) t += "=";
  return Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
};
function fromDer(d: Uint8Array): Uint8Array {
  if (d[0] !== 0x30) throw new Error("der");
  let i = 2; if (d[1] & 0x80) i = 2 + (d[1] & 0x7f);
  const rd = () => {
    if (d[i] !== 2) throw new Error("der");
    const n = d[i + 1]; let v = d.slice(i + 2, i + 2 + n); i += 2 + n;
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    if (v.length > 32) throw new Error("der");
    const o = new Uint8Array(32); o.set(v, 32 - v.length); return o;
  };
  const r = rd(), s = rd(); const out = new Uint8Array(64); out.set(r, 0); out.set(s, 32); return out;
}
function toDer(sig: Uint8Array): Uint8Array {
  const int = (v: Uint8Array) => { let i = 0; while (i < v.length - 1 && v[i] === 0) i++; const t = [...v.slice(i)]; if (t[0] & 0x80) t.unshift(0); return [2, t.length, ...t]; };
  const body = [...int(sig.slice(0, 32)), ...int(sig.slice(32))];
  return new Uint8Array([0x30, body.length, ...body]);
}
async function verifyDer(pub: CryptoKey, data: Uint8Array, sigB64: string): Promise<boolean> {
  try { return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, fromDer(unb64(sigB64)), data); } catch { return false; }
}
const enc = new TextEncoder();
const MARK = /\n?\[img:[0-9a-f]{64}:\d+\]\s*$/;
const WIN = 30 * 86400 * 1000;

/** Mamarina publication voasonia. Miverina {ok:true, ...} na {ok:false, why}. */
async function checkPost(o: any, serverPub: CryptoKey, now: number) {
  try {
    const y = o.y, id = String(o.i ?? ""), sid = String(o.s ?? ""), ts = Number(o.ts);
    const th = String(o.th ?? ""), ti = String(o.ti ?? ""), text = String(o.b ?? "");
    if (y !== "th" && y !== "rp") return { ok: false, why: "type" };
    if (!id || id.length > 40 || !/^[A-Za-z0-9_-]+$/.test(id)) return { ok: false, why: "id" };
    if (!text || text.length > 1200 || th.length > 40 || ti.length > 80) return { ok: false, why: "taille" };
    if (y === "th" && !ti) return { ok: false, why: "titre" };
    if (y === "rp" && !th) return { ok: false, why: "fil" };
    if (!(ts > now - WIN && ts < now + 86400000)) return { ok: false, why: "date" };
    const cert = unb64(String(o.c)), cpay = JSON.parse(new TextDecoder().decode(cert));
    if (!(await verifyDer(serverPub, cert, String(o.cs)))) return { ok: false, why: "cert_sig" };
    if (cpay.v !== 1 || cpay.student_id !== sid || !(cpay.exp * 1000 > now)) return { ok: false, why: "cert" };
    const fp = b64(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(String(o.ek) + "\n" + String(o.sk)))));
    if (fp !== b64(unb64(String(cpay.key_fp)))) return { ok: false, why: "cles" };
    const dev = await crypto.subtle.importKey("spki", unb64(String(o.sk)), alg, false, ["verify"]);
    const data = enc.encode(id + "|" + y + "|" + sid + "|" + ts + "|" + th + "|" + ti + "|" + text);
    if (!(await verifyDer(dev, data, String(o.sg)))) return { ok: false, why: "sig" };
    return { ok: true, id, y, sid, ts, th, ti, text, deviceId: String(cpay.device_id) };
  } catch (_e) { return { ok: false, why: "illisible" }; }
}
/** Mamantatra ny soratra hapetraka ao amin'ny forum Supabase. */
function forumText(c: { y: string; ti: string; text: string }): string {
  const had = MARK.test(c.text);
  const body = c.text.replace(MARK, "").trim();
  const tail = had ? "\n📷 (sary ao amin'ny Forum akaiky)" : "";
  return c.y === "th" ? "📡 " + c.ti + "\n\n" + body + tail : body + tail;
}
/** Sonia ny zavatra alefa any amin'ny finday (fanamarinana amin'ny BTA_CERT_PUB). */
async function signItem(priv: CryptoKey, item: Record<string, unknown>) {
  const m = JSON.stringify({ ...item, iss: "bta" });
  const sg = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, priv, enc.encode(m)));
  return { m, sg: b64(toDer(sg)) };
}
// ---- CORE END ----

const H = { "content-type": "application/json", "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info", "access-control-allow-methods": "POST, OPTIONS" };
const reply = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: H });
const title = (t: string) => (t.split("\n").find((l) => l.trim()) || "").trim().slice(0, 80) || "…";
const ATT = "\n📎 (sary/rakitra ao amin'ny forum BTA)";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: H });
  if (req.method !== "POST") return reply({ error: "methode" }, 405);
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: au } = await db.auth.getUser((req.headers.get("Authorization") ?? "").replace("Bearer ", ""));
    if (!au?.user) return reply({ error: "non_connecte" }, 401);
    const { data: me } = await db.from("profiles").select("status, role").eq("id", au.user.id).maybeSingle();
    if (!me || (me.status !== "approved" && me.role !== "admin")) return reply({ error: "compte_non_approuve" }, 403);

    const rawKey = (Deno.env.get("BTA_CERT_KEY") || "").trim();
    const priv = rawKey.startsWith("{")
      ? await crypto.subtle.importKey("jwk", JSON.parse(rawKey), alg, true, ["sign"])
      : await crypto.subtle.importKey("pkcs8", unb64(rawKey), alg, true, ["sign"]);
    const jwk = await crypto.subtle.exportKey("jwk", priv);
    const pub = await crypto.subtle.importKey("jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, ext: true }, alg, true, ["verify"]);
    const body = await req.json();

    if (body.action === "up") {
      const list: any[] = Array.isArray(body.posts) ? body.posts.slice(0, 20) : [];
      const now = Date.now(), res: Record<string, string> = {};
      // ny lohahevitra aloha, dia ny valiny
      const checked = [];
      for (const raw of list) { const o = typeof raw === "string" ? JSON.parse(raw) : raw; checked.push({ o, c: await checkPost(o, pub, now) }); }
      checked.sort((a, b) => (a.c.ok && b.c.ok ? (a.c.y === "th" ? 0 : 1) - (b.c.y === "th" ? 0 : 1) || a.c.ts - b.c.ts : 0));
      const okDev = new Map<string, boolean>(), okProf = new Map<string, boolean>();
      for (const { o, c } of checked) {
        const id = String(o?.i ?? "?");
        if (!c.ok) { res[id] = "bad:" + c.why; continue; }
        const dk = c.sid + "/" + c.deviceId;
        if (!okDev.has(dk)) {
          const { data: d } = await db.from("bta_devices").select("id").eq("student_id", c.sid).eq("device_id", c.deviceId).eq("status", "authorized").maybeSingle();
          okDev.set(dk, !!d);
        }
        if (!okProf.has(c.sid)) {
          const { data: p } = await db.from("profiles").select("status, role").eq("id", c.sid).maybeSingle();
          okProf.set(c.sid, !!p && (p.status === "approved" || p.role === "admin"));
        }
        if (!okDev.get(dk) || !okProf.get(c.sid)) { res[c.id] = "bad:appareil"; continue; }
        const at = new Date(c.ts).toISOString();
        if (c.y === "th") {
          const { error } = await db.from("forum_posts").insert({ uid: c.sid, txt: forumText(c), oc_id: c.id, oc_ti: c.ti, created_at: at });
          res[c.id] = !error ? "ok" : (error.code === "23505" ? "dup" : "bad:db");
        } else {
          const m = /^sv(\d+)$/.exec(c.th);
          let pid: number | null = null;
          if (m) pid = Number(m[1]);
          else { const { data: h } = await db.from("forum_posts").select("id").eq("oc_id", c.th).maybeSingle(); pid = h ? h.id : null; }
          if (pid == null) { res[c.id] = "orphan"; continue; }
          const { error } = await db.from("forum_replies").insert({ post_id: pid, uid: c.sid, txt: forumText(c), oc_id: c.id, created_at: at });
          res[c.id] = !error ? "ok" : (error.code === "23505" ? "dup" : (error.code === "23503" ? "orphan" : "bad:db"));
        }
      }
      return reply({ res });
    }

    if (body.action === "down") {
      const sp = Math.max(0, Number(body.sp) || 0), sr = Math.max(0, Number(body.sr) || 0);
      const since = new Date(Date.now() - WIN).toISOString();
      const { data: ps } = await db.from("forum_posts").select("id, uid, n, txt, img, aud, vid, fil, created_at")
        .is("oc_id", null).gt("id", sp).gte("created_at", since).order("id", { ascending: true }).limit(60);
      const { data: rs } = await db.from("forum_replies").select("id, uid, n, txt, img, aud, vid, fil, created_at, post_id, forum_posts(oc_id)")
        .is("oc_id", null).gt("id", sr).gte("created_at", since).order("id", { ascending: true }).limit(150);
      const items = [];
      let np = sp, nr = sr;
      for (const p of ps ?? []) {
        np = Math.max(np, p.id);
        const txt = String(p.txt ?? "").trim(); if (!txt && !p.img) continue;
        const att = p.img || p.aud || p.vid || p.fil;
        const b = ((txt || "📷").slice(0, 1150)) + (att ? ATT : "");
        items.push(await signItem(priv, { i: "sv" + p.id, y: "th", th: "sv" + p.id, ti: title(txt || "📷"), s: p.uid, n: String(p.n ?? "").slice(0, 40), ts: Date.parse(p.created_at), b }));
      }
      for (const r of rs ?? []) {
        nr = Math.max(nr, r.id);
        const txt = String(r.txt ?? "").trim(); if (!txt && !r.img) continue;
        const att = r.img || r.aud || r.vid || r.fil;
        const fp: any = (r as any).forum_posts;
        const th = fp && fp.oc_id ? String(fp.oc_id) : "sv" + r.post_id;
        const b = ((txt || "📷").slice(0, 1150)) + (att ? ATT : "");
        items.push(await signItem(priv, { i: "sr" + r.id, y: "rp", th, ti: "", s: r.uid, n: String(r.n ?? "").slice(0, 40), ts: Date.parse(r.created_at), b }));
      }
      return reply({ items, sp: np, sr: nr });
    }
    return reply({ error: "action" }, 400);
  } catch (e) {
    console.error(e);
    return reply({ error: "erreur_serveur" }, 500);
  }
});
