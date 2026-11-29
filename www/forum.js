/* BRIEVILLE TECH ACADEMY — Forum réel : publications, commentaires, mentions @, messages privés, notifications.
   Mode cloud (Supabase, après supabase_forum.sql) ou mode local (démo sur le même téléphone). */
(function(){
const cloud=()=>!!(window.BTA_CLOUD&&window.BTA_CLOUD.enabled&&window.BTA_API);
const T2=(a,b)=>(typeof L!=="undefined"&&L==="mg")?a:b;
const nrm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
const hdl=n=>String(n||"").trim().replace(/\s+/g,"_");
const H=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ft=ts=>new Date(ts).toLocaleString("fr-FR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
const snip=t=>(String(t||"").replace(/\s+/g," ").trim().slice(0,120))||"📷";
const st=window.FRM={uid:null,posts:[],dm:[],nf:[],dir:[],dirT:0,sub:"pub",peer:null,hl:null,draft:{},img:null,seen:0,timer:null,sig:"",busy:false,q:"",err:""};
const me=()=>(typeof U!=="undefined"?U:null);

/* ====================== MODE LOCAL (démo, même appareil) ====================== */
const LK="bta_forum";
const lget=()=>{const z={posts:[],dm:[],nf:[],seq:1,mig:0};try{return Object.assign(z,JSON.parse(localStorage.getItem(LK)||"{}"))}catch(e){return z}};
const lset=d=>{try{localStorage.setItem(LK,JSON.stringify(d))}catch(e){}};
const members=()=>ACC.filter(a=>a.role=="admin"||a.status=="approved");
const LB={
 async load(){const d=lget();
  if(!d.mig){d.mig=1;try{(typeof FP!=="undefined"?FP:[]).slice().reverse().forEach(x=>d.posts.unshift({id:d.seq++,uid:x.uid,n:x.n,adm:false,txt:x.txt,img:x.img||null,ts:x.ts,rp:(x.rp||[]).map(r=>({id:d.seq++,uid:r.uid,n:r.n,adm:false,txt:r.txt,ts:r.ts}))}))}catch(e){}lset(d)}
  return {posts:d.posts,dm:d.dm.filter(m=>m.from==st.uid||m.to==st.uid),nf:d.nf.filter(n=>n.uid==st.uid).sort((a,b)=>b.ts-a.ts),dir:members().map(a=>({id:a.id,n:a.n,adm:a.role=="admin",photo:a.photo&&a.photo.startsWith("http")?a.photo:null}))}},
 addNf(d,o){d.nf.push(Object.assign({id:d.seq++,ts:Date.now(),read:false},o))},
 async addPost(txt,img,mn){const d=lget(),u=me(),mem=members();const p={id:d.seq++,uid:u.id,n:u.n,adm:u.role=="admin",txt,img:img||null,ts:Date.now(),mn,rp:[]};d.posts.unshift(p);
  if(p.adm)mem.filter(m=>m.id!=u.id).forEach(m=>LB.addNf(d,{uid:m.id,kind:"admin",by:u.id,byn:p.n,pid:p.id,sn:snip(txt)}));
  else mn.filter(i=>i!=u.id&&mem.some(m=>m.id==i)).forEach(i=>LB.addNf(d,{uid:i,kind:"mention",by:u.id,byn:p.n,pid:p.id,sn:snip(txt)}));lset(d)},
 async addReply(pid,txt,mn){const d=lget(),u=me(),mem=members(),post=d.posts.find(x=>x.id==pid);if(!post)return;const r={id:d.seq++,uid:u.id,n:u.n,adm:u.role=="admin",txt,ts:Date.now(),mn};
  const pr={};const set=(id,k,p)=>{if(id&&id!=u.id&&mem.some(m=>m.id==id)&&(!(id in pr)||pr[id][1]>p))pr[id]=[k,p]};
  (mn||[]).forEach(i=>set(i,"mention",1));set(post.uid,"reply",2);if(r.adm)mem.forEach(m=>set(m.id,"admin",3));post.rp.forEach(c=>set(c.uid,"thread",4));
  post.rp.push(r);Object.keys(pr).forEach(i=>LB.addNf(d,{uid:i,kind:pr[i][0],by:u.id,byn:r.n,pid:post.id,sn:snip(txt)}));lset(d)},
 async delPost(id){const d=lget();d.posts=d.posts.filter(p=>p.id!=id);d.nf=d.nf.filter(n=>n.pid!=id);lset(d)},
 async delReply(pid,id){const d=lget(),p=d.posts.find(x=>x.id==pid);if(p)p.rp=p.rp.filter(r=>r.id!=id);lset(d)},
 async sendDm(to,txt){const d=lget(),u=me();d.dm.push({id:d.seq++,from:u.id,to,txt,ts:Date.now(),read:false});
  const n=d.nf.find(x=>x.uid==to&&x.kind=="dm"&&x.peer==u.id&&!x.read);if(n){n.sn=snip(txt);n.ts=Date.now();n.byn=u.n}else LB.addNf(d,{uid:to,kind:"dm",by:u.id,byn:u.n,peer:u.id,sn:snip(txt)});lset(d)},
 async markNf(ids){const d=lget();d.nf.forEach(n=>{if(n.uid==st.uid&&ids.includes(n.id))n.read=true});lset(d)},
 async markAll(){const d=lget();d.nf.forEach(n=>{if(n.uid==st.uid)n.read=true});lset(d)},
 async markDm(peer){const d=lget();d.dm.forEach(m=>{if(m.to==st.uid&&m.from==peer)m.read=true});d.nf.forEach(n=>{if(n.uid==st.uid&&n.kind=="dm"&&n.peer==peer)n.read=true});lset(d)}
};

/* ====================== MODE CLOUD (Supabase REST) ====================== */
const CB={
 async load(){const A=window.BTA_API,id=st.uid;
  const [p,dm,nf]=await Promise.all([
   A("/rest/v1/forum_posts?select=*,forum_replies(*)&order=created_at.desc&limit=60&forum_replies.order=created_at.asc"),
   A("/rest/v1/forum_dm?select=*&or=(from_uid.eq."+id+",to_uid.eq."+id+")&order=created_at.desc&limit=300"),
   A("/rest/v1/notifs?select=*&order=created_at.desc&limit=80")]);
  let dir=st.dir;if(!dir.length||Date.now()-st.dirT>300000){try{dir=await A("/rest/v1/rpc/forum_directory",{method:"POST",body:"{}"});st.dirT=Date.now()}catch(e){}}
  return {posts:(p||[]).map(x=>({id:x.id,uid:x.uid,n:x.n,adm:x.adm,txt:x.txt,img:x.img,ts:Date.parse(x.created_at),rp:(x.forum_replies||[]).map(r=>({id:r.id,uid:r.uid,n:r.n,adm:r.adm,txt:r.txt,ts:Date.parse(r.created_at)}))})),
   dm:(dm||[]).map(m=>({id:m.id,from:m.from_uid,to:m.to_uid,txt:m.txt,read:m.read,ts:Date.parse(m.created_at)})),
   nf:(nf||[]).map(n=>({id:n.id,kind:n.kind,by:n.by_uid,byn:n.by_name,pid:n.post_id,peer:n.peer,sn:n.snippet,read:n.read,ts:Date.parse(n.created_at)})),
   dir:(dir||[]).map(d=>({id:d.id,n:d.n,adm:d.adm,photo:d.photo}))}},
 post(path,body){return window.BTA_API(path,{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify(body)})},
 addPost(txt,img,mn){return CB.post("/rest/v1/forum_posts",{uid:me().id,txt,img:img||null,mentions:mn})},
 addReply(pid,txt,mn){return CB.post("/rest/v1/forum_replies",{post_id:pid,uid:me().id,txt,mentions:mn})},
 delPost(id){return window.BTA_API("/rest/v1/forum_posts?id=eq."+encodeURIComponent(id),{method:"DELETE"})},
 delReply(pid,id){return window.BTA_API("/rest/v1/forum_replies?id=eq."+encodeURIComponent(id),{method:"DELETE"})},
 sendDm(to,txt){return CB.post("/rest/v1/forum_dm",{from_uid:me().id,to_uid:to,txt})},
 markNf(ids){return window.BTA_API("/rest/v1/notifs?id=in.("+ids.map(Number).join(",")+")",{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({read:true})})},
 markAll(){return window.BTA_API("/rest/v1/notifs?read=eq.false",{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({read:true})})},
 markDm(peer){return window.BTA_API("/rest/v1/rpc/forum_dm_read",{method:"POST",body:JSON.stringify({peer})})}
};
const B=()=>cloud()?CB:LB;

/* ====================== état, sondage, alertes ====================== */
st.unread=()=>st.nf.filter(n=>!n.read).length;
st.dmUnread=()=>st.dm.filter(m=>m.to==st.uid&&!m.read).length;
const seenKey=()=>"bta_nfseen_"+st.uid;
st.reset=function(uid){clearInterval(st.timer);Object.assign(st,{uid,posts:[],dm:[],nf:[],dir:[],dirT:0,sub:"pub",peer:null,hl:null,draft:{},img:null,sig:"",busy:false,q:"",err:"",first:true});
 try{st.seen=+localStorage.getItem(seenKey())||0}catch(e){st.seen=0}
 st.timer=setInterval(()=>st.refresh(),15000);st.refresh(true)};
st.ensure=function(){const u=me();if(!u||(u.role!="admin"&&u.status!="approved")){if(st.uid){clearInterval(st.timer);st.uid=null}return}if(st.uid!==u.id)st.reset(u.id)};
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&st.uid)st.refresh()});
function typing(){const a=document.activeElement;return !!(a&&(a.tagName=="TEXTAREA"||a.tagName=="INPUT")&&a.value&&(a.dataset.dr!==undefined||a.dataset.mn!==undefined))}
function toast(msg,fn){let t=document.getElementById("frt");if(!t){t=document.createElement("div");t.id="frt";t.style.cssText="position:fixed;top:12px;left:50%;transform:translateX(-50%);max-width:92%;z-index:300;background:#111827;color:#fff;border-radius:16px;padding:12px 16px;font-size:14px;box-shadow:0 8px 30px rgba(0,0,0,.35);cursor:pointer";document.body.appendChild(t)}
 t.textContent=msg;t.onclick=()=>{t.remove();fn&&fn()};clearTimeout(t._h);t._h=setTimeout(()=>t.remove(),6000)}
