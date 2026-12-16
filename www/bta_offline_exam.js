/* BTA : quiz, exercices et examens HORS LIGNE (Phase 5). AJOUT SEUL : n'altère aucun fichier existant.
   Les fichiers JSON (quiz*.json, exercices*.json, examen*.json) voyagent AVEC le module (R2) : ils sont donc déjà sur le téléphone.
   - quiz      : 20 questions tirées au hasard dans le lot (ordre des réponses mélangé aussi), correction immédiate
   - exercices : QCM (simple/multiple) + réponses écrites, navigation libre, correction à la fin
   - examen    : chrono (échéance absolue, continue même si on quitte l'écran), aucune correction sur le téléphone ;
                 le SERVEUR corrige dès qu'Internet revient (RPC bta_attempt_submit, voir supabase/bta_attempts.sql)
   Sauvegarde automatique à chaque réponse ; reprise après fermeture ; envoi automatique (idempotent, délai croissant).
   Point d'entrée : BTA_EXAM.mount(el, ctx) appelé par bta_offline_ui.js. */
(function(){
const mg=()=>{try{return typeof F==="function"&&F(L)}catch(e){return false}};
const T=(a,b)=>mg()?a:b;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tr=x=>x&&typeof x==="object"?((mg()?(x.mg||x.fr):(x.fr||x.mg))||""):String(x==null?"":x);
const me=()=>{try{return typeof U!=="undefined"?U:null}catch(e){return null}};
const norm=s=>String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/\s+/g," ").trim();
const rnd=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1),t=a[i];a[i]=a[j];a[j]=t}return a};
const uuid=()=>crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const r=rnd(16);return(c==="x"?r:(r&3|8)).toString(16)});

/* ---------- stockage local (IndexedDB, repli localStorage) ---------- */
let dbp=null;
const db=()=>dbp||(dbp=new Promise((ok,ko)=>{if(typeof indexedDB==="undefined")return ko(new Error("idb"));const r=indexedDB.open("bta_exam",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}));
const lsGet=k=>{try{const v=localStorage.getItem("bta_ex_"+k);return v==null?undefined:JSON.parse(v)}catch(e){return undefined}};
const lsSet=(k,v)=>{try{v==null?localStorage.removeItem("bta_ex_"+k):localStorage.setItem("bta_ex_"+k,JSON.stringify(v))}catch(e){}};
async function get(k){let v;try{const d=await db();v=await new Promise((ok,ko)=>{const r=d.transaction("kv").objectStore("kv").get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)})}catch(e){}return v!==undefined?v:lsGet(k)}
async function put(k,v){
 try{const d=await db();await new Promise((ok,ko)=>{const t=d.transaction("kv","readwrite");v==null?t.objectStore("kv").delete(k):t.objectStore("kv").put(v,k);t.oncomplete=ok;t.onerror=t.onabort=()=>ko(t.error)});lsSet(k,null)}
 catch(e){lsSet(k,v)}
}
let chain=Promise.resolve();
const locked=fn=>{const p=chain.then(fn,fn);chain=p.catch(()=>{});return p};

/* ---------- lecture du fichier JSON ---------- */
const KINDS=["quiz","exercices","examen"];
function parse(txt){
 let d;try{d=JSON.parse(txt)}catch(e){throw new Error("json_invalide")}
 if(!d||!Array.isArray(d.questions)||!d.questions.length)throw new Error("aucune_question");
 if(KINDS.indexOf(d.type)<0)throw new Error("type_inconnu");
 const seen={},qs=d.questions.map((q,i)=>{
  const id=String(q&&q.id!=null?q.id:"");if(!id||seen[id])throw new Error("id_invalide_"+(i+1));seen[id]=1;
  const t=q.type==="texte"?"texte":"qcm",o={id,t,text:q.text,pts:+q.points>0?+q.points:1,explain:q.explain};
  if(t==="qcm"){
   if(!Array.isArray(q.options)||q.options.length<2)throw new Error("options_"+id);
   o.opts=q.options;o.multi=q.multi===true||Array.isArray(q.answer);
   o.ans=q.answer==null?null:(Array.isArray(q.answer)?q.answer:[q.answer]).map(Number);
  }else o.ans=q.answer==null?null:(Array.isArray(q.answer)?q.answer:[q.answer]).map(String);
  return o});
 return{kind:d.type,title:d.title,intro:d.intro,qs,pass:+d.pass_pct>0?+d.pass_pct:70,
  dur:d.type==="examen"?(+d.duration_min>0?+d.duration_min:30):0,
  count:d.type==="quiz"?(+d.count>0?+d.count:20):qs.length,max:+d.max_attempts>0?+d.max_attempts:(d.type==="examen"?1:0),course:d.course_idx==null||d.course_idx===""?null:+d.course_idx};
}
function good(q,a){ /* true / false / null (pas de corrigé local) */
 if(!q.ans)return null;if(a==null||a===""||(Array.isArray(a)&&!a.length))return false;
 if(q.t==="texte")return q.ans.some(x=>norm(x)===norm(a));
 return[...new Set(a)].sort().join()===[...new Set(q.ans)].sort().join();
}

