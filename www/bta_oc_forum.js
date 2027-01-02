/* BTA Connect : forum de proximité (lohahevitra / valiny). Publications signées (identité BTA), relayées par le mesh,
   gardées sur le téléphone et échangées à chaque connexion (rattrapage). AJOUT SEUL ; dépend de bta_connect.js (plugin BtaOc). */
(function(){
const cap=window.Capacitor;
if(!(cap&&cap.isNativePlatform&&cap.isNativePlatform()&&cap.Plugins&&cap.Plugins.BtaOc))return;
const P=()=>cap.Plugins.BtaOc;
const mg=()=>{try{return typeof F==="function"&&F(L)}catch(e){return false}};
const T=(a,b)=>mg()?a:b;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const me=()=>{try{return typeof U!=="undefined"?U:null}catch(e){return null}};
const uid=()=>(me()||{}).id||"x";
const myName=()=>String((me()||{}).n||"BTA").slice(0,40);
const KEY=()=>"bta_ocf_"+uid();
const MAXP=400,MAXAGE=30*864e5;


/* ---------- 9b : sary (JPEG kely, zaraina ho sombiny, voamarina amin'ny hash voasonia ao anaty soratra) ---------- */
const MK=/\n?\[img:([0-9a-f]{64}):(\d+)\]\s*$/,CH=16000,MAXB64=100000,MAXIMG=60;
const splitImg=t=>{const m=String(t||"").match(MK);return m?{text:String(t).replace(MK,""),h:m[1],len:+m[2]}:{text:String(t||""),h:null,len:0}};
const sha=async s=>{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("")};
let dbp=null;
const idb=()=>dbp||(dbp=new Promise((ok,ko)=>{try{const r=indexedDB.open("bta_ocf_img_"+uid(),1);r.onupgradeneeded=()=>r.result.createObjectStore("i");r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}catch(e){ko(e)}}));
const imgGet=h=>idb().then(d=>new Promise(ok=>{const q=d.transaction("i").objectStore("i").get(h);q.onsuccess=()=>ok(q.result?q.result.b:null);q.onerror=()=>ok(null)})).catch(()=>null);
const imgPut=(h,b)=>idb().then(d=>new Promise(ok=>{const t=d.transaction("i","readwrite");t.objectStore("i").put({b,ts:Date.now()},h);t.oncomplete=()=>ok(true);t.onerror=()=>ok(false)})).catch(()=>false);
const imgKeys=()=>idb().then(d=>new Promise(ok=>{const q=d.transaction("i").objectStore("i").getAllKeys();q.onsuccess=()=>ok(q.result||[]);q.onerror=()=>ok([])})).catch(()=>[]);
const imgDel=h=>idb().then(d=>{d.transaction("i","readwrite").objectStore("i").delete(h)}).catch(()=>{});
async function purgeImgs(){
 const used=new Set();Object.values(load().posts).forEach(p=>{const x=splitImg(p.b);if(x.h)used.add(x.h)});
 (await imgKeys()).forEach(k=>{if(!used.has(k))imgDel(k)});
}
/* compresse une photo : JPEG <= ~60 Ko */
function compress(file){
 return new Promise((ok,ko)=>{
  const u=URL.createObjectURL(file),im=new Image();
  im.onerror=()=>{URL.revokeObjectURL(u);ko(new Error("sary_tsy_mety"))};
  im.onload=()=>{
   URL.revokeObjectURL(u);
   let dim=720;
   for(let k=0;k<8;k++){
    const r=Math.min(1,dim/Math.max(im.width,im.height)),c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(im.width*r));c.height=Math.max(1,Math.round(im.height*r));
    const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
    for(const q of [0.72,0.55,0.4]){
     const b64=c.toDataURL("image/jpeg",q).split(",")[1]||"";
     if(b64.length<=MAXB64*0.8){ok(b64);return}
    }
    dim=Math.round(dim*0.78);
   }
   ko(new Error("sary_lehibe_loatra"));
  };
  im.src=u;
 });
}
const inputStyle="display:none";
function pickImage(){
 let i=document.getElementById("ocf-file");
 if(!i){i=document.createElement("input");i.type="file";i.accept="image/*";i.id="ocf-file";i.style.cssText=inputStyle;document.body.appendChild(i)}
 i.value="";
 i.onchange=async()=>{
  const f=i.files&&i.files[0];if(!f)return;
  try{const b64=await compress(f);V.pend={h:await sha(b64),b64};V.err=""}
  catch(e){V.err=/lehibe/.test(String(e.message))?T("Lehibe loatra ny sary.","Image trop lourde."):T("Tsy azo vakiana ny sary.","Image illisible.")}
  keepInputs();render();
 };
 i.click();
}
/* tazomy ny soratra efa nosoratana rehefa miova ny efijery */
function keepInputs(){const a=document.getElementById("ocf-t"),b=document.getElementById("ocf-b"),r=document.getElementById("ocf-r");V.keep={t:a?a.value:"",b:b?b.value:"",r:r?r.value:""}}
function restoreInputs(){if(!V.keep)return;const a=document.getElementById("ocf-t"),b=document.getElementById("ocf-b"),r=document.getElementById("ocf-r");if(a)a.value=V.keep.t;if(b)b.value=V.keep.b;if(r)r.value=V.keep.r;V.keep=null}
const pendHTML=()=>V.pend?"<div class='ocf-pv'><img src='data:image/jpeg;base64,"+V.pend.b64+"'><button class='oc-b s' onclick='OCF.noImg()'>✕</button></div>":"";
const camBtn=()=>"<button class='oc-b s' onclick='OCF.pick()' aria-label='sary' title='sary'>📷</button>";
function postBody(p){
 const x=splitImg(p.b);
 return "<div style='white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px;line-height:1.4'>"+E(x.text)+"</div>"
  +(x.h?"<div class='ocf-img' data-h='"+x.h+"'>🖼 …</div>":"");
}
function hydrate(){
 document.querySelectorAll(".ocf-img:not([data-ok])").forEach(el=>{
  const h=el.dataset.h;
  imgGet(h).then(b=>{
   if(b){el.dataset.ok="1";el.innerHTML="<img src='data:image/jpeg;base64,"+b+"' onclick='OCF.zoom(this.src)'>"}
   else{const g=BUF[h];el.textContent=g?("🖼 "+Object.keys(g.parts).length+"/"+g.n):"🖼 "+T("miandry ny sary…","image en attente…")}
  });
 });
}
/* ---- protocole : IWANT (hash tsy ananana) / IMG (sombiny) ---- */
const BUF={},peers=new Set(),served={};
const wantedHashes=()=>{const s=new Set();Object.values(load().posts).forEach(p=>{const x=splitImg(p.b);if(x.h)s.add(x.h)});return s};
async function missingHashes(){const w=[...wantedHashes()],have=new Set(await imgKeys());return w.filter(h=>!have.has(h)).slice(0,10)}
async function askAll(){
 if(!peers.size)return;
 const m=await missingHashes();if(!m.length)return;
 peers.forEach(id=>P().appSend({id,text:"FRM1:IWANT:"+JSON.stringify(m)}).catch(()=>{peers.delete(id)}));
}
let askT=null;const askSoon=()=>{clearTimeout(askT);askT=setTimeout(askAll,1500)};
async function serve(id,json){
 let list;try{list=JSON.parse(json)}catch(e){return}
 if(!Array.isArray(list))return;
 for(const h of list.slice(0,3)){
  if(typeof h!=="string"||!/^[0-9a-f]{64}$/.test(h))continue;
  const k=id+h;if(served[k]&&Date.now()-served[k]<60000)continue;
  const b=await imgGet(h);if(!b)continue;
  served[k]=Date.now();
  const n=Math.ceil(b.length/CH);
  for(let i=0;i<n;i++)await new Promise(r=>setTimeout(r,200)).then(()=>P().appSend({id,text:"FRM1:IMG:"+h+":"+i+":"+n+":"+b.slice(i*CH,(i+1)*CH)}).catch(()=>{}));
 }
}
async function onChunk(text){
 const m=text.match(/^FRM1:IMG:([0-9a-f]{64}):(\d{1,2}):(\d{1,2}):([A-Za-z0-9+\/=]+)$/);if(!m)return;
 const h=m[1],i=+m[2],n=+m[3],c=m[4];
 if(n<1||n>8||i>=n||c.length>CH+8||!wantedHashes().has(h))return;
 if(await imgGet(h))return;
 const g=BUF[h]=(BUF[h]&&BUF[h].n===n)?BUF[h]:{n,parts:{}};
 g.parts[i]=c;
 const got=Object.keys(g.parts).length,el=document.querySelector(".ocf-img[data-h='"+h+"']:not([data-ok])");
 if(el)el.textContent="🖼 "+got+"/"+n;
 if(got<n)return;
 let all="";for(let k=0;k<n;k++)all+=g.parts[k];
 delete BUF[h];
 if(all.length>MAXB64||await sha(all)!==h)return;
 await imgPut(h,all);
 if(V.open){keepInputs();render()}
}

/* ---------- stockage local ---------- */
function load(){try{const d=JSON.parse(localStorage.getItem(KEY())||"null");return d&&d.posts?d:{posts:{},read:{}}}catch(e){return {posts:{},read:{}}}}
function save(d){
 const now=Date.now();let ids=Object.keys(d.posts);
 ids.forEach(i=>{if(now-d.posts[i].ts>MAXAGE)delete d.posts[i]});
 ids=Object.keys(d.posts);
 if(ids.length>MAXP){ids.sort((a,b)=>d.posts[a].ts-d.posts[b].ts).slice(0,ids.length-MAXP).forEach(i=>delete d.posts[i])}
 try{localStorage.setItem(KEY(),JSON.stringify(d))}catch(e){}
}
function dirName(sid){try{const d=JSON.parse(localStorage.getItem("bta_oc_dir")||"{}");return d.m&&d.m[sid]?d.m[sid].n:null}catch(e){return null}}
const author=p=>dirName(p.s)||p.n||T("Tsy fantatra","Inconnu");

/* ---------- ajout d'une publication (déjà vérifiée par le plugin natif) ---------- */
function addPost(o){
 if(!o||!o.id||!(o.y==="th"||o.y==="rp"))return false;
 const d=load();if(d.posts[o.id])return false;
 d.posts[o.id]={id:o.id,y:o.y,th:o.y==="th"?o.id:(o.th||""),ti:o.ti||"",s:o.studentId||o.s,n:o.name||o.n||"",b:o.text||o.b||"",ts:+o.ts||Date.now(),raw:o.raw||null};
 save(d);return true;
}
function fromRaw(r){
 try{const e=typeof r==="string"?JSON.parse(r):r;
  return addPost({id:e.i,y:e.y,th:e.th,ti:e.ti,studentId:e.s,name:e.n,text:e.b,ts:e.ts,raw:typeof r==="string"?r:JSON.stringify(r)})}catch(e){return false}
}
function threads(){
 const d=load(),T0={};
 Object.values(d.posts).forEach(p=>{
  const k=p.th||p.id;const t=T0[k]=T0[k]||{id:k,title:"",head:null,replies:[],last:0};
  if(p.y==="th"){t.head=p;t.title=p.ti}else t.replies.push(p);
  if(p.ts>t.last)t.last=p.ts;
 });
 return Object.values(T0).sort((a,b)=>b.last-a.last);
}
function unreadOf(t,d){const r=d.read[t.id]||0;let n=0;const all=(t.head?[t.head]:[]).concat(t.replies);all.forEach(p=>{if(p.ts>r&&p.s!==uid())n++});return n}
function forumUnread(){const d=load();return threads().reduce((a,t)=>a+unreadOf(t,d),0)}

/* ---------- affichage ---------- */
const V={open:false,view:"list",cur:null,err:""};
const fmtT=ts=>{const d=new Date(ts),n=new Date();return d.toDateString()===n.toDateString()?d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):d.toLocaleDateString([],{day:"2-digit",month:"2-digit"})+" "+d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})};
function box(){let b=document.getElementById("ocf");if(!b){b=document.createElement("div");b.id="ocf";
 b.style.cssText="position:fixed;inset:0;z-index:99998;background:var(--bg,#fff);color:var(--tx,#111);overflow:auto;padding:16px;padding-top:calc(16px + env(safe-area-inset-top,0px));padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))";document.body.appendChild(b)}return b}