const ntext=n=>({admin:"📢 "+n.byn+" : "+n.sn,mention:"@ "+n.byn+" "+T2("nanonona anao","vous a mentionné")+" : "+n.sn,reply:"💬 "+n.byn+" "+T2("namaly ny lahatsorao","a répondu à votre publication")+" : "+n.sn,thread:"💬 "+n.byn+" "+T2("koa nanao commentaire","a aussi commenté")+" : "+n.sn,dm:"✉️ "+n.byn+" : "+n.sn,ann:"📣 "+T2("Fanambarana vaovao","Nouvelle annonce")+" : "+n.sn,reg:"🆕 "+T2("Mpianatra vaovao","Nouvel élève")+" : "+n.byn+(n.sn?" · "+n.sn:""),ok:"✅ "+T2("Nekena ny kaontinao","Votre compte est approuvé"),no:"⚠ "+T2("Tsy nekena ny kaontinao","Votre inscription est refusée")+(n.sn?" : "+n.sn:"")}[n.kind]||n.sn);
function alertNew(list){if(!list.length)return;const n=list[0];toast(ntext(n),()=>st.open(n.id));
 try{if("Notification" in window&&Notification.permission==="granted"&&document.hidden){const title="Brieville Tech Academy",o={body:ntext(n),icon:"logo.jpg",tag:"bta-"+n.id};
  if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration)navigator.serviceWorker.getRegistration().then(r=>r?r.showNotification(title,o):new Notification(title,o));else new Notification(title,o)}}catch(e){}}
