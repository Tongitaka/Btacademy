/* BTA : téléchargement des modules (Phase 3.3). Ajout seul : n'altère rien d'existant. */
(function(){
const W=window.BTA_MODULES_URL||"https://bta-modules.tongitakavolasoambola.workers.dev",CH=512*1024;
const mem=new Map();let dbp=null;
const db=()=>dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open("bta_modules",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}));
async function tx(mode,fn){if(typeof indexedDB==="undefined")return fn(null);const d=await db();return new Promise((ok,ko)=>{const t=d.transaction("kv",mode),r=fn(t.objectStore("kv"));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>ko(t.error)})}
const get=k=>tx("readonly",s=>s?s.get(k):mem.get(k));
const put=(k,v)=>tx("readwrite",s=>{s?s.put(v,k):mem.set(k,v)});
const del=k=>tx("readwrite",s=>{s?s.delete(k):mem.delete(k)});
const token=()=>window.BTA_TOKEN&&window.BTA_TOKEN();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
const err=c=>Object.assign(new Error(c),{code:c});

async function catalog(){
  try{const c=await window.BTA_API("/rest/v1/rpc/bta_catalog",{method:"POST",body:"{}"});if(Array.isArray(c)){await put("catalog",c);return c}}catch(e){}
  return (await get("catalog"))||[];
}
async function status(m){
  const i=await get("i/"+m.module_id);
  return !i?"absent":i.version<m.version?"mise_a_jour":"installe";
}
async function room(n){
  if(!(navigator.storage&&navigator.storage.estimate))return;
  const e=await navigator.storage.estimate();
  if(e.quota&&e.quota-(e.usage||0)<n*2.2)throw err("espace_insuffisant");
}
async function fetchFile(m,f,onBytes){
  const id=m.module_id+"/"+m.version+"/"+f.path;
  if(await get("f/"+id)){onBytes(f.size);return}
  const parts=[];let off=0,n=0,p;
  while((p=await get("c/"+id+"/"+n))){parts.push(p);off+=p.size;n++}
  onBytes(off);
  while(off<f.size){
    const r=await fetch(W+"/m/"+id,{headers:{Authorization:"Bearer "+token(),Range:"bytes="+off+"-"+(Math.min(off+CH,f.size)-1)}});
    if(r.status!==206&&!(r.status===200&&off===0))throw err("http_"+r.status);
    const b=await r.blob();if(!b.size)throw err("reponse_vide");
    await put("c/"+id+"/"+n,b);parts.push(b);off+=b.size;n++;onBytes(b.size);
  }
  const blob=new Blob(parts);
  const ok=blob.size===f.size&&hex(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer()))===String(f.sha256).toLowerCase();
  if(ok)await put("f/"+id,blob);
  for(let i=0;i<n;i++)await del("c/"+id+"/"+i);
  if(!ok)throw err("fichier_corrompu");
}
const running={};
async function install(m,onProgress){
  if(!token())throw err("non_connecte");
  await room(m.total_size);
  let done=0;const add=n=>{done+=n;onProgress&&onProgress(done,m.total_size)};
  for(const f of m.files)await fetchFile(m,f,add);
  const old=await get("i/"+m.module_id);
  await put("i/"+m.module_id,{version:m.version,files:m.files,at:Date.now()});
  if(old&&old.version!==m.version)for(const f of old.files)await del("f/"+m.module_id+"/"+old.version+"/"+f.path);
}
window.BTA_MODULES={
  catalog,status,active:()=>Object.keys(running),
  download:(m,cb)=>running[m.module_id]||(running[m.module_id]=install(m,cb).finally(()=>delete running[m.module_id])),
  installed:id=>get("i/"+id),
  getFile:async(id,path)=>{const i=await get("i/"+id);return i?get("f/"+id+"/"+i.version+"/"+path):null},
  remove:async id=>{const i=await get("i/"+id);if(!i)return;for(const f of i.files)await del("f/"+id+"/"+i.version+"/"+f.path);await del("i/"+id)}
};
})();
