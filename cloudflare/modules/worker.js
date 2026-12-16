import ADMIN from "./admin.html";
// Worker "bta-modules" : téléchargement reprenable des modules (R2 privé, binding MODULES)
// Variables : SUPABASE_URL, SUPABASE_KEY (clé publishable)
export default {
  async fetch(req, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "authorization,content-type,range",
      "Access-Control-Allow-Methods": "GET,PUT,OPTIONS",
      "Access-Control-Expose-Headers": "content-length,content-range,accept-ranges,etag",
    };
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });

    if (req.method === "GET" && new URL(req.url).pathname === "/admin") return new Response(ADMIN, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    const m = new URL(req.url).pathname.match(/^\/m\/([a-z0-9_-]{2,40})\/([1-9]\d{0,5})\/([A-Za-z0-9_-][A-Za-z0-9._-]{0,120})$/);
    if (!m) return json({ error: "not_found" }, 404);
    const [, mod, ver, file] = m;
    const key = `${mod}/${ver}/${file}`;

    const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (!tok) return json({ error: "unauthorized" }, 401);
    const H = { apikey: env.SUPABASE_KEY, Authorization: "Bearer " + tok };
    const ur = await fetch(env.SUPABASE_URL + "/auth/v1/user", { headers: H });
    if (!ur.ok) return json({ error: "unauthorized" }, 401);
    const u = await ur.json();
    const pr = await fetch(`${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${u.id}&select=role,status`, { headers: H });
    const p = pr.ok ? (await pr.json())[0] : null;
    if (!p || (p.role !== "admin" && p.status !== "approved")) return json({ error: "forbidden" }, 403);

    if (req.method === "PUT") {
      if (p.role !== "admin") return json({ error: "forbidden" }, 403);
      await env.MODULES.put(key, req.body);
      return json({ ok: true, key });
    }
    if (req.method !== "GET") return json({ error: "methode" }, 405);

    // le fichier doit figurer dans une version publiée
    const vr = await fetch(`${env.SUPABASE_URL}/rest/v1/bta_module_versions?module_id=eq.${mod}&version=eq.${ver}&published=is.true&select=files`, { headers: H });
    const v = vr.ok ? (await vr.json())[0] : null;
    if (!v || !v.files.some((f) => f.path === file)) return json({ error: "not_found" }, 404);

    const head = await env.MODULES.head(key);
    if (!head) return json({ error: "not_found" }, 404);
    const size = head.size;
    const h = new Headers(cors);
    h.set("Content-Type", "application/octet-stream");
    h.set("Accept-Ranges", "bytes");
    h.set("ETag", head.httpEtag);
    h.set("Cache-Control", "private, no-store");

    let start = 0, end = size - 1, status = 200;
    const r = (req.headers.get("range") || "").match(/^bytes=(\d+)-(\d*)$/);
    if (r) {
      start = Number(r[1]);
      if (r[2]) end = Math.min(Number(r[2]), size - 1);
      if (start >= size || start > end) {
        h.set("Content-Range", `bytes */${size}`);
        return new Response(null, { status: 416, headers: h });
      }
      status = 206;
      h.set("Content-Range", `bytes ${start}-${end}/${size}`);
    }
    const obj = await env.MODULES.get(key, status === 206 ? { range: { offset: start, length: end - start + 1 } } : undefined);
    h.set("Content-Length", String(end - start + 1));
    return new Response(obj.body, { status, headers: h });
  },
};