st.refresh=async function(force){if(!st.uid)return;if(st.busy){if(force)setTimeout(()=>st.refresh(true),400);return}const u=me();if(!u||u.id!==st.uid){clearInterval(st.timer);return}
 st.busy=true;try{const d=await B().load();Object.assign(st,{posts:d.posts,dm:d.dm,nf:d.nf,dir:d.dir.length?d.dir:st.dir});st.err=""}catch(e){st.err=String(e.message||e);st.busy=false;return}st.busy=false;
 const sig=JSON.stringify([st.posts.map(p=>[p.id,p.rp.length]),st.dm.length,st.dmUnread(),st.nf.map(n=>[n.id,n.read,n.ts])]);
 const fresh=st.nf.filter(n=>!n.read&&n.id>st.seen);
 if(st.nf.length){const mx=Math.max(...st.nf.map(n=>n.id));if(st.first){st.seen=Math.max(st.seen,mx)}else if(mx>st.seen){alertNew(fresh);st.seen=mx}try{localStorage.setItem(seenKey(),String(st.seen))}catch(e){}}
 st.first=false;if(!st.pushChecked){st.pushChecked=true;st.pushCheck()}if(st.pendingNf){const q=st.pendingNf;st.pendingNf=null;setTimeout(()=>st.open(isNaN(q)?q:+q),300)}
 if(sig!==st.sig||force){if(st.paint()!==false)st.sig=sig}};