/* ---------- tentatives enregistrées + envoi automatique ---------- */
const kAtt=(u,id)=>"att/"+u+"/"+id,kIdx=u=>"idx/"+u,kDr=(u,m,v,p)=>"dr/"+u+"/"+m+"/"+v+"/"+p;
const inflight={},subs=new Set();
const emit=a=>subs.forEach(f=>{try{f(a)}catch(e){}});
async function saveAtt(a){await put(kAtt(a.uid,a.attempt_id),a)}
async function listAtt(u,m,item){
 const ix=(await get(kIdx(u)))||[],out=[];
 for(const e of ix.filter(e=>e.m===m&&e.p===item).slice(-6).reverse()){const a=await get(kAtt(u,e.id));if(a)out.push(a)}
 return out;
}
/* tentatives "utilisées" : une tentative d'examen ÉCHOUÉE dont le module a été remis à 0 ne compte plus (nouveau cycle) */
async function countAtt(u,m,v,item){let n=0;
 for(const e of((await get(kIdx(u)))||[]).filter(e=>e.m===m&&e.v===v&&e.p===item)){const a=await get(kAtt(u,e.id));if(!a)continue;
  const r=a.sync&&a.sync.state==="synced"?a.sync.result:null;
  if(a.kind==="examen"&&r&&r.status!=="refusee"&&r.passed===false&&a.reset_done)continue;n++}
 return n}
/* examen raté : le module (cours) repart à 0 % et tous les quiz sont à refaire */
function resetCourse(i){
 try{if(i==null||!(i>=0)||typeof C==="undefined"||!C[i])return false;
  Object.keys(done||{}).forEach(k=>{if(k==String(i)||k.indexOf(i+"-")===0||k.indexOf(i+"_")===0)delete done[k]});
  C[i][4]=0;if(U){U.P=Array.isArray(U.P)&&U.P.length?U.P:C.map(c=>c[4]);U.P[i]=0}
  try{delete QSC[i]}catch(e){}try{save()}catch(e){}try{window.BTA_SYNC&&window.BTA_SYNC.reset(i)}catch(e){}try{render()}catch(e){}return true}
 catch(e){return false}
}
const payload=a=>({attempt_id:a.attempt_id,module_id:a.module_id,version:a.version,item:a.item,kind:a.kind,questions:a.questions,answers:a.answers,raw:a.raw,started_at:a.started_at,finished_at:a.finished_at,duration_s:a.duration_s});
let sending=false;
async function flush(force){
 if(sending||(typeof navigator!=="undefined"&&navigator.onLine===false))return;
 try{await window.BTA_BOOT}catch(e){}
 const u=me();if(!u||!u.id||u._off||typeof window.BTA_API!=="function"||!(window.BTA_TOKEN&&window.BTA_TOKEN()))return;
 sending=true;
 try{
  const ix=(await get(kIdx(u.id)))||[];
  for(const e of ix){
   const a=await get(kAtt(u.id,e.id));if(!a||!a.sync||a.sync.state==="synced"||(!force&&(a.sync.next||0)>Date.now()))continue;
   inflight[a.attempt_id]=1;emit(a);
   try{
    const r=await window.BTA_API("/rest/v1/rpc/bta_attempt_submit",{method:"POST",body:JSON.stringify({p:payload(a)})});
    a.sync={state:"synced",at:Date.now(),tries:(a.sync.tries||0)+1,result:r};
    if(a.kind==="examen"&&r&&r.status!=="refusee"&&r.passed===false&&!a.reset_done){a.reset_done=1;if(a.course_idx!=null)resetCourse(a.course_idx)}
   }catch(x){
    const n=(a.sync.tries||0)+1;
    a.sync={state:"failed",tries:n,err:String(x&&x.message||x).slice(0,160),next:Date.now()+Math.min(36e5,3e4*Math.pow(2,Math.min(n,7)))};
   }
   delete inflight[a.attempt_id];await saveAtt(a);emit(a);
  }
 }catch(e){}finally{sending=false}
}
window.addEventListener("online",()=>setTimeout(()=>flush(true),1200)); /* retour d'Internet : on ignore le délai croissant */
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(flush,800)});
setInterval(flush,60000);setTimeout(flush,4000);

