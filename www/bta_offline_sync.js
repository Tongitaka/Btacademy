/* BTA : synchronisation automatique (Phase 6). AJOUT SEUL : enveloppe save(), canAccessCourse(), courseLockReason(), render() sans rien réécrire.
   - FILE D'ENVOI locale (localStorage "bta_sync_<uid>") : la progression faite hors ligne survit aux redémarrages ; chaque envoi porte un sync_id (pas de doublon)
   - Envoi AUTOMATIQUE dès qu'Internet revient (aucun bouton) : RPC bta_sync_push ; états En attente / Synchronisation / Synchronisé / Échec (essais à délai croissant)
   - Le SERVEUR décide du déverrouillage (bta_unlock_state). Ici on ne fait que RESTREINDRE : un cours « après bureautique » reste verrouillé tant que la
     fin du module n'est pas validée par le serveur (message « Internet requis pour valider votre progression »). Rien n'est ouvert de plus.
   - Après sync : notification locale « Sync terminée, module suivant prêt » + téléchargement automatique du module suivant (un seul à la fois).
   - Une leçon faite ne redevient jamais non faite (fusion croissante), sauf remise à zéro d'un examen raté (Phase 5). */
(function(){
const mg=()=>{try{return typeof F==="function"&&F(L)}catch(e){return false}};
const T=(a,b)=>mg()?a:b;
const me=()=>{try{return typeof U!=="undefined"?U:null}catch(e){return null}};
const g=(f,d)=>{try{return f()}catch(e){return d}};
const AFTER=()=>g(()=>AFTER_BUREAU,[3,4,5,6,7]);
const BUREAU_=()=>g(()=>BUREAU,[0,1,2]);
const MAINT_=()=>g(()=>MAINT,8);
const uuid=()=>crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==="x"?r:(r&3|8)).toString(16)});
const dev=()=>{try{let d=localStorage.getItem("bta_dev");if(!d){d=uuid();localStorage.setItem("bta_dev",d)}return d}catch(e){return"?"}};
const LSK=u=>"bta_sync_"+u;
let Q=null,busy=false,okAt=0,mergedFor=null;

/* ---------- file d'envoi ---------- */
const load=u=>{try{return JSON.parse(localStorage.getItem(LSK(u))||"null")}catch(e){return null}};
const store=()=>{try{Q&&localStorage.setItem(LSK(Q.uid),JSON.stringify(Q))}catch(e){}};
const isStudent=u=>!!u&&u.id&&u.role!=="admin";
function snapshot(){
 const dn={};try{Object.keys(done||{}).forEach(k=>{if(done[k])dn[k]=1})}catch(e){}
 return{P:C.map(c=>c[4]),dn,tot:C.map(c=>c[3])};
}
const same=(a,b)=>!!a&&!!b&&JSON.stringify(a)===JSON.stringify(b);
/* règles de canAccessCourse() rejouées sur la progression OFFICIELLE (avant le 1er retour du serveur) */
function localUnlocked(P,u){
 const un=[],fin=i=>C[i]&&(P[i]||0)>=C[i][3],bur=BUREAU_().every(fin);
 C.forEach((c,i)=>{let ok;
  if(u.parcours==="module"&&u.modIdx!=null&&u.modIdx!==""&&C[+u.modIdx])ok=i===+u.modIdx&&(i!==MAINT_()||u.maintOk===1);
  else if(i===g(()=>FREE,-1))ok=true;
  else if(i===MAINT_())ok=u.maintOk===1;
  else if(AFTER().indexOf(i)>=0)ok=bur;
  else ok=true;
  if(ok)un.push(i)});
 return un;
}
function ensure(){
 const u=me();if(!isStudent(u))return null;
 if(Q&&Q.uid===u.id)return Q;
 Q=load(u.id)||{uid:u.id,rev:0,pend:false,resets:[],tries:0,next:0,state:"synced",consumed:{}};
 if(!Q.consumed)Q.consumed={};
 if(!u._off&&!Q.pend){Q.official={P:C.map(c=>c[4]),dn:Object.assign({},u.dn||{}),unlocked:localUnlocked(C.map(c=>c[4]),u),at:Date.now(),local:1}}  /* session chargée depuis le serveur = état officiel */
 else if(!Q.official){Q.official=null}
 if(Q.pend&&Q.snap&&mergedFor!==u.id)mergeLive(Q.snap);   /* progression hors ligne non envoyée : on la remet dans l'app */
 mergedFor=u.id;store();return Q;
}
function mergeLive(sn){
 const rs=(Q.resets||[]).map(r=>+r.i);
 C.forEach((c,i)=>{c[4]=rs.indexOf(i)>=0?(sn.P[i]||0):Math.max(c[4]||0,sn.P[i]||0)});
 try{rs.forEach(i=>{delete done[i]});Object.keys(sn.dn||{}).forEach(k=>{done[k]=1})}catch(e){}
 const u=me();if(u){u.P=C.map(c=>c[4])}
}
function applyOfficial(o){
 const rs=(Q.resets||[]).map(r=>+r.i);
 C.forEach((c,i)=>{if(rs.indexOf(i)<0&&+o.P[i]>c[4])c[4]=+o.P[i]});
 try{Object.keys(o.dn||{}).forEach(k=>{if(o.dn[k]&&rs.indexOf(+k)<0)done[k]=1})}catch(e){}
 const u=me();if(u)u.P=C.map(c=>c[4]);
}
function mark(force){
 const q=ensure();if(!q)return;const sn=snapshot();
 if(!force&&same(sn,q.snap))return;
 if(!q.snap&&q.official&&!force){ /* 1re fois : rien à envoyer si on est déjà au niveau officiel */
  const o=q.official,behind=sn.P.some((v,i)=>v>(o.P[i]||0))||Object.keys(sn.dn).some(k=>!(o.dn&&o.dn[k]));
  if(!behind){q.snap=sn;store();return}
 }
 q.snap=sn;q.rev++;q.pend=true;q.state="pending";q.sync_id=uuid();q.tries=0;q.next=0;store();paint();schedule();
}
function reset(i){const q=ensure();if(!q)return;q.resets=(q.resets||[]).filter(r=>+r.i!==+i);q.resets.push({i:+i,rev:q.rev+1});mark(true)}

