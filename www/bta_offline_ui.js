/* BTA : écran « Modules » hors ligne pour l'élève (Phase 4). AJOUT SEUL : n'altère aucun fichier existant.
   Dépend de bta_offline_modules.js (window.BTA_MODULES). Point d'entrée : carte « Modules hors ligne » en haut de l'onglet Cours.
   - liste des modules (catalogue en cache si hors ligne), statut : à télécharger / installé / mise à jour
   - téléchargement avec progression (un seul à la fois), reprise automatique après coupure
   - lecture hors ligne : PDF (pdf.js local, voir pdfjs/), vidéo, audio ; reprise de lecture (page / minute) */
(function(){
const M=()=>window.BTA_MODULES;
const mg=()=>{try{return typeof F==="function"&&F(L)}catch(e){return false}};
const T=(a,b)=>mg()?a:b;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const me=()=>{try{return typeof U!=="undefined"?U:null}catch(e){return null}};
const okUser=()=>{const u=me();return !!u&&(u.role==="admin"||u.status==="approved")};
const curTab=()=>{try{return tab}catch(e){return null}};
const curView=()=>{try{return view}catch(e){return null}};

const css=document.createElement("style");
css.textContent=`.bo-t{display:flex;align-items:center;gap:10px;margin-bottom:12px}.bo-t h1{flex:1;font-size:22px}
.bo-m{background:var(--card);border-radius:24px;padding:14px;margin-bottom:10px}
.bo-h{display:flex;align-items:center;gap:12px;cursor:pointer}.bo-h .ic{width:46px;height:46px;border-radius:16px;display:grid;place-items:center;font-size:22px;background:var(--b);flex:none}
.bo-h>div{flex:1;min-width:0}.bo-h b{display:block;font-size:15px;overflow-wrap:anywhere}.bo-h small{display:block;color:var(--mut);font-size:12px;margin-top:2px}
.bo-a{border:0;border-radius:99px;padding:9px 14px;background:var(--navy);color:#fff;font:600 13px system-ui;cursor:pointer;flex:none;white-space:nowrap}
.bo-a.s{background:rgba(128,128,128,.18);color:var(--tx)}.bo-a[disabled]{opacity:.45;cursor:default}
.bo-p{margin-top:10px}.bo-p .bar{margin-top:4px}.bo-p small{font-size:12px;color:var(--mut)}
.bo-e{margin-top:8px;font-size:12.5px;color:#b91c1c}
.bo-f{display:flex;align-items:center;gap:10px;padding:11px 4px;border-top:1px solid rgba(128,128,128,.2);cursor:pointer}.bo-f:first-child{border-top:0}
.bo-f span.i{font-size:22px;width:30px;text-align:center}.bo-f div{flex:1;min-width:0}.bo-f b{display:block;font-size:14px;overflow-wrap:anywhere}.bo-f small{color:var(--mut);font-size:12px}
.bo-f.x{opacity:.5;cursor:default}
.bo-em{text-align:center;color:var(--mut);padding:30px 10px;font-size:14px;line-height:1.5}
.bo-v video{width:100%;border-radius:20px;background:#000;max-height:60vh}.bo-v audio{width:100%;margin-top:14px}
.bo-au{background:var(--card);border-radius:24px;padding:26px 14px;text-align:center}.bo-au .big{font-size:56px}
.bo-pc{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:8px;flex-wrap:wrap}
.bo-pc button{border:0;border-radius:99px;min-width:42px;height:42px;padding:0 12px;background:var(--card);color:var(--tx);font:600 16px system-ui;cursor:pointer}.bo-pc button[disabled]{opacity:.4}
.bo-pc span{font-size:13px;color:var(--mut);min-width:64px;text-align:center}
.bo-pb{overflow:auto;border-radius:16px;background:#fff;max-height:calc(100vh - 230px);-webkit-overflow-scrolling:touch}.bo-pb canvas{display:block}
.bo-nt{color:var(--mut);font-size:12.5px;margin-top:10px;line-height:1.4}`;
document.head.appendChild(css);

/* ---------- état ---------- */
const S={mods:null,st:{},ins:{},dl:{},busy:null,sel:null,rd:null,loading:false,tok:0};

/* ---------- utilitaires ---------- */
const sz=n=>{n=+n||0;return n>=1073741824?(n/1073741824).toFixed(1)+" Go":n>=1048576?(n/1048576).toFixed(n>=10485760?0:1)+" Mo":Math.max(1,Math.round(n/1024))+" Ko"};
const EXT={pdf:["pdf","application/pdf"],mp4:["video","video/mp4"],webm:["video","video/webm"],m4v:["video","video/mp4"],mkv:["video","video/x-matroska"],mov:["video","video/quicktime"],
 mp3:["audio","audio/mpeg"],m4a:["audio","audio/mp4"],aac:["audio","audio/aac"],ogg:["audio","audio/ogg"],oga:["audio","audio/ogg"],opus:["audio","audio/ogg"],wav:["audio","audio/wav"]};
const info=p=>{const e=String(p).split(".").pop().toLowerCase(),x=EXT[e];
 if(e==="json"&&/^(quiz|exercice|examen)/i.test(String(p)))return{k:"exam",mime:"application/json",sub:/^quiz/i.test(p)?"quiz":/^examen/i.test(p)?"examen":"exercices"}; /* Phase 5 */
 return x?{k:x[0]==="pdf"?"pdf":x[0],mime:x[1]}:{k:"other",mime:"application/octet-stream"}};
const ico={pdf:"📄",video:"🎬",audio:"🎧",exam:"✍️",other:"📎"};
const mid=m=>m.module_id||m.id;
const mtitle=m=>m.title||m.titre||mid(m);
const mfiles=m=>Array.isArray(m.files)?m.files:[];
const mtot=m=>+m.total_size||mfiles(m).reduce((a,f)=>a+(+f.size||0),0);
const rk=(id,p)=>"bta_rd_"+((me()||{}).id||"x")+"/"+id+"/"+p;
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function errMsg(e){
 const c=e&&(e.code||e.message)||"";
 if(c==="espace_insuffisant")return T("Tsy ampy ny toerana ao amin'ny findainao. Fafao ny rakitra tsy ilaina.","Espace insuffisant sur le téléphone. Supprimez des fichiers inutiles.");
 if(c==="non_connecte")return T("Midira amin'ny kaontinao aloha.","Connectez-vous à votre compte d'abord.");
 if(c==="fichier_corrompu")return T("Simba ny rakitra voaray (SHA-256). Avereno ny fampidinana.","Fichier reçu corrompu (SHA-256). Relancez le téléchargement.");
 if(/^http_40[13]/.test(c))return T("Tsy navela ny fidirana. Voamarina ve ny kaontinao?","Accès refusé. Votre compte est-il approuvé ?");
 if(/^http_404/.test(c))return T("Tsy hita ny module (mety tsy mbola navoaka).","Module introuvable (peut-être pas encore publié).");
 if(/^http_/.test(c)||c==="reponse_vide")return T("Olana tamin'ny serivery. Andramo indray afaka kelikely.","Erreur serveur. Réessayez dans un moment.");
 if(e instanceof TypeError||/fetch|network|load failed/i.test(String(e&&e.message)))return T("Tsy misy Internet. Hotohizana avy amin'ny toerana nijanonana ny fampidinana.","Pas d'Internet. Le téléchargement reprendra là où il s'est arrêté.");
 return T("Tsy nahomby: ","Échec : ")+String(c||e);
}

/* ---------- données ---------- */
async function refreshOne(m){const id=mid(m);try{S.st[id]=await M().status(m)}catch(e){S.st[id]="absent"}try{S.ins[id]=await M().installed(id)}catch(e){S.ins[id]=null}}
async function load(){
 if(!M())return;
 S.loading=true;paint();
 try{S.mods=(await M().catalog())||[];for(const m of S.mods)await refreshOne(m)}catch(e){S.mods=S.mods||[]}
 S.loading=false;paint();
}
function paint(){if(curTab()==="mod"&&okUser()&&typeof render==="function")render()}

/* ---------- téléchargement ---------- */
async function dl(i){
 const m=S.mods&&S.mods[i];if(!m||S.busy)return;const id=mid(m),tot=mtot(m);
 S.busy=id;S.dl[id]={done:0,total:tot,err:""};paint();
 try{await M().download(m,(d,t)=>{const x=S.dl[id];if(!x)return;x.done=d;x.total=t||tot;bar(id)})}
 catch(e){S.dl[id]&&(S.dl[id].err=errMsg(e))}
 S.busy=null;await refreshOne(m);
 if(S.dl[id]&&!S.dl[id].err)delete S.dl[id];
 paint();
}
function bar(id){
 const x=S.dl[id];if(!x)return;const p=x.total?Math.min(100,Math.round(x.done*100/x.total)):0;
 const b=document.getElementById("bo-b-"+id),l=document.getElementById("bo-l-"+id);
 if(b)b.style.width=p+"%";if(l)l.textContent=p+"% · "+sz(x.done)+" / "+sz(x.total);
}
async function del(i){
 const m=S.mods[i];if(!m||S.busy)return;
 if(!confirm(T("Fafana ny module ao amin'ny findainao? Azonao alaina indray rehefa misy Internet.","Supprimer ce module du téléphone ? Vous pourrez le retélécharger avec Internet.")))return;
 try{await M().remove(mid(m))}catch(e){}
 await refreshOne(m);S.sel=null;paint();
}

/* ---------- lecteur ---------- */
function closeRd(){
 const r=S.rd;
 if(r&&r.ex&&r.ex.leave&&!r.ex.leave())return; /* examen en cours : confirmation avant de quitter */
 S.tok++;
 if(r){try{r.pdf&&r.pdf.destroy()}catch(e){}try{r.ex&&r.ex.destroy()}catch(e){}if(r.url)try{URL.revokeObjectURL(r.url)}catch(e){}}
 S.rd=null;paint();
 try{if(me()&&me()._off&&navigator.onLine)setTimeout(()=>location.reload(),600)}catch(e){}
}
async function openFile(i,j){
 const m=S.mods[i],ins=S.ins[mid(m)];if(!ins)return;
 const f=(ins.files||[])[j];if(!f)return;const t=info(f.path);
 if(t.k==="other"){alert(T("Tsy azo vakiana ato anatin'ny app ity karazana rakitra ity.","Ce type de fichier ne peut pas être lu dans l'application."));return}
 let blob=null;try{blob=await M().getFile(mid(m),f.path)}catch(e){}
 if(!blob){alert(T("Tsy hita ao amin'ny findainao ny rakitra. Avereno ny fampidinana.","Fichier introuvable sur le téléphone. Retéléchargez le module."));return}
 const typed=new Blob([blob],{type:t.mime}),url=URL.createObjectURL(typed);
 S.rd={i,j,id:mid(m),f,k:t.k,url,blob:typed,pdf:null,title:f.path};
 S.tok++;paint();
}
function saveTime(el,key){let last=0;el.addEventListener("timeupdate",()=>{const n=Date.now();if(n-last<3000)return;last=n;lsSet(key,{t:el.currentTime})});
 el.addEventListener("pause",()=>lsSet(key,{t:el.currentTime}));el.addEventListener("ended",()=>lsSet(key,{t:0}))}
function afterRd(){
 const r=S.rd;if(!r)return;const key=rk(r.id,r.f.path);
 if(r.k==="exam"){
  const el=document.getElementById("bo-ex");if(!el||r.ex)return;
  if(!window.BTA_EXAM){el.innerHTML=`<div class="bo-em">${T("Tsy hita ny rakitra bta_offline_exam.js.","Fichier bta_offline_exam.js manquant.")}</div>`;return}
  r.ex=window.BTA_EXAM.mount(el,{moduleId:r.id,version:(S.ins[r.id]||{}).version,path:r.f.path,blob:r.blob,title:r.f.path});return;
 }
 if(r.k==="video"||r.k==="audio"){
  const el=document.getElementById("bo-m");if(!el)return;
  const s=lsGet(key);if(s&&s.t>3)el.addEventListener("loadedmetadata",()=>{try{el.currentTime=Math.min(s.t,Math.max(0,(el.duration||s.t)-2))}catch(e){}},{once:true});
  saveTime(el,key);return;
 }
 if(r.k==="pdf")pdfInit(r,key,S.tok);
}
function loadPdfJs(){
 return new Promise((ok,ko)=>{
  if(window.pdfjsLib)return ok();
  const s=document.createElement("script");s.src="pdfjs/pdf.min.js";
  s.onload=()=>{try{window.pdfjsLib.GlobalWorkerOptions.workerSrc="pdfjs/pdf.worker.min.js";ok()}catch(e){ko(e)}};
  s.onerror=()=>ko(new Error("pdfjs_absent"));document.head.appendChild(s);
 });
}
async function pdfInit(r,key,tok){
 const box=document.getElementById("bo-pdf");if(!box)return;
 try{await loadPdfJs()}catch(e){
  box.innerHTML=`<iframe src="${E(r.url)}" style="width:100%;height:68vh;border:0;border-radius:16px;background:#fff" title="PDF"></iframe><p class="bo-nt">${T("Tsy misy mpamaky PDF anatiny ao amin'ity version ity (rakitra pdfjs/ tsy ao). Raha tsy miseho ny PDF, ampio ny pdfjs/.","Visionneuse PDF intégrée absente (dossier pdfjs/ manquant). Si le PDF ne s'affiche pas, ajoutez pdfjs/.")}</p>`;return}
 try{
  const buf=await r.blob.arrayBuffer();if(tok!==S.tok)return;
  const doc=await window.pdfjsLib.getDocument({data:buf}).promise;if(tok!==S.tok){try{doc.destroy()}catch(e){}return}
  r.pdf=doc;const n=doc.numPages,saved=lsGet(key)||{};let cur=Math.min(Math.max(1,saved.p||1),n),Z=saved.z||1,busy=false,again=false;
  const cv=document.getElementById("bo-cv"),lab=document.getElementById("bo-pl"),pb=document.getElementById("bo-pb"),bp=document.getElementById("bo-pp"),bn=document.getElementById("bo-pn");
  if(!cv)return;
  const draw=async()=>{
   if(busy){again=true;return}busy=true;
   try{
    do{again=false;
     const pg=await doc.getPage(cur);if(tok!==S.tok)return;
     const w=Math.max(260,pb.clientWidth||320),v0=pg.getViewport({scale:1}),sc=w/v0.width*Z,dpr=Math.min(window.devicePixelRatio||1,2.5),vp=pg.getViewport({scale:sc*dpr});
     cv.width=Math.floor(vp.width);cv.height=Math.floor(vp.height);cv.style.width=Math.floor(vp.width/dpr)+"px";
     await pg.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;
    }while(again&&tok===S.tok);
    lab.textContent=cur+" / "+n;bp.disabled=cur<=1;bn.disabled=cur>=n;lsSet(key,{p:cur,z:Z});pb.scrollTop=0;
   }catch(e){lab.textContent="!"}
   finally{busy=false}
  };
  bp.onclick=()=>{if(cur>1){cur--;draw()}};bn.onclick=()=>{if(cur<n){cur++;draw()}};
  document.getElementById("bo-zo").onclick=()=>{Z=Math.max(.6,+(Z-.25).toFixed(2));draw()};
  document.getElementById("bo-zi").onclick=()=>{Z=Math.min(3,+(Z+.25).toFixed(2));draw()};
  draw();
 }catch(e){box.innerHTML=`<div class="bo-em">${T("Tsy nety ny famakiana ity PDF ity.","Impossible d'ouvrir ce PDF.")}</div>`}
}

/* ---------- HTML ---------- */
const stTxt=s=>s==="installe"?T("Voasintona","Installé"):s==="mise_a_jour"?T("Misy fanavaozana","Mise à jour disponible"):T("Tsy mbola voasintona","À télécharger");
function head(title,back){return `<div class="bo-t"><button class="ib" onclick="${back}" aria-label="${T("miverina","retour")}">‹</button><h1>${E(title)}</h1></div>`}
function actBtn(m,i){
 const id=mid(m),s=S.st[id]||"absent",d=S.dl[id];
 if(S.busy===id)return `<button class="bo-a s" disabled>…</button>`;
 if(d&&d.err)return `<button class="bo-a" onclick="BTAOFF.dl(${i})" ${S.busy?"disabled":""}>${T("Hamerina","Reprendre")}</button>`;
 if(s==="installe")return `<button class="bo-a s" onclick="BTAOFF.sel(${i})">${T("Sokafy","Ouvrir")}</button>`;
 return `<button class="bo-a" onclick="BTAOFF.dl(${i})" ${S.busy?"disabled":""}>${s==="mise_a_jour"?T("Havaozina","Mettre à jour"):T("Hampidina","Télécharger")}</button>`;
}
function listHTML(){
 if(S.loading&&!S.mods)return `<div class="bo-em">…</div>`;
 if(!S.mods||!S.mods.length)return `<div class="bo-em">${T("Tsy mbola misy module azo alaina. Mifandraisa amin'ny Internet mba hijerena ny lisitra.","Aucun module disponible pour l'instant. Connectez-vous à Internet pour actualiser la liste.")}</div>`;
 return S.mods.map((m,i)=>{
  const id=mid(m),s=S.st[id]||"absent",d=S.dl[id],busy=S.busy===id;
  const p=d&&d.total?Math.min(100,Math.round(d.done*100/d.total)):0;
  return `<div class="bo-m"><div class="bo-h" onclick="BTAOFF.sel(${i})"><div class="ic">${s==="installe"?"✅":"📦"}</div><div><b>${E(mtitle(m))}</b><small>${stTxt(s)} · ${sz(mtot(m))} · v${E(m.version)}</small></div>${actBtn(m,i)}</div>`
  +(busy||(d&&!d.err)?`<div class="bo-p"><div class="bar"><i id="bo-b-${E(id)}" style="width:${p}%"></i></div><small id="bo-l-${E(id)}">${p}% · ${sz(d.done)} / ${sz(d.total)}</small></div>`:"")
  +(d&&d.err?`<div class="bo-e">${E(d.err)}</div>`:"")+`</div>`;
 }).join("");
}
function detailHTML(){
 const m=S.mods[S.sel];if(!m){S.sel=null;return listHTML()}
 const id=mid(m),ins=S.ins[id],s=S.st[id]||"absent",files=ins?ins.files||[]:mfiles(m);
 let h=head(mtitle(m),"BTAOFF.back()")+`<div class="bo-m"><small style="color:var(--mut)">${stTxt(s)} · ${sz(mtot(m))} · v${E(m.version)}</small>`;
 if(S.dl[id]&&S.dl[id].err)h+=`<div class="bo-e">${E(S.dl[id].err)}</div>`;
 if(S.busy===id){const d=S.dl[id],p=d.total?Math.min(100,Math.round(d.done*100/d.total)):0;h+=`<div class="bo-p"><div class="bar"><i id="bo-b-${E(id)}" style="width:${p}%"></i></div><small id="bo-l-${E(id)}">${p}% · ${sz(d.done)} / ${sz(d.total)}</small></div>`}
 else if(s!=="installe")h+=`<div style="margin-top:10px">${actBtn(m,S.sel)}</div>`;
 h+=`</div><div class="bo-m">`+(files.length?files.map((f,j)=>{const t=info(f.path),can=!!ins&&t.k!=="other";
  const pr=ins?lsGet(rk(id,f.path)):null,rs=pr?(pr.p?T("Pejy ","Page ")+pr.p:pr.t>3?Math.floor(pr.t/60)+":"+String(Math.floor(pr.t%60)).padStart(2,"0"):""):"";
  return `<div class="bo-f ${can?"":"x"}" ${can?`onclick="BTAOFF.file(${S.sel},${j})"`:""}><span class="i">${ico[t.k]}</span><div><b>${E(f.path)}</b><small>${sz(f.size)}${rs?" · "+T("nijanona tao: ","reprise : ")+rs:""}</small></div>${can?"<span>›</span>":""}</div>`}).join(""):`<div class="bo-em">—</div>`)+`</div>`;
 if(ins){h+=`<button class="bo-a s" onclick="BTAOFF.del(${S.sel})" ${S.busy?"disabled":""}>🗑 ${T("Fafao ao amin'ny findainao","Supprimer du téléphone")}</button>`;
  if(s==="mise_a_jour")h+=` <button class="bo-a" onclick="BTAOFF.dl(${S.sel})" ${S.busy?"disabled":""}>${T("Havaozina","Mettre à jour")}</button>`}
 return h;
}
function readerHTML(){
 const r=S.rd;let h=head(r.title,"BTAOFF.close()");
 if(r.k==="exam")h+=`<div id="bo-ex"></div>`;
 else if(r.k==="video")h+=`<div class="bo-v"><video id="bo-m" controls playsinline preload="metadata" src="${E(r.url)}"></video></div>`;
 else if(r.k==="audio")h+=`<div class="bo-au"><div class="big">🎧</div><b>${E(r.title)}</b><audio id="bo-m" controls preload="metadata" src="${E(r.url)}"></audio></div>`;
 else h+=`<div><div class="bo-pc"><button id="bo-zo" aria-label="zoom -">−</button><button id="bo-pp" aria-label="‹" disabled>‹</button><span id="bo-pl">…</span><button id="bo-pn" aria-label="›" disabled>›</button><button id="bo-zi" aria-label="zoom +">+</button></div><div id="bo-pdf"><div class="bo-pb" id="bo-pb"><canvas id="bo-cv"></canvas></div></div></div>`;
 return h.replace(/^<div class="bo-t">/,'<div class="bo-t" id="bo-rd">');
}
function screen(){
 try{window.BTACT&&BTACT.apply()}catch(e){}
 try{nav();clearInterval(tm)}catch(e){}
 const v=document.querySelector("#v");if(!v)return;
 v.dataset.tab="mod";v.dataset.view="";
 if(S.rd&&v.dataset.bo==="rd"&&document.getElementById("bo-rd"))return; /* ne pas casser une lecture en cours */
 let h,top="";try{top=topbar()}catch(e){}
 if(S.rd){h=readerHTML();v.dataset.bo="rd"}
 else{v.dataset.bo="";
  h=S.sel!=null&&S.mods?detailHTML():head(T("Module tsy mila Internet","Modules hors ligne"),"go('cours')")+listHTML()
   +`<p class="bo-nt">${T("Ampidino mandritra ny Wi-Fi/Internet ny module iray, avy eo vakio na aiza na aiza tsy mila Internet. Module iray ihany no azo ampidina indray mandeha.","Téléchargez un module avec Internet, puis lisez-le partout sans connexion. Un seul module se télécharge à la fois.")}</p>`}
 v.innerHTML=(S.rd?"":top)+h;
 if(!S.rd)try{offBanner()}catch(e){}
 if(S.rd)afterRd();
}

/* ---------- intégration (enveloppes, rien n'est réécrit) ---------- */
function entry(){
 const v=document.querySelector("#v");if(!v||document.getElementById("bo-entry"))return;
 const d=document.createElement("div");d.id="bo-entry";d.className="row";d.style.cursor="pointer";
 d.setAttribute("onclick","BTAOFF.open()");
 d.innerHTML=`<div class="ic" style="background:var(--g)">📥</div><div><b>${T("Module tsy mila Internet","Modules hors ligne")}</b><small>${T("Ampidino, vakio tsy misy Internet","Télécharger et lire sans Internet")}</small></div><span>›</span>`;
 const h=v.querySelector("h1");if(h&&h.parentNode===v)h.insertAdjacentElement("afterend",d);else v.insertBefore(d,v.firstChild);
}
const r0=window.render;
if(typeof r0==="function")window.render=function(){
 try{cacheU()}catch(e){}
 if(curTab()==="mod"&&okUser()&&curView()===null){screen();return}
 const x=r0.apply(this,arguments);
 try{if(okUser()&&curTab()==="cours"&&curView()===null)entry()}catch(e){}
 try{offBanner()}catch(e){}
 return x;
};
const b0=window.goBack;
if(typeof b0==="function")window.goBack=function(){
 try{if(curTab()==="mod"){if(S.rd){closeRd();return true}if(S.sel!=null){S.sel=null;paint();return true}go("cours");return true}}catch(e){}
 return b0.apply(this,arguments);
};


/* ---------- session hors ligne ----------
   Sans Internet, cloud.js ne peut pas rafraîchir la session -> écran de connexion. Ici : copie locale du profil d'un élève APPROUVÉ,
   restaurée seulement si (1) une session existait (bta_sess), (2) le serveur est réellement injoignable, (3) copie < 90 jours.
   Dès le retour d'Internet l'app se recharge et se reconnecte normalement. Les administrateurs ne sont jamais restaurés hors ligne. */
const CK="bta_ocache",MAXAGE=90*864e5;
function cacheU(){
 const u=me();if(!u||!u.id||u._off||u.role==="admin"||u.status!=="approved")return;
 const c=Object.assign({},u);if(typeof c.photo==="string"&&c.photo.startsWith("data:"))delete c.photo;
 const j=JSON.stringify(c);if(j===cacheU.l)return;cacheU.l=j;
 try{localStorage.setItem(CK,JSON.stringify({u:c,at:Date.now()}))}catch(e){}
}
async function isOffline(){
 const B=window.BTA_CLOUD||{};if(!B.url)return navigator.onLine===false;
 const ac=new AbortController(),t=setTimeout(()=>ac.abort(),4000);
 try{await fetch(B.url+"/auth/v1/health",{headers:{apikey:B.key},signal:ac.signal});return false}
 catch(e){return true}finally{clearTimeout(t)}
}
async function offlineBoot(){
 try{await window.BTA_BOOT}catch(e){}
 if(me())return;
 let c=null;try{c=JSON.parse(localStorage.getItem(CK)||"null")}catch(e){}
 if(!c||!c.u||!c.u.id||c.u.role==="admin"||c.u.status!=="approved"||!localStorage.getItem("bta_sess")||Date.now()-(+c.at||0)>MAXAGE)return;
 if(!(await isOffline()))return;
 U=Object.assign({},c.u,{_off:1});
 try{done=U.dn||{};applyP()}catch(e){}
 render();
}
function offBanner(){
 const u=me();if(!u||!u._off)return;const v=document.querySelector("#v");if(!v||document.getElementById("bo-off"))return;
 const d=document.createElement("div");d.id="bo-off";d.className="bo-m";d.style.cssText="font-size:12.5px;line-height:1.4;background:var(--y)";
 d.textContent=T("Tsy misy Internet: ny module efa voasintona sy ny lesona ao anaty app ihany no azo ampiasaina. Hiverina ho azy ny rehetra rehefa misy Internet.","Mode hors ligne : seuls vos modules téléchargés et les cours de l'app sont disponibles. Tout revient dès le retour d'Internet.");
 const h=v.querySelector("h1");if(h&&h.parentNode===v)h.insertAdjacentElement("afterend",d);else v.insertBefore(d,v.firstChild);
}
const lo0=window.logout;
if(typeof lo0==="function")window.logout=function(){try{localStorage.removeItem(CK)}catch(e){}return lo0.apply(this,arguments)};
window.addEventListener("online",()=>{try{if(me()&&me()._off&&!S.rd&&!S.busy)setTimeout(()=>location.reload(),800)}catch(e){}});
offlineBoot();

window.BTAOFF={
 open(){tab="mod";view=null;S.sel=null;if(S.rd)closeRd();else render();load()},
 back(){S.sel=null;paint()},
 sel(i){S.sel=i;paint()},
 dl,del,
 file:openFile,close:closeRd
};
/* quand Internet revient : actualiser la liste si l'écran est ouvert */
window.addEventListener("online",()=>{if(curTab()==="mod"&&!S.busy&&!S.rd)load()});
})();