/* ---------- horloge d'examen : échéance absolue, jamais en arrière ---------- */
function clock(d){const n=Date.now()+(d.skew||0);if(n<(d.last||0)){d.skew=(d.skew||0)+(d.last-n);return d.last}d.last=n;return n}
const mmss=s=>{s=Math.max(0,s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return(h?h+":":"")+String(m).padStart(h?2:1,"0")+":"+String(s%60).padStart(2,"0")};

/* ---------- styles ---------- */
const css=document.createElement("style");
css.textContent=`.ex-c{background:var(--card);border-radius:24px;padding:16px;margin-bottom:10px}
.ex-c h2{font-size:18px;margin:0 0 6px;overflow-wrap:anywhere}.ex-c p{font-size:13.5px;line-height:1.45;color:var(--mut);margin:6px 0}
.ex-tag{display:inline-block;border-radius:99px;padding:3px 10px;font:600 12px system-ui;background:var(--b);color:#0b2a4d;margin-right:6px}
.ex-b{border:0;border-radius:99px;padding:11px 18px;background:var(--navy);color:#fff;font:600 14px system-ui;cursor:pointer}
.ex-b.s{background:rgba(128,128,128,.18);color:var(--tx)}.ex-b[disabled]{opacity:.4;cursor:default}
.ex-r{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center}
.ex-top{display:flex;align-items:center;justify-content:space-between;gap:10px;font:600 14px system-ui;margin-bottom:4px}
.ex-ch{padding:5px 12px;border-radius:99px;background:var(--y);font-variant-numeric:tabular-nums}.ex-ch.w{background:#fecaca;color:#7f1d1d}
.ex-qt{font:600 16px/1.4 system-ui;margin:8px 0 12px;overflow-wrap:anywhere;white-space:pre-wrap}
.ex-o{font-family:inherit;display:flex;gap:10px;align-items:flex-start;padding:12px;border-radius:16px;border:2px solid rgba(128,128,128,.25);margin-bottom:8px;cursor:pointer;font-size:14.5px;line-height:1.4;overflow-wrap:anywhere}
.ex-o .k{flex:none;width:22px;text-align:center}.ex-o.on{border-color:var(--navy);background:rgba(11,42,77,.08)}
.ex-o.ok{border-color:#16a34a;background:rgba(22,163,74,.14)}.ex-o.ko{border-color:#dc2626;background:rgba(220,38,38,.12)}.ex-o.lk{cursor:default}
.ex-in{width:100%;box-sizing:border-box;border-radius:16px;border:2px solid rgba(128,128,128,.3);padding:12px;font:15px system-ui;background:var(--bg);color:var(--tx);min-height:84px;resize:vertical}
.ex-fb{margin-top:8px;padding:10px 12px;border-radius:14px;font-size:13.5px;line-height:1.45;background:rgba(128,128,128,.12)}.ex-fb.ok{background:rgba(22,163,74,.14)}.ex-fb.ko{background:rgba(220,38,38,.12)}
.ex-st{display:flex;gap:6px;overflow-x:auto;padding:8px 0;-webkit-overflow-scrolling:touch}
.ex-st button{flex:none;min-width:34px;height:34px;border-radius:50%;border:2px solid rgba(128,128,128,.3);background:transparent;color:var(--tx);font:600 13px system-ui;cursor:pointer}
.ex-st button.dn{background:var(--g);color:#0b2a4d;border-color:transparent}.ex-st button.cu{border-color:var(--navy)}
.ex-big{font:700 38px system-ui;text-align:center;margin:6px 0}.ex-sy{font-size:12.5px;color:var(--mut);margin-top:8px}
.ex-h{display:flex;gap:8px;justify-content:space-between;padding:9px 0;border-top:1px solid rgba(128,128,128,.2);font-size:13px;line-height:1.4}.ex-h:first-of-type{border-top:0}
.ex-rv{border-top:1px solid rgba(128,128,128,.2);padding:10px 0;font-size:13.5px;line-height:1.45}.ex-rv:first-of-type{border-top:0}`;
document.head.appendChild(css);

/* ---------- écran ---------- */
function mount(el,ctx){
 const uid=(me()||{}).id||"x",mid=ctx.moduleId,ver=ctx.version,path=ctx.path;
 let P=null,by={},d=null,A=null,hist=[],usedN=0,view="load",timer=null,fin=false,gone=false,svT=null,msg="";
 const Q=i=>by[d.order[i]];
 const dkey=()=>kDr(uid,mid,ver,path);
 const save=(now)=>{if(fin||!d)return;clearTimeout(svT);if(now)return put(dkey(),d);svT=setTimeout(()=>{if(!fin&&d)put(dkey(),d)},300)};
 const syncTxt=a=>{const s=a.sync||{};
  if(s.state==="synced")return T("✅ Voaray sy voamarina ny serivera","✅ Reçu et corrigé par le serveur");
  if(inflight[a.attempt_id])return T("🔄 Alefa any amin'ny serivera…","🔄 Envoi en cours…");
  if(s.state==="failed")return(navigator.onLine===false?T("⏳ Miandry Internet","⏳ En attente d'Internet"):T("⚠ Tsy lasa. Hamerina ho azy.","⚠ Échec. Nouvel essai automatique."));
  return T("⏳ Miandry Internet halefa","⏳ En attente d'envoi (Internet)");
 };
 const resLine=a=>{
  const r=a.sync&&a.sync.state==="synced"?a.sync.result:null;
  if(r&&r.status==="hors_delai")return T("Lany ny fotoana · 0","Hors délai · 0");
  if(r&&r.status==="refusee")return T("Tsy nekena (fanandramana lany)","Refusée (tentatives épuisées)");
  const x=r&&r.max?r:a.local;
  if(x)return Math.round(x.pct)+"% · "+x.score+"/"+x.max+(x.passed?" ✅":" ❌")+(r?"":" ("+T("vonjimaika","provisoire")+")");
  return T("Miandry ny fanamarinana avy amin'ny serivera","En attente de correction par le serveur");
 };
 const kindTxt=k=>k==="quiz"?"🎯 Quiz":k==="examen"?"📝 Examen":"✍️ "+T("Exercices","Exercices");

 async function init(){
  try{
   P=parse(await ctx.blob.text());P.qs.forEach(q=>by[q.id]=q);
   d=await get(dkey());if(d&&(d.kind!==P.kind||!d.order||d.order.some(i=>!by[i])))d=null;
   hist=await listAtt(uid,mid,path);usedN=await countAtt(uid,mid,ver,path);
   if(d&&P.kind==="examen"&&clock(d)>=d.dl){await finish("temps");return}
   view="start";
  }catch(e){view="err";msg=String(e&&e.message||e)}
  if(!gone)draw();
 }
 function begin(){
  const ids=P.qs.map(q=>q.id),o=P.kind==="quiz"?shuffle(ids).slice(0,P.count):ids,op={};
  if(P.kind==="quiz")P.qs.forEach(q=>{if(q.t==="qcm")op[q.id]=shuffle(q.opts.map((_,i)=>i))});
  d={id:uuid(),uid,mid,v:ver,path,kind:P.kind,order:o,op,ans:{},fb:{},cur:0,iso0:new Date().toISOString(),t0:0,last:0,skew:0,dl:0};
  d.t0=clock(d);if(P.kind==="examen")d.dl=d.t0+P.dur*60000;
  save(true);run();
 }
 function run(){view="run";fin=false;draw();clearInterval(timer);timer=setInterval(tick,1000)}
 function tick(){
  if(!d||fin||gone)return;
  const n=clock(d);
  if(P.kind==="examen"){
   const rem=Math.max(0,Math.ceil((d.dl-n)/1000)),c=document.getElementById("ex-ch");
   if(c){c.textContent="⏱ "+mmss(rem);c.className="ex-ch"+(rem<=300?" w":"")}
   if(rem<=0)finish("temps");
  }
 }
 async function finish(reason){
  if(fin)return;fin=true;clearInterval(timer);clearTimeout(svT);
  const now=clock(d),dur=Math.max(0,Math.round((now-d.t0)/1000)),answers={},raw={};
  for(const id of d.order){const q=by[id],x=d.ans[id];if(x==null||x===""||(Array.isArray(x)&&!x.length))continue;
   if(q.t==="texte"){answers[id]=norm(x);raw[id]=String(x).slice(0,2000)}else answers[id]=[...new Set(x)].sort((a,b)=>a-b)}
  let local=null;
  if(P.kind!=="examen"){let sc=0,mx=0;for(const id of d.order){const q=by[id];mx+=q.pts;if(good(q,d.ans[id])===true)sc+=q.pts}
   const pct=mx?Math.round(1000*sc/mx)/10:0;local={score:sc,max:mx,pct,passed:pct>=P.pass}}
  A={course_idx:P.course,attempt_id:d.id,uid,module_id:mid,version:ver,item:path,kind:P.kind,title:tr(P.title),questions:d.order,answers,raw,
   started_at:d.iso0,finished_at:new Date().toISOString(),duration_s:P.kind==="examen"?Math.min(dur,Math.ceil(P.dur*60)):dur,reason,local,sync:{state:"pending",tries:0,next:0}};
  await locked(async()=>{
   await saveAtt(A);const ix=(await get(kIdx(uid)))||[];ix.push({id:A.attempt_id,m:mid,v:ver,p:path});await put(kIdx(uid),ix);await put(dkey(),null);
  });
  A.draft=d;d=null;hist=await listAtt(uid,mid,path);usedN=await countAtt(uid,mid,ver,path);
  view="end";if(!gone)draw();
  flush();
 }
 const onSync=a=>{if(gone)return;if(view==="end"&&A&&a.attempt_id===A.attempt_id){A.sync=a.sync;draw()}else if(view==="start"){listAtt(uid,mid,path).then(h=>{hist=h;if(view==="start"&&!gone)draw()})}};
 subs.add(onSync);
 const onVis=()=>{if(!document.hidden){tick();if(d&&!fin)save(true)}};
 document.addEventListener("visibilitychange",onVis);window.addEventListener("pagehide",()=>{if(d&&!fin)save(true)});

 /* ----- rendu ----- */
 function startHTML(){
  const nq=P.kind==="quiz"?Math.min(P.count,P.qs.length):P.qs.length;
  const used=hist.length,left=P.max?Math.max(0,P.max-usedN):1;
  let h=`<div class="ex-c"><span class="ex-tag">${kindTxt(P.kind)}</span><h2>${E(tr(P.title)||ctx.title)}</h2>`;
  if(P.intro)h+=`<p>${E(tr(P.intro))}</p>`;
  h+=`<p>${nq} ${T("fanontaniana","questions")}`+(P.kind==="quiz"?` · ${T("voafidy kisendrasendra","tirées au hasard")}`:"")+(P.kind==="examen"?` · ⏱ ${P.dur} min`:"")+` · ${T("fahazoana","réussite")} ${P.pass}%`+(P.max?` · ${P.max} ${T("fanandramana ihany","tentative(s) maximum")}`:"")+`</p>`;
  if(P.kind==="examen")h+=`<p><b>${T("Fanandramana iray ihany. Raha tsy mahazo "+P.pass+"% ianao dia miverina 0% ny module ary averina atao ny quiz rehetra.","Une seule tentative. Sous "+P.pass+" %, le module repart à 0 % et tous les quiz sont à refaire.")}</b></p><p>${T("Rehefa tapitra ny fotoana dia alefa ho azy ny valinao. Tsy mijanona ny chrono na dia miala amin'ity efijery ity aza. Ny serivera no manamarina rehefa misy Internet.","À la fin du temps, vos réponses sont envoyées automatiquement. Le chrono ne s'arrête pas si vous quittez cet écran. Le serveur corrige dès qu'Internet est disponible.")}</p>`;
  if(d){const done=Object.keys(d.ans).length;h+=`<p><b>${T("Misy fanandramana tsy vita:","Tentative en cours :")}</b> ${done}/${d.order.length} ${T("voavaly","répondues")}`+(P.kind==="examen"?` · ⏱ ${mmss(Math.ceil((d.dl-clock(d))/1000))}`:"")+`</p><div class="ex-r"><button class="ex-b" data-a="resume">${T("Hanohy","Reprendre")}</button></div>`}
  else if(left<=0)h+=`<p><b>${T("Efa nanao ny fanandramana. Miandry ny valiny avy amin'ny serivera (mila Internet).","Tentative déjà passée. En attente du résultat du serveur (Internet requis).")}</b></p>`;
  else h+=`<div class="ex-r"><button class="ex-b" data-a="begin">${used?T("Hanandrana indray","Nouvelle tentative"):T("Atombohy","Commencer")}</button></div>`;
  h+=`</div>`;
  if(hist.length)h+=`<div class="ex-c"><b style="font-size:14px">${T("Fanandramana teo aloha","Tentatives précédentes")}</b><div style="margin-top:6px">`+hist.map(a=>`<div class="ex-h"><span>${new Date(a.finished_at).toLocaleString()}<br><small style="color:var(--mut)">${syncTxt(a)}</small></span><b style="text-align:right">${E(resLine(a))}</b></div>`).join("")+`</div></div>`;
  return h;
 }
 function qHTML(){
  const q=Q(d.cur),a=d.ans[q.id],lk=P.kind==="quiz"&&d.fb[q.id],ex=P.kind==="examen";
  let h=`<div class="ex-c"><div class="ex-qt">${E(tr(q.text))}</div>`;
  if(q.t==="qcm"){
   const perm=d.op[q.id]||q.opts.map((_,i)=>i);
   h+=perm.map(oi=>{const on=Array.isArray(a)&&a.indexOf(oi)>=0;let c="ex-o"+(on?" on":"")+(lk?" lk":"");
    if(lk&&q.ans){if(q.ans.indexOf(oi)>=0)c+=" ok";else if(on)c+=" ko"}
    return `<div class="${c}" data-a="opt" data-i="${oi}"><span class="k">${q.multi?(on?"☑":"☐"):(on?"◉":"○")}</span><span>${E(tr(q.opts[oi]))}</span></div>`}).join("");
   if(q.multi&&!lk)h+=`<p style="font-size:12px">${T("Azonao safidina maro.","Plusieurs réponses possibles.")}</p>`;
  }else h+=`<textarea class="ex-in" id="ex-tx" ${lk?"disabled":""} placeholder="${T("Soraty eto ny valinao","Écrivez votre réponse")}">${E(a||"")}</textarea>`;
  if(lk){const g=good(q,a);
   h+=`<div class="ex-fb ${g?"ok":"ko"}"><b>${g?T("Marina!","Correct !"):T("Diso.","Incorrect.")}</b>`;
   if(!g&&q.ans)h+=` ${T("Valiny:","Réponse :")} ${E(q.t==="texte"?q.ans.join(" / "):q.ans.map(i=>tr(q.opts[i])).join(" ; "))}`;
   if(q.explain)h+=`<br>${E(tr(q.explain))}`;h+=`</div>`;
  }else if(P.kind==="quiz"&&(q.multi||q.t==="texte"))h+=`<div class="ex-r"><button class="ex-b" data-a="check">${T("Hamarino","Valider")}</button></div>`;
  return h+`</div>`;
 }
 function runHTML(){
  const n=d.order.length,last=d.cur===n-1,lk=P.kind==="quiz"&&d.fb[Q(d.cur).id];
  let h=`<div class="ex-top"><span>${kindTxt(P.kind)} · ${d.cur+1}/${n}</span>`+(P.kind==="examen"?`<span class="ex-ch" id="ex-ch">⏱ ${mmss(Math.ceil((d.dl-clock(d))/1000))}</span>`:"")+`</div>`;
  h+=`<div class="bar"><i style="width:${Math.round(100*(d.cur+(lk?1:0))/n)}%"></i></div>`;
  if(P.kind!=="quiz")h+=`<div class="ex-st">`+d.order.map((id,i)=>{const x=d.ans[id],ok=!(x==null||x===""||(Array.isArray(x)&&!x.length));return `<button class="${(ok?"dn ":"")+(i===d.cur?"cu":"")}" data-a="go" data-i="${i}">${i+1}</button>`}).join("")+`</div>`;
  h+=qHTML();
  h+=`<div class="ex-r">`;
  if(P.kind!=="quiz"&&d.cur>0)h+=`<button class="ex-b s" data-a="prev">‹ ${T("Teo aloha","Précédent")}</button>`;
  if(P.kind==="quiz"){if(lk)h+=last?`<button class="ex-b" data-a="end">${T("Hijery ny valiny","Voir le résultat")}</button>`:`<button class="ex-b" data-a="next">${T("Manaraka","Suivant")} ›</button>`}
  else h+=last?`<button class="ex-b" data-a="end">${T("Ataovy vita","Terminer")}</button>`:`<button class="ex-b" data-a="next">${T("Manaraka","Suivant")} ›</button>`;
  return h+`</div>`;
 }
 function endHTML(){
  const ex=P.kind==="examen",r=A.sync&&A.sync.state==="synced"?A.sync.result:null,x=r&&r.max?r:A.local;
  let h=`<div class="ex-c"><span class="ex-tag">${kindTxt(P.kind)}</span><h2>${E(tr(P.title)||ctx.title)}</h2>`;
  if(A.reason==="temps")h+=`<p><b>${T("Lany ny fotoana: alefa ho azy ny valinao.","Temps écoulé : vos réponses ont été envoyées automatiquement.")}</b></p>`;
  if(x&&!(r&&r.status==="hors_delai")){h+=`<div class="ex-big">${Math.round(x.pct)}%</div><p style="text-align:center">${x.score}/${x.max} · ${x.passed?T("✅ Nandalo","✅ Réussi"):T("❌ Tsy nandalo","❌ Non réussi")}${r?"":" · "+T("vonjimaika","provisoire")}</p>`}
  else if(r&&r.status==="hors_delai")h+=`<p><b>${T("Lany ny fotoana nomena: 0.","Délai maximal dépassé : 0.")}</b></p>`;
  else h+=`<p><b>${T("Voaray ny valinao.","Vos réponses sont enregistrées.")}</b> ${T("Hiseho eto ny naotinao rehefa voamarina avy amin'ny serivera (mila Internet).","Votre note s'affichera ici dès que le serveur l'aura corrigée (Internet requis).")}</p>`;
  if(ex&&r&&r.status!=="refusee"&&r.passed===false)h+=`<p><b>${T("Tsy nahatratra "+P.pass+"%: niverina 0% ny module ary tsy maintsy averina atao ny quiz rehetra.","Moins de "+P.pass+" % : le module repart à 0 % et tous les quiz sont à refaire.")}</b></p>`;
  h+=`<div class="ex-sy">${syncTxt(A)}</div><div class="ex-r"><button class="ex-b s" data-a="home">${T("Hiverina","Retour")}</button></div></div>`;
  if(!ex&&A.draft){
   h+=`<div class="ex-c"><b style="font-size:14px">${T("Fanitsiana","Correction")}</b>`+A.questions.map((id,i)=>{
    const q=by[id],a=A.draft.ans[id],g=good(q,a),ok=g===true;
    const mine=q.t==="texte"?(a||"—"):((a||[]).map(k=>tr(q.opts[k])).join(" ; ")||"—");
    const cor=q.ans?(q.t==="texte"?q.ans.join(" / "):q.ans.map(k=>tr(q.opts[k])).join(" ; ")):"";
    return `<div class="ex-rv"><b>${i+1}. ${ok?"✅":"❌"} ${E(tr(q.text))}</b><br>${T("Valinao:","Votre réponse :")} ${E(mine)}`+(!ok&&cor?`<br>${T("Valiny marina:","Bonne réponse :")} ${E(cor)}`:"")+(q.explain?`<br><i>${E(tr(q.explain))}</i>`:"")+`</div>`}).join("")+`</div>`;
  }
  return h;
 }
 function draw(){
  if(gone||!el)return;
  if(view==="load")el.innerHTML=`<div class="bo-em">…</div>`;
  else if(view==="err")el.innerHTML=`<div class="bo-em">${T("Tsy azo vakiana ity rakitra ity: ","Fichier illisible : ")}${E(msg)}</div>`;
  else if(view==="start")el.innerHTML=startHTML();
  else if(view==="run")el.innerHTML=runHTML();
  else el.innerHTML=endHTML();
 }
 el.onclick=async ev=>{
  const b=ev.target.closest("[data-a]");if(!b||!el.contains(b))return;const a=b.dataset.a;
  if(a==="begin"){
   if(P.kind==="examen"&&!confirm(T("Hanomboka ny chrono ("+P.dur+" min) ary tsy azo atsahatra. Hanomboka?","Le chrono ("+P.dur+" min) démarre et ne peut pas être arrêté. Commencer ?")))return;
   if(P.max&&(await countAtt(uid,mid,ver,path))>=P.max)return;
   begin();return}
  if(a==="resume"){run();return}
  if(a==="home"){view="start";A=null;(async()=>{hist=await listAtt(uid,mid,path);usedN=await countAtt(uid,mid,ver,path);d=await get(dkey());draw()})();return}
  if(view!=="run"||!d)return;
  const q=Q(d.cur),lk=P.kind==="quiz"&&d.fb[q.id];
  if(a==="opt"){if(lk)return;const i=+b.dataset.i;
   if(q.multi){const s=new Set(d.ans[q.id]||[]);s.has(i)?s.delete(i):s.add(i);d.ans[q.id]=[...s]}
   else{d.ans[q.id]=[i];if(P.kind==="quiz")d.fb[q.id]=1}
   save(true);draw();return}
  if(a==="check"){const x=d.ans[q.id];if(q.t==="texte"?!String(x||"").trim():!(x&&x.length))return;d.fb[q.id]=1;save(true);draw();return}
  if(a==="go"){d.cur=+b.dataset.i;save();draw();return}
  if(a==="prev"){if(d.cur>0){d.cur--;save();draw()}return}
  if(a==="next"){if(d.cur<d.order.length-1){d.cur++;save();draw()}return}
  if(a==="end"){
   if(P.kind!=="quiz"){const miss=d.order.filter(id=>{const x=d.ans[id];return x==null||x===""||(Array.isArray(x)&&!x.length)}).length;
    if(!confirm((miss?T("Mbola misy fanontaniana "+miss+" tsy voavaly. ","Il reste "+miss+" question(s) sans réponse. "):"")+T("Hatapaka ve ny fanandramana?","Terminer la tentative ?")))return}
   await finish("manuel")}
 };
 el.oninput=ev=>{if(ev.target.id!=="ex-tx"||view!=="run"||!d)return;d.ans[Q(d.cur).id]=ev.target.value;save()};
 init();
 return{
  leave(){if(view==="run"&&d&&P.kind==="examen"&&!fin)return confirm(T("Mbola mandeha ny chrono na dia mivoaka aza ianao. Hivoaka?","Le chrono continue même si vous quittez. Quitter ?"));return true},
  destroy(){gone=true;clearInterval(timer);clearTimeout(svT);if(d&&!fin)put(dkey(),d);subs.delete(onSync);document.removeEventListener("visibilitychange",onVis)}
 };
}

window.BTA_EXAM={mount,flush,parse,norm,onSync:f=>subs.add(f),attempts:async u=>{const ix=(await get(kIdx(u)))||[],o=[];for(const e of ix){const a=await get(kAtt(u,e.id));if(a)o.push(a)}return o}};
})();
