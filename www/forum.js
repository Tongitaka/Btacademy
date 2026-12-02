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
const lbl=(img,m)=>{m=m||{};return m.aud?"🎤 Vocal":m.vid?"🎥 Video":(img||m.img)?"📷 Sary":m.fil?"📎 "+(m.filn||"Rakitra"):""};
const st=window.FRM={uid:null,posts:[],dm:[],nf:[],dir:[],dirT:0,sub:"pub",peer:null,hl:null,draft:{},img:null,aud:null,vid:null,fil:null,filn:null,sheet:null,rec:null,up:0,seen:0,timer:null,sig:"",busy:false,q:"",err:""};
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
 async addPost(txt,img,mn,m){m=m||{};txt=txt||lbl(img,m);const d=lget(),u=me(),mem=members();const p={id:d.seq++,uid:u.id,n:u.n,adm:u.role=="admin",txt,img:img||null,aud:m.aud||null,vid:m.vid||null,fil:m.fil||null,filn:m.filn||null,ts:Date.now(),mn,rp:[]};d.posts.unshift(p);
  if(p.adm)mem.filter(m=>m.id!=u.id).forEach(m=>LB.addNf(d,{uid:m.id,kind:"admin",by:u.id,byn:p.n,pid:p.id,sn:snip(txt)}));
  else mn.filter(i=>i!=u.id&&mem.some(m=>m.id==i)).forEach(i=>LB.addNf(d,{uid:i,kind:"mention",by:u.id,byn:p.n,pid:p.id,sn:snip(txt)}));lset(d)},
 async addReply(pid,txt,mn,m){m=m||{};txt=txt||lbl(null,m);const d=lget(),u=me(),mem=members(),post=d.posts.find(x=>x.id==pid);if(!post)return;const r={id:d.seq++,uid:u.id,n:u.n,adm:u.role=="admin",txt,img:m.img||null,aud:m.aud||null,vid:m.vid||null,fil:m.fil||null,filn:m.filn||null,ts:Date.now(),mn};
  const pr={};const set=(id,k,p)=>{if(id&&id!=u.id&&mem.some(m=>m.id==id)&&(!(id in pr)||pr[id][1]>p))pr[id]=[k,p]};
  (mn||[]).forEach(i=>set(i,"mention",1));set(post.uid,"reply",2);if(r.adm)mem.forEach(m=>set(m.id,"admin",3));post.rp.forEach(c=>set(c.uid,"thread",4));
  post.rp.push(r);Object.keys(pr).forEach(i=>LB.addNf(d,{uid:i,kind:pr[i][0],by:u.id,byn:r.n,pid:post.id,sn:snip(txt)}));lset(d)},
 async delPost(id){const d=lget();d.posts=d.posts.filter(p=>p.id!=id);d.nf=d.nf.filter(n=>n.pid!=id);lset(d)},
 async delReply(pid,id){const d=lget(),p=d.posts.find(x=>x.id==pid);if(p)p.rp=p.rp.filter(r=>r.id!=id);lset(d)},
 async sendDm(to,txt,m){m=m||{};txt=txt||lbl(null,m);const d=lget(),u=me();d.dm.push({id:d.seq++,from:u.id,to,txt,img:m.img||null,aud:m.aud||null,vid:m.vid||null,fil:m.fil||null,filn:m.filn||null,ts:Date.now(),read:false});
  const n=d.nf.find(x=>x.uid==to&&x.kind=="dm"&&x.peer==u.id&&!x.read);if(n){n.sn=snip(txt);n.ts=Date.now();n.byn=u.n}else LB.addNf(d,{uid:to,kind:"dm",by:u.id,byn:u.n,peer:u.id,sn:snip(txt)});lset(d)},
 async delDm(id){const d=lget();d.dm=d.dm.filter(m=>m.id!=id);lset(d)},
 async clearDm(peer){const d=lget();d.dm=d.dm.filter(m=>!((m.from==st.uid&&m.to==peer)||(m.to==st.uid&&m.from==peer)));d.nf=d.nf.filter(n=>!(n.uid==st.uid&&n.kind=="dm"&&n.peer==peer));lset(d)},
 async delNf(id){const d=lget();d.nf=d.nf.filter(n=>!(n.uid==st.uid&&n.id==id));lset(d)},
 async clearNf(){const d=lget();d.nf=d.nf.filter(n=>n.uid!=st.uid);lset(d)},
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
  return {posts:(p||[]).map(x=>({id:x.id,uid:x.uid,n:x.n,adm:x.adm,txt:x.txt,img:x.img,aud:x.aud,vid:x.vid,fil:x.fil,filn:x.filn,ts:Date.parse(x.created_at),rp:(x.forum_replies||[]).map(r=>({id:r.id,uid:r.uid,n:r.n,adm:r.adm,txt:r.txt,img:r.img,aud:r.aud,vid:r.vid,fil:r.fil,filn:r.filn,ts:Date.parse(r.created_at)}))})),
   dm:(dm||[]).filter(m=>!(m.del_by||[]).includes(id)).map(m=>({id:m.id,from:m.from_uid,to:m.to_uid,txt:m.txt,img:m.img,aud:m.aud,vid:m.vid,fil:m.fil,filn:m.filn,read:m.read,ts:Date.parse(m.created_at)})),
   nf:(nf||[]).map(n=>({id:n.id,kind:n.kind,by:n.by_uid,byn:n.by_name,pid:n.post_id,peer:n.peer,sn:n.snippet,read:n.read,ts:Date.parse(n.created_at)})),
   dir:(dir||[]).map(d=>({id:d.id,n:d.n,adm:d.adm,photo:d.photo}))}},
 post(path,body){return window.BTA_API(path,{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify(body)})},
 addPost(txt,img,mn,m){return CB.post("/rest/v1/forum_posts",Object.assign({uid:me().id,txt,img:img||null,mentions:mn},m||{}))},
 addReply(pid,txt,mn,m){return CB.post("/rest/v1/forum_replies",Object.assign({post_id:pid,uid:me().id,txt,mentions:mn},m||{}))},
 delPost(id){return window.BTA_API("/rest/v1/forum_posts?id=eq."+encodeURIComponent(id),{method:"DELETE"})},
 delReply(pid,id){return window.BTA_API("/rest/v1/forum_replies?id=eq."+encodeURIComponent(id),{method:"DELETE"})},
 sendDm(to,txt,m){return CB.post("/rest/v1/forum_dm",Object.assign({from_uid:me().id,to_uid:to,txt},m||{}))},
 markNf(ids){return window.BTA_API("/rest/v1/notifs?id=in.("+ids.map(Number).join(",")+")",{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({read:true})})},
 markAll(){return window.BTA_API("/rest/v1/notifs?read=eq.false",{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({read:true})})},
 markDm(peer){return window.BTA_API("/rest/v1/rpc/forum_dm_read",{method:"POST",body:JSON.stringify({peer})})},
 delDm(id){return window.BTA_API("/rest/v1/forum_dm?id=eq."+encodeURIComponent(id),{method:"DELETE"})},
 clearDm(peer){return window.BTA_API("/rest/v1/rpc/forum_dm_clear",{method:"POST",body:JSON.stringify({peer})})},
 delNf(id){return window.BTA_API("/rest/v1/notifs?id=eq."+encodeURIComponent(id),{method:"DELETE"})},
 clearNf(){return window.BTA_API("/rest/v1/notifs?uid=eq."+encodeURIComponent(st.uid),{method:"DELETE"})}
};
const B=()=>cloud()?CB:LB;

