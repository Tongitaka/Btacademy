/* BTA Connect (étape 2) : onglet « OC » du menu principal + connexion directe entre téléphones + messages texte.
   Sans plugin natif (navigateur, EXE, APK normal) : ne fait rien (aucun bouton). AJOUT SEUL : rien d'existant réécrit. */
(function(){
const cap=window.Capacitor;
const native=()=>!!(cap&&cap.isNativePlatform&&cap.isNativePlatform()&&cap.Plugins&&cap.Plugins.BtaOc);
if(!native())return;
const P=()=>cap.Plugins.BtaOc;
const mg=()=>{try{return typeof F==="function"&&F(L)}catch(e){return false}};
const T=(a,b)=>mg()?a:b;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const me=()=>{try{return typeof U!=="undefined"?U:null}catch(e){return null}};
const okUser=()=>{const u=me();return !!u&&(u.role==="admin"||u.status==="approved")};
const curTab=()=>{try{return tab}catch(e){return null}};
const myName=()=>String((me()||{}).n||"BTA").slice(0,40);

const css=document.createElement("style");
css.textContent=`nav.n7 button{width:46px;height:46px}nav.n7 .sv{width:20px;height:20px}
.oc-c{background:var(--card);border-radius:24px;padding:14px;margin-bottom:10px}
.oc-r{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid rgba(128,128,128,.2)}.oc-r:first-child{border-top:0}
.oc-r div{flex:1;min-width:0}.oc-r b{display:block;font-size:15px;overflow-wrap:anywhere}.oc-r small{color:var(--mut);font-size:12px}
.oc-b{border:0;border-radius:99px;padding:10px 16px;background:var(--navy);color:#fff;font:600 13px system-ui;cursor:pointer;white-space:nowrap}
.oc-b.s{background:rgba(128,128,128,.18);color:var(--tx)}.oc-b.r{background:#b91c1c}.oc-b[disabled]{opacity:.45}
.oc-t{display:flex;align-items:center;gap:10px;margin-bottom:12px}.oc-t h1{flex:1;font-size:22px}
.oc-e{margin-top:8px;font-size:13px;line-height:1.4;color:#b91c1c}.oc-n{color:var(--mut);font-size:12.5px;line-height:1.4;margin-top:8px}
.oc-ms{display:flex;flex-direction:column;gap:6px;max-height:calc(100vh - 290px);overflow:auto;padding:4px 2px}
.oc-m{max-width:80%;padding:9px 12px;border-radius:18px;font-size:14px;line-height:1.35;overflow-wrap:anywhere}
.oc-m.me{align-self:flex-end;background:var(--navy);color:#fff;border-bottom-right-radius:6px}
.oc-m.th{align-self:flex-start;background:var(--card);border-bottom-left-radius:6px}
.oc-m small{display:block;opacity:.6;font-size:10.5px;margin-top:2px}
.oc-in{display:flex;gap:8px;margin-top:10px}.oc-in input{flex:1;border:1px solid rgba(128,128,128,.35);background:var(--card);color:var(--tx);border-radius:99px;padding:12px 16px;font-size:15px}
.oc-chs{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:8px;margin-bottom:12px}
.oc-ch{display:flex;flex-direction:column;align-items:center;gap:2px;border-radius:18px;padding:10px 6px;border:1.5px solid rgba(128,128,128,.3);background:var(--card);color:var(--tx);font:600 12.5px system-ui;cursor:pointer}
.oc-ch .ci{font-size:22px}.oc-ch small{font-size:11px;opacity:.75;font-weight:500}
.oc-ch.ok{border-color:#16a34a;background:rgba(22,163,74,.12);cursor:default}.oc-ch.ok small{color:#16a34a;opacity:1}
.oc-ch.off{border-color:#f59e0b;background:rgba(245,158,11,.14);animation:ocnudge 2.2s ease-in-out infinite}.oc-ch.off small{color:#d97706;opacity:1;font-weight:700}
.oc-rd{position:relative;width:min(100%,340px);aspect-ratio:1;margin:6px auto 10px;border-radius:50%;overflow:hidden;background:radial-gradient(circle,#0f3558 0%,#071526 72%);border:2px solid rgba(56,189,248,.5);box-shadow:0 0 28px rgba(56,189,248,.22) inset,0 0 18px rgba(56,189,248,.18)}
.oc-rd:before{content:"";position:absolute;inset:0;border-radius:50%;background:repeating-radial-gradient(circle closest-side,transparent 0 24%,rgba(56,189,248,.38) 24% 25%),linear-gradient(rgba(56,189,248,.28),rgba(56,189,248,.28)) center/1px 100% no-repeat,linear-gradient(rgba(56,189,248,.28),rgba(56,189,248,.28)) center/100% 1px no-repeat}
.oc-rd:after{content:"";position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(56,189,248,.5) 0 .4deg,transparent .4deg 10deg);-webkit-mask:radial-gradient(circle closest-side,transparent 93%,#000 94%);mask:radial-gradient(circle closest-side,transparent 93%,#000 94%)}
.oc-sw{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,rgba(56,189,248,0) 0deg,rgba(56,189,248,0) 270deg,rgba(56,189,248,.6) 358deg,rgba(186,230,253,.95) 360deg);animation:ocspin 3s linear infinite}
.oc-rd.idle .oc-sw{display:none}.oc-rd.idle{filter:saturate(.5) brightness(.8)}
.oc-me{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#38bdf8;box-shadow:0 0 12px #38bdf8;z-index:2}
.oc-bl{position:absolute;z-index:3;transform:translate(-50%,-50%);width:18px;height:18px;border-radius:50%;border:0;padding:0;background:#facc15;animation:ocping 2s infinite}
.oc-bl.c{background:#22c55e;animation-name:ocpingc}
.oc-bl.v{outline:2px solid #38bdf8;outline-offset:2px}
.oc-bn{position:absolute;left:50%;top:22px;transform:translateX(-50%);max-width:96px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 11px system-ui;color:#dff3ff;text-shadow:0 1px 3px #000}
.oc-room{display:flex;align-items:center;gap:12px;width:100%;margin:12px 0 0;padding:14px;border-radius:20px;border:1.5px solid rgba(56,189,248,.45);background:rgba(56,189,248,.1);color:var(--tx);font:600 14px system-ui;cursor:pointer}
.oc-bd{min-width:22px;height:22px;border-radius:11px;background:#e11d48;color:#fff;font:700 12px/22px system-ui;text-align:center;padding:0 6px}
.oc-nn{position:absolute;top:3%;left:50%;transform:translateX(-50%);font:700 11px system-ui;color:#7dd3fc;z-index:1}
.oc-rng{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.oc-rng .oc-b{padding:8px 12px}
.oc-bl.far{opacity:.6}.oc-bl.old{filter:grayscale(1);opacity:.5}
.oc-geo{margin-top:10px}
.oc-sub{text-align:center;color:var(--mut);font-size:13px;margin:0 0 10px}
.oc-go{width:100%;border:0;border-radius:99px;padding:15px;font:700 15px system-ui;color:#fff;background:linear-gradient(90deg,#0ea5e9,#2563eb);box-shadow:0 6px 16px rgba(37,99,235,.35);cursor:pointer}
.oc-go.stop{background:linear-gradient(90deg,#64748b,#334155);box-shadow:none}.oc-go[disabled]{opacity:.6}
@keyframes ocspin{to{transform:rotate(360deg)}}
@keyframes ocping{0%{box-shadow:0 0 0 0 rgba(250,204,21,.75)}100%{box-shadow:0 0 0 16px rgba(250,204,21,0)}}
@keyframes ocpingc{0%{box-shadow:0 0 0 0 rgba(34,197,94,.75)}100%{box-shadow:0 0 0 16px rgba(34,197,94,0)}}
@keyframes ocnudge{0%,100%{transform:none}50%{transform:translateY(-2px)}}
.oc-dot{position:absolute;top:8px;right:8px;width:10px;height:10px;border-radius:50%;background:#e11d48;border:2px solid var(--card)}`;
document.head.appendChild(css);
const css2=document.createElement("style");css2.textContent=`.rdr{position:relative;width:min(100%,340px);aspect-ratio:1;margin:8px auto 6px;border-radius:50%;background:radial-gradient(circle at 50% 42%,var(--card) 0%,rgba(14,165,196,.09) 100%);border:1.5px solid rgba(128,128,128,.28);box-shadow:0 10px 30px rgba(14,165,196,.16),inset 0 0 0 6px var(--card);overflow:hidden;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.rdr.idle{filter:saturate(.55)}
.rdr-st,.rdr-rot{position:absolute;inset:0;border-radius:50%}
.rdr-rot{transform:rotate(calc(var(--h,0)*-1deg));will-change:transform}
.rdr-ring{position:absolute;border-radius:50%;border:1px solid rgba(128,128,128,.32)}
.rdr-ring.a{inset:4%;border-color:rgba(128,128,128,.45)}.rdr-ring.b{inset:15.5%}.rdr-ring.c{inset:27%}.rdr-ring.d{inset:38.5%}
.rdr-ax{position:absolute;background:rgba(128,128,128,.28)}
.rdr-ax.v{left:50%;top:4%;bottom:4%;width:1px}.rdr-ax.h{top:50%;left:4%;right:4%;height:1px}
.rdr-cd{position:absolute;font:800 11px system-ui;color:var(--mut);transform:translate(-50%,-50%) rotate(calc(var(--h,0)*1deg))}
.rdr-cd.n{left:50%;top:9%;color:#f43f5e}.rdr-cd.e{left:91%;top:50%}.rdr-cd.s{left:50%;top:91%}.rdr-cd.o{left:9%;top:50%}
.rdr-rl{position:absolute;font:600 9.5px system-ui;color:var(--mut);background:var(--card);border-radius:8px;padding:0 4px;transform:translate(-50%,-50%);opacity:.9}
.rdr-sw{position:absolute;inset:4%;border-radius:50%;background:conic-gradient(from 0deg,rgba(14,165,196,0) 0deg,rgba(14,165,196,0) 290deg,rgba(14,165,196,.22) 355deg,rgba(14,165,196,.55) 360deg);animation:ocspin 3.6s linear infinite;-webkit-mask:radial-gradient(circle closest-side,#000 99%,transparent 100%);mask:radial-gradient(circle closest-side,#000 99%,transparent 100%)}
.rdr.idle .rdr-sw{display:none}
.rdr-me{position:absolute;left:50%;top:50%;width:0;height:0;transform:rotate(calc(var(--c,0)*1deg));z-index:3}
.rdr-me:before{content:"";position:absolute;left:-28px;top:-60px;width:56px;height:60px;background:linear-gradient(to top,rgba(14,165,196,.5),rgba(14,165,196,0));clip-path:polygon(50% 100%,0 0,100% 0);transform-origin:50% 100%}
.rdr-me:after{content:"";position:absolute;left:-9px;top:-9px;width:18px;height:18px;border-radius:50%;background:#0ea5c4;border:3px solid #fff;box-shadow:0 0 0 5px rgba(14,165,196,.25),0 2px 8px rgba(0,0,0,.3)}
.rdr-b{position:absolute;z-index:4;width:0;height:0;border:0;padding:0;background:none;transition:left .9s linear,top .9s linear;cursor:pointer}
.rdr-b .av{position:absolute;left:-18px;top:-18px;width:36px;height:36px;border-radius:50%;background:var(--bc,#f5b800);border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;color:#fff;font:800 15px system-ui;transform:rotate(calc(var(--h,0)*1deg));transition:transform .2s}
.rdr-b.c .av{box-shadow:0 0 0 3px #22c55e,0 3px 10px rgba(0,0,0,.28)}
.rdr-b.far .av{opacity:.65}.rdr-b.old .av{filter:grayscale(1);opacity:.5}
.rdr-b.sel{z-index:6}.rdr-b.sel .av{width:44px;height:44px;left:-22px;top:-22px;font-size:18px;animation:rdrpulse 1.6s infinite}
.rdr-b .vk{position:absolute;left:8px;top:-22px;width:17px;height:17px;border-radius:50%;background:#16a34a;color:#fff;font:800 10px/17px system-ui;text-align:center;font-style:normal;border:2px solid #fff;transform:rotate(calc(var(--h,0)*1deg))}
@keyframes rdrpulse{0%{box-shadow:0 0 0 0 rgba(14,165,196,.6),0 3px 10px rgba(0,0,0,.28)}100%{box-shadow:0 0 0 16px rgba(14,165,196,0),0 3px 10px rgba(0,0,0,.28)}}
.rdr-cp{flex:none;border:0;border-radius:99px;padding:7px 12px;background:var(--card);box-shadow:0 1px 6px rgba(0,0,0,.22);color:var(--tx);font:600 12.5px system-ui;cursor:pointer}
.rdr-cp.off{opacity:.55}
.rdr-hint{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;text-align:center;color:var(--mut);font-size:12px;min-height:16px;margin:2px 0 8px}
.rdr-card{display:flex;align-items:center;gap:12px;background:var(--card);border-radius:20px;padding:12px;margin:0 0 10px;box-shadow:0 4px 16px rgba(0,0,0,.08)}
.rdr-card .av2{flex:none;width:46px;height:46px;border-radius:50%;background:var(--bc,#0ea5c4);color:#fff;display:flex;align-items:center;justify-content:center;font:800 19px system-ui}
.rdr-card .tx{flex:1;min-width:0}.rdr-card b{display:block;font-size:15px;overflow-wrap:anywhere}.rdr-card small{display:block;color:var(--mut);font-size:12px;margin-top:2px}
.rdr-card .bt{display:flex;flex-direction:column;gap:6px}
.oc-tgs{padding:4px 14px}
.oc-tg{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid rgba(128,128,128,.18)}.oc-tg:first-child{border-top:0}
.oc-tg .ti{flex:none;width:38px;height:38px;border-radius:12px;background:rgba(14,165,196,.13);display:flex;align-items:center;justify-content:center;font-size:19px}
.oc-tg div{flex:1;min-width:0}.oc-tg b{display:block;font-size:14.5px}.oc-tg small{display:block;color:var(--mut);font-size:12px;margin-top:1px}
.oc-tg small.w{color:#d97706;font-weight:700}.oc-tg small.g{color:#16a34a;font-weight:600}
.sw{flex:none;position:relative;width:52px;height:30px;border-radius:15px;border:0;background:rgba(128,128,128,.4);cursor:pointer;transition:background .2s;padding:0}
.sw i{position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.35);transition:left .2s}
.sw.on{background:#16a34a}.sw.on i{left:25px}.sw[disabled]{cursor:default}.sw.on[disabled]{opacity:.85}
.seg{display:flex;background:rgba(128,128,128,.16);border-radius:14px;padding:3px;gap:2px;margin:6px 0}
.seg button{flex:1;border:0;border-radius:11px;padding:8px 4px;background:none;color:var(--tx);font:600 12.5px system-ui;cursor:pointer}
.seg button.on{background:var(--card);box-shadow:0 1px 5px rgba(0,0,0,.2);color:#0ea5c4}
`;document.head.appendChild(css2);

/* ---------- état ---------- */
const S={geo:{on:false,share:false,until:0,fix:null,peers:{},range:500,choose:false},idn:null,idErr:"",idBusy:false,ident:{},call:{state:"idle"},callTm:null,radio:null,rj:"",running:false,busy:false,peers:{},conn:{},req:null,chat:null,err:"",st:null,log:[],unread:{},hooked:false};
const key=()=>"bta_ocmsg_"+((me()||{}).id||"x");
const load=()=>{try{return JSON.parse(localStorage.getItem(key())||"{}")||{}}catch(e){return {}}};
const save=h=>{try{localStorage.setItem(key(),JSON.stringify(h))}catch(e){}};
function addMsg(name,who,text,ts,x){const h=load();(h[name]=h[name]||[]).push(Object.assign({w:who,t:text,ts:ts||Date.now()},x||{}));if(h[name].length>200)h[name]=h[name].slice(-200);save(h)}
function note(t){S.log.unshift(new Date().toLocaleTimeString()+" "+t);S.log=S.log.slice(0,15)}

/* messages d'erreur compréhensibles (codes Nearby) */
function friendly(e){
 const m=String((e&&(e.message||e))||"");const c=(m.match(/\b(8\d{3}|13|15)\b/)||[])[1];
 if(/permission_refusee/.test(m))return T("Ekeo ny fahazoan-dalana angatahina (Bluetooth, Appareils à proximité, Toerana).","Autorisez les permissions demandées (Bluetooth, Appareils à proximité, Localisation).");
 if(/bluetooth_absent/.test(m))return T("Tsy misy Bluetooth ao amin'ity finday ity.","Cet appareil n'a pas de Bluetooth.");
 if(/reglages/.test(m))return T("Tsy azo nosokafana ny fandrafetana.","Impossible d'ouvrir les réglages.");
 if(/compte_non_approuve/.test(m))return T("Tsy mbola voaaprouvé ny kaontinao.","Votre compte n'est pas encore approuvé.");
 if(/limite_3_appareils/.test(m))return T("Efa 3 ny finday voasoratra amin'ny kaontinao. Esory ny iray ao amin'ny Profil.","3 appareils déjà enregistrés sur votre compte. Retirez-en un.");
 if(/appareil_revoque/.test(m))return T("Nofoanana ity finday ity.","Cet appareil a été révoqué.");
 if(/cle_publique_absente/.test(m))return T("Tsy ao amin'ny app ny fanalahidy fanamarinana. Havaozy ny app.","Clé de vérification absente de l'application. Mettez l'application à jour.");
 if(/certificat_invalide|certificat_autre_appareil/.test(m))return T("Tsy nekena ny certificat. Havaozy ny app.","Certificat refusé. Mettez l'application à jour.");
 if(/identite:/.test(m))return T("Tsy afaka namorona ny identité (Keystore).","Impossible de créer l'identité (Keystore).");
 if(/permission_geo_refusee/.test(m))return T("Ekeo ny toerana MARINA (Précise) mba hampiasana ny halavirana.","Autorisez la localisation PRÉCISE pour afficher les distances.");
 if(/gps_desactive/.test(m))return T("Alefaso ny GPS/Toerana ao amin'ny finday.","Activez le GPS / la localisation du téléphone.");
 if(/geo_inactif/.test(m))return T("Alefaso aloha ny halavirana (GPS).","Activez d'abord la localisation (GPS).");
 if(/pas_de_certificat/.test(m))return T("Mila ny identité BTA (🛡) mba handefasana hafatra ao amin'ny salon.","Il faut l'identité BTA (🛡) pour écrire dans le salon.");
 if(/^vide$|\bvide\b/.test(m))return "";
 if(/permission_micro_refusee/.test(m))return T("Ekeo ny fahazoan-dalana mikrô mba hiantso.","Autorisez le micro pour téléphoner.");
 if(/deja_en_appel/.test(m))return T("Efa misy antso mitohy.","Un appel est déjà en cours.");
 if(/non_connecte/.test(m))return T("Tsy mifandray amin'io finday io intsony.","Cet appareil n'est plus connecté.");
 if(/play_services/.test(m))return T("Mila Google Play Services ity fanamarihana ity.","Google Play Services est requis pour cette fonction.");
 if(c==="8007")return T("Tsy mandeha ny radio. Alefaso ny Bluetooth, ny Wi-Fi ary ny Toerana (Localisation), avy eo avereno.","Radio indisponible. Activez Bluetooth, Wi-Fi et Localisation, puis réessayez.");
 if(c==="8001"||c==="8002")return T("Efa mandeha ny fikarohana.","La recherche est déjà active.");
 if(c==="8009")return T("Efa voaray io fangatahana io. Andramo indray raha tsy mifandray.","Cette étape a déjà été traitée. Réessayez si la connexion n'est pas établie.");
 if(c==="8004")return T("Nolavina ny fifandraisana.","Connexion refusée.");
 if(c==="8012"||c==="8000")return T("Tapaka ny fifandraisana. Mba ho akaiky kokoa ary andramo indray.","Liaison interrompue. Rapprochez les téléphones et réessayez.");
 return m||T("Hadisoana tsy fantatra.","Erreur inconnue.");
}

/* ---------- événements natifs ---------- */
function hook(){
 if(S.hooked)return;S.hooked=true;
 P().addListener("peerFound",o=>{S.peers[o.id]=o.name;note("+ "+o.name);paint()});
 P().addListener("peerLost",o=>{delete S.peers[o.id];paint()});
 P().addListener("connRequest",o=>{if(S.conn[o.id])return;S.req=o;note((o.incoming?"demande de ":"connexion à ")+o.name);paint()});
 P().addListener("connResult",o=>{
  if(S.req&&S.req.id===o.id)S.req=null;
  if(o.ok){S.conn[o.id]=o.name;note("connecté : "+o.name)}else{delete S.conn[o.id];note("échec connexion "+o.name);if(curTab()==="oc")S.err=T("Tsy tafiditra ny fifandraisana.","Connexion non établie.")}
  paint()});
 P().addListener("disconnected",o=>{delete S.conn[o.id];delete S.ident[o.id];if(S.chat&&S.chat.id===o.id)S.err=T("Tapaka ny fifandraisana.","Liaison perdue.");note("déconnecté : "+o.name);paint()});
 P().addListener("callState",onCall);
 P().addListener("geoFix",o=>{S.geo.fix=o;updateBlips()});
 P().addListener("geoPeer",o=>{if(o.off)delete S.geo.peers[o.id];else S.geo.peers[o.id]=o;updateBlips();if(curTab()==="oc"&&!S.chat)paintSoft()});
 P().addListener("geoState",o=>{applyGeo(o);paint()});
 P().addListener("roomMsg",o=>{if(o.y&&o.y!=="m")return;addMsg("room","th",o.text,o.ts,{s:o.studentId,n:o.name});
  if(S.chat&&S.chat.room&&curTab()==="oc")drawMsgs();else{S.unread.room=(S.unread.room||0)+1;dot();paint()}});
 P().addListener("peerIdentity",o=>{S.ident[o.id]=o;note((o.ok?"✔ identité vérifiée : ":"✘ identité refusée : ")+(o.name||o.id)+(o.reason?" ("+o.reason+")":""));paint()});
 P().addListener("message",o=>{
  const w=who(o.id,o.name);addMsg(w.key,"th",o.text,o.ts);
  if(S.chat&&S.chat.id===o.id&&curTab()==="oc")drawMsgs();
  else{S.unread[w.key]=(S.unread[w.key]||0)+1;dot();paint()}});
}

/* ---------- actions ---------- */
async function refresh(){try{S.st=await P().status();S.running=!!S.st.running}catch(e){S.st={err:String(e.message||e)}}}
async function checkRadios(){try{const r=await P().radios();const j=JSON.stringify(r);const ch=j!==S.rj;S.rj=j;S.radio=r;return ch}catch(e){return false}}
const missing=()=>{const r=S.radio,m=[];if(!r)return m;if(r.btExists&&!r.bluetooth)m.push("bt");if(r.locationNeeded&&!r.location)m.push("loc");return m};
async function enableBt(){S.err="";try{await P().enableBluetooth()}catch(e){S.err=friendly(e)}await checkRadios();paint()}
function openSet(what){P().openSettings({what}).catch(e=>{S.err=friendly(e);paint()})}
/* ---------- appels ---------- */
const callMsg=(r,n)=>({refuse:T("Nolavin'i "+n+" ny antso","Appel refusé par "+n),busy:T(n+" dia mahandry","Interlocuteur occupé"),sans_reponse:T("Tsy namaly","Sans réponse"),perdu:T("Tapaka ny fifandraisana","Liaison perdue"),micro:T("Tsy azo ampiasaina ny mikrô","Micro indisponible")})[r]||"";
const missedTxt=()=>"📞 "+T("Antso tsy voaly","Appel manqué");
const mmss=ms=>{const t=Math.max(0,Math.floor(ms/1000));return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0")};
function onCall(o){
 const prev=S.call.state;
 if(o.state==="idle"){
  S.call={state:"idle"};hideCallUI();
  if(!document.hidden&&prev==="incoming"&&(o.reason==="distant"||o.reason==="manque")&&o.name)addMsg(who(o.id,o.name).key,"th",missedTxt());
  const m=callMsg(o.reason,o.name||"");if(m){S.err=m;const el=document.getElementById("oc-er");if(el)el.textContent=m}
  if(curTab()==="oc")paint();return;
 }
 S.call=Object.assign({muted:false,speaker:false},o);showCallUI();
}
function hideCallUI(){clearInterval(S.callTm);S.callTm=null;const d=document.getElementById("oc-call");if(d)d.remove()}
function showCallUI(){
 const c=S.call;if(!c||c.state==="idle")return;
 let d=document.getElementById("oc-call");
 if(!d){d=document.createElement("div");d.id="oc-call";
  d.style.cssText="position:fixed;inset:0;z-index:100000;background:linear-gradient(#0b1220,#16254a);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(56px + env(safe-area-inset-top,0px)) 24px calc(40px + env(safe-area-inset-bottom,0px));text-align:center";
  document.body.appendChild(d)}
 const btn=(bg,ic,lab,fn,on)=>"<div style='display:flex;flex-direction:column;align-items:center;gap:8px'><button onclick='"+fn+"' style='width:68px;height:68px;border-radius:50%;border:0;background:"+(on?"#fff":bg)+";color:"+(on?"#111":"#fff")+";font-size:26px'>"+ic+"</button><small style='opacity:.8'>"+lab+"</small></div>";
 const status=c.state==="incoming"?T("Antso miditra","Appel entrant"):c.state==="outgoing"?T("Miantso…","Appel en cours…"):"<span id='oc-ct'>"+mmss(Date.now()-(c.startedAt||Date.now()))+"</span>";
 let btns="";
 if(c.state==="incoming")btns=btn("#16a34a","📞",T("Ekeo","Répondre"),"BTAOC.callAccept()")+btn("#dc2626","✕",T("Lavo","Refuser"),"BTAOC.callReject()");
 else if(c.state==="outgoing")btns=btn("#dc2626","✕",T("Foano","Annuler"),"BTAOC.callEnd()");
 else btns=btn("#475569","🎙",c.muted?T("Tsy mandre","Micro coupé"):T("Mikrô","Micro"),"BTAOC.callMute()",c.muted)+btn("#475569","🔊",T("Haino","Haut-parleur"),"BTAOC.callSpeaker()",c.speaker)+btn("#dc2626","✕",T("Faranana","Raccrocher"),"BTAOC.callEnd()");
 d.innerHTML="<div><div style='font-size:64px'>👤</div><h2 style='font-size:26px;margin:10px 0 4px'>"+E(who(c.id,c.name).label)+"</h2><div style='opacity:.85;font-size:16px'>"+status+"</div></div><div style='display:flex;gap:28px;justify-content:center'>"+btns+"</div>";
 clearInterval(S.callTm);S.callTm=null;
 if(c.state==="active")S.callTm=setInterval(()=>{const e=document.getElementById("oc-ct");if(e)e.textContent=mmss(Date.now()-(S.call.startedAt||Date.now()))},1000);
}
async function callPeer(){if(!S.chat)return;try{await P().callStart({id:S.chat.id})}catch(e){S.err=friendly(e);const el=document.getElementById("oc-er");if(el)el.textContent=S.err}}
async function callAccept(){try{await P().callAccept()}catch(e){S.err=friendly(e)}}
async function callReject(){try{await P().callReject()}catch(e){}}
async function callEnd(){try{await P().callEnd()}catch(e){}}
async function callMute(){S.call.muted=!S.call.muted;try{await P().callMute({muted:S.call.muted})}catch(e){}showCallUI()}
async function callSpeaker(){S.call.speaker=!S.call.speaker;try{await P().callSpeaker({on:S.call.speaker})}catch(e){}showCallUI()}
/* ---------- annuaire (noms vérifiés) ---------- */
const DK="bta_oc_dir";
const dirGet=()=>{try{return JSON.parse(localStorage.getItem(DK)||"{}")||{}}catch(e){return {}}};
const dirName=sid=>{const d=dirGet();return d.m&&d.m[sid]?d.m[sid].n:null};
async function loadDirectory(force){
 const u=me();
 if(!u||u._off||!okUser()||typeof window.BTA_API!=="function"||!(window.BTA_TOKEN&&window.BTA_TOKEN()))return;
 const d=dirGet();if(!force&&d.at&&Date.now()-d.at<864e5)return;
 try{const r=await window.BTA_API("/rest/v1/rpc/forum_directory",{method:"POST",body:"{}"});
  const m={};(Array.isArray(r)?r:[]).forEach(x=>{if(x&&x.id)m[x.id]={n:String(x.n||"").slice(0,60),adm:!!x.adm}});
  localStorage.setItem(DK,JSON.stringify({at:Date.now(),m}))}catch(e){}
}
/* nom affiché + clé de conversation : si l'identité est vérifiée, le nom vient de l'annuaire BTA (pas du téléphone) */
function who(id,claimed){
 const x=S.ident[id],nm=claimed||S.conn[id]||S.peers[id]||"";
 if(x&&x.ok&&x.studentId){const d=dirName(x.studentId);return {key:"u:"+x.studentId,label:d||nm,verified:true,named:!!d}}
 return {key:nm,label:nm,verified:false,named:false};
}
/* ---------- identité BTA ---------- */
const roleTxt=r=>({etudiant:T("Mpianatra","Étudiant"),student:T("Mpianatra","Étudiant"),admin:"Admin",responsable:T("Mpitantana","Responsable"),formateur:T("Mpampianatra","Formateur")})[r]||r||"";
async function pushTrusted(){try{await P().setTrustedKeys({keys:window.BTA_CERT_PUB||[]})}catch(e){}}
async function ensureIdentity(force){
 const u=me();
 if(S.idBusy||!u||u._off||!okUser())return;
 if(typeof window.BTA_API!=="function"||!(window.BTA_TOKEN&&window.BTA_TOKEN()))return;
 S.idBusy=true;
 try{
  await pushTrusted();
  const st=await P().identity();S.idn=st;
  const soon=!st.cert||(st.cert.exp*1000-Date.now()<14*864e5);
  if(soon||force){
   S.idErr="";
   await window.BTA_API("/rest/v1/rpc/bta_device_register",{method:"POST",body:JSON.stringify({p_device_id:st.deviceId,p_enc_key:st.encKey,p_sig_key:st.sigKey})});
   const c=await window.BTA_API("/functions/v1/bta-device-cert",{method:"POST",body:JSON.stringify({device_id:st.deviceId})});
   await P().setCert({cert:c.cert,sig:c.sig});
   S.idn=await P().identity();
   note("identité BTA OK");
   loadDirectory(true);
  }
 }catch(e){
  const m=String((e&&e.message)||e);
  S.idErr=/failed to fetch|network|load failed/i.test(m)?T("Mila Internet mba hisoratana sy hanamarina ny finday (indray mandeha fotsiny, azo ampiasaina 3 volana aorian'izay).","Internet requis pour enregistrer et certifier cet appareil (une seule fois, valable 3 mois ensuite)."):friendly(e);
  note("identité : "+m);
 }
 S.idBusy=false;paint();
}
const idOk=()=>!!(S.idn&&S.idn.cert);
async function syncNative(){
 try{
  const ib=await P().drainInbox(),items=ib.items||[];
  (ib.raws||[]).forEach(r=>{try{window.BTAOC_X&&window.BTAOC_X.onRaw&&window.BTAOC_X.onRaw(r)}catch(e){}});
  items.forEach(m=>{if(m.id==="room"){addMsg("room","th",m.text,m.ts,{s:m.name});if(!(S.chat&&S.chat.room&&curTab()==="oc"))S.unread.room=(S.unread.room||0)+1;return}const w=who(m.id,m.name);addMsg(w.key,"th",m.text,m.ts);if(!(S.chat&&S.chat.id===m.id&&curTab()==="oc"))S.unread[w.key]=(S.unread[w.key]||0)+1});
  if(items.length)dot();
  const pr=await P().pendingRequests();
  if(!S.req&&(pr.items||[]).length)S.req=pr.items[0];
  const st=await P().status();S.st=st;S.running=!!st.running;
  if(st.connectedList){const c={};st.connectedList.forEach(x=>{c[x.id]=x.name});S.conn=c}
  if(st.peersList){const q={};st.peersList.forEach(x=>{q[x.id]=x.name});S.peers=q}
  if(S.chat&&!S.conn[S.chat.id]&&!S.running)S.chat=null;
  try{const pi=await P().peerIdentities();(pi.items||[]).forEach(x=>{if(!S.ident[x.id]||!S.ident[x.id].ok)S.ident[x.id]=Object.assign({ok:true},x)})}catch(e){}
  try{applyGeo(await P().geoState())}catch(e){}
  const cs=await P().callStatus();
  if(cs.state&&cs.state!=="idle"){S.call=Object.assign({muted:false,speaker:false},S.call.state===cs.state?S.call:{},cs);showCallUI()}
  else if(S.call.state!=="idle"){S.call={state:"idle"};hideCallUI()}
  if(cs.action==="accept"&&cs.state==="incoming")callAccept();
  else if(cs.action==="reject"&&cs.state==="incoming")callReject();
 }catch(e){}
}
async function start(){
 if(S.busy)return;S.busy=true;S.err="";paint();
 await checkRadios();
 if(S.radio&&S.radio.btExists&&!S.radio.bluetooth){await enableBt();await checkRadios()}
 const mi=missing();
 if(mi.length){S.busy=false;S.err=mi.includes("bt")?T("Tsy mbola mandeha ny Bluetooth. Alefaso azy dia tsindrio Alefaso indray.","Le Bluetooth est toujours éteint. Activez-le puis appuyez de nouveau sur Démarrer."):T("Alefaso ny Toerana (Localisation) dia tsindrio Alefaso indray.","Activez la Localisation puis appuyez de nouveau sur Démarrer.");paint();return}
 try{await P().start({name:myName()});S.running=true;note("démarré");if(!S.notifAsked){S.notifAsked=true;P().requestNotifications().catch(()=>{})}ensureIdentity(false);loadDirectory(false)}
 catch(e){S.err=friendly(e);note("erreur : "+(e.message||e))}
 S.busy=false;await refresh();paint();
}
async function stop(){try{await P().stop()}catch(e){}S.running=false;S.peers={};S.conn={};S.req=null;S.chat=null;note("arrêté");await refresh();paint()}
async function connect(id){S.err="";try{await P().connect({id,name:myName()})}catch(e){S.err=friendly(e)}paint()}
async function accept(id){if(S.req&&S.req.id===id)S.req=null;paint();try{await P().accept({id})}catch(e){if(!/\b8009\b/.test(String((e&&e.message)||e))&&!S.conn[id])S.err=friendly(e)}paint()}
async function rejectReq(id){try{await P().reject({id})}catch(e){}S.req=null;paint()}
async function disc(id){try{await P().disconnect({id})}catch(e){}delete S.conn[id];if(S.chat&&S.chat.id===id)S.chat=null;paint()}
async function send(){
 const i=document.getElementById("oc-i");if(!i||!S.chat)return;const t=i.value.trim();if(!t)return;
 try{
  if(S.chat.room){
   const r=await P().roomSend({text:t});
   addMsg("room","me",t,r.ts,{s:(me()||{}).id,n:myName()});
   if(!r.sent)S.err=T("Tsy misy finday mifandray: tsy mbola mandeha any amin'ny hafa ny hafatrao.","Aucun appareil connecté : votre message n'a atteint personne.");else S.err="";
  }else{await P().send({id:S.chat.id,text:t});addMsg(who(S.chat.id,S.chat.name).key,"me",t)}
  i.value="";drawMsgs();const el=document.getElementById("oc-er");if(el)el.textContent=S.err||"";
 }
 catch(e){S.err=friendly(e);const el=document.getElementById("oc-er");if(el)el.textContent=S.err}
}
function openRoom(){S.chat={room:true,id:"room",name:T("Salon akaiky","Salon de proximité")};delete S.unread.room;dot();paint()}
function openChat(id){S.chat={id,name:S.conn[id]||S.peers[id]||id};delete S.unread[who(id,S.chat.name).key];dot();paint()}
function closeChat(){S.chat=null;paint()}
function applyGeo(g){
 if(!g)return;const G=S.geo;G.on=!!g.on;G.share=!!g.sharing;G.until=g.until||0;if(g.fix)G.fix=g.fix;else if(!g.on)G.fix=null;
 if(Array.isArray(g.peers)){const m={};g.peers.forEach(x=>{if(x&&x.id)m[x.id]=x});G.peers=m}
 if(!G.on){G.peers={};G.share=false}
}
let softT=null;function paintSoft(){clearTimeout(softT);softT=setTimeout(()=>{if(curTab()==="oc"&&!S.chat)paint()},1500)}
async function geoToggle(){
 try{
  if(S.geo.on){applyGeo(await P().geoDisable());S.geo.fix=null}
  else{applyGeo(await P().geoEnable());S.err=""}
 }catch(e){S.err=friendly(e)}
 paint();
}
function geoRange(m){S.geo.range=m;paint()}
function geoChoose(v){S.geo.choose=!!v;paint()}
async function geoShare(min){
 S.geo.choose=false;
 try{applyGeo(await P().geoShare({on:true,minutes:min}));S.err=""}catch(e){S.err=friendly(e)}
 paint();
}
async function geoStop(){try{applyGeo(await P().geoShare({on:false,minutes:0}))}catch(e){}paint()}
/*removed blip*/
function reqNotif(){P().requestNotifications().catch(()=>{}).then(()=>checkRadios()).then(paint)}
function reqMic(){P().requestMic().catch(()=>{}).then(()=>checkRadios()).then(paint)}
function open(){tab="oc";try{view=null}catch(e){}hook();try{render()}catch(e){}try{P().clearNotifications()}catch(e){}syncNative().then(()=>checkRadios()).then(paint);ensureIdentity(false).then(()=>loadDirectory(false)).then(paint)}
const dot=()=>{const b=document.getElementById("oc-dot");if(b)b.style.display=Object.keys(S.unread).length?"block":"none"};

/* ---------- affichage ---------- */
function paint(){if(curTab()==="oc"&&okUser())try{render()}catch(e){}}
const chatKey=()=>S.chat&&S.chat.room?"room":who(S.chat.id,S.chat.name).key;
const senderLabel=m=>{const d=m.s?dirName(m.s):null;return d||m.n||T("Tsy fantatra","Inconnu")};
function msgsHTML(){const h=(load()[chatKey()]||[]);
 return h.map(m=>"<div class='oc-m "+(m.w==="me"?"me":"th")+"'>"+(S.chat.room&&m.w!=="me"?"<b style='display:block;font-size:11.5px;opacity:.8'>"+E(senderLabel(m))+" ✓</b>":"")+E(m.t)+"<small>"+new Date(m.ts).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+"</small></div>").join("")||"<div class='oc-n' style='text-align:center'>"+T("Mbola tsy misy hafatra.","Aucun message pour l'instant.")+"</div>"}
function drawMsgs(){const b=document.getElementById("oc-ms");if(b){b.innerHTML=msgsHTML();b.scrollTop=b.scrollHeight}}
function head(title,back){return "<div class='oc-t'>"+(back?"<button class='ib' onclick='"+back+"' aria-label='retour'>‹</button>":"")+"<h1>"+E(title)+"</h1></div>"}
const hash=x=>{let h=2166136261;const t=String(x);for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
/*removed chipsHTML*/
/* ---------- GEO CONNECT : distances et directions réelles (GPS) ---------- */
const GR=6371000,grad=x=>x*Math.PI/180;
function geoDist(a,b){const dl=grad(b.lat-a.lat),dn=grad(b.lon-a.lon);const x=Math.sin(dl/2)**2+Math.cos(grad(a.lat))*Math.cos(grad(b.lat))*Math.sin(dn/2)**2;return 2*GR*Math.asin(Math.min(1,Math.sqrt(x)))}
function geoBear(a,b){const y=Math.sin(grad(b.lon-a.lon))*Math.cos(grad(b.lat));const x=Math.cos(grad(a.lat))*Math.sin(grad(b.lat))-Math.sin(grad(a.lat))*Math.cos(grad(b.lat))*Math.cos(grad(b.lon-a.lon));return (Math.atan2(y,x)*180/Math.PI+360)%360}
const fmtD=m=>m<20?"<20 m":m<1000?Math.round(m/10)*10+" m":(m/1000).toFixed(m<10000?1:0)+" km";
const compass=b=>["N","NE","E","SE","S","SO","O","NO"][Math.round(b/45)%8];
const fmtAge=ms=>{const s=Math.round(ms/1000);return s<90?s+" s":Math.round(s/60)+" min"};
const geoLive=()=>S.geo.on&&S.geo.fix;
function geoInfo(id){
 const p=S.geo.peers[id];if(!(geoLive()&&p))return null;
 const age=Date.now()-p.ts;if(age>30*60000)return null;
 const d=geoDist(S.geo.fix,p),b=geoBear(S.geo.fix,p);
 return {d,b,age,acc:p.acc||0,txt:"≈ "+fmtD(d)+" "+compass(b)+" · "+fmtAge(age)};
}
/*removed blipsHTML*/
function geoInfoText(){
 if(!S.geo.on)return "";
 if(!S.geo.fix)return T("Mitady ny toerana GPS…","Recherche du signal GPS…");
 return T("Toerako: ±","Ma position : ±")+Math.round(S.geo.fix.acc)+" m · "+T("faribolana ivelany: ","bord du radar : ")+fmtD(S.geo.range);
}
/*removed updateBlips*/
/*removed geoHTML*/
/*removed radarHTML*/
/* ---------- radar moderne : boussole, avatars, cartes, interrupteurs ---------- */
const PAL=["#0ea5c4","#16b981","#f43f5e","#f5b800","#7c5cff","#fb923c","#ec4899"];
const colOf=id=>PAL[hash(String(id))%PAL.length];
const initial=n=>{const s=String(n||"?").trim();return (s[0]||"?").toUpperCase()};
const CP={raw:null,cur:0,ok:false,up:true,ts:0,loop:false,bound:false,n:0};
function headFrom(e){
 if(typeof e.webkitCompassHeading==="number")return e.webkitCompassHeading;
 if(e.alpha==null||e.beta==null||e.gamma==null)return null;
 const d=Math.PI/180,a=e.alpha*d,b=e.beta*d,g=e.gamma*d;
 const sA=Math.sin(a),cA=Math.cos(a),sB=Math.sin(b),cB=Math.cos(b),sG=Math.sin(g),cG=Math.cos(g);
 let east,north;
 if(Math.abs(sB)>0.8){east=-(cA*sG+sA*sB*cG);north=-(sA*sG-cA*sB*cG)}   /* téléphone debout : direction du dos */
 else{east=-sA*cB;north=cA*cB}                                          /* téléphone à plat : direction du haut */
 let h=Math.atan2(east,north)*180/Math.PI;if(h<0)h+=360;return h;
}
function onOri(e){
 if(e.type==="deviceorientation"&&CP.absSeen)return;
 if(e.type==="deviceorientationabsolute")CP.absSeen=true;
 if(e.type==="deviceorientation"&&!e.absolute&&typeof e.webkitCompassHeading!=="number")return;
 const h=headFrom(e);if(h==null||isNaN(h))return;CP.raw=h;CP.ok=true;CP.ts=Date.now();
}
function compassLoop(){
 CP.loop=true;
 const step=()=>{
  const el=document.getElementById("rdr");
  if(el&&!document.hidden){
   const live=geoLive()&&CP.ok&&Date.now()-CP.ts<4000;
   if(CP.raw!=null){let d=((CP.raw-CP.cur+540)%360)-180;CP.cur=(CP.cur+d*0.18+360)%360}
   const h=live&&CP.up?CP.cur:0,c=live&&!CP.up?CP.cur:0;
   el.style.setProperty("--h",h.toFixed(1));el.style.setProperty("--c",c.toFixed(1));
   if(++CP.n%30===0){const hn=document.getElementById("rdr-hint"),t=hintText();if(hn&&hn.textContent!==t)hn.textContent=t}
  }
  requestAnimationFrame(step);
 };
 requestAnimationFrame(step);
}
function compassInit(){
 if(CP.bound)return;CP.bound=true;
 try{window.addEventListener("deviceorientationabsolute",onOri,true);window.addEventListener("deviceorientation",onOri,true)}catch(e){}
 if(!CP.loop)compassLoop();
}
function compassToggle(){CP.up=!CP.up;const b=document.getElementById("rdr-cp");if(b){b.classList.toggle("off",!CP.up);b.title=CP.up?"Heading-up":"North-up"}const h=document.getElementById("rdr-hint");if(h)h.textContent=hintText()}
function hintText(){
 if(!geoLive())return T("Teboka fanondroana fotsiny. Alefaso ny GPS mba hahitana ny toerana tena izy.","Points indicatifs. Activez le GPS pour les positions réelles.");
 if(!(CP.ok&&Date.now()-CP.ts<4000))return T("Tsy misy boussole: avaratra eo ambony.","Boussole indisponible : le nord est en haut.");
 return CP.up?T("🧭 Mihodina araka ny fitodihan'ny finday.","🧭 Le radar tourne avec votre téléphone."):T("Avaratra ambony. Tsindrio 🧭 hanaraka ny finday.","Nord en haut. Touchez 🧭 pour suivre le téléphone.");
}
function blipData(){
 const all=[...new Set([...Object.keys(S.conn),...Object.keys(S.peers)])],real=geoLive(),out=[];
 all.forEach(id=>{
  const n=who(id).label;let x,y,cls="";
  if(S.conn[id])cls+=" c";
  if(real){
   const g=geoInfo(id);if(!g)return;
   const rr=Math.min(g.d/S.geo.range,1)*46,br=grad(g.b);
   x=50+rr*Math.sin(br);y=50-rr*Math.cos(br);
   if(g.d>S.geo.range)cls+=" far";if(g.age>120000)cls+=" old";
  }else{
   const hh=hash(S.conn[id]||S.peers[id]||id),a=(hh%360)*Math.PI/180,r=22+((hh>>>9)%17);
   x=50+Math.min(r,40)*Math.cos(a);y=50+Math.min(r,40)*Math.sin(a);
  }
  if(S.sel===id)cls+=" sel";
  out.push({id,n,x,y,cls,ok:!!(S.ident[id]&&S.ident[id].ok)});
 });
 return out;
}
const blipOne=b=>"<button class='rdr-b"+b.cls+"' data-id='"+E(b.id)+"' style='left:"+b.x.toFixed(1)+"%;top:"+b.y.toFixed(1)+"%;--bc:"+colOf(b.id)+"' onclick='BTAOC.pick(this.dataset.id)' aria-label='"+E(b.n)+"'><span class='av'>"+E(initial(b.n))+"</span>"+(b.ok?"<i class='vk'>✓</i>":"")+"</button>";
function blipsHTML(){return blipData().map(blipOne).join("")}
function selHTML(){
 const id=S.sel,ids=Object.keys(S.conn).concat(Object.keys(S.peers));
 if(!id||ids.indexOf(id)<0){S.sel=null;return "<div class='rdr-hint'>"+T("Tsindrio ny teboka iray mba hahitana ny antsipiriany.","Touchez un point pour voir les détails.")+"</div>"}
 const w=who(id),g=geoInfo(id),c=!!S.conn[id];
 const sub=g?("📍 "+E(g.txt)):T("Hita akaiky","À proximité");
 return "<div class='rdr-card' style='--bc:"+colOf(id)+"'><div class='av2'>"+E(initial(w.label))+"</div><div class='tx'><b>"+E(w.label)+"</b><small>"+sub+"</small><small>"+(c?"✅ "+T("Mifandray","Connecté")+" · ":"")+badge(id)+"</small></div><div class='bt'>"
  +(c?"<button class='oc-b' onclick='BTAOC.chat(\""+E(id)+"\")'>"+T("Resaho","Discuter")+"</button>":"<button class='oc-b' onclick='BTAOC.connect(\""+E(id)+"\")'>"+T("Mifandray","Se connecter")+"</button>")+"</div></div>";
}
function pick(id){S.sel=(S.sel===id?null:id);const c=document.getElementById("rdr-card");if(c){c.innerHTML=selHTML();updateBlips()}else paint()}
function blip(id){pick(id)}
function radarHTML(){
 compassInit();
 const R=S.geo.range,lab=(f,t,l)=>geoLive()?"<span class='rdr-rl' style='left:"+l+"%;top:"+t+"%'>"+fmtD(R*f)+"</span>":"";
 return "<div class='rdr"+(S.running?"":" idle")+"' id='rdr'><div class='rdr-st'><i class='rdr-ring a'></i><i class='rdr-ring b'></i><i class='rdr-ring c'></i><i class='rdr-ring d'></i><div class='rdr-sw'></div>"
  +lab(1,18.5,81.5)+lab(.5,41.5,58.5)+"</div>"
  +"<div class='rdr-rot' id='rdr-rot'><i class='rdr-ax v'></i><i class='rdr-ax h'></i><span class='rdr-cd n'>N</span><span class='rdr-cd e'>E</span><span class='rdr-cd s'>S</span><span class='rdr-cd o'>O</span>"+blipsHTML()+"</div>"
  +"<div class='rdr-me'></div>"
  +"</div>"
  +"<div class='rdr-hint'><span id='rdr-hint'>"+E(hintText())+"</span>"+(geoLive()?"<button class='rdr-cp"+(CP.up?"":" off")+"' id='rdr-cp' onclick='BTAOC.compass()'>🧭 "+T("Boussole","Boussole")+"</button>":"")+"</div><div id='rdr-card'>"+selHTML()+"</div>";
}
function updateBlips(){
 try{
  const rot=document.getElementById("rdr-rot");
  if(rot){
   const want=blipData(),have={};
   rot.querySelectorAll(".rdr-b").forEach(e=>{have[e.dataset.id]=e});
   want.forEach(b=>{
    const e=have[b.id];
    if(e){e.style.left=b.x.toFixed(1)+"%";e.style.top=b.y.toFixed(1)+"%";e.className="rdr-b"+b.cls;delete have[b.id]}
    else rot.insertAdjacentHTML("beforeend",blipOne(b));
   });
   Object.keys(have).forEach(k=>have[k].remove());
  }
  const gi=document.getElementById("oc-geo-info");if(gi)gi.textContent=geoInfoText();
  const hn=document.getElementById("rdr-hint");if(hn)hn.textContent=hintText();
  const cd=document.getElementById("rdr-card");if(cd)cd.innerHTML=selHTML();
 }catch(e){}
}
const tg=(ic,title,sub,on,act,cls)=>"<div class='oc-tg'><span class='ti'>"+ic+"</span><div><b>"+title+"</b><small class='"+(on?"g":"w")+"'>"+sub+"</small></div><button class='sw"+(on?" on":"")+"' role='switch' aria-checked='"+(on?"true":"false")+"' "+(cls==="lock"&&on?"disabled":"onclick='"+act+"'")+"><i></i></button></div>";
function chipsHTML(){
 const r=S.radio;if(!r)return "";
 const on=T("Mandeha","Actif"),off=T("Tsindrio hanamafy","Touchez pour activer");
 let h="<div class='oc-c oc-tgs'>";
 if(r.btExists)h+=tg("🔵","Bluetooth",r.bluetooth?on:off,r.bluetooth,"BTAOC.enableBt()","lock");
 h+=tg("📶","Wi-Fi",r.wifi?on:off,r.wifi,"BTAOC.openSet(\"wifi\")","lock");
 if(r.locationNeeded)h+=tg("📍",T("Toerana","Localisation"),r.location?on:off,r.location,"BTAOC.openSet(\"location\")","lock");
 h+=tg("🔔",T("Fanamarihana","Notifications"),r.notifications!==false?on:off,r.notifications!==false,"BTAOC.reqNotif()","lock");
 h+=tg("🎙",T("Mikrô","Micro"),r.mic!==false?on:off,r.mic!==false,"BTAOC.reqMic()","lock");
 h+=tg("🛡","BTA",idOk()?T("Voamarina","Vérifié"):(S.idBusy?"…":T("Tsindrio hanamarina","Touchez pour vérifier")),idOk(),"BTAOC.ensureId()","lock");
 return h+"</div>";
}
function geoHTML(){
 const g=S.geo;
 let h="<div class='oc-c oc-tgs oc-geo'>"+tg("🧭",T("Halavirana tena izy (GPS)","Distances réelles (GPS)"),g.on?T("Mandeha","Actif"):T("Tsy mandeha","Désactivé"),g.on,"BTAOC.geoToggle()");
 if(g.on){
  h+="<div class='seg'>"+[100,500,2000,10000].map(m=>"<button class='"+(g.range===m?"on":"")+"' onclick='BTAOC.geoRange("+m+")'>"+fmtD(m)+"</button>").join("")+"</div>";
  if(g.share){
   h+=tg("🟢",T("Mizara ny toerana","Partage de ma position"),(g.until?T("hatramin'ny ","jusqu'à ")+new Date(g.until).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):T("mandra-pitsahanana","jusqu'à l'arrêt")),true,"BTAOC.geoStop()");
  }else if(g.choose){
   h+="<p class='oc-n'>"+T("Hizara ny toeranao GPS amin'ireo finday <b>voamarina</b> mifandray aminao ihany. Mijanona rehefa mivoaka ny app. Azonao atsaharina avy hatrany.","Votre position GPS sera partagée uniquement avec les téléphones <b>vérifiés</b> connectés à vous. Le partage s'arrête quand l'application se ferme. Vous pouvez l'arrêter à tout moment.")+"</p><div class='seg'>"
    +"<button onclick='BTAOC.geoShare(15)'>15 min</button><button onclick='BTAOC.geoShare(60)'>1 "+T("ora","h")+"</button><button onclick='BTAOC.geoShare(0)'>"+T("Mandra-pitsahanana","Jusqu'à l'arrêt")+"</button><button onclick='BTAOC.geoChoose(false)'>✕</button></div>";
  }else{
   h+=tg("📡",T("Hizara ny toerako","Partager ma position"),T("Tsy mizara raha tsy tsindrianao.","Rien n'est partagé tant que vous n'activez pas."),false,"BTAOC.geoChoose(true)");
  }
  h+="<p class='oc-n' id='oc-geo-info' style='text-align:center'>"+E(geoInfoText())+"</p>";
 }
 return h+"</div>";
}

const badge=id=>{const x=S.ident[id];if(!(x&&x.ok))return "⚠️ "+T("tsy voamarina","non vérifié");const w=who(id);return "✅ BTA · "+E(roleTxt(x.role))+(w.named?"":" · "+T("anarana tsy voamarina","nom non vérifié"))};
function listHTML(){
 const st=S.st||{};
 const n=Object.keys(S.peers).length+Object.keys(S.conn).filter(id=>!S.peers[id]).length;
 let h=head("Offline Connect","go(\"home\")")+radarHTML();
 h+="<p class='oc-sub'>"+(S.running?T("Mikaroka… finday hita: ","Recherche en cours… appareils trouvés : ")+n:T("Tsindrio ny bokotra mba hikaroka finday akaiky (tsy mila Internet).","Appuyez pour chercher des appareils proches (sans Internet)."))+"</p>";
 h+=S.running?"<button class='oc-go stop' onclick='BTAOC.stop()'>⏹ "+T("Atsaharo","Arrêter")+"</button>"
  :"<button class='oc-go' "+(S.busy?"disabled":"")+" onclick='BTAOC.start()'>📡 "+(S.busy?"…":T("Hikaroka finday akaiky","Rechercher des appareils"))+"</button>";
 h+=geoHTML()+chipsHTML();
 if(S.idErr)h+="<div class='oc-e' style='text-align:center'>🛡 "+E(S.idErr)+"</div>";
 if(S.err)h+="<div class='oc-e' id='oc-er' style='text-align:center'>"+E(S.err)+"</div>";
 if(S.req){const r=S.req;
  h+="<div class='oc-c' style='border:2px solid var(--gold,#d4a017);margin-top:12px'><b>"+(r.incoming?E(r.name)+" "+T("te-hifandray aminao","souhaite se connecter"):T("Fifandraisana amin'i ","Connexion à ")+E(r.name))+"</b>"
   +"<p class='oc-n'>"+T("Jereo fa mitovy amin'ny an'ny finday hafa ity kaody ity:","Vérifiez que ce code est identique sur l'autre téléphone :")+"</p>"
   +"<div style='font-size:30px;font-weight:700;letter-spacing:4px;text-align:center;margin:8px 0'>"+E(r.code)+"</div>"
   +"<div style='display:flex;gap:8px'><button class='oc-b' style='flex:1' onclick='BTAOC.accept(\""+E(r.id)+"\")'>"+T("Ekeo","Accepter")+"</button><button class='oc-b r' style='flex:1' onclick='BTAOC.rejectReq(\""+E(r.id)+"\")'>"+T("Lavo","Refuser")+"</button></div></div>"}
 const ids=Object.keys(S.peers),cids=Object.keys(S.conn);
 const nR=S.unread.room||0;
 h+="<button class='oc-room' onclick='BTAOC.room()'><span style='font-size:24px'>💬</span><span style='flex:1;text-align:left'><b>"+T("Salon akaiky","Salon de proximité")+"</b><small style='display:block;opacity:.75;font-weight:500'>"+T("Hafatra ho an'ny rehetra akaiky, voasonia amin'ny identité BTA","Message à toutes les personnes proches, signé avec l'identité BTA")+"</small></span>"+(nR?"<span class='oc-bd'>"+nR+"</span>":"<span>›</span>")+"</button>";
 const nF=(window.BTAOC_X&&window.BTAOC_X.forumUnread)?window.BTAOC_X.forumUnread():0;
 h+="<button class='oc-room' onclick='BTAOC.forum&&BTAOC.forum()'><span style='font-size:24px'>📚</span><span style='flex:1;text-align:left'><b>"+T("Forum akaiky","Forum de proximité")+"</b><small style='display:block;opacity:.75;font-weight:500'>"+T("Lohahevitra sy valiny, tahirizina ao amin'ny finday ary ifampizarana rehefa mifandray","Sujets et réponses, gardés sur le téléphone et échangés dès qu'on se connecte")+"</small></span>"+(nF?"<span class='oc-bd'>"+nF+"</span>":"<span>›</span>")+"</button>";
 if(ids.length||cids.length){
  h+="<div class='oc-c' style='margin-top:12px'><b>"+T("Finday akaiky","Appareils proches")+"</b>";
  cids.forEach(id=>{const w=who(id),u=S.unread[w.key]||0;
   h+="<div class='oc-r'><div><b>"+E(w.label)+"</b><small>✅ "+T("Mifandray","Connecté")+" · "+badge(id)+(geoInfo(id)?" · 📍 "+geoInfo(id).txt:"")+(u?" · "+u+" "+T("vaovao","nouveau(x)"):"")+"</small></div>"
    +"<button class='oc-b' onclick='BTAOC.chat(\""+E(id)+"\")'>"+T("Resaho","Discuter")+"</button><button class='oc-b s' onclick='BTAOC.disc(\""+E(id)+"\")'>✕</button></div>"});
  ids.filter(id=>!S.conn[id]).forEach(id=>{
   h+="<div class='oc-r'><div><b>"+E(S.peers[id])+"</b><small>"+T("Hita akaiky","À proximité")+"</small></div><button class='oc-b' onclick='BTAOC.connect(\""+E(id)+"\")'>"+T("Mifandray","Se connecter")+"</button></div>"});
  h+="</div>";
  if(!geoLive())h+="<p class='oc-n' style='text-align:center'>"+T("Ny toeran'ny teboka eo amin'ny radar dia famantarana fotsiny. Alefaso ny GPS mba hahitana ny halavirana tena izy.","La position des points sur le radar est indicative. Activez le GPS pour voir les vraies distances.")+"</p>";
 }
 h+="<details class='oc-n'><summary>"+T("Diagnostika","Diagnostic")+"</summary><p>Android API "+E(st.sdk)+" · Play : "+(st.play?"oui":"non")+" · "+T("Fanekena","Autorisations")+" : "+(st.permissions?"oui":"non")+"</p><pre style='white-space:pre-wrap;font-size:11px'>"+E(S.log.join("\n"))+"</pre></details>";
 h+="<p class='oc-n'>"+T("Fifandraisana mivantana, hafatra ary antso audio 1:1 (tsindrio 📞 ao amin'ny chat). Mbola tsy misy vondrona, video na mesh. Mijanona mandeha ao ambadika ny OC raha tsy atsoahina ny app.","Liaison directe, messages et appels audio 1:1 (appuyez sur 📞 dans le chat). Pas encore de groupes, de vidéo ni de mesh. OC reste actif en arrière-plan tant que l'application n'est pas fermée.")+"</p>";
 return h;
}

function chatHTML(){
 return (S.chat.room?"<div class='oc-t'><button class='ib' onclick='BTAOC.closeChat()' aria-label='retour'>‹</button><h1>💬 "+E(S.chat.name)+"<small style='display:block;font-size:12px;font-weight:500;color:var(--mut)'>"+Object.keys(S.conn).length+" "+T("mifandray · hafatra voasonia sy afindra","connecté(s) · messages signés et relayés")+"</small></h1></div>"
  :"<div class='oc-t'><button class='ib' onclick='BTAOC.closeChat()' aria-label='retour'>‹</button><h1>"+E(who(S.chat.id,S.chat.name).label)+"<small style='display:block;font-size:12px;font-weight:500;color:var(--mut)'>"+badge(S.chat.id)+"</small></h1><button class='oc-b' onclick='BTAOC.callPeer()' aria-label='"+T("Antso","Appeler")+"'>📞</button></div>")+(S.err?"<div class='oc-e' id='oc-er'>"+E(S.err)+"</div>":"<div id='oc-er' class='oc-e'></div>")
  +"<div class='oc-ms' id='oc-ms'>"+msgsHTML()+"</div>"
  +"<div class='oc-in'><input id='oc-i' type='text' maxlength='1000' placeholder='"+T("Soraty ny hafatra…","Votre message…")+"' onkeydown='if(event.key===\"Enter\")BTAOC.send()'><button class='oc-b' onclick='BTAOC.send()'>"+T("Alefa","Envoyer")+"</button></div>";
}
function screen(){
 try{nav();clearInterval(tm)}catch(e){}
 const v=document.querySelector("#v");if(!v)return;
 v.dataset.tab="oc";v.dataset.view="";
 if(S.chat&&document.getElementById("oc-i")&&v.dataset.oc==="chat"){drawMsgs();const el=document.getElementById("oc-er");if(el)el.textContent=S.err||"";return} /* ne pas casser la saisie */
 let top="";try{top=topbar()}catch(e){}
 v.dataset.oc=S.chat?"chat":"list";
 v.innerHTML=(S.chat?"":top)+(S.chat?chatHTML():listHTML());
 if(S.chat)setTimeout(()=>{const b=document.getElementById("oc-ms");if(b)b.scrollTop=b.scrollHeight},0);
}

/* ---------- intégration (enveloppes, rien n'est réécrit) ---------- */
const ICON="<svg class='sv' viewBox='0 0 24 24' width='22' height='22' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='12' cy='12' r='2'/><path d='M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8'/></svg>";
function addBtn(){
 const n=document.getElementById("nv");if(!n||!okUser()||n.style.display==="none")return;
 if(n.querySelector("[data-oc]"))return;
 const b=document.createElement("button");b.setAttribute("data-oc","1");b.setAttribute("aria-label","Offline Connect");
 if(curTab()==="oc")b.className="on";
 b.innerHTML=ICON+"<span>OC</span><i class='nbd' id='oc-dot' style='display:"+(Object.keys(S.unread).length?"block":"none")+"'></i>";
 b.onclick=open;n.appendChild(b);n.classList.add("n7");
}
const n0=window.nav;
if(typeof n0==="function")window.nav=function(){const x=n0.apply(this,arguments);try{addBtn()}catch(e){}return x};
const r0=window.render;
if(typeof r0==="function")window.render=function(){
 if(curTab()==="oc"&&okUser()){hook();screen();return}
 return r0.apply(this,arguments)};
const b0=window.goBack;
if(typeof b0==="function")window.goBack=function(){
 try{if(curTab()==="oc"){if(S.chat){closeChat();return true}go("home");return true}}catch(e){}
 return b0.apply(this,arguments)};
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;syncNative().then(()=>{dot();if(curTab()==="oc"&&!S.chat)return checkRadios().then(paint);paint()})});
setInterval(()=>{if(curTab()==="oc"&&!S.chat&&!document.hidden)checkRadios().then(ch=>{if(ch)paint()})},2500);
hook();syncNative().then(()=>dot());
window.BTAOC_X=window.BTAOC_X||{};window.BTAOC_X.refresh=()=>paint();
window.BTAOC={pick,compass:compassToggle,geoToggle,geoRange,geoChoose,geoShare,geoStop,room:openRoom,ensureId:()=>ensureIdentity(true),blip,reqNotif,reqMic,callPeer,callAccept,callReject,callEnd,callMute,callSpeaker,open,enableBt,openSet,start,stop,connect,accept,rejectReq,disc,chat:openChat,closeChat,send};
window.BTA_CONNECT={status:()=>P().status(),start:n=>P().start({name:n||myName()}),stop:()=>P().stop(),on:(e,f)=>P().addListener(e,f)};
})();
