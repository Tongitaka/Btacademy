const N="bta-v116",A=["index.html","certgen.js","qr.js","jsQR.js","carte.js","lessons_mg.js","quiz_mg.js","privacy.html","certgen_tpl.js","fonts/great-vibes-latin-400-normal.woff2","fonts/montserrat-latin-500-normal.woff2","fonts/montserrat-latin-600-normal.woff2","forum.js","bta_ai.js","bta_ai_admin.js","bta_modules_admin.js","bta_modules_admin.html","cloud.js","bta_offline_modules.js","bta_offline_ui.js","bta_offline_exam.js","bta_offline_sync.js","bta_offline_gate.js","bta_connect.js","bta_oc_forum.js","bta_cert_pub.js","pdfjs/pdf.min.js","pdfjs/pdf.worker.min.js","content_admin.js","astuces_data.js","config.js","manifest.json","logo.jpg","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(N).then(c=>c.addAll(A)))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==N).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(N).then(x=>x.put(e.request,c)).catch(()=>{});return r}).catch(()=>caches.match(e.request)))});
/* NOTIFICATIONS PUSH : reçues même quand l'app est fermée */
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(x){d={body:e.data?e.data.text():""}}
 e.waitUntil(self.registration.showNotification(d.title||"Brieville Tech Academy",{body:d.body||"",icon:"logo.jpg",badge:"logo.jpg",tag:"bta-"+(d.nid||Date.now()),renotify:true,vibrate:[120,60,120],data:{nid:d.nid||null}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const nid=e.notification.data&&e.notification.data.nid;
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{if(l.length){l[0].postMessage({nf:nid});return l[0].focus()}return clients.openWindow("./"+(nid?"?nf="+nid:""))}))});