/* ====================== état, sondage, alertes ====================== */
st.unread=()=>st.nf.filter(n=>!n.read).length;
st.dmUnread=()=>st.dm.filter(m=>m.to==st.uid&&!m.read).length;
const seenKey=()=>"bta_nfseen_"+st.uid;
st.reset=function(uid){clearInterval(st.timer);Object.assign(st,{uid,posts:[],dm:[],nf:[],dir:[],dirT:0,sub:"pub",peer:null,hl:null,draft:{},img:null,aud:null,vid:null,fil:null,filn:null,sheet:null,rec:null,up:0,sig:"",busy:false,q:"",err:"",first:true});
 try{st.seen=+localStorage.getItem(seenKey())||0}catch(e){st.seen=0}
 st.timer=setInterval(()=>st.refresh(),15000);st.refresh(true)};
st.ensure=function(){const u=me();if(!u||(u.role!="admin"&&u.status!="approved")){if(st.uid){clearInterval(st.timer);st.uid=null}return}if(st.uid!==u.id)st.reset(u.id)};
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&st.uid)st.refresh()});
function typing(){const a=document.activeElement;return !!(a&&(a.tagName=="TEXTAREA"||a.tagName=="INPUT")&&a.value&&(a.dataset.dr!==undefined||a.dataset.mn!==undefined))}
function toast(msg,fn){let t=document.getElementById("frt");if(!t){t=document.createElement("div");t.id="frt";t.style.cssText="position:fixed;top:12px;left:50%;transform:translateX(-50%);max-width:92%;z-index:300;background:#111827;color:#fff;border-radius:16px;padding:12px 16px;font-size:14px;box-shadow:0 8px 30px rgba(0,0,0,.35);cursor:pointer";document.body.appendChild(t)}
 t.textContent=msg;t.onclick=()=>{t.remove();fn&&fn()};clearTimeout(t._h);t._h=setTimeout(()=>t.remove(),6000)}
const ntext=n=>({admin:"📢 "+n.byn+" : "+n.sn,mention:"@ "+n.byn+" "+T2("nanonona anao","vous a mentionné")+" : "+n.sn,reply:"💬 "+n.byn+" "+T2("namaly ny lahatsorao","a répondu à votre publication")+" : "+n.sn,thread:"💬 "+n.byn+" "+T2("koa nanao commentaire","a aussi commenté")+" : "+n.sn,dm:"✉️ "+n.byn+" : "+n.sn,ann:"📣 "+T2("Fanambarana vaovao","Nouvelle annonce")+" : "+n.sn,reg:"🆕 "+T2("Mpianatra vaovao","Nouvel élève")+" : "+n.byn+(n.sn?" · "+n.sn:""),cert_req:"🎓 "+T2("Fangatahana certificat","Demande de certificat")+" : "+n.byn+(n.sn?" · "+n.sn:""),cert_ready:"📜 "+T2("Vonona ny certificat-nao","Votre certificat est prêt")+(n.sn?" : "+n.sn:""),req:"🔔 "+T2("Fangatahana fanamarinana","Demande de validation")+" : "+n.byn+(n.sn?" · "+n.sn:""),ok:"✅ "+T2("Nekena ny kaontinao","Votre compte est approuvé"),no:"⚠ "+T2("Tsy nekena ny kaontinao","Votre inscription est refusée")+(n.sn?" : "+n.sn:"")}[n.kind]||n.sn);
let _ac;function beep(){try{_ac=_ac||new (window.AudioContext||window.webkitAudioContext)();const o=_ac.createOscillator(),g=_ac.createGain();o.type="sine";o.frequency.setValueAtTime(880,_ac.currentTime);o.frequency.setValueAtTime(1175,_ac.currentTime+.12);g.gain.setValueAtTime(.0001,_ac.currentTime);g.gain.exponentialRampToValueAtTime(.25,_ac.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,_ac.currentTime+.35);o.connect(g);g.connect(_ac.destination);o.start();o.stop(_ac.currentTime+.36);if(navigator.vibrate)navigator.vibrate([120,60,120])}catch(e){}}
function alertNew(list){if(!list.length)return;beep();const n=list[0];toast(ntext(n),()=>st.open(n.id));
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
 if(tab=="forum"||tab=="notif"){if(typing()||st.rec||st.up||st.sheet)return false;render()}
 else document.querySelectorAll(".nbd").forEach(e=>{e.style.display=st.unread()?"block":"none"})};