st.paint=function(){document.querySelectorAll(".nbc").forEach(e=>{const n=st.unread();e.textContent=n>9?"9+":n;e.style.display=n?"grid":"none"});
 if(tab=="forum"||tab=="notif"){if(typing())return false;render()}
 else document.querySelectorAll(".nbd").forEach(e=>{e.style.display=st.unread()?"block":"none"})};

/* ====================== mentions @ ====================== */
const MRE=/@([\p{L}\p{N}_-]+)/gu;
function mentionsOf(text){const ids=new Set(),dir=st.dir.filter(d=>d.id!=st.uid);
 for(const m of String(text).matchAll(MRE)){const t=nrm(m[1]);let hit=dir.filter(d=>nrm(hdl(d.n))==t);
  if(!hit.length&&!t.includes("_")){hit=dir.filter(d=>{const p=nrm(d.n).split(" ");return p[0]==t||p.slice(1).join("_")==t||p[p.length-1]==t});if(hit.length>1)hit=[]}
  hit.forEach(d=>ids.add(d.id))}
 return [...ids]}
function fmt(t){const mine=me()?hdl(me().n):"";return H(t).replace(/@([\p{L}\p{N}_-]+)/gu,(m,k)=>`<span style="color:var(--gold);font-weight:700;${nrm(k)==nrm(mine)?"background:rgba(219,166,41,.25);border-radius:6px;padding:0 3px":""}">@${k}</span>`).replace(/\n/g,"<br>")}
function suggest(el){let box=document.getElementById("mnb");const pos=el.selectionStart==null?el.value.length:el.selectionStart,before=el.value.slice(0,pos),m=/(^|\s)@([^\s@]{0,30})$/.exec(before);
 if(!m||el.dataset.mn===undefined){box&&box.remove();return}
 const q=nrm(m[2].replace(/_/g," ")),list=st.dir.filter(d=>d.id!=st.uid&&nrm(d.n).includes(q)).slice(0,6);
 if(!list.length){box&&box.remove();return}
 if(!box){box=document.createElement("div");box.id="mnb";box.style.cssText="margin:4px 0 8px;display:flex;flex-wrap:wrap;gap:6px"}
 const host=el.closest("[data-mw]")||el.parentNode;host.insertAdjacentElement("afterend",box);
 box.innerHTML=list.map(d=>`<span class="chip on" style="margin:0" data-h="${H(hdl(d.n))}">@${H(d.n)}${d.adm?" ★":""}</span>`).join("");
 box.onmousedown=e=>e.preventDefault();
 box.onclick=e=>{const c=e.target.closest("[data-h]");if(!c)return;const start=pos-m[2].length-1;el.value=el.value.slice(0,start)+"@"+c.dataset.h+" "+el.value.slice(pos);const np=start+c.dataset.h.length+2;el.focus();el.setSelectionRange(np,np);st.draft[el.id]=el.value;box.remove()}}
document.addEventListener("input",e=>{const el=e.target;if(!el||!el.dataset)return;if(el.dataset.dr!==undefined||el.dataset.mn!==undefined){if(el.id)st.draft[el.id]=el.value;if(el.dataset.mn!==undefined)suggest(el)}});

/* ====================== actions ====================== */
async function act(fn){try{await fn();st.err="";await st.refresh(true)}catch(e){const m=String(e.message||e);toast(/relation|forum_|404|schema|not find/i.test(m)?T2("Tsy tafiditra : tsy mbola nampandeha ve ny supabase_forum.sql ?","Échec : le script supabase_forum.sql est-il exécuté ?"):T2("Tsy tafiditra : ","Échec : ")+m)}}
st.pickImg=function(el){if(!el.files[0])return;img(el.files[0],d=>{st.img=d;const p=document.getElementById("fpv");if(p){p.src=d;p.style.display="block"}})};
st.post=function(){const el=document.getElementById("fp"),txt=el.value.trim();if(!txt&&!st.img)return;const im=st.img;st.img=null;delete st.draft.fp;el.value="";act(()=>B().addPost(txt,im,mentionsOf(txt)))};
st.reply=function(pid){const el=document.getElementById("r_"+pid),txt=el.value.trim();if(!txt)return;delete st.draft["r_"+pid];el.value="";const x=document.getElementById("mnb");x&&x.remove();act(()=>B().addReply(pid,txt,mentionsOf(txt)))};
st.delP=function(id){if(confirm(T2("Fafana ve ity lahatsoratra ity ?","Supprimer cette publication ?")))act(()=>B().delPost(id))};
st.delR=function(pid,id){if(confirm(T2("Fafana ve ny commentaire ?","Supprimer ce commentaire ?")))act(()=>B().delReply(pid,id))};
st.newDm=function(){st.sub="new";st.peer=null;st.q="";render()};
st.sub_=function(s){st.sub=s;st.peer=null;st.q="";render()};
st.openDm=function(uid){tab="forum";st.sub="msg";st.peer=uid;st.q="";render();B().markDm(uid).then(()=>st.refresh(true)).catch(()=>{})};
st.send=function(){const el=document.getElementById("dmi"),txt=el.value.trim();if(!txt||!st.peer)return;delete st.draft.dmi;el.value="";act(()=>B().sendDm(st.peer,txt))};
st.bell=function(){go("notif")};
st.open=function(id){const n=st.nf.find(x=>x.id==id);if(!n)return;if(!n.read){n.read=true;B().markNf([n.id]).catch(()=>{})}
 if(n.kind=="dm")return st.openDm(n.peer);if(n.pid){tab="forum";st.sub="pub";st.peer=null;st.hl=n.pid;view=null;simv=null;render();return}tab=(n.kind=="reg"&&me().role=="admin")?"adm":"home";view=null;render()};