/* ---------- envoi ---------- */
let tmr=null;const schedule=()=>{clearTimeout(tmr);tmr=setTimeout(()=>flush(),2500)};
async function rpc(name,body){return window.BTA_API("/rest/v1/rpc/"+name,{method:"POST",body:JSON.stringify(body)})}
async function flush(force){
 if(busy||navigator.onLine===false)return;
 const q=ensure();if(!q)return;
 try{await window.BTA_BOOT}catch(e){}
 const u=me();if(!isStudent(u)||u._off||typeof window.BTA_API!=="function"||!(window.BTA_TOKEN&&window.BTA_TOKEN()))return;
 if(!q.pend){if(force||!q.pulled||Date.now()-q.pulled>3e5){busy=true;try{const r=await rpc("bta_unlock_state",{tot:C.map(c=>c[3])});q.pulled=Date.now();await accept(q,r,null)}catch(e){}busy=false}return}
 if(!force&&(q.next||0)>Date.now())return;
 busy=true;q.state="sending";paint();
 const sent={rev:q.rev,resets:(q.resets||[]).filter(r=>r.rev<=q.rev).map(r=>+r.i)};
 try{
  const r=await rpc("bta_sync_push",{p:{sync_id:q.sync_id,device:dev(),P:q.snap.P,dn:q.snap.dn,tot:q.snap.tot,resets:sent.resets}});
  q.pulled=Date.now();await accept(q,r,sent);
 }catch(e){q.tries=(q.tries||0)+1;q.state="failed";q.err=String(e&&e.message||e).slice(0,160);q.next=Date.now()+Math.min(36e5,3e4*Math.pow(2,Math.min(q.tries,7)))}
 busy=false;store();paint();
}
async function accept(q,r,sent){
 if(!r||!Array.isArray(r.P)||!Array.isArray(r.unlocked))throw new Error("reponse_invalide");
 const prev=q.official,newly=prev&&prev.unlocked?r.unlocked.filter(i=>prev.unlocked.indexOf(i)<0):[];
 if(sent){q.resets=(q.resets||[]).filter(x=>sent.resets.indexOf(+x.i)<0||x.rev>sent.rev);
  if(q.rev===sent.rev){q.pend=false;q.state="synced";q.tries=0;q.err="";okAt=Date.now()}else{q.state="pending";q.tries=0}}
 q.official={P:r.P,dn:r.dn||{},unlocked:r.unlocked,at:Date.now()};
 applyOfficial(q.official);store();
 try{typeof render==="function"&&render()}catch(e){}
 if(newly.length){notify(T("Vita ny sync. Vonona ny module manaraka.","Sync terminée, module suivant prêt"));autoNext(true)}
 else autoNext(false);
}

/* ---------- verrouillage (restreint seulement) ---------- */
function blocked(i,u){
 if(!isStudent(u))return false;const q=(Q&&Q.uid===u.id)?Q:null;
 if(!q||!q.pend||!q.official||!q.official.unlocked)return false;
 return AFTER().indexOf(i)>=0&&q.official.unlocked.indexOf(i)<0;
}
const cac0=window.canAccessCourse;
if(typeof cac0==="function")window.canAccessCourse=function(i,u){const r=cac0.apply(this,arguments);return r&&blocked(i,u)?false:r};
const lr0=window.courseLockReason;
if(typeof lr0==="function")window.courseLockReason=function(i,u){const r=lr0.apply(this,arguments);if(r)return r;
 return blocked(i,u)?T("Mila Internet mba hanamarina ny fandrosoanao","Internet requis pour valider votre progression"):r};