function head(title,back,right){return "<div class='oc-t'><button class='ib' onclick='"+back+"' aria-label='retour'>‹</button><h1>"+title+"</h1>"+(right||"")+"</div>"}
function listView(){
 const d=load(),ts=threads();
 let h=head("📚 "+T("Forum akaiky","Forum de proximité"),"OCF.close()","<button class='oc-b' onclick='OCF.newThread()'>＋ "+T("Vaovao","Nouveau")+"</button>");
 if(V.err)h+="<div class='oc-e'>"+E(V.err)+"</div>";
 if(!ts.length)h+="<div class='oc-c oc-n' style='text-align:center'>"+T("Mbola tsy misy lohahevitra. Mamoròna ny voalohany, na mifandraisa amin'ny finday hafa mba handraisana ny misy.","Aucun sujet pour l'instant. Créez le premier, ou connectez-vous à d'autres téléphones pour récupérer les leurs.")+"</div>";
 ts.forEach(t=>{
  const u=unreadOf(t,d),hd=t.head;
  h+="<div class='oc-c' style='cursor:pointer' onclick='OCF.thread(\""+E(t.id)+"\")'><div class='oc-r' style='border:0;padding:0'><div><b>"+E(t.title||T("(lohahevitra tsy mbola tonga)","(sujet pas encore reçu)"))+"</b><small>"
   +(hd?E(author(hd))+" ✓ · ":"")+t.replies.length+" "+T("valiny","réponse(s)")+" · "+fmtT(t.last)+"</small></div>"+(u?"<span class='oc-bd'>"+u+"</span>":"<span>›</span>")+"</div></div>";
 });
 return h+"<p class='oc-n' style='text-align:center'>"+T("Ny lohahevitra rehetra dia voasonia amin'ny identité BTA ary tahirizina mandritra ny 30 andro.","Chaque publication est signée avec l'identité BTA et conservée 30 jours.")+"</p>";
}
function threadView(){
 const d=load(),t=threads().find(x=>x.id===V.cur);
 if(!t)return listView();
 d.read[t.id]=Date.now();save(d);
 const post=(p,first)=>"<div class='oc-c' "+(first?"style='border:1.5px solid rgba(56,189,248,.4)'":"")+"><div style='font-size:12.5px;opacity:.8;margin-bottom:4px'><b>"+E(author(p))+"</b> ✓"+(p.s===uid()?" ("+T("ianao","vous")+")":"")+" · "+fmtT(p.ts)+"</div>"+postBody(p)+"</div>";
 let h=head(E(t.title||"…"),"OCF.back()");
 if(t.head)h+=post(t.head,true);else h+="<div class='oc-c oc-n'>"+T("Mbola tsy tonga ny lohahevitra voalohany.","Le message d'origine n'est pas encore arrivé.")+"</div>";
 t.replies.sort((a,b)=>a.ts-b.ts).forEach(p=>{h+=post(p,false)});
 if(V.err)h+="<div class='oc-e'>"+E(V.err)+"</div>";
 h+=pendHTML()+"<div class='oc-in'>"+camBtn()+"<input id='ocf-r' type='text' maxlength='1100' placeholder='"+T("Valiny…","Votre réponse…")+"'><button class='oc-b' onclick='OCF.reply()'>"+T("Alefa","Envoyer")+"</button></div>";
 return h;
}
function newView(){
 return head("＋ "+T("Lohahevitra vaovao","Nouveau sujet"),"OCF.back()")
  +"<div class='oc-c'><input id='ocf-t' type='text' maxlength='80' placeholder='"+T("Lohateny","Titre")+"' style='width:100%;box-sizing:border-box;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;border-radius:14px;padding:12px;font-size:16px;margin-bottom:8px'>"
  +"<textarea id='ocf-b' maxlength='1100' rows='6' placeholder='"+T("Hafatra…","Votre message…")+"' style='width:100%;box-sizing:border-box;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;border-radius:14px;padding:12px;font-size:15px'></textarea>"
  +pendHTML()+"<div style='margin-top:8px'>"+camBtn()+"</div>"+(V.err?"<div class='oc-e'>"+E(V.err)+"</div>":"")
  +"<div style='display:flex;gap:8px;margin-top:10px'><button class='oc-b' style='flex:1' onclick='OCF.post()'>"+T("Alefa","Publier")+"</button><button class='oc-b s' style='flex:1' onclick='OCF.back()'>"+T("Foano","Annuler")+"</button></div>"
  +"<p class='oc-n'>"+T("Raha tsy misy finday mifandray, voatahiry eto ny hafatrao ary halefa rehefa mifandray.","Sans téléphone connecté, votre message est gardé ici et sera transmis dès qu'une connexion existe.")+"</p></div>";
}
function render(){
 if(!V.open)return;const b=box();
 b.innerHTML=V.view==="thread"?threadView():V.view==="new"?newView():listView();
 restoreInputs();hydrate();
 if(V.view==="thread"){try{b.scrollTop=b.scrollHeight}catch(e){}}
}
const errTxt=e=>{const m=String((e&&e.message)||e);
 if(/pas_de_certificat/.test(m))return T("Mila ny identité BTA (🛡) mba handefasana ao amin'ny forum.","Il faut l'identité BTA (🛡) pour publier.");
 if(/titre_vide/.test(m))return T("Soraty ny lohateny.","Saisissez un titre.");
 if(/vide/.test(m))return T("Soraty ny hafatra.","Saisissez un message.");
 return m};