st.readAll=function(){st.nf.forEach(n=>n.read=true);B().markAll().catch(()=>{});render()};
st.perm=function(){try{Notification.requestPermission().then(()=>render())}catch(e){}};

/* ====================== affichage ====================== */
const nameOf=id=>{const d=st.dir.find(x=>x.id==id);return d?d.n:"?"};
const av=(n,id,sz)=>{const d=st.dir.find(x=>x.id==id);const s=sz||34;return d&&d.photo?`<img src="${H(d.photo)}" alt="" style="width:${s}px;height:${s}px;border-radius:50%;object-fit:cover">`:`<span class="av" style="width:${s}px;height:${s}px;font-size:${Math.round(s*.4)}px">${H((n||"?")[0].toUpperCase())}</span>`};
const adm=a=>a?` <span class="chip on" style="margin:0 0 0 4px;padding:1px 8px;font-size:10px;vertical-align:middle">ADMIN</span>`:"";
const seg=()=>`<div class="seg" style="margin:0 0 14px"><button type="button" class="${st.sub=="pub"?"on":""}" onclick="FRM.sub_('pub')">${T2("Lahatsoratra","Publications")}</button><button type="button" class="${st.sub!="pub"?"on":""}" onclick="FRM.sub_('msg')">${T2("Hafatra manokana","Messages privés")}${st.dmUnread()?` <b style="background:#e11d48;color:#fff;border-radius:9px;padding:1px 7px;font-size:11px">${st.dmUnread()}</b>`:""}</button></div>`;
function pubHTML(){const u=me(),isA=u.role=="admin";
 let h=`<div data-mw="1"><textarea id="fp" data-mn data-dr rows="3" placeholder="${T2("Soraty eto… (@anarana hanonona olona)","Écrivez ici… (@nom pour mentionner)")}" aria-label="message" style="width:100%;border:0;border-radius:22px;padding:14px;background:var(--card);color:var(--tx);font:inherit;margin-bottom:8px"></textarea></div>
 <div style="display:flex;gap:8px;align-items:center"><label class="chip on" style="margin:0">📷<input type="file" accept="image/*" hidden onchange="FRM.pickImg(this)"></label><img id="fpv" alt="" style="display:${st.img?"block":"none"};height:44px;border-radius:10px" ${st.img?`src="${H(st.img)}"`:""}><span style="flex:1"></span><span class="chip on" style="margin:0" onclick="FRM.post()">${T2("Alefa","Publier")} ›</span></div>
 ${isA?`<p style="font-size:12px;color:var(--mut);margin:8px 2px">📢 ${T2("Ny lahatsorao sy commentaire rehetra ataonao dia mahazo notification ny mpianatra rehetra.","Vos publications et commentaires notifient tous les élèves.")}</p>`:""}
 ${st.err?`<p style="font-size:12px;color:#dc2626;margin:8px 2px">⚠ ${H(st.err)}</p>`:""}`;
 if(!st.posts.length)return h+`<p style="color:var(--mut);margin-top:16px">${T2("Tsy mbola misy lahatsoratra.","Aucune publication pour l'instant.")}</p>`;
 return h+st.posts.map(x=>{const mineP=x.uid==u.id,hl=st.hl==x.id;
  return `<div class="row" id="p_${x.id}" style="flex-direction:column;align-items:stretch;gap:8px;margin-top:12px;${hl?"outline:2px solid var(--gold)":""}"><span style="display:flex;gap:8px;align-items:center">${av(x.n,x.uid)}<b style="flex:1;font-size:14px">${H(x.n)}${adm(x.adm)}<br><small style="color:var(--mut);font-weight:400">${ft(x.ts)}</small></b>${!mineP?`<span class="chip" style="margin:0" onclick="FRM.openDm('${H(x.uid)}')" aria-label="message privé">✉</span>`:""}${isA||mineP?`<span class="chip" style="margin:0" onclick="FRM.delP('${x.id}')">🗑</span>`:""}</span>
  <span style="font-size:15px">${fmt(x.txt)}</span>${x.img?`<img src="${H(x.img)}" alt="" style="width:100%;border-radius:18px">`:""}
  ${x.rp.map(r=>`<span style="background:var(--bg);border-radius:16px;padding:8px 12px;font-size:13px"><b>${H(r.n)}</b>${adm(r.adm)} · ${fmt(r.txt)} <small style="color:var(--mut)">${ft(r.ts)}</small>${isA||r.uid==u.id?` <span style="cursor:pointer" onclick="FRM.delR('${x.id}','${r.id}')">🗑</span>`:""}</span>`).join("")}
  <span data-mw="1" style="display:flex;gap:6px"><input type="text" id="r_${x.id}" data-mn data-dr placeholder="${T2("Valiny","Répondre")}" aria-label="réponse" autocomplete="off" onkeydown="if(event.key=='Enter')FRM.reply('${x.id}')" style="margin:0;padding:10px 14px;background:var(--bg)"><span class="chip on" style="margin:0" onclick="FRM.reply('${x.id}')">↩</span></span></div>`}).join("")}