/* ---------- notification locale ---------- */
let toastT=null;
async function notify(body){
 const title="Brieville Tech Academy";
 try{const LN=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.LocalNotifications;
  if(LN){let p=await LN.checkPermissions();if(p.display!=="granted")p=await LN.requestPermissions();
   if(p.display==="granted"){await LN.schedule({notifications:[{id:Math.floor(Date.now()/1000)%2147483000,title,body}]});return}}}catch(e){}
 try{if(typeof Notification!=="undefined"&&Notification.permission==="granted"){new Notification(title,{body,icon:"logo.jpg"});return}}catch(e){}
 const d=document.createElement("div");d.textContent="✅ "+body;d.style.cssText="position:fixed;left:16px;right:16px;bottom:84px;z-index:99999;background:#0b2a4d;color:#fff;border-radius:18px;padding:14px;font:600 14px system-ui;text-align:center";
 document.body.appendChild(d);clearTimeout(toastT);toastT=setTimeout(()=>d.remove(),6000);
}

/* ---------- téléchargement automatique du module suivant ---------- */
async function autoNext(trigger){
 const q=Q,u=me(),M=window.BTA_MODULES;if(!q||!M||window.BTA_AUTODL===false)return;
 try{
  if(!trigger&&window.BTA_EXAM&&u){ /* examen réussi (corrigé par le serveur) pas encore « consommé » */
   const at=await window.BTA_EXAM.attempts(u.id);
   for(const a of at)if(a.kind==="examen"&&a.sync&&a.sync.state==="synced"&&a.sync.result&&a.sync.result.passed&&!q.consumed[a.attempt_id]){q.consumed[a.attempt_id]=1;trigger=true}
   if(trigger)store();
  }
  if(!trigger)return;
  if(M.active&&M.active().length)return;
  if(navigator.connection&&navigator.connection.saveData)return;
  const cat=await M.catalog();if(!cat||!cat.length)return;
  let last=-1;for(let i=0;i<cat.length;i++){if((await M.status(cat[i]))!=="absent")last=i}
  if(last<0||last+1>=cat.length)return;
  const nx=cat[last+1];if((await M.status(nx))!=="absent")return;
  await M.download(nx);
 }catch(e){}
}

/* ---------- indicateur d'état (discret) ---------- */
function paint(){
 try{
  const u=me(),q=Q&&u&&Q.uid===u.id?Q:null,v=document.querySelector("#v");let el=document.getElementById("bs-st");
  const show=q&&(q.pend||q.state==="failed"||Date.now()-okAt<8000);
  const t=(typeof tab!=="undefined"?tab:null);
  if(!v||!show||(t!=="cours"&&t!=="home")){if(el)el.remove();return}
  let txt;
  if(q.state==="sending")txt=T("🔄 Synchronisation…","🔄 Synchronisation en cours…");
  else if(q.state==="failed")txt=T("⚠ Tsy lasa ny sync. Hamerina ho azy.","⚠ Échec de la synchronisation. Nouvel essai automatique.");
  else if(q.pend)txt=navigator.onLine===false?T("⏳ Miandry Internet hanamarina ny fandrosoana","⏳ En attente d'Internet pour valider votre progression"):T("⏳ Miandry sync…","⏳ Synchronisation en attente…");
  else txt=T("✅ Voasonia ny fandrosoana","✅ Progression synchronisée");
  if(!el){el=document.createElement("div");el.id="bs-st";el.style.cssText="font-size:12.5px;line-height:1.4;padding:8px 12px;border-radius:14px;margin:0 0 10px;background:var(--card);color:var(--mut)";
   const h=v.querySelector("h1");if(h&&h.parentNode===v)h.insertAdjacentElement("afterend",el);else v.insertBefore(el,v.firstChild)}
  el.textContent=txt;
 }catch(e){}
}

/* ---------- enveloppes ---------- */
const s0=window.save;
if(typeof s0==="function")window.save=function(){const r=s0.apply(this,arguments);try{mark()}catch(e){}return r};
const r0=window.render;
if(typeof r0==="function")window.render=function(){try{ensure()}catch(e){}const x=r0.apply(this,arguments);try{paint()}catch(e){}return x};
const lo0=window.logout;
if(typeof lo0==="function")window.logout=function(){Q=null;mergedFor=null;return lo0.apply(this,arguments)};

window.addEventListener("online",()=>{paint();setTimeout(()=>flush(true),1200)});
window.addEventListener("offline",paint);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(()=>flush(),800)});
setInterval(()=>flush(),60000);setTimeout(()=>flush(),3500);
if(window.BTA_EXAM&&window.BTA_EXAM.onSync)window.BTA_EXAM.onSync(a=>{if(a.sync&&a.sync.state==="synced")autoNext(false)});

window.BTA_SYNC={flush,reset,mark,state:()=>Q,blocked};
})();