/* ---------- actions ---------- */
async function publish(y,th,ti,text){
 let body=String(text||"").trim();const pd=V.pend;
 if(pd)body=(body||"📷")+"\n[img:"+pd.h+":"+pd.b64.length+"]";
 const r=await P().postSend({y,th,ti,text:body});
 if(pd){await imgPut(pd.h,pd.b64);V.pend=null}
 addPost({id:r.id,y,th:y==="th"?r.id:th,ti,studentId:uid(),name:myName(),text:body,ts:r.ts,raw:r.raw});
 return r;
}
const st=document.createElement("style");st.textContent=".ocf-img{margin-top:8px;color:var(--mut,#6b7280);font-size:13px}.ocf-img img{max-width:100%;max-height:340px;border-radius:14px;display:block;cursor:zoom-in}.ocf-pv{position:relative;display:inline-block;margin:8px 0}.ocf-pv img{max-height:110px;border-radius:12px;display:block}.ocf-pv button{position:absolute;right:4px;top:4px;padding:2px 8px}.oc-in{align-items:center}";document.head.appendChild(st);
const OCF={
 pick:pickImage,
 noImg(){keepInputs();V.pend=null;render()},
 zoom(src){const d=document.createElement("div");d.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center";d.onclick=()=>d.remove();const i=document.createElement("img");i.src=src;i.style.cssText="max-width:100%;max-height:100%";d.appendChild(i);document.body.appendChild(d)},
 open(){V.open=true;V.view="list";V.err="";render();try{window.BTAOC_X&&BTAOC_X.refresh&&BTAOC_X.refresh()}catch(e){}},
 close(){V.open=false;V.pend=null;const b=document.getElementById("ocf");if(b)b.remove();try{BTAOC_X.refresh()}catch(e){}},
 back(){V.err="";if(V.view==="list")OCF.close();else{V.view="list";render()}},
 thread(id){V.cur=id;V.view="thread";V.err="";render()},
 newThread(){V.view="new";V.err="";render()},
 async post(){
  const t=(document.getElementById("ocf-t")||{}).value||"",b=(document.getElementById("ocf-b")||{}).value||"";
  try{const r=await publish("th","",t,b);V.err="";V.cur=r.id;V.view="thread";if(!r.sent)V.err=T("Voatahiry. Halefa rehefa mifandray amin'ny finday hafa.","Enregistré. Il sera transmis dès qu'un autre téléphone sera connecté.")}
  catch(e){V.err=errTxt(e)}
  render();
 },
 async reply(){
  const i=document.getElementById("ocf-r"),t=i?i.value:"";
  try{const r=await publish("rp",V.cur,"",t);V.err=r.sent?"":T("Voatahiry. Halefa rehefa mifandray.","Enregistré. Transmis dès qu'un téléphone sera connecté.")}
  catch(e){V.err=errTxt(e)}
  render();
 }
};
window.OCF=OCF;

/* ---------- rattrapage à la connexion : on s'échange la liste des identifiants puis les publications manquantes ---------- */
function haveList(){return Object.values(load().posts).sort((a,b)=>b.ts-a.ts).slice(0,300).map(p=>p.id)}
function sendHave(id){P().appSend({id,text:"FRM1:HAVE:"+JSON.stringify(haveList())}).catch(()=>{})}
function onHave(from,json){
 let have;try{have=new Set(JSON.parse(json))}catch(e){return}
 const miss=Object.values(load().posts).filter(p=>p.raw&&!have.has(p.id)).sort((a,b)=>b.ts-a.ts).slice(0,60);
 miss.forEach((p,i)=>setTimeout(()=>{P().peerPost({id:from,json:p.raw}).catch(()=>{})},120*i));
}
function hook(){
 P().addListener("peerIdentity",o=>{if(o.ok){peers.add(o.id);setTimeout(()=>sendHave(o.id),600);setTimeout(askAll,2500)}});
 P().addListener("disconnected",o=>{peers.delete(o.id)});
 P().addListener("appMsg",o=>{
  if(!o||typeof o.text!=="string")return;
  if(o.text.startsWith("FRM1:HAVE:"))onHave(o.id,o.text.slice(10));
  else if(o.text.startsWith("FRM1:IWANT:"))serve(o.id,o.text.slice(11));
  else if(o.text.startsWith("FRM1:IMG:"))onChunk(o.text);
 });
 P().addListener("roomMsg",o=>{
  if(!(o.y==="th"||o.y==="rp"))return;
  if(addPost(o)){askSoon();if(V.open){keepInputs();render()}else try{BTAOC_X.refresh()}catch(e){}}
 });
}
hook();
setInterval(askAll,15000);setTimeout(purgeImgs,8000);

/* ---------- intégration avec bta_connect.js ---------- */
window.BTAOC_X=window.BTAOC_X||{};
window.BTAOC_X.onRaw=r=>{if(fromRaw(r)){askSoon();if(V.open){keepInputs();render()}}};
window.BTAOC_X.forumUnread=forumUnread;
if(window.BTAOC)window.BTAOC.forum=OCF.open;
else window.addEventListener("load",()=>{if(window.BTAOC)window.BTAOC.forum=OCF.open});
const b0=window.goBack;
if(typeof b0==="function")window.goBack=function(){if(V.open){OCF.back();return true}return b0.apply(this,arguments)};
})();