function threads(){const m={};st.dm.forEach(x=>{const p=x.from==st.uid?x.to:x.from;(m[p]=m[p]||[]).push(x)});return Object.keys(m).map(p=>{const a=m[p].sort((x,y)=>x.ts-y.ts);return {peer:p,last:a[a.length-1],un:a.filter(x=>x.to==st.uid&&!x.read).length}}).sort((a,b)=>b.last.ts-a.last.ts)}
function dirList(){const q=nrm(st.q);return st.dir.filter(d=>d.id!=st.uid&&(!q||nrm(d.n).includes(q))).map(d=>`<div class="row" onclick="FRM.openDm('${H(d.id)}')" style="cursor:pointer">${av(d.n,d.id,40)}<div><b>${H(d.n)}${adm(d.adm)}</b></div></div>`).join("")||`<p style="color:var(--mut)">—</p>`}
st.search=function(v){st.q=v;const l=document.getElementById("dl");if(l)l.innerHTML=dirList()};
function dmHTML(){
 if(st.sub=="new")return `<div class="top" style="margin-bottom:8px"><button class="ib" onclick="FRM.sub_('msg')" aria-label="retour">‹</button><p><b>${T2("Hafatra vaovao","Nouveau message")}</b></p></div><input type="text" placeholder="${T2("Tadiavo ny anarana…","Rechercher un nom…")}" value="${H(st.q)}" oninput="FRM.search(this.value)" aria-label="recherche"><div id="dl">${dirList()}</div>`;
 if(st.peer){const w=st.peer,a=st.dm.filter(x=>(x.from==w&&x.to==st.uid)||(x.to==w&&x.from==st.uid)).sort((x,y)=>x.ts-y.ts),d=st.dir.find(x=>x.id==w);
  return `<div class="top" style="margin-bottom:8px"><button class="ib" onclick="FRM.sub_('msg')" aria-label="retour">‹</button>${av(nameOf(w),w,40)}<p><b>${H(nameOf(w))}${adm(d&&d.adm)}</b>${T2("Hafatra manokana","Message privé")}</p></div>
  <div id="dmb" style="display:flex;flex-direction:column;gap:8px;max-height:52vh;overflow-y:auto;padding:4px 2px">${a.map(x=>{const m=x.from==st.uid;return `<div style="align-self:${m?"flex-end":"flex-start"};max-width:82%;background:${m?"var(--navy)":"var(--card)"};color:${m?"#fff":"var(--tx)"};border-radius:18px;padding:9px 13px;font-size:14px">${H(x.txt).replace(/\n/g,"<br>")}<br><small style="opacity:.6;font-size:10px">${ft(x.ts)}</small></div>`}).join("")||`<p style="color:var(--mut)">${T2("Manomboha ny resaka.","Commencez la conversation.")}</p>`}</div>
  <div style="display:flex;gap:8px;margin-top:10px;align-items:flex-end"><textarea id="dmi" data-dr rows="2" placeholder="${T2("Soraty eto…","Votre message…")}" aria-label="message" style="flex:1;border:0;border-radius:18px;padding:12px;background:var(--card);color:var(--tx);font:inherit"></textarea><span class="chip on" style="margin:0 0 8px" onclick="FRM.send()">➤</span></div>`}
 const th=threads();
 return `<span class="chip on" style="margin:0 0 12px" onclick="FRM.newDm()">＋ ${T2("Hafatra vaovao","Nouveau message")}</span>`+(th.length?th.map(t=>`<div class="row" onclick="FRM.openDm('${H(t.peer)}')" style="cursor:pointer">${av(nameOf(t.peer),t.peer,42)}<div><b>${H(nameOf(t.peer))}</b><small style="${t.un?"color:var(--tx);font-weight:700":""}">${t.last.from==st.uid?T2("Ianao : ","Vous : "):""}${H(t.last.txt.slice(0,60))}</small></div>${t.un?`<b style="background:#e11d48;color:#fff;border-radius:9px;padding:2px 8px;font-size:12px">${t.un}</b>`:""}</div>`).join(""):`<p style="color:var(--mut)">${T2("Tsy mbola misy hafatra manokana.","Aucun message privé pour l'instant.")}</p>`)}
st.html=function(){return `<h1>Forum</h1>${st.sub=="new"||st.peer?"":seg()}${st.sub=="pub"?pubHTML():dmHTML()}`};
st.nhtml=function(){const un=st.unread(),canAsk="Notification" in window&&Notification.permission==="default"&&!pushOK();
 return `<h1>🔔 Notifications</h1><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${un?`<span class="chip on" style="margin:0" onclick="FRM.readAll()">✓ ${T2("Alaviro vakiana daholo","Tout marquer comme lu")}</span>`:""}${pushOK()?(st.pushOn_?`<span class="chip" style="margin:0;background:#bbf7d0;color:#14532d" onclick="FRM.pushOff()">✓ ${T2("Notification push mandeha (tsindrio raha hamono)","Push activé (toucher pour désactiver)")}</span>`:`<span class="chip on" style="margin:0" onclick="FRM.pushEnable()">📲 ${T2("Alefaso ny notification eny ambony (na dia mihidy ny app)","Activer les notifications (même app fermée)")}</span>`):""}${canAsk?`<span class="chip" style="margin:0" onclick="FRM.perm()">📲 ${T2("Alefaso ny fanairana ao amin'ny finday","Activer les alertes du téléphone")}</span>`:""}</div>`+
 (st.nf.length?st.nf.map(n=>`<div class="row" onclick="FRM.open(${typeof n.id=="number"?n.id:"'"+H(n.id)+"'"})" style="cursor:pointer;${n.read?"":"background:var(--y);color:#111"}"><div style="flex:1;font-size:14px;${n.read?"":"font-weight:700"}">${H(ntext(n))}<small style="display:block;opacity:.65;font-weight:400">${ft(n.ts)}</small></div></div>`).join(""):`<p style="color:var(--mut)">${T2("Tsy mbola misy notification.","Aucune notification pour l'instant.")}</p>`)};
st.after=function(){for(const k in st.draft){const el=document.getElementById(k);if(el&&el.value==="")el.value=st.draft[k]}
 if(st.hl){const e=document.getElementById("p_"+st.hl);if(e){e.scrollIntoView({block:"center"});setTimeout(()=>{st.hl=null;e.style.outline="none"},2500)}else st.hl=null}
 const b=document.getElementById("dmb");if(b)b.scrollTop=b.scrollHeight};

/* ====================== PUSH (téléphone, app fermée) ====================== */
const vapid=()=>window.BTA_CLOUD&&window.BTA_CLOUD.vapid;
const b64=k=>{const p="=".repeat((4-k.length%4)%4),r=atob((k+p).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
const NP=()=>{try{return window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()&&Capacitor.Plugins&&Capacitor.Plugins.PushNotifications||null}catch(e){return null}};
const pushOK=()=>cloud()&&(!!NP()||(vapid()&&"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window));
/* APK (Capacitor) : push via Firebase Cloud Messaging */
async function saveTok(t){st.ftok=t;await window.BTA_API("/rest/v1/push_subs?on_conflict=endpoint",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({uid:me().id,endpoint:"fcm:"+t,sub:{fcm:t}})})}
function nativeInit(P){if(st.nInit)return;st.nInit=true;
 P.addListener("registration",t=>{saveTok(t.value).then(()=>{st.pushOn_=true;render()}).catch(()=>{})});
 P.addListener("registrationError",e=>toast("⚠ push: "+((e&&e.error)||"erreur")));
 P.addListener("pushNotificationReceived",()=>st.refresh(true));
 P.addListener("pushNotificationActionPerformed",a=>{try{const d=(a.notification&&a.notification.data)||{};st.refresh(true).then(()=>st.open(isNaN(d.nid)?d.nid:+d.nid))}catch(e){}})}
async function nativeEnable(P){const pm=await P.requestPermissions();if(pm.receive!=="granted")throw new Error(T2("Nolavina ny fanomezan-dalana. Alefaso ao amin'ny Réglages > Applications > Notifications.","Permission refusée. Autorisez dans Réglages > Applications > Notifications."));
 try{await P.createChannel({id:"bta",name:"Brieville Tech Academy",description:"Notifications forum",importance:5,visibility:1,vibration:true})}catch(e){}
 nativeInit(P);await P.register()}
st.pushOK=pushOK;st.pushOn_=false;
async function saveSub(sub){await window.BTA_API("/rest/v1/push_subs?on_conflict=endpoint",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({uid:me().id,endpoint:sub.endpoint,sub:sub.toJSON()})})}
st.pushCheck=async function(){if(!pushOK())return;const P=NP();if(P){try{const c=await P.checkPermissions();if(c.receive==="granted"){try{await P.createChannel({id:"bta",name:"Brieville Tech Academy",description:"Notifications forum",importance:5,visibility:1,vibration:true})}catch(e){}nativeInit(P);await P.register()}else if(c.receive==="prompt")await nativeEnable(P);else st.pushOn_=false}catch(e){st.pushOn_=false}return}
 try{const r=await navigator.serviceWorker.ready,sub=await r.pushManager.getSubscription();
 if(sub&&Notification.permission==="granted"){await saveSub(sub);st.pushOn_=true}else st.pushOn_=false}catch(e){st.pushOn_=false}};
st.pushEnable=async function(){try{const P=NP();if(P){await nativeEnable(P);toast(T2("✓ Mandeha ny notification push","✓ Notifications push activées"));return}if(!pushOK())throw new Error(T2("Tsy manohana push ity navigateur ity (ilaina ny HTTPS sy Chrome)","Push non supporté (HTTPS et Chrome requis)"));
  const perm=await Notification.requestPermission();if(perm!=="granted")throw new Error(T2("Nolavina ny fanomezan-dalana. Alefaso ao amin'ny réglages an'ny navigateur.","Permission refusée. Autorisez les notifications dans les réglages du navigateur."));
  const r=await navigator.serviceWorker.ready;let sub=await r.pushManager.getSubscription();
  if(!sub)sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(vapid())});
  await saveSub(sub);st.pushOn_=true;toast(T2("✓ Mandeha ny notification push","✓ Notifications push activées"));render()}catch(e){toast("⚠ "+(e.message||e))}};
st.pushOff=async function(){try{const P=NP();if(P){if(st.ftok)await window.BTA_API("/rest/v1/push_subs?endpoint=eq."+encodeURIComponent("fcm:"+st.ftok),{method:"DELETE"});try{await P.unregister()}catch(e){}st.pushOn_=false;render();return}const r=await navigator.serviceWorker.ready,sub=await r.pushManager.getSubscription();if(sub){await window.BTA_API("/rest/v1/push_subs?endpoint=eq."+encodeURIComponent(sub.endpoint),{method:"DELETE"});await sub.unsubscribe()}st.pushOn_=false;render()}catch(e){toast("⚠ "+(e.message||e))}};
/* à la déconnexion : ce téléphone ne reçoit plus les notifications de ce compte */
st.unsub=function(){try{if(!pushOK())return;if(NP()){if(st.ftok)window.BTA_API("/rest/v1/push_subs?endpoint=eq."+encodeURIComponent("fcm:"+st.ftok),{method:"DELETE"}).catch(()=>{});st.pushOn_=false;return}navigator.serviceWorker.ready.then(r=>r.pushManager.getSubscription()).then(sub=>{if(sub){window.BTA_API("/rest/v1/push_subs?endpoint=eq."+encodeURIComponent(sub.endpoint),{method:"DELETE"}).catch(()=>{});}}).catch(()=>{})}catch(e){}};
/* clic sur une notification push : ouvrir la bonne page */
if("serviceWorker" in navigator)navigator.serviceWorker.addEventListener("message",e=>{if(e.data&&e.data.nf){const go_=()=>st.open(e.data.nf);st.refresh(true).then(go_)}});
try{const q=new URLSearchParams(location.search).get("nf");if(q){st.pendingNf=q;history.replaceState(null,"",location.pathname)}}catch(e){}
})();
