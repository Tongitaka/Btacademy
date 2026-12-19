/* BTA Connect (étape 1) : pont JS vers le plugin natif + petit écran de TEST réservé aux administrateurs.
   Sans plugin natif (navigateur, EXE, APK normal) : ne fait rien. */
(function(){
const cap=window.Capacitor;
const native=()=>!!(cap&&cap.isNativePlatform&&cap.isNativePlatform()&&cap.Plugins&&cap.Plugins.BtaConnect);
if(!native())return;
const P=()=>cap.Plugins.BtaConnect;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const me=()=>{try{return typeof U!=="undefined"?U:null}catch(e){return null}};
const peers={};let hooked=false,log=[];
window.BTA_CONNECT={status:()=>P().status(),start:n=>P().start({name:n||"BTA"}),stop:()=>P().stop(),
 on:(e,f)=>P().addListener(e,f),peers:()=>Object.assign({},peers)};
function hook(){if(hooked)return;hooked=true;
 P().addListener("peerFound",o=>{peers[o.id]=o.name;note("+ "+o.name);paint()});
 P().addListener("peerLost",o=>{const n=peers[o.id]||o.id;delete peers[o.id];note("- "+n);paint()});}
function note(t){log.unshift(new Date().toLocaleTimeString()+" "+t);log=log.slice(0,12)}
function box(){let b=document.getElementById("btac");if(!b){b=document.createElement("div");b.id="btac";
 b.style.cssText="position:fixed;inset:0;z-index:99999;background:var(--bg,#fff);color:var(--tx,#111);overflow:auto;padding:16px;padding-top:calc(16px + env(safe-area-inset-top,0px))";document.body.appendChild(b)}return b}
async function paint(){const b=document.getElementById("btac");if(!b)return;
 let s={};try{s=await P().status()}catch(e){s={err:String(e.message||e)}}
 const ps=Object.keys(peers).map(k=>"<li>"+E(peers[k])+"</li>").join("")||"<li style='opacity:.6'>—</li>";
 b.innerHTML="<h2>BTA Connect — test (bêta)</h2><p style='font-size:13px;opacity:.75'>Étape 1 : découverte de proximité seulement. Lancez sur deux téléphones.</p>"
 +"<p style='font-size:13px'>Android API "+E(s.sdk)+" · Google Play : "+(s.play?"oui":"non")+" · Autorisations : "+(s.permissions?"oui":"non")+" · "+(s.running?"<b>actif</b>":"arrêté")+(s.err?" · "+E(s.err):"")+"</p>"
 +"<div style='display:flex;gap:8px;margin:10px 0'><button id='btac-go' style='flex:1;padding:12px;border-radius:99px;border:0;background:#1e3a8a;color:#fff;font-weight:600'>Démarrer</button>"
 +"<button id='btac-st' style='flex:1;padding:12px;border-radius:99px;border:0;background:#ddd;font-weight:600'>Arrêter</button></div>"
 +"<b>Appareils proches</b><ul>"+ps+"</ul><b>Journal</b><pre style='font-size:12px;white-space:pre-wrap'>"+E(log.join("\n"))+"</pre>"
 +"<button id='btac-x' style='padding:12px;border-radius:99px;border:0;background:#ddd;font-weight:600'>Fermer</button>";
 document.getElementById("btac-go").onclick=async()=>{try{await window.BTA_CONNECT.start((me()||{}).n||"BTA");note("démarré")}catch(e){note("erreur : "+(e.message||e))}paint()};
 document.getElementById("btac-st").onclick=async()=>{try{await window.BTA_CONNECT.stop();note("arrêté")}catch(e){note("erreur : "+(e.message||e))}paint()};
 document.getElementById("btac-x").onclick=()=>{b.remove()};}
function open(){hook();box();paint()}
function entry(){const u=me();if(!u||u.role!=="admin")return;const v=document.querySelector("#v");if(!v||document.getElementById("btac-entry"))return;
 const d=document.createElement("div");d.id="btac-entry";d.className="row";d.style.cursor="pointer";
 d.innerHTML="<div class='ic'>🧪</div><div><b>Test BTA Connect</b><small>Bêta — administrateurs seulement</small></div><span>›</span>";
 d.onclick=open;const h=v.querySelector("h1");if(h&&h.parentNode===v)h.insertAdjacentElement("afterend",d);else v.insertBefore(d,v.firstChild)}
const r0=window.render;
if(typeof r0==="function")window.render=function(){const x=r0.apply(this,arguments);
 try{if(tab==="cours"&&view===null)entry()}catch(e){}return x};
})();
