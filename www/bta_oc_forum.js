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
 const post=(p,first)=>"<div class='oc-c' "+(first?"style='border:1.5px solid rgba(56,189,248,.4)'":"")+"><div style='font-size:12.5px;opacity:.8;margin-bottom:4px'><b>"+E(author(p))+"</b> ✓"+(p.s===uid()?" ("+T("ianao","vous")+")":"")+" · "+fmtT(p.ts)+"</div><div style='white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px;line-height:1.4'>"+E(p.b)+"</div></div>";
 let h=head(E(t.title||"…"),"OCF.back()");
 if(t.head)h+=post(t.head,true);else h+="<div class='oc-c oc-n'>"+T("Mbola tsy tonga ny lohahevitra voalohany.","Le message d'origine n'est pas encore arrivé.")+"</div>";
 t.replies.sort((a,b)=>a.ts-b.ts).forEach(p=>{h+=post(p,false)});
 if(V.err)h+="<div class='oc-e'>"+E(V.err)+"</div>";
 h+="<div class='oc-in'><input id='ocf-r' type='text' maxlength='1200' placeholder='"+T("Valiny…","Votre réponse…")+"'><button class='oc-b' onclick='OCF.reply()'>"+T("Alefa","Envoyer")+"</button></div>";
 return h;
}
function newView(){
 return head("＋ "+T("Lohahevitra vaovao","Nouveau sujet"),"OCF.back()")
  +"<div class='oc-c'><input id='ocf-t' type='text' maxlength='80' placeholder='"+T("Lohateny","Titre")+"' style='width:100%;box-sizing:border-box;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;border-radius:14px;padding:12px;font-size:16px;margin-bottom:8px'>"
  +"<textarea id='ocf-b' maxlength='1200' rows='6' placeholder='"+T("Hafatra…","Votre message…")+"' style='width:100%;box-sizing:border-box;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;border-radius:14px;padding:12px;font-size:15px'></textarea>"
  +(V.err?"<div class='oc-e'>"+E(V.err)+"</div>":"")
  +"<div style='display:flex;gap:8px;margin-top:10px'><button class='oc-b' style='flex:1' onclick='OCF.post()'>"+T("Alefa","Publier")+"</button><button class='oc-b s' style='flex:1' onclick='OCF.back()'>"+T("Foano","Annuler")+"</button></div>"
  +"<p class='oc-n'>"+T("Raha tsy misy finday mifandray, voatahiry eto ny hafatrao ary halefa rehefa mifandray.","Sans téléphone connecté, votre message est gardé ici et sera transmis dès qu'une connexion existe.")+"</p></div>";
}
function render(){
 if(!V.open)return;const b=box();
 b.innerHTML=V.view==="thread"?threadView():V.view==="new"?newView():listView();
 if(V.view==="thread"){try{b.scrollTop=b.scrollHeight}catch(e){}}
}
const errTxt=e=>{const m=String((e&&e.message)||e);
 if(/pas_de_certificat/.test(m))return T("Mila ny identité BTA (🛡) mba handefasana ao amin'ny forum.","Il faut l'identité BTA (🛡) pour publier.");
 if(/titre_vide/.test(m))return T("Soraty ny lohateny.","Saisissez un titre.");
 if(/vide/.test(m))return T("Soraty ny hafatra.","Saisissez un message.");
 return m};

/* ---------- actions ---------- */
async function publish(y,th,ti,text){
 const r=await P().postSend({y,th,ti,text});
 addPost({id:r.id,y,th:y==="th"?r.id:th,ti,studentId:uid(),name:myName(),text,ts:r.ts,raw:r.raw});
 return r;
}
const OCF={
 open(){V.open=true;V.view="list";V.err="";render();try{window.BTAOC_X&&BTAOC_X.refresh&&BTAOC_X.refresh()}catch(e){}},
 close(){V.open=false;const b=document.getElementById("ocf");if(b)b.remove();try{BTAOC_X.refresh()}catch(e){}},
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
 P().addListener("peerIdentity",o=>{if(o.ok)setTimeout(()=>sendHave(o.id),600)});
 P().addListener("appMsg",o=>{if(o&&typeof o.text==="string"&&o.text.startsWith("FRM1:HAVE:"))onHave(o.id,o.text.slice(10))});
 P().addListener("roomMsg",o=>{
  if(!(o.y==="th"||o.y==="rp"))return;
  if(addPost(o)){if(V.open)render();else try{BTAOC_X.refresh()}catch(e){}}
 });
}
hook();

/* ---------- intégration avec bta_connect.js ---------- */
window.BTAOC_X=window.BTAOC_X||{};
window.BTAOC_X.onRaw=r=>{if(fromRaw(r)){if(V.open)render();}};
window.BTAOC_X.forumUnread=forumUnread;
if(window.BTAOC)window.BTAOC.forum=OCF.open;
else window.addEventListener("load",()=>{if(window.BTAOC)window.BTAOC.forum=OCF.open});
const b0=window.goBack;
if(typeof b0==="function")window.goBack=function(){if(V.open){OCF.back();return true}return b0.apply(this,arguments)};
})();