/* ====================== mentions @ ====================== */
const MRE=/@([\p{L}\p{N}_-]+)/gu;
function mentionsOf(text){const ids=new Set(),dir=st.dir.filter(d=>d.id!=st.uid);
 for(const m of String(text).matchAll(MRE)){const t=nrm(m[1]);let hit=dir.filter(d=>nrm(hdl(d.n))==t);
  if(!hit.length&&!t.includes("_")){hit=dir.filter(d=>{const p=nrm(d.n).split(" ");return p[0]==t||p.slice(1).join("_")==t||p[p.length-1]==t});if(hit.length>1)hit=[]}
  hit.forEach(d=>ids.add(d.id))}
 return [...ids]}
function fmt(t){const mine=me()?hdl(me().n):"",urls=[];let x=H(t).replace(/https?:\/\/[^\s<]+/g,u=>{urls.push(u);return "\u0001"+(urls.length-1)+"\u0002"});
 x=x.replace(/@([\p{L}\p{N}_-]+)/gu,(m,k)=>`<span style="color:var(--gold);font-weight:700;${nrm(k)==nrm(mine)?"background:rgba(219,166,41,.25);border-radius:6px;padding:0 3px":""}">@${k}</span>`).replace(/\n/g,"<br>");
 x=x.replace(/#([\p{L}\p{N}_-]+)/gu,(m,k)=>{const i=C.findIndex(c=>nrm(hdl(c[0]))==nrm(k));return i<0?m:`<a style="color:var(--acc2,#2563eb);font-weight:700;cursor:pointer" onclick="FRM.course(${i})">#${k}</a>`});
 return x.replace(/\u0001(\d+)\u0002/g,(m,n)=>{const u=urls[+n].replace(/&amp;/g,"&"),c=u.replace(/[.,;:!?)]+$/,""),tail=u.slice(c.length);return `<a href="${H(c)}" target="_blank" rel="noopener noreferrer" style="color:var(--acc2,#2563eb);font-weight:600">${H(c.replace(/^https?:\/\/(www\.)?/,"").slice(0,48))}</a>${H(tail)}`})}
