/* carte.js — Carte d'étudiant / Karatra mpianatra (Brieville Tech Academy)
   Photo de profil + Nom, Prénom, Date de naissance, Fonenana (adresse) ; ces infos sont aussi dans un QR code.
   Le QR code est imprimable seul. Dépend de qr.js (BTAQR). Hors-ligne. */
(function () {
  var CW = 1011, CH = 638, NAVY = "#0b2a4d", GOLD = "#dba629";

  function lang() { try { return typeof L !== "undefined" && L == "mg" ? "mg" : "fr" } catch (e) { return "fr" } }
  function T(m, f) { return lang() == "mg" ? m : f }
  function usr() { try { return typeof U !== "undefined" ? U : null } catch (e) { return null } }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] }) }
  function lk(u) { return "bta_card_" + (u && u.id) }
  function loc(u) { try { return JSON.parse(localStorage.getItem(lk(u)) || "{}") } catch (e) { return {} } }
  function fmtD(v) { v = String(v || "").trim(); if (!v) return ""; var m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[3] + "/" + m[2] + "/" + m[1] : v }

  /* Données de la carte, tirées du profil de l'élève */
  function data() {
    var u = usr(); if (!u) return null;
    var o = loc(u), p = String(u.n || "").trim().split(/\s+/);
    var pre = String(u.pre || o.pre || "").trim(), nom = String(u.nom || o.nom || "").trim();
    if (!pre && !nom) { pre = p[0] || ""; nom = p.slice(1).join(" ") }
    return {
      nom: nom, pre: pre,
      dob: fmtD(u.dob || o.dob),
      ville: String(u.ville || o.ville || "").trim(),
      photo: u.photo || "",
      id: "BTA-" + String(u.id || "").replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase()
    };
  }

  /* Texte placé dans le QR code (le lien de la photo y est ajouté si elle est hébergée en ligne) */
  function payload(d) {
    var s = ["BRIEVILLE TECH ACADEMY", "Nom: " + d.nom, "Prénom: " + d.pre, "Naiss: " + d.dob, "Fonenana: " + d.ville, "ID: " + d.id];
    if (/^https?:\/\//i.test(d.photo) && d.photo.length < 200) s.push("Sary: " + d.photo);
    return s.join("\n");
  }

  function loadImg(src) {
    return new Promise(function (ok) {
      if (!src) return ok(null);
      var i = new Image();
      if (/^https?:/i.test(src)) i.crossOrigin = "anonymous";
      i.onload = function () { ok(i) }; i.onerror = function () { ok(null) };
      i.src = src;
    });
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath() }
  function cover(c, img, x, y, w, h, r) {
    c.save(); rr(c, x, y, w, h, r); c.clip();
    var k = Math.max(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k;
    c.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); c.restore();
  }
  var FF = "Montserrat,Arial,Helvetica,sans-serif";
  /* réduit la police puis tronque pour que le texte tienne dans maxW */
  function fitText(c, t, maxW, size, min, weight) {
    var s = size;
    for (; s > min; s -= 2) { c.font = weight + " " + s + "px " + FF; if (c.measureText(t).width <= maxW) return t }
    c.font = weight + " " + min + "px " + FF;
    while (t.length > 1 && c.measureText(t + "…").width > maxW) t = t.slice(0, -1);
    return t + "…";
  }

  /* Dessine la carte (format CR80 85,6 × 54 mm à 300 dpi) */
  async function drawCard() {
    var d = data(); if (!d) return null;
    try { await document.fonts.load("600 24px Montserrat") } catch (e) { }
    var cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
    var c = cv.getContext("2d");
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, CW, CH);

    /* bandeau en-tête */
    c.fillStyle = NAVY; c.fillRect(0, 0, CW, 124);
    c.fillStyle = GOLD; c.fillRect(0, 124, CW, 7);
    var lg = await loadImg(typeof LOGO !== "undefined" ? LOGO : "logo.jpg");
    if (lg) cover(c, lg, 28, 20, 84, 84, 18);
    c.fillStyle = "#ffffff"; c.textBaseline = "alphabetic";
    c.font = "700 33px " + FF; c.fillText("BRIEVILLE TECH ACADEMY", 132, 62);
    c.fillStyle = GOLD; c.font = "600 20px " + FF;
    c.fillText("CARTE D'ÉTUDIANT  ·  KARATRA MPIANATRA", 132, 98);

    /* photo */
    var px = 36, py = 160, pw = 236, ph = 300;
    c.fillStyle = "#e5e7eb"; rr(c, px, py, pw, ph, 20); c.fill();
    var im = await loadImg(d.photo);
    if (im) cover(c, im, px, py, pw, ph, 20);
    else {
      c.fillStyle = "#fbe58a"; rr(c, px, py, pw, ph, 20); c.fill();
      c.fillStyle = NAVY; c.font = "700 110px " + FF; c.textAlign = "center";
      c.fillText(((d.pre || d.nom || "?")[0] || "?").toUpperCase(), px + pw / 2, py + ph / 2 + 38); c.textAlign = "left";
    }
    c.lineWidth = 6; c.strokeStyle = GOLD; rr(c, px, py, pw, ph, 20); c.stroke();
    c.fillStyle = NAVY; c.font = "700 24px " + FF; c.textAlign = "center";
    c.fillText(d.id, px + pw / 2, py + ph + 44); c.textAlign = "left";

    /* champs texte */
    var tx = 306, tw = 392, y0 = 176, dy = 92;
    var rows = [
      ["NOM / ANARANA", d.nom],
      ["PRÉNOM / FANAMPIN'ANARANA", d.pre],
      ["NÉ(E) LE / DATY NAHATERAHANA", d.dob],
      ["ADRESSE / FONENANA", d.ville]
    ];
    rows.forEach(function (r, i) {
      var y = y0 + i * dy;
      c.fillStyle = "#6b7280"; c.font = "600 15px " + FF; c.fillText(r[0], tx, y);
      c.fillStyle = NAVY;
      var v = fitText(c, r[1] || "—", tw, 34, 20, "700");
      c.fillText(v, tx, y + 40);
      c.fillStyle = "#e5e7eb"; c.fillRect(tx, y + 54, tw, 2);
    });

    /* QR code */
    var qs = 286, qx = CW - qs - 22, qy = 150;
    BTAQR.draw(c, qx, qy, qs, payload(d), "M", "#000000", "#ffffff", 1);
    c.fillStyle = "#6b7280"; c.font = "600 15px " + FF; c.textAlign = "center";
    c.fillText(T("JEREO AMIN'NY TELEFAONA", "SCANNEZ AVEC LE TÉLÉPHONE"), qx + qs / 2, qy + qs + 26); c.textAlign = "left";

    /* pied */
    c.fillStyle = NAVY; c.fillRect(0, CH - 22, CW, 22);
    c.fillStyle = GOLD; c.fillRect(0, CH - 26, CW, 4);
    return cv;
  }

  /* QR seul, prêt à imprimer (avec nom + ID dessous) */
  function drawQR() {
    var d = data(); if (!d) return null;
    var S = 900, cv = document.createElement("canvas"); cv.width = S; cv.height = S + 90;
    var c = cv.getContext("2d");
    c.fillStyle = "#fff"; c.fillRect(0, 0, cv.width, cv.height);
    BTAQR.draw(c, 0, 0, S, payload(d), "M", "#000", "#fff", 4);
    c.fillStyle = "#000"; c.textAlign = "center";
    c.font = "700 38px " + FF; c.fillText(((d.pre + " " + d.nom).trim() || "—").slice(0, 38), S / 2, S + 40);
    c.font = "600 26px " + FF; c.fillText(d.id + " · Brieville Tech Academy", S / 2, S + 76);
    return cv;
  }

  /* ---------- interface ---------- */
  function css() {
    if (document.getElementById("bta_card_css")) return;
    var s = document.createElement("style"); s.id = "bta_card_css";
    s.textContent =
      "#bta_card_ov{position:fixed;inset:0;z-index:60;background:var(--bg,#e9eaee);color:var(--tx,#111827);overflow:auto;-webkit-overflow-scrolling:touch;padding:calc(env(safe-area-inset-top,0px) + 12px) 14px calc(env(safe-area-inset-bottom,0px) + 24px)}" +
      "#bta_card_ov .cd-w{max-width:460px;margin:0 auto}" +
      "#bta_card_ov .cd-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}" +
      "#bta_card_ov .cd-h b{font-size:20px}" +
      "#bta_card_ov .cd-x{border:0;background:var(--card,#f7f7f9);color:inherit;width:40px;height:40px;border-radius:50%;font-size:18px;cursor:pointer}" +
      "#bta_card_ov canvas{width:100%;height:auto;display:block;border-radius:14px;box-shadow:0 6px 22px rgba(0,0,0,.18);background:#fff}" +
      "#bta_card_ov .cd-b{display:block;width:100%;border:0;border-radius:99px;padding:14px 18px;margin-top:10px;font:600 15px inherit;font-family:inherit;cursor:pointer;text-align:center;background:var(--y,#fbe58a);color:#111}" +
      "#bta_card_ov .cd-b.n{background:var(--navy,#0b2a4d);color:#fff}" +
      "#bta_card_ov .cd-b.g{background:var(--card,#f7f7f9);color:inherit}" +
      "#bta_card_ov .cd-f{background:var(--card,#f7f7f9);border-radius:20px;padding:14px;margin-top:14px}" +
      "#bta_card_ov .cd-f label{display:block;font-size:12px;color:var(--mut,#6b7280);margin:8px 0 4px}" +
      "#bta_card_ov .cd-f input[type=text]{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;font:inherit}" +
      "#bta_card_ov .cd-s{font-size:12px;color:var(--mut,#6b7280);margin:12px 4px 0;line-height:1.45}" +
      "#bta_card_pr{display:none}" +
      "@media print{@page{margin:12mm}html,body.bta-pcard{background:#fff!important}body.bta-pcard>*:not(#bta_card_pr){display:none!important}body.bta-pcard #bta_card_pr{display:block!important;font-family:Arial,sans-serif;color:#000;background:#fff}" +
      "#bta_card_pr .p1{margin:0 0 10mm}#bta_card_pr img.c{width:85.6mm;height:54mm;border:.3mm solid #999;border-radius:0!important;display:block}" +
      "#bta_card_pr img.q{width:55mm;height:auto;display:block}#bta_card_pr p{font-size:9pt;margin:2mm 0 0;color:#333}}";
    document.head.appendChild(s);
  }

  function missingHTML(d) {
    var h = "";
    if (!d.dob) h += '<label for="cd_dob">' + T("Daty nahaterahana (JJ/MM/AAAA)", "Date de naissance (JJ/MM/AAAA)") + '</label><input type="text" id="cd_dob" inputmode="numeric" placeholder="JJ/MM/AAAA" oninput="window.dobFmt&&dobFmt(this)">';
    if (!d.ville) h += '<label for="cd_ville">' + T("Fonenana / Tanàna", "Adresse / Ville") + '</label><input type="text" id="cd_ville" autocomplete="street-address">';
    if (!h) return "";
    return '<div class="cd-f"><b style="font-size:14px">' + T("Fenoy ny angona tsy ampy", "Complétez les informations manquantes") + '</b>' + h +
      '<button class="cd-b n" onclick="BTA_CARD.saveMissing()">' + T("Tahirizina", "Enregistrer") + '</button></div>';
  }

  async function refresh() {
    var ov = document.getElementById("bta_card_ov"); if (!ov) return;
    var d = data(); if (!d) return;
    var cv = await drawCard(), t = document.getElementById("cd_cv");
    if (t && cv) { t.width = cv.width; t.height = cv.height; t.getContext("2d").drawImage(cv, 0, 0) }
    var m = document.getElementById("cd_miss"); if (m) m.innerHTML = missingHTML(d);
    var pm = document.getElementById("cd_ph"); if (pm) pm.textContent = d.photo ? T("📷 Hanova ny sary profil", "📷 Changer la photo de profil") : T("📷 Hanampy sary profil", "📷 Ajouter une photo de profil");
  }

  function open() {
    var d = data(); if (!d) return;
    sync(usr(), loc(usr()), true);
    css(); document.body.classList.remove("bta-pcard");
    var old = document.getElementById("bta_card_ov"); if (old) old.remove();
    var ov = document.createElement("div"); ov.id = "bta_card_ov";
    ov.innerHTML =
      '<div class="cd-w"><div class="cd-h"><b>🪪 ' + T("Karatra mpianatra", "Carte d'étudiant") + '</b><button class="cd-x" onclick="BTA_CARD.close()" aria-label="close">✕</button></div>' +
      '<canvas id="cd_cv" width="' + CW + '" height="' + CH + '"></canvas>' +
      '<button class="cd-b g" id="cd_ph" onclick="document.getElementById(\'cd_file\').click()"></button>' +
      '<input type="file" id="cd_file" accept="image/*" hidden onchange="BTA_CARD.photo(this)">' +
      '<div id="cd_miss"></div>' +
      '<button class="cd-b n" onclick="BTA_CARD.print()">🖨️ ' + T("Alefa pirinty ny karatra + QR", "Imprimer la carte + le QR code") + '</button>' +
      '<button class="cd-b" onclick="BTA_CARD.save(\'card\')">⬇️ ' + T("Tahirizo ny karatra (PNG)", "Enregistrer la carte (PNG)") + '</button>' +
      '<button class="cd-b" onclick="BTA_CARD.save(\'qr\')">⬇️ ' + T("Tahirizo ny QR code irery (PNG)", "Enregistrer le QR code seul (PNG)") + '</button>' +
      '<p class="cd-s">' + T("Ao anaty QR code : anarana, fanampin'anarana, daty nahaterahana, fonenana, ID", "Dans le QR code : nom, prénom, date de naissance, adresse, ID") +
      (/^https?:/i.test(d.photo) ? T(" ary rohin'ny sary.", " et lien de la photo.") : ".") + '</p></div>';
    document.body.appendChild(ov);
    refresh();
  }
  function close() {
    var ov = document.getElementById("bta_card_ov"); if (ov) ov.remove();
    document.body.classList.remove("bta-pcard");
  }

  async function photo(el) {
    try { if (typeof setPh === "function") await setPh(el) } catch (e) { }
    refresh(); setTimeout(refresh, 700); setTimeout(refresh, 2200);
  }

  function saveMissing() {
    var u = usr(); if (!u) return;
    var o = loc(u), a = document.getElementById("cd_dob"), b = document.getElementById("cd_ville");
    if (a && a.value.trim()) {
      var iso = typeof dobIso === "function" ? dobIso(a.value) : a.value.trim();
      if (iso === null) { alert(T("Daty tsy mety (JJ/MM/AAAA).", "Date de naissance invalide (JJ/MM/AAAA).")); return }
      o.dob = iso;
    }
    if (b && b.value.trim()) o.ville = b.value.trim();
    try { localStorage.setItem(lk(u), JSON.stringify(o)) } catch (e) { }
    sync(u, o, false);
    refresh();
  }

  /* Enregistre la date de naissance et la ville/adresse dans Supabase (profiles.dob, profiles.ville).
     Si l'envoi échoue, la copie locale reste utilisée ; un nouvel essai a lieu à la prochaine ouverture de la carte. */
  function sync(u, o, quiet) {
    if (!u || !u.id || !window.BTA_API) return;
    var b = {};
    if (o.dob && !u.dob) b.dob = o.dob;
    if (o.ville && !u.ville) b.ville = o.ville;
    if (!Object.keys(b).length) return;
    window.BTA_API("/rest/v1/profiles?id=eq." + encodeURIComponent(u.id), { method: "PATCH", body: JSON.stringify(b) })
      .then(function () { Object.assign(u, b) })
      .catch(function () {
        if (!quiet) alert(T("Voatahiry ao amin'ity finday ity fa tsy mbola tao amin'ny serivisy. Averina rehefa misy aterineto.", "Enregistré sur cet appareil mais pas encore sur le serveur. Il sera renvoyé à la prochaine ouverture de la carte."));
      });
  }

  function mobile() { return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) }
  /* ---- APK (Capacitor) : le WebView Android ne sait ni télécharger un blob ni imprimer (window.print) ;
     on écrit donc le fichier dans le cache de l'app puis on ouvre la feuille de partage Android (Enregistrer, Drive, WhatsApp, Imprimer…) ---- */
  function isNative() { try { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) } catch (e) { return false } }
  function plug() { try { var P = window.Capacitor && Capacitor.Plugins; return P && P.Filesystem && P.Share ? P : null } catch (e) { return null } }
  async function shareNative(b64, name) {
    var P = plug(); if (!P) return false;
    try {
      var w = await P.Filesystem.writeFile({ path: name, data: b64, directory: "CACHE" });
      await P.Share.share({ title: name, dialogTitle: name, files: [w.uri] });
    } catch (e) { var m = String((e && e.message) || e); if (!/cancel|annul/i.test(m)) alert(T("Tsy lasa : ", "Échec : ") + m) }
    return true;
  }
  function showImage(cv) {
    var o = document.createElement("div");
    o.style.cssText = "position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;gap:12px";
    o.innerHTML = '<img alt="" src="' + cv.toDataURL("image/png") + '" style="max-width:100%;max-height:68vh;border-radius:12px;background:#fff"><p style="color:#fff;text-align:center;font:14px system-ui;margin:0">' +
      T("Tsy mbola azo atao eto amin'ity version ity ny fitahirizana/fanontana mivantana : alaivo sary ny efijery, ary havaozy ny application.", "Enregistrement/impression directs indisponibles dans cette version : faites une capture d'écran et mettez l'application à jour.") +
      '</p><button style="border:0;border-radius:99px;padding:12px 26px;font:600 15px system-ui;background:#dba629;color:#111" onclick="this.parentNode.remove()">OK</button>';
    document.body.appendChild(o);
  }
  function b64bytes(u) { var b = atob(u), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a }
  function bytesB64(a) { var s = ""; for (var i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s) }
  /* PDF A4 : carte à la taille réelle (85,6 x 54 mm) avec un trait de coupe + QR code (70 mm) */
  function makePdf(cardCv, qrCv) {
    var J1 = b64bytes(cardCv.toDataURL("image/jpeg", 0.95).split(",")[1]), J2 = b64bytes(qrCv.toDataURL("image/jpeg", 0.95).split(",")[1]);
    var mm = 72 / 25.4, PW = 595.28, PH = 841.89, cw = 85.6 * mm, ch = 54 * mm, qw = 70 * mm, qh = qw * qrCv.height / qrCv.width;
    var cx = (PW - cw) / 2, cy = PH - 30 * mm - ch, qx = (PW - qw) / 2, qy = cy - 22 * mm - qh;
    var f = function (n) { return n.toFixed(2) };
    var content = "q " + f(cw) + " 0 0 " + f(ch) + " " + f(cx) + " " + f(cy) + " cm /Im0 Do Q\n0.5 w 0.55 G " + f(cx) + " " + f(cy) + " " + f(cw) + " " + f(ch) + " re S\n" +
      "q " + f(qw) + " 0 0 " + f(qh) + " " + f(qx) + " " + f(qy) + " cm /Im1 Do Q\n" +
      "BT /F1 9 Tf 0.35 g " + f(cx) + " " + f(cy + ch + 12) + " Td (Brieville Tech Academy - Carte d'etudiant / Karatra mpianatra) Tj ET\n" +
      "BT /F1 8 Tf 0.45 g " + f(cx) + " " + f(cy - 13) + " Td (Decoupez suivant le trait / Tapaho araka ny tsipika) Tj ET\n";
    var chunks = [], off = [], pos = 0;
    var enc = function (t) { var a = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i) & 255; return a };
    var add = function (x) { var a = typeof x == "string" ? enc(x) : x; chunks.push(a); pos += a.length };
    var obj = function (n, body, stream) { off[n] = pos; add(n + " 0 obj\n" + body); if (stream) { add("\nstream\n"); add(stream); add("\nendstream") } add("\nendobj\n") };
    var img = function (n, cv, J) { obj(n, "<< /Type /XObject /Subtype /Image /Width " + cv.width + " /Height " + cv.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + J.length + " >>", J) };
    var C = enc(content);
    add("%PDF-1.4\n");
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    obj(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PW + " " + PH + "] /Resources << /XObject << /Im0 5 0 R /Im1 6 0 R >> /Font << /F1 7 0 R >> >> /Contents 4 0 R >>");
    obj(4, "<< /Length " + C.length + " >>", C);
    img(5, cardCv, J1); img(6, qrCv, J2);
    obj(7, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    var xr = pos; add("xref\n0 8\n0000000000 65535 f \n");
    for (var n = 1; n <= 7; n++) add(("0000000000" + off[n]).slice(-10) + " 00000 n \n");
    add("trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n" + xr + "\n%%EOF\n");
    var all = new Uint8Array(pos), p = 0; chunks.forEach(function (a) { all.set(a, p); p += a.length });
    return bytesB64(all);
  }
  async function saveCanvas(cv, name) {
    if (isNative()) { if (!(await shareNative(cv.toDataURL("image/png").split(",")[1], name))) showImage(cv); return }
    var b = await new Promise(function (ok) { cv.toBlob(ok, "image/png") });
    if (!b) { alert(T("Tsy lasa ny sary.", "Échec de création de l'image.")); return }
    try {
      var f = new File([b], name, { type: "image/png" });
      if (mobile() && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return }
    } catch (e) { if (e && e.name === "AbortError") return }
    var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href) }, 4000);
  }
  async function save(kind) {
    var d = data(); if (!d) return;
    var cv = kind == "qr" ? drawQR() : await drawCard();
    if (cv) saveCanvas(cv, (kind == "qr" ? "QR_" : "Carte_") + d.id + ".png");
  }

  async function print() {
    var d = data(); if (!d) return;
    var cv = await drawCard(), qr = drawQR(); if (!cv || !qr) return;
    if (isNative()) { if (!(await shareNative(makePdf(cv, qr), "Carte_" + d.id + ".pdf"))) showImage(cv); return }
    var box = document.getElementById("bta_card_pr");
    if (!box) { box = document.createElement("div"); box.id = "bta_card_pr"; document.body.appendChild(box) }
    box.innerHTML = '<div class="p1"><img class="c" alt="" src="' + cv.toDataURL("image/png") + '"></div>' +
      '<div><img class="q" alt="" src="' + qr.toDataURL("image/png") + '"><p>' + esc(d.pre + " " + d.nom) + " · " + esc(d.id) + '</p></div>';
    document.body.classList.add("bta-pcard");
    var clean = function () { document.body.classList.remove("bta-pcard") };
    window.addEventListener("afterprint", clean, { once: true });
    setTimeout(function () { try { window.print() } catch (e) { clean() } }, 250);
  }


  /* ---------- ADMIN : scan d'un QR code de carte ---------- */
  var SC = { stream: null, run: false };
  function parsePayload(t) {
    var o = {}; String(t || "").split(/\r?\n/).forEach(function (l) {
      var m = l.match(/^(Nom|Prénom|Naiss|Fonenana|ID|Sary):\s*(.*)$/); if (m) o[m[1]] = m[2].trim() });
    return (o.ID || o.Nom) ? o : null;
  }
  function findAcc(id) {
    try { return (typeof ACC !== "undefined" ? ACC : []).find(function (a) { return a.role != "admin" && ("BTA-" + String(a.id || "").replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase()) == id }) } catch (e) { return null }
  }
  function stopCam() { SC.run = false; if (SC.stream) { SC.stream.getTracks().forEach(function (t) { t.stop() }); SC.stream = null } }
  function scanClose() { stopCam(); var o = document.getElementById("bta_scan_ov"); if (o) o.remove() }
  function showResult(txt) {
    var o = parsePayload(txt), box = document.getElementById("sc_res"); if (!box) return;
    if (!o) { box.innerHTML = '<div class="cd-f" style="color:#b91c1c"><b>' + T("QR tsy fantatra (tsy karatra BTA)", "QR non reconnu (pas une carte BTA)") + '</b></div>'; return }
    stopCam();
    var a = o.ID ? findAcc(o.ID) : null, ph = (a && a.photo) || o.Sary || "";
    var st = a ? (a.status == "approved" ? ["#166534", "✅ " + T("Mpianatra voamarina", "Étudiant approuvé")] : ["#a16207", "⏳ " + esc(a.status || "")]) : ["#b91c1c", "⚠️ " + T("Tsy hita ao amin'ny lisitra", "Introuvable dans la liste")];
    box.innerHTML = '<div class="cd-f"><div style="display:flex;gap:12px;align-items:center">' +
      (ph ? '<img src="' + esc(ph) + '" alt="" style="width:96px;height:120px;object-fit:cover;border-radius:14px;border:3px solid ' + GOLD + '">' : '<div style="width:96px;height:120px;border-radius:14px;background:var(--y);display:grid;place-items:center;font-size:40px;font-weight:700">' + esc(((o["Prénom"] || o.Nom || "?")[0] || "?").toUpperCase()) + '</div>') +
      '<div style="flex:1;min-width:0"><b style="color:' + st[0] + '">' + st[1] + '</b><div style="font-size:12px;color:var(--mut)">' + esc(o.ID || "") + '</div></div></div>' +
      [["NOM / ANARANA", o.Nom], ["PRÉNOM / FANAMPIN'ANARANA", o["Prénom"]], ["NÉ(E) LE / DATY NAHATERAHANA", o.Naiss], ["ADRESSE / FONENANA", o.Fonenana]].map(function (r) {
        return '<label>' + r[0] + '</label><div style="font-weight:700;font-size:17px">' + esc(r[1] || "—") + '</div>' }).join("") +
      (a && (a.tel || a.email) ? '<label>' + T("Finday / Email", "Téléphone / Email") + '</label><div style="font-weight:600">' + esc(a.tel || a.email) + '</div>' : "") + '</div>';
  }
  /* Décodeur de secours jsQR (www/jsQR.js, Apache-2.0) : chargé seulement quand le navigateur n'a pas BarcodeDetector */
  var JSQR_P = null;
  function hasBD() { return "BarcodeDetector" in window }
  function loadJsQR() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    if (!JSQR_P) JSQR_P = new Promise(function (ok, ko) {
      var s = document.createElement("script"); s.src = "jsQR.js";
      s.onload = function () { window.jsQR ? ok(window.jsQR) : ko(new Error("jsQR")) };
      s.onerror = function () { JSQR_P = null; ko(new Error("jsQR")) };
      document.head.appendChild(s);
    });
    return JSQR_P;
  }
  function qrFrom(src, w, h, max, inv) {
    var k = Math.min(1, max / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
    var cv = qrFrom.cv || (qrFrom.cv = document.createElement("canvas")); cv.width = cw; cv.height = ch;
    var x = cv.getContext("2d", { willReadFrequently: true }); x.drawImage(src, 0, 0, cw, ch);
    var id = x.getImageData(0, 0, cw, ch), r = window.jsQR(id.data, cw, ch, { inversionAttempts: inv });
    return r && r.data ? r.data : null;
  }
  function scanErr(e) { return e && e.message === "jsQR" ? T("Tsy voasokatra ny mpamaky QR (jsQR.js).", "Lecteur QR indisponible (jsQR.js).") : (e && e.message) || e }
  async function startCam() {
    var msg = document.getElementById("sc_msg"), v = document.getElementById("sc_v");
    try {
      var native = hasBD(), det = null;
      if (native) det = new BarcodeDetector({ formats: ["qr_code"] }); else await loadJsQR();
      SC.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      v.srcObject = SC.stream; v.style.display = "block"; await v.play(); SC.run = true; msg.textContent = T("Asehoy ny QR eo anoloan'ny fakantsary…", "Placez le QR devant la caméra…");
      (async function loop() {
        while (SC.run) {
          try {
            var raw = null;
            if (native) { var r = await det.detect(v); if (r && r[0]) raw = r[0].rawValue }
            else if (v.videoWidth) raw = qrFrom(v, v.videoWidth, v.videoHeight, 720, "dontInvert");
            if (raw) { showResult(raw); return }
          } catch (e) { }
          await new Promise(function (ok) { setTimeout(ok, 250) });
        }
      })();
    } catch (e) { msg.textContent = (e && e.message === "jsQR") ? scanErr(e) : T("Tsy afaka nanokatra ny fakantsary : ", "Caméra indisponible : ") + (e.message || e) }
  }
  async function scanFile(el) {
    var f = el.files[0]; el.value = ""; if (!f) return;
    var msg = document.getElementById("sc_msg"); msg.textContent = "";
    try {
      var bm = await createImageBitmap(f), raw = null;
      if (hasBD()) { var r = await new BarcodeDetector({ formats: ["qr_code"] }).detect(bm); if (r && r[0]) raw = r[0].rawValue }
      if (!raw) { await loadJsQR(); raw = qrFrom(bm, bm.width, bm.height, 1400, "attemptBoth") || qrFrom(bm, bm.width, bm.height, 700, "attemptBoth") }
      if (raw) showResult(raw); else msg.textContent = T("Tsy nahita QR ny sary.", "Aucun QR trouvé dans l'image.");
    } catch (e) { msg.textContent = scanErr(e) }
  }
  function scan() {
    css(); scanClose();
    var o = document.createElement("div"); o.id = "bta_scan_ov"; o.className = ""; o.setAttribute("style", "position:fixed;inset:0;z-index:61;background:var(--bg,#e9eaee);color:var(--tx,#111827);overflow:auto;padding:calc(env(safe-area-inset-top,0px) + 12px) 14px 24px");
    o.innerHTML = '<div id="bta_card_ov" style="position:static;padding:0;background:none;overflow:visible"><div class="cd-w"><div class="cd-h"><b>📷 ' + T("Scan QR karatra", "Scanner une carte") + '</b><button class="cd-x" onclick="BTA_CARD.scanClose()">✕</button></div>' +
      '<video id="sc_v" playsinline muted style="display:none;width:100%;border-radius:14px;background:#000"></video>' +
      '<p class="cd-s" id="sc_msg"></p>' +
      '<button class="cd-b n" onclick="BTA_CARD.startCam()">📷 ' + T("Alefa ny fakantsary", "Démarrer la caméra") + '</button>' +
      '<button class="cd-b" onclick="document.getElementById(\'sc_file\').click()">🖼️ ' + T("Sary QR avy ao amin'ny galeria", "Image du QR (galerie)") + '</button>' +
      '<input type="file" id="sc_file" accept="image/*" hidden onchange="BTA_CARD.scanFile(this)">' +
      '<div class="cd-f"><label>' + T("Na apetaho ny soratra voaakan'ny QR", "Ou collez le texte lu du QR") + '</label><textarea id="sc_txt" rows="4" style="width:100%;box-sizing:border-box;border-radius:12px;padding:10px;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;font:inherit"></textarea>' +
      '<button class="cd-b g" onclick="BTA_CARD.showResult(document.getElementById(\'sc_txt\').value)">' + T("Asehoy", "Afficher") + '</button></div>' +
      '<div id="sc_res"></div></div></div>';
    document.body.appendChild(o);
  }

  window.BTA_CARD = { scan: scan, scanClose: scanClose, startCam: startCam, scanFile: scanFile, showResult: showResult, parse: parsePayload, open: open, close: close, print: print, save: save, photo: photo, saveMissing: saveMissing, payload: function () { var d = data(); return d ? payload(d) : "" }, draw: drawCard };
})();
