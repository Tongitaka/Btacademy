/* Mode cloud Supabase : se charge seulement si window.BTA_CLOUD est défini (version zip hébergée). */
(function(){const B=window.BTA_CLOUD;if(!B||!B.enabled)return;
let TOK=null,st=null;
let RT=null;
async function refreshTok(){if(!RT)throw new Error("session expirée");const r=await fetch(B.url+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:{apikey:B.key,"Content-Type":"application/json"},body:JSON.stringify({refresh_token:RT})});const j=await r.json();if(!r.ok)throw new Error(j.msg||j.error_description||"session expirée");keep(j)}
const api=async(p,o={})=>{const r=await fetch(B.url+p,{...o,headers:{apikey:B.key,"Content-Type":"application/json",Authorization:"Bearer "+(TOK||B.key),...(o.headers||{})}});const t=await r.text();let j;try{j=t?JSON.parse(t):null}catch(e){j=t}
if(!r.ok){if((r.status===401||(j&&/jwt/i.test(j.message||"")))&&!o._r&&RT&&!p.startsWith("/auth/")){await refreshTok();return api(p,{...o,_r:1})}throw new Error((j&&(j.msg||j.message||j.error_description||j.error))||("HTTP "+r.status))}return j};
window.BTA_API=api;window.BTA_TOKEN=()=>TOK;
const msg=e=>/database error|duplicate|already|registered/i.test(e.message)?(F(L)?"Efa nampiasaina ny laharana/référence/email.":"Numéro, référence ou email déjà utilisé."):/invalid login/i.test(e.message)?(F(L)?"Diso ny angona.":"Identifiants incorrects."):e.message;
const map=r=>({...r,n:(r.pre||"")+" "+(r.nom||""),p:r.tel||r.email,advRef:r.adv_ref,adv:r.adv?1:(r.adv_ref?0:undefined),maintReq:r.maint_req?1:0,maintOk:r.maint_ok?1:undefined,dn:r.dn||{},P:r.prog&&r.prog.length?r.prog:undefined,modIdx:r.mod_idx!=null?r.mod_idx:undefined});
const keep=s=>{TOK=s.access_token;RT=s.refresh_token;localStorage.setItem("bta_sess",JSON.stringify({refresh_token:s.refresh_token}))};
async function me(){const u=await api("/auth/v1/user"),r=await api("/rest/v1/profiles?id=eq."+u.id+"&select=*");if(!r[0])throw new Error("profil introuvable");U=map(r[0]);if(r[0].parcours===undefined){try{const x=JSON.parse(localStorage.getItem("bta_pc_"+U.id)||"null");if(x&&x.p==="module"){U.parcours="module";U.modIdx=x.m}}catch(e){}}done=U.dn;applyP();setTimeout(()=>window.phMigrate&&window.phMigrate(),1200)}
async function adm(){const r=await api("/rest/v1/profiles?role=eq.student&select=*&order=created_at.desc");ACC.length=0;ACC.push(...r.map(map));render()}
async function signin(email,pw){keep(await api("/auth/v1/token?grant_type=password",{method:"POST",body:JSON.stringify({email:email.toLowerCase(),password:pw})}));await me()}
async function push(){try{if(!U)return;if(U.role=="admin")await api("/rest/v1/settings",{method:"POST",headers:{Prefer:"resolution=merge-duplicates"},body:JSON.stringify({id:1,data:SET})});else{await api("/rest/v1/profiles?id=eq."+U.id,{method:"PATCH",body:JSON.stringify({dn:U.dn,prog:U.P,photo:U.photo||""})});if(U.maintReq&&!U.maintOk)try{await api("/rest/v1/profiles?id=eq."+U.id,{method:"PATCH",body:JSON.stringify({maint_req:true})})}catch(e){}}}catch(e){}}
window.save=function(){try{if(U){U.dn=done;U.P=C.map(c=>c[4])}}catch(e){}clearTimeout(st);st=setTimeout(push,700)};
window.load=async function(){try{await me()}catch(e){}render()};
const PHD="@tel.brieville.app";
async function authEmail(id){if(id.includes("@")){try{const e=await api("/rest/v1/rpc/login_email",{method:"POST",body:JSON.stringify({ident:id})});if(e)return e}catch(x){}return id.toLowerCase()}
const d=normTel(id);try{const e=await api("/rest/v1/rpc/login_email",{method:"POST",body:JSON.stringify({ident:d})});if(e)return e}catch(x){}return d+PHD}
const busy=async fn=>{const b=document.querySelector(".ab");if(b){b.disabled=true;b.dataset.t=b.textContent;b.textContent="…"}try{await fn()}finally{const x=document.querySelector(".ab");if(x){x.disabled=false;if(x.dataset.t)x.textContent=x.dataset.t}}};
window.login=function(){const id=$("#f_id").value.trim(),pw=$("#f_pw").value;if(!id||!pw)return er(F(L)?"Fenoy ny saha.":"Remplissez les champs.");return busy(async()=>{try{await signin(await authEmail(id),pw);render()}catch(e){er(msg(e))}})};
async function setParcours(o){const p=o.parcours=="module"?"module":"full",mi=p=="module"?+o.mod:null;try{await api("/rest/v1/profiles?id=eq."+U.id,{method:"PATCH",body:JSON.stringify({parcours:p,mod_idx:mi})})}catch(e){try{localStorage.setItem("bta_pc_"+U.id,JSON.stringify({p:p,m:mi}))}catch(x){}}U.parcours=p;U.modIdx=mi}
window.reg=function(){const o=regData();if(!o)return;const d={...o};delete d.pw;const em=o.email||(o.tel+PHD);return busy(async()=>{try{await api("/auth/v1/signup",{method:"POST",body:JSON.stringify({email:em,password:o.pw,data:d})});await signin(em,o.pw);await setParcours(o);render()}catch(e){er(msg(e))}})};
window.resub=async function(){const r=$("#f_ref").value.trim();if(!r)return er("Référence invalide.");try{await api("/rest/v1/profiles?id=eq."+U.id,{method:"PATCH",body:JSON.stringify({ref:r,status:"pending",reason:null})});await me();render()}catch(e){er(msg(e))}};
window.askAdv=async function(){const r=$("#ar").value.trim();if(!r)return;try{await api("/rest/v1/profiles?id=eq."+U.id,{method:"PATCH",body:JSON.stringify({adv_ref:r})});await me();render()}catch(e){}};
window.setS=async function(id,s){const m=$("#rs_"+id),reason=(m&&m.value)||"Non conforme";try{await api("/rest/v1/profiles?id=eq."+id,{method:"PATCH",body:JSON.stringify(s=="rejected"?{status:s,reason}:{status:s})});await adm()}catch(e){}};
window.appAdv=async function(id){try{await api("/rest/v1/profiles?id=eq."+id,{method:"PATCH",body:JSON.stringify({adv:true})});await adm()}catch(e){}};
window.appMaint=async function(id){try{await api("/rest/v1/profiles?id=eq."+id,{method:"PATCH",body:JSON.stringify({maint_ok:true,maint_req:false})});await adm()}catch(e){alert(e.message)}};
window.logout=function(){try{window.FRM&&FRM.unsub&&FRM.unsub()}catch(e){}localStorage.removeItem("bta_sess");TOK=null;U=null;tab="home";view=null;qz=null;ACC.length=0;WEL="choice";render()};
const g0=window.go;window.go=function(k){g0(k);if(k=="adm"&&U&&U.role=="admin")adm()};
window.BTA_BOOT=(async()=>{ACC.length=0;U=null;try{const s=JSON.parse(localStorage.getItem("bta_sess")||"null");if(s){keep(await api("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:JSON.stringify({refresh_token:s.refresh_token})}));await me()}}catch(e){U=null}
try{const r=await api("/rest/v1/settings?id=eq.1&select=data");if(r[0]&&r[0].data)Object.assign(SET,r[0].data)}catch(e){}render()})();
const img0=window.img;
window.BTA_UPLOAD=async function(file){if(!B.files||!TOK)throw new Error("files");const x=await fetch(B.files+"/upload",{method:"POST",headers:{Authorization:"Bearer "+TOK,"Content-Type":file.type},body:file});const j=await x.json();if(!x.ok)throw new Error(j.error||x.status);return j.url};
window.BTA_DELETE=async function(u){try{if(!B.files||!TOK||!u)return;const x=new URL(u),b=new URL(B.files);if(x.origin!==b.origin||!x.pathname.startsWith("/f/"))return;await fetch(B.files+x.pathname,{method:"DELETE",headers:{Authorization:"Bearer "+TOK}})}catch(e){}};
window.img=function(file,cb,w=700){if(!file)return;if(!B.files||!TOK)return img0(file,cb,w);
const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const k=Math.min(1,w/i.width),c=document.createElement("canvas");c.width=i.width*k;c.height=i.height*k;c.getContext("2d").drawImage(i,0,0,c.width,c.height);
c.toBlob(async b=>{try{cb(await window.BTA_UPLOAD(b))}catch(e){img0(file,cb,w)}},"image/jpeg",.8)};i.src=r.result};r.readAsDataURL(file)};

window.BTA_UPLOAD_CERT=async function(input,fileName="certificat.jpg"){
  let blob=input;
  if(typeof input==="string"&&input.startsWith("data:")){const res=await fetch(input);blob=await res.blob()}
  if(!blob||!(blob instanceof Blob))throw new Error("Fichier certificat invalide");
  const file=new File([blob],fileName,{type:blob.type||"image/jpeg"});
  return await window.BTA_UPLOAD(file);
};
window.BTA_REQUEST_CERT=async function(courseIdx=0,courseTitle="Bureautique (Word · Excel · PowerPoint)"){
  if(!window.U||!window.U.id)throw new Error("Session introuvable");
  const rows=await api(`/rest/v1/cert_requests?uid=eq.${window.U.id}&course_idx=eq.${courseIdx}&order=requested_at.desc&limit=1`);
  if(rows&&rows[0]&&(rows[0].status==="pending"||rows[0].status==="ready"))return rows[0];
  const created=await api("/rest/v1/cert_requests",{
    method:"POST",
    headers:{Prefer:"return=representation"},
    body:JSON.stringify({
      uid:window.U.id,
      course_idx:courseIdx,
      course_title:courseTitle,
      status:"pending",
      cert_ref:`BTA-${String(courseIdx+1).padStart(4,"0")}-${new Date().getFullYear()}`
    })
  });
  return Array.isArray(created)?created[0]:created;
};
window.BTA_LIST_CERTS=async function(){
  if(!window.U||!window.U.id)return [];
  const q=window.U.role==="admin"
    ?"/rest/v1/cert_requests?select=*&order=requested_at.desc"
    :`/rest/v1/cert_requests?uid=eq.${window.U.id}&select=*&order=requested_at.desc`;
  return (await api(q))||[];
};
window.BTA_APPROVE_CERT=async function(reqId,certFileOrUrl,adminNote="",certRef=""){
  if(!window.U||window.U.role!=="admin")throw new Error("Admin requis");
  const certUrl=typeof certFileOrUrl==="string"&&/^https?:\/\//i.test(certFileOrUrl)
    ?certFileOrUrl
    :await window.BTA_UPLOAD_CERT(certFileOrUrl,`cert_${reqId}.jpg`);
  const upd=await api(`/rest/v1/cert_requests?id=eq.${reqId}`,{
    method:"PATCH",
    headers:{Prefer:"return=representation"},
    body:JSON.stringify({
      status:"ready",
      ...(certRef?{cert_ref:certRef}:{}),
      cert_url:certUrl,
      ready_at:new Date().toISOString(),
      admin_note:adminNote
    })
  });
  return Array.isArray(upd)?upd[0]:upd;
};
})();