function suggest(el){let box=document.getElementById("mnb");const pos=el.selectionStart==null?el.value.length:el.selectionStart,before=el.value.slice(0,pos),m=/(^|\s)([@#])([^\s@#]{0,30})$/.exec(before);
 if(!m||el.dataset.mn===undefined){box&&box.remove();return}
 const tr=m[2],q=nrm(m[3].replace(/_/g," "));
 const list=tr=="@"?st.dir.filter(d=>d.id!=st.uid&&nrm(d.n).includes(q)).sort((a,b)=>(b.adm?1:0)-(a.adm?1:0)).slice(0,8).map(d=>({h:hdl(d.n),l:"@"+d.n+(d.adm?" ★":"")})):C.map(c=>({h:hdl(c[0]),l:"#"+c[0]})).filter(x=>nrm(x.l).includes(q)).slice(0,8);
 if(!list.length){box&&box.remove();return}
 if(!box){box=document.createElement("div");box.id="mnb";box.style.cssText="margin:4px 0 8px;display:flex;flex-wrap:wrap;gap:6px"}
 const host=el.closest("[data-mw]")||el.parentNode;host.insertAdjacentElement("afterend",box);
 box.innerHTML=list.map(x=>`<span class="chip on" style="margin:0" data-h="${H(x.h)}" data-t="${tr}">${H(x.l)}</span>`).join("");
 box.onmousedown=e=>e.preventDefault();
 box.onclick=e=>{const c=e.target.closest("[data-h]");if(!c)return;const start=pos-m[3].length-1;el.value=el.value.slice(0,start)+c.dataset.t+c.dataset.h+" "+el.value.slice(pos);const np=start+c.dataset.h.length+2;el.focus();el.setSelectionRange(np,np);st.draft[el.id]=el.value;box.remove()}}
document.addEventListener("input",e=>{const el=e.target;if(!el||!el.dataset)return;if(el.dataset.dr!==undefined||el.dataset.mn!==undefined){if(el.id)st.draft[el.id]=el.value;if(el.dataset.mn!==undefined)suggest(el)}});

/* ====================== actions ====================== */
function errMsg(m){
 if(/column|PGRST204/i.test(m))return T2("Tsy tafiditra : tsy mbola nampandeha ny forum_media.sql (colonnes mbola tsy misy).","Échec : exécutez supabase/forum_media.sql (colonnes manquantes).");
 if(/row-level security|42501|permission denied|not allowed|403/i.test(m))return T2("Tsy navela : tsy mbola nampandeha ny supabase_forum.sql / forum_delete.sql (fahazoan-dalana).","Refusé : exécutez supabase_forum.sql puis forum_delete.sql (droits manquants).");
 if(/PGRST202|function .* does not exist|forum_dm_clear|forum_dm_read|forum_directory/i.test(m))return T2("Tsy tafiditra : tsy mbola nampandeha ny forum_delete.sql.","Échec : exécutez supabase/forum_delete.sql (fonction manquante).");
 if(/relation|PGRST205|schema cache|404|does not exist/i.test(m))return T2("Tsy tafiditra : tsy mbola nampandeha ve ny supabase_forum.sql ?","Échec : le script supabase_forum.sql est-il exécuté ?");
 return T2("Tsy tafiditra : ","Échec : ")+m}
async function act(fn){try{await fn();st.err="";await st.refresh(true)}catch(e){toast(errMsg(String(e.message||e)))}}
const fmtT=n=>Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
const MT={pdf:"application/pdf",doc:"application/msword",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",xls:"application/vnd.ms-excel",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",ppt:"application/vnd.ms-powerpoint",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",txt:"text/plain",csv:"text/csv",zip:"application/zip",mp3:"audio/mpeg",m4a:"audio/mp4",wav:"audio/wav",ogg:"audio/ogg",aac:"audio/aac",webm:"audio/webm",mp4:"video/mp4",mov:"video/quicktime","3gp":"video/3gpp"};
const LIM={img:5,aud:10,vid:100,fil:20};
async function upl(b){if(cloud()&&window.BTA_UPLOAD)return await window.BTA_UPLOAD(b);if(b.size>1.5e6)throw new Error("local");return await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ko;r.readAsDataURL(b)})}
function failMsg(e){const m=String(e.message||e);toast(m=="local"?T2("Lehibe loatra ho an'ny fomba démo. Ampiasao ny cloud.","Trop volumineux en mode démo. Utilisez le cloud."):/type_not_allowed|415/.test(m)?T2("Tsy ekena ity endrika ity. Havaozy ny Worker Cloudflare (worker.js v27).","Format non accepté. Mettez à jour le Worker Cloudflare (worker.js v27)."):/too_large|413/.test(m)?T2("Lehibe loatra ny rakitra","Fichier trop volumineux"):T2("Tsy tafapetraka ny rakitra : ","Échec de l'envoi : ")+m)}
function finish(target,kind,url,extra){st.up--;
 if(target=="fp"){st[kind]=url;if(extra&&extra.filn)st.filn=extra.filn;render()}
 else if(target=="dm"){act(()=>B().sendDm(st.peer,"",Object.assign({[kind]:url},extra||{})))}
 else{const pid=target.slice(2);act(()=>B().addReply(pid,"",[],Object.assign({[kind]:url},extra||{})))}}
async function attach(target,kind,blob,extra){st.up++;render();let url;try{url=await upl(blob)}catch(e){st.up--;failMsg(e);render();return}finish(target,kind,url,extra)}
st.sheet_=function(t){st.sheet=t;render()};
st.sheetOff=function(){st.sheet=null;render()};
st.pick=function(el,kind,target){const f=el.files[0];el.value="";st.sheet=null;if(!f){render();return}
 const ext=(f.name.split(".").pop()||"").toLowerCase(),type=(f.type&&f.type!="application/octet-stream")?f.type:(MT[ext]||f.type||"");
 const ok=kind=="img"?/^image\//.test(type):kind=="aud"?/^audio\//.test(type):kind=="vid"?/^video\//.test(type):!!MT[ext];
 if(!ok){toast(T2("Tsy mety ny karazan'ny rakitra","Type de fichier non accepté"));render();return}
 if(f.size>LIM[kind]*1048576&&kind!="img"){toast(T2("Lehibe loatra (max "+LIM[kind]+" Mo)","Fichier trop lourd (max "+LIM[kind]+" Mo)"));render();return}
 const blob=new Blob([f],{type});
 if(kind=="img"){st.up++;render();img(blob,u=>finish(target,"img",u),900);return}
 attach(target,kind,blob,kind=="fil"?{filn:f.name.slice(0,60)}:null)};
st.rec_=async function(target){if(st.rec||st.up)return;
 if(!navigator.mediaDevices||!window.MediaRecorder){toast(T2("Tsy manohana ny fandraisana feo ity finday ity","Enregistrement audio non supporté"));return}
 try{const s=await navigator.mediaDevices.getUserMedia({audio:true});
  const mt=["audio/webm;codecs=opus","audio/webm","audio/mp4"].find(t=>MediaRecorder.isTypeSupported(t))||"";
  const mr=mt?new MediaRecorder(s,{mimeType:mt}):new MediaRecorder(s),r={target,mr,ch:[],t0:Date.now(),cancel:false};
  mr.ondataavailable=e=>{if(e.data&&e.data.size)r.ch.push(e.data)};
  mr.onstop=()=>{s.getTracks().forEach(t=>t.stop());clearInterval(r.iv);const dur=Date.now()-r.t0;st.rec=null;
   if(r.cancel||!r.ch.length||dur<900){render();return}
   const base=(mr.mimeType||mt||"audio/webm").split(";")[0];attach(target,"aud",new Blob(r.ch,{type:base}))};
  mr.start();st.rec=r;r.iv=setInterval(()=>{const sec=Math.floor((Date.now()-r.t0)/1000),e=document.getElementById("f7t");if(e)e.textContent=fmtT(sec);if(sec>=180)st.recStop()},400);render()
 }catch(e){toast(T2("Tsy azo ny mikrô. Avelao ao amin'ny Réglages > Applications > Brieville > Fahazoan-dalana.","Micro inaccessible. Autorisez-le dans Réglages > Applications > Brieville > Autorisations."))}};
st.recStop=function(){if(st.rec&&st.rec.mr.state!="inactive")st.rec.mr.stop()};
st.recCancel=function(){if(st.rec){st.rec.cancel=true;st.recStop()}};
st.rmAtt=function(k){st[k]=null;if(k=="fil")st.filn=null;render()};
st.post=function(){const el=document.getElementById("fp"),txt=el.value.trim();if(!txt&&!st.img&&!st.aud&&!st.vid&&!st.fil)return;const m={};["img","aud","vid","fil"].forEach(k=>{if(st[k])m[k]=st[k]});if(st.fil)m.filn=st.filn;st.img=st.aud=st.vid=st.fil=st.filn=null;delete st.draft.fp;el.value="";act(()=>B().addPost(txt,null,mentionsOf(txt),m))};
st.reply=function(pid){const el=document.getElementById("r_"+pid),txt=el.value.trim();if(!txt)return;delete st.draft["r_"+pid];el.value="";const x=document.getElementById("mnb");x&&x.remove();act(()=>B().addReply(pid,txt,mentionsOf(txt)))};
st.delP=function(id){if(confirm(T2("Fafana ve ity lahatsoratra ity ?","Supprimer cette publication ?")))act(()=>B().delPost(id))};
st.delR=function(pid,id){if(confirm(T2("Fafana ve ny commentaire ?","Supprimer ce commentaire ?")))act(()=>B().delReply(pid,id))};
st.newDm=function(){st.sub="new";st.peer=null;st.q="";render()};
st.sub_=function(s){st.sub=s;st.peer=null;st.q="";render()};
st.openDm=function(uid){tab="forum";st.sub="msg";st.peer=uid;st.q="";render();B().markDm(uid).then(()=>st.refresh(true)).catch(()=>{})};
st.send=function(){const el=document.getElementById("dmi"),txt=el?el.value.trim():"";if(!txt||!st.peer)return;delete st.draft.dmi;el.value="";act(()=>B().sendDm(st.peer,txt))};
st.bell=function(){go("notif")};
st.open=function(id){const n=st.nf.find(x=>x.id==id);if(!n)return;if(!n.read){n.read=true;B().markNf([n.id]).catch(()=>{})}
 if(n.kind=="dm")return st.openDm(n.peer);if(n.pid){tab="forum";st.sub="pub";st.peer=null;st.hl=n.pid;view=null;simv=null;render();return}tab=(n.kind=="reg"&&me().role=="admin")?"adm":"home";view=null;render()};
st.delM=function(id){if(confirm(T2("Fafana ve ity hafatra ity ?","Supprimer ce message ?")))act(()=>B().delDm(id))};
st.clearDm=function(){const w=st.peer;if(w&&confirm(T2("Fafana ve ny resaka rehetra amin'ity olona ity ? (tsy ho hita aminao fa mbola hitany)","Supprimer toute la conversation ? (supprimée chez vous seulement)")))act(async()=>{await B().clearDm(w);st.peer=null;st.sub="msg"})};
st.delN=function(id){st.nf=st.nf.filter(n=>n.id!=id);render();act(()=>B().delNf(id))};
st.clearN=function(){if(st.nf.length&&confirm(T2("Fafana ve ny notification rehetra ?","Vider toutes les notifications ?"))){st.nf=[];render();act(()=>B().clearNf())}};
st.readAll=function(){st.nf.forEach(n=>n.read=true);B().markAll().catch(()=>{});render()};
st.perm=function(){try{Notification.requestPermission().then(()=>render())}catch(e){}};

/* ====================== affichage ====================== */
const nameOf=id=>{const d=st.dir.find(x=>x.id==id);return d?d.n:"?"};
const av=(n,id,sz)=>{const d=st.dir.find(x=>x.id==id);const s=sz||34;return d&&d.photo?`<img src="${H(d.photo)}" alt="" style="width:${s}px;height:${s}px;border-radius:50%;object-fit:cover">`:`<span class="av" style="width:${s}px;height:${s}px;font-size:${Math.round(s*.4)}px">${H((n||"?")[0].toUpperCase())}</span>`};
const adm=a=>a?` <span class="chip on" style="margin:0 0 0 4px;padding:1px 8px;font-size:10px;vertical-align:middle">ADMIN</span>`:"";
const IC={mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',vid:'<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10 5-3v10l-5-3z"/>',img:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',send:'<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="2.5"/>',back:'<path d="M15 5l-7 7 7 7"/>',plus:'<path d="M12 5v14M5 12h14"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 8 8 6 8-6"/>',file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',music:'<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'};
const ic=(k,z)=>`<svg viewBox="0 0 24 24" width="${z||20}" height="${z||20}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const seg=()=>`<div class="f7-seg"><button type="button" class="${st.sub=="pub"?"on":""}" onclick="FRM.sub_('pub')">${ic("chat",17)} ${T2("Lahatsoratra","Publications")}</button><button type="button" class="${st.sub!="pub"?"on":""}" onclick="FRM.sub_('msg')">${ic("mail",17)} ${T2("Hafatra manokana","Messages")}${st.dmUnread()?`<b class="f7-bd">${st.dmUnread()}</b>`:""}</button></div>`;
const bodyTxt=x=>x.txt&&!(/^(🎤 Vocal|🎥 Video|📷 Sary|📎 )/.test(x.txt)&&(x.aud||x.vid||x.img||x.fil))?fmt(x.txt):"";
st.dl=async function(url,name){
  if(!url)return;
  const fallbackName=name||(String(url).split("/").pop().split("?")[0]||"bta_media");
  try{
    toast(T2("Misintona ny rakitra…","Téléchargement en cours…"));
    const r=await fetch(url);
    if(!r.ok)throw new Error("HTTP "+r.status);
    const blob=await r.blob();
    const extMap={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif","video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov","audio/webm":"webm","audio/mpeg":"mp3","audio/mp4":"m4a","audio/ogg":"ogg","audio/wav":"wav","application/pdf":"pdf","application/zip":"zip","text/plain":"txt","text/csv":"csv"};
    let finalName=fallbackName;
    if(!/\.[a-z0-9]{2,5}$/i.test(finalName)){const ext=extMap[(blob.type||"").split(";")[0]];if(ext)finalName+="."+ext}
    const objUrl=URL.createObjectURL(blob);
    const a=document.createElement("a");a.href=objUrl;a.download=finalName;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(objUrl),4000);
  }catch(e){try{window.open(url,"_blank","noopener,noreferrer")}catch(_){}}
};
const dlBtn=(url,label,fname)=>`<button type="button" class="chip" style="margin:4px 0 0;padding:3px 9px;font-size:11px;display:inline-flex;align-items:center;gap:4px" onclick="event.stopPropagation();FRM.dl('${H(url)}','${H(fname||"")}')">⇩ ${H(label)}</button>`;
const MED=x=>`${x.img?`<div class="f7-mw"><img class="f7-img" src="${H(x.img)}" alt="" loading="lazy" onclick="FRM.zoom(this.src)"><div>${dlBtn(x.img,T2("Alaivo sary","Télécharger image"),"photo_bta.jpg")}</div></div>`:""}${x.vid?`<div class="f7-mw"><video class="f7-vid" src="${H(x.vid)}" controls playsinline preload="metadata"></video><div>${dlBtn(x.vid,T2("Alaivo video","Télécharger vidéo"),"video_bta.mp4")}</div></div>`:""}${x.aud?`<div class="f7-mw"><audio class="f7-aud" src="${H(x.aud)}" controls preload="none"></audio><div>${dlBtn(x.aud,T2("Alaivo feo","Télécharger audio"),"vocal_bta.webm")}</div></div>`:""}${x.fil?`<a class="f7-file" href="${H(x.fil)}" target="_blank" rel="noopener" onclick="event.preventDefault();FRM.dl('${H(x.fil)}','${H(x.filn||"rakitra")}')">${ic("file",22)}<span><b>${H(x.filn||"Rakitra")}</b><small>${T2("Tsindrio hisintonana","Cliquer pour télécharger")}</small></span></a>`:""}`;
st.course=function(i){tab="cours";view=i;qz=null;simv=null;render()};
st.zoom=function(u){const o=document.createElement("div");o.className="f7-zoom";o.innerHTML=`<img src="${H(u)}" alt="">`;o.onclick=()=>o.remove();document.body.appendChild(o)};
const upBanner=()=>st.up?`<div class="f7-up"><i></i> ${T2("Mandefa ny rakitra…","Envoi du fichier…")}</div>`:"";
const recBar=t=>`<div class="f7-rec"><span class="f7-dot"></span><b id="f7t">0:00</b><small>${T2("Mandray feo…","Enregistrement…")}</small><span style="flex:1"></span><button type="button" class="f7-ib" onclick="FRM.recCancel()" aria-label="annuler">${ic("x")}</button><button type="button" class="f7-send" onclick="FRM.recStop()" aria-label="stop">${ic("stop",18)} ${t=="fp"?T2("Vita","OK"):T2("Alefa","Envoyer")}</button></div>`;
const recOn=t=>st.rec&&st.rec.target==t;
const mediaBtns=t=>`<button type="button" class="f7-ib" onclick="FRM.sheet_('${t}')" aria-label="joindre">${ic("plus")}</button><button type="button" class="f7-ib" onclick="FRM.rec_('${t}')" aria-label="vocal">${ic("mic")}</button>`;
function sheetHTML(){const t=st.sheet,ST=[["cam","img",T2("Camera","Caméra"),"#14a38b",'accept="image/*" capture="environment"'],["img","img",T2("Sary","Photo"),"#2563eb",'accept="image/*"'],["vid","vid",T2("Video","Vidéo"),"#ec4899",'accept="video/*"'],["mic","rec",T2("Vocal","Vocal"),"#ef4444",""],["music","aud",T2("Feo","Audio"),"#8b5cf6",'accept="audio/*"'],["file","fil",T2("Rakitra","Fichier"),"#f59e0b",'accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"']];
 return `<div class="f7-sh-bg" onclick="FRM.sheetOff()"><div class="f7-sh" onclick="event.stopPropagation()"><i class="f7-grip"></i><b>${T2("Ampiarahy","Joindre")}</b><div class="f7-sg">${ST.map(x=>x[1]=="rec"?`<button type="button" onclick="FRM.sheetOff();FRM.rec_('${t}')"><span style="background:${x[3]}">${ic(x[0],26)}</span><small>${x[2]}</small></button>`:`<label><span style="background:${x[3]}">${ic(x[0],26)}</span><small>${x[2]}</small><input type="file" hidden ${x[4]} onchange="FRM.pick(this,'${x[1]}','${t}')"></label>`).join("")}</div></div></div>`}
function pubHTML(){const u=me(),isA=u.role=="admin";
 const pend=`${st.img?`<div class="f7-pv"><img src="${H(st.img)}" alt=""><button type="button" onclick="FRM.rmAtt('img')">${ic("x",16)}</button></div>`:""}${st.vid?`<div class="f7-pv"><video src="${H(st.vid)}" controls playsinline preload="metadata"></video><button type="button" onclick="FRM.rmAtt('vid')">${ic("x",16)}</button></div>`:""}${st.aud?`<div class="f7-pv a"><audio src="${H(st.aud)}" controls preload="none"></audio><button type="button" onclick="FRM.rmAtt('aud')">${ic("x",16)}</button></div>`:""}${st.fil?`<div class="f7-pv a"><span class="f7-file" style="margin:0">${ic("file",22)}<span><b>${H(st.filn||"")}</b></span></span><button type="button" onclick="FRM.rmAtt('fil')">${ic("x",16)}</button></div>`:""}`;
 let h=`${upBanner()}<div class="f7-comp"><div class="f7-ch" data-mw="1">${av(u.n,u.id,40)}<textarea id="fp" data-mn data-dr rows="2" placeholder="${T2("Soraty eto… (@anarana hanonona olona)","Partagez quelque chose… (@nom pour mentionner)")}" aria-label="message"></textarea></div>${pend}
 ${recOn("fp")?recBar("fp"):`<div class="f7-ca">${mediaBtns("fp")}<span style="flex:1"></span><button type="button" class="f7-send" onclick="FRM.post()">${ic("send",17)} ${T2("Alefa","Publier")}</button></div>`}</div>
 ${isA?`<p class="f7-note">📢 ${T2("Ny lahatsoratra sy commentaire rehetra ataonao dia mahazo notification ny mpianatra rehetra.","Vos publications et commentaires notifient tous les élèves.")}</p>`:""}
 ${st.err?`<p class="f7-note" style="color:#dc2626">⚠ ${H(st.err)}</p>`:""}`;
 if(!st.posts.length)return h+`<p class="f7-note">${T2("Tsy mbola misy lahatsoratra.","Aucune publication pour l'instant.")}</p>`;
 return h+st.posts.map(x=>{const mineP=x.uid==u.id,hl=st.hl==x.id,t="r_"+x.id;
  return `<article class="f7-p${hl?" hl":""}" id="p_${x.id}"><header>${av(x.n,x.uid,42)}<div><b>${H(x.n)}${adm(x.adm)}</b><small>${ft(x.ts)}</small></div><span style="flex:1"></span>${!mineP?`<button type="button" class="f7-ib sm" onclick="FRM.openDm('${H(x.uid)}')" aria-label="message privé">${ic("mail",18)}</button>`:""}${isA||mineP?`<button type="button" class="f7-ib sm" onclick="FRM.delP('${x.id}')" aria-label="supprimer">${ic("trash",18)}</button>`:""}</header>
  ${bodyTxt(x)?`<div class="f7-tx">${bodyTxt(x)}</div>`:""}${MED(x)}
  <div class="f7-fc">${ic("chat",16)} ${x.rp.length} ${T2("commentaire","commentaire(s)")}</div>
  ${x.rp.map(r=>`<div class="f7-cm">${av(r.n,r.uid,30)}<div class="f7-cb"><b>${H(r.n)}</b>${adm(r.adm)}${bodyTxt(r)?`<div>${bodyTxt(r)}</div>`:""}${MED(r)}<small>${ft(r.ts)}${isA||r.uid==u.id?` · <a onclick="FRM.delR('${x.id}','${r.id}')">${T2("Fafana","Supprimer")}</a>`:""}</small></div></div>`).join("")}
  ${recOn(t)?recBar(t):`<div class="f7-ci" data-mw="1"><input type="text" id="${t}" data-mn data-dr placeholder="${T2("Valiny","Écrire un commentaire")}" aria-label="réponse" autocomplete="off" onkeydown="if(event.key=='Enter')FRM.reply('${x.id}')">${mediaBtns(t)}<button type="button" class="f7-send r" onclick="FRM.reply('${x.id}')" aria-label="envoyer">${ic("send",18)}</button></div>`}</article>`}).join("")}
function threads(){const m={};st.dm.forEach(x=>{const p=x.from==st.uid?x.to:x.from;(m[p]=m[p]||[]).push(x)});return Object.keys(m).map(p=>{const a=m[p].sort((x,y)=>x.ts-y.ts);return {peer:p,last:a[a.length-1],un:a.filter(x=>x.to==st.uid&&!x.read).length}}).sort((a,b)=>b.last.ts-a.last.ts)}
function dirList(){const q=nrm(st.q);return st.dir.filter(d=>d.id!=st.uid&&(!q||nrm(d.n).includes(q))).map(d=>`<div class="f7-th" onclick="FRM.openDm('${H(d.id)}')">${av(d.n,d.id,46)}<div><b>${H(d.n)}${adm(d.adm)}</b></div></div>`).join("")||`<p class="f7-note">—</p>`}
st.search=function(v){st.q=v;const l=document.getElementById("dl");if(l)l.innerHTML=dirList()};
function dmHTML(){
 if(st.sub=="new")return `<div class="f7-bar"><button type="button" class="f7-ib" onclick="FRM.sub_('msg')" aria-label="retour">${ic("back")}</button><b>${T2("Hafatra vaovao","Nouveau message")}</b></div><input type="text" class="f7-s" placeholder="${T2("Tadiavo ny anarana…","Rechercher un nom…")}" value="${H(st.q)}" oninput="FRM.search(this.value)" aria-label="recherche"><div id="dl">${dirList()}</div>`;
 if(st.peer){const w=st.peer,a=st.dm.filter(x=>(x.from==w&&x.to==st.uid)||(x.to==w&&x.from==st.uid)).sort((x,y)=>x.ts-y.ts),d=st.dir.find(x=>x.id==w);
  return `${upBanner()}<div class="f7-bar"><button type="button" class="f7-ib" onclick="FRM.sub_('msg')" aria-label="retour">${ic("back")}</button>${av(nameOf(w),w,40)}<div><b>${H(nameOf(w))}${adm(d&&d.adm)}</b><small>${T2("Hafatra manokana","Message privé")}</small></div><span style="flex:1"></span><button type="button" class="f7-ib sm" onclick="FRM.clearDm()" aria-label="supprimer la conversation">${ic("trash",18)}</button></div>
  <div id="dmb" class="f7-msgs">${a.map(x=>{const m=x.from==st.uid;return `<div class="f7-m ${m?"me":"ot"}">${bodyTxt(x)?`<div>${bodyTxt(x)}</div>`:""}${MED(x)}<small>${ft(x.ts)}${m?` · <a onclick="FRM.delM('${x.id}')">${T2("Fafana","Supprimer")}</a>`:""}</small></div>`}).join("")||`<p class="f7-note">${T2("Manomboha ny resaka.","Commencez la conversation.")}</p>`}</div>
  ${recOn("dm")?recBar("dm"):`<div class="f7-dmc"><textarea id="dmi" data-dr rows="1" placeholder="${T2("Soraty eto…","Votre message…")}" aria-label="message"></textarea>${mediaBtns("dm")}<button type="button" class="f7-send r" onclick="FRM.send()" aria-label="envoyer">${ic("send",18)}</button></div>`}`}
 const th=threads(),mem=st.dir.filter(d=>d.id!=st.uid).slice(0,12);
 return `<div class="f7-stories"><button type="button" onclick="FRM.newDm()" aria-label="nouveau"><span class="f7-plus">${ic("plus",22)}</span><small>${T2("Vaovao","Nouveau")}</small></button>${mem.map(d=>`<button type="button" onclick="FRM.openDm('${H(d.id)}')">${av(d.n,d.id,54)}<small>${H((d.n||"").split(" ")[0])}</small></button>`).join("")}</div>`+(th.length?th.map(t=>`<div class="f7-th" onclick="FRM.openDm('${H(t.peer)}')">${av(nameOf(t.peer),t.peer,48)}<div><b>${H(nameOf(t.peer))}</b><small class="${t.un?"un":""}">${t.last.from==st.uid?T2("Ianao : ","Vous : "):""}${H(t.last.txt.slice(0,60))}</small></div><span class="f7-tm">${ft(t.last.ts)}${t.un?`<b class="f7-bd">${t.un}</b>`:""}</span></div>`).join(""):`<p class="f7-note">${T2("Tsy mbola misy hafatra manokana.","Aucun message privé pour l'instant.")}</p>`)}
st.chatOn=()=>st.sub!="pub"&&!!st.peer;
st.html=function(){return `<div class="f7${st.chatOn()?" chat":""}">${st.sub=="new"||st.peer?"":`<h1>Forum</h1>${seg()}`}${st.sub=="pub"?pubHTML():dmHTML()}${st.sheet?sheetHTML():""}</div>`};
st.nhtml=function(){const un=st.unread(),canAsk="Notification" in window&&Notification.permission==="default"&&!pushOK();
 return `<h1>🔔 Notifications</h1><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${un?`<span class="chip on" style="margin:0" onclick="FRM.readAll()">✓ ${T2("Alaviro vakiana daholo","Tout marquer comme lu")}</span>`:""}${st.nf.length?`<span class="chip" style="margin:0" onclick="FRM.clearN()">🗑 ${T2("Fafana daholo","Vider les notifications")}</span>`:""}${pushOK()?(st.pushOn_?`<span class="chip" style="margin:0;background:#bbf7d0;color:#14532d" onclick="FRM.pushOff()">✓ ${T2("Notification push mandeha (tsindrio raha hamono)","Push activé (toucher pour désactiver)")}</span>`:`<span class="chip on" style="margin:0" onclick="FRM.pushEnable()">📲 ${T2("Alefaso ny notification eny ambony (na dia mihidy ny app)","Activer les notifications (même app fermée)")}</span>`):""}${canAsk?`<span class="chip" style="margin:0" onclick="FRM.perm()">📲 ${T2("Alefaso ny fanairana ao amin'ny finday","Activer les alertes du téléphone")}</span>`:""}</div>`+
 (st.nf.length?st.nf.map(n=>`<div class="row" onclick="FRM.open(${typeof n.id=="number"?n.id:"'"+H(n.id)+"'"})" style="cursor:pointer;${n.read?"":"background:var(--y);color:#111"}"><div style="flex:1;font-size:14px;${n.read?"":"font-weight:700"}">${H(ntext(n))}<small style="display:block;opacity:.65;font-weight:400">${ft(n.ts)}</small></div><button type="button" class="f7-ib sm" onclick="event.stopPropagation();FRM.delN(${typeof n.id=="number"?n.id:"'"+H(n.id)+"'"})" aria-label="supprimer">${ic("trash",18)}</button></div>`).join(""):`<p style="color:var(--mut)">${T2("Tsy mbola misy notification.","Aucune notification pour l'instant.")}</p>`)};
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

/* v52 : demande d'autorisation micro + caméra au premier lancement de l'APK */
;(function(){const nat=()=>{try{return window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()}catch(e){return false}};
async function ask(){try{if(!nat()||!window.U||!U.id||localStorage.getItem("bta_perm3"))return;localStorage.setItem("bta_perm3","1");const g=o=>navigator.mediaDevices.getUserMedia(o);let s;try{s=await g({audio:true,video:true})}catch(e){try{s=await g({audio:true})}catch(e2){try{s=await g({video:true})}catch(e3){}}}if(s)s.getTracks().forEach(t=>t.stop())}catch(e){}}
setInterval(ask,2500)})();
