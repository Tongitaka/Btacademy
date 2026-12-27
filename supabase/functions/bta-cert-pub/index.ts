// bta-cert-pub : renvoie la cle PUBLIQUE (SPKI base64) qui verifie les certificats signes par bta-device-cert.
// Elle est derivee de BTA_CERT_KEY ; la cle privee n'est JAMAIS renvoyee. A deployer SANS verification JWT (la cle publique n'est pas secrete).
const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const H = { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "public, max-age=3600" };
const alg = { name: "ECDSA", namedCurve: "P-256" };

Deno.serve(async () => {
  try {
    const raw = (Deno.env.get("BTA_CERT_KEY") || "").trim();
    if (!raw) return new Response(JSON.stringify({ error: "config" }), { status: 500, headers: H });
    const priv = raw.startsWith("{")
      ? await crypto.subtle.importKey("jwk", JSON.parse(raw), alg, true, ["sign"])
      : await crypto.subtle.importKey("pkcs8", unb64(raw), alg, true, ["sign"]);
    const jwk = await crypto.subtle.exportKey("jwk", priv);
    const pub = await crypto.subtle.importKey("jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, ext: true }, alg, true, ["verify"]);
    const spki = b64(await crypto.subtle.exportKey("spki", pub));
    return new Response(JSON.stringify({ spki }), { headers: H });
  } catch (_e) {
    return new Response(JSON.stringify({ error: "erreur" }), { status: 500, headers: H });
  }
});
