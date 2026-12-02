// Cloudflare Worker + R2 : stockage des fichiers lourds (images, audio, PDF, vidéo)
// Seuls les comptes validés (Supabase) peuvent envoyer. Lecture publique via /f/<clé> (clés non devinables).
// v27 : images, audio (vocal + fichiers), vidéo, documents
const T = {
  "image/jpeg":[5,"jpg"],"image/png":[5,"png"],"image/webp":[5,"webp"],"image/gif":[5,"gif"],
  "audio/webm":[10,"webm"],"audio/mpeg":[10,"mp3"],"audio/mp4":[10,"m4a"],"audio/x-m4a":[10,"m4a"],"audio/aac":[10,"aac"],"audio/ogg":[10,"ogg"],"audio/wav":[10,"wav"],"audio/x-wav":[10,"wav"],"audio/3gpp":[10,"3gp"],
  "video/mp4":[100,"mp4"],"video/webm":[100,"webm"],"video/quicktime":[100,"mov"],"video/3gpp":[100,"3gp"],
  "application/pdf":[20,"pdf"],"application/msword":[20,"doc"],"application/vnd.openxmlformats-officedocument.wordprocessingml.document":[20,"docx"],
  "application/vnd.ms-excel":[20,"xls"],"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":[20,"xlsx"],
  "application/vnd.ms-powerpoint":[20,"ppt"],"application/vnd.openxmlformats-officedocument.presentationml.presentation":[20,"pptx"],
  "text/plain":[20,"txt"],"text/csv":[20,"csv"],"application/zip":[20,"zip"]
};
const LIMITS = Object.fromEntries(Object.entries(T).map(([k,v])=>[k,v[0]]));
const EXT = Object.fromEntries(Object.entries(T).map(([k,v])=>[k,v[1]]));

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const BK = env.MEDIA_BUCKET || env.BUCKET; // accepte le binding R2 nommé MEDIA_BUCKET ou BUCKET
    const cors = { "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS" };
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });

    // Lecture publique
    if (req.method === "GET" && url.pathname.startsWith("/f/")) {
      const o = await BK.get(decodeURIComponent(url.pathname.slice(3)));
      if (!o) return json({ error: "not_found" }, 404);
      const h = new Headers(cors); o.writeHttpMetadata(h);
      h.set("Cache-Control", "public, max-age=31536000, immutable"); h.set("X-Content-Type-Options", "nosniff"); h.set("ETag", o.httpEtag);
      return new Response(o.body, { headers: h });
    }

    // Authentification Supabase + compte validé
    const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (!tok) return json({ error: "unauthorized" }, 401);
    const H = { apikey: env.SUPABASE_KEY, Authorization: "Bearer " + tok };
    const ur = await fetch(env.SUPABASE_URL + "/auth/v1/user", { headers: H });
    if (!ur.ok) return json({ error: "unauthorized" }, 401);
    const u = await ur.json();
    const pr = await fetch(env.SUPABASE_URL + "/rest/v1/profiles?id=eq." + u.id + "&select=role,status", { headers: H });
    const p = (await pr.json())[0];
    if (!p || (p.role !== "admin" && p.status !== "approved")) return json({ error: "forbidden" }, 403);

    if (req.method === "POST" && url.pathname === "/upload") {
      const type = (req.headers.get("content-type") || "").split(";")[0].trim();
      const max = LIMITS[type];
      if (!max) return json({ error: "type_not_allowed" }, 415);
      const size = +(req.headers.get("content-length") || 0);
      if (!size || size > max * 1024 * 1024) return json({ error: "too_large", max_mb: max }, 413);
      const key = u.id + "/" + crypto.randomUUID() + "." + EXT[type];
      await BK.put(key, req.body, { httpMetadata: { contentType: type } });
      return json({ url: url.origin + "/f/" + key, key });
    }

    if (req.method === "DELETE" && url.pathname.startsWith("/f/")) {
      const key = decodeURIComponent(url.pathname.slice(3));
      if (p.role !== "admin" && !key.startsWith(u.id + "/")) return json({ error: "forbidden" }, 403);
      await BK.delete(key);
      return json({ ok: true });
    }
    return json({ error: "not_found" }, 404);
  }
};
