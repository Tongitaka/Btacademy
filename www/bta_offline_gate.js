/* Hors ligne : UN SEUL module ouvert (Bureautique entière, puis un cours à la fois). Restreint seulement, rien n'est ouvert en plus. */
(function(){
const EXAM_ID=i=>i===null?"exam-bureautique":"exam-cours-"+i;
const me=()=>{try{return typeof U!=="undefined"?U:null}catch(e){return null}};
const g=(f,d)=>{try{return f()}catch(e){return d}};
const rd=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const BUR=()=>g(()=>BUREAU,[0,1,2]);
let busy=false,last=0;
function groups(u){
  if(g(()=>isModOnly(u),false))return[{ids:[+u.modIdx],ex:EXAM_ID(+u.modIdx)}];
  const l=[{ids:BUR(),ex:EXAM_ID(null)}];
  g(()=>AFTER_BUREAU,[3,4,5,6,7]).forEach(i=>l.push({ids:[i],ex:EXAM_ID(i)}));
  if(u.maintOk===1){const m=g(()=>MAINT,8);l.push({ids:[m],ex:EXAM_ID(m)})}
  return l;
}
/* calculé EN LIGNE uniquement, à partir de la progression confirmée par le serveur ; figé hors ligne */
async function refresh(){
  const u=me();if(busy||!u||!u.id||u.role==="admin"||navigator.onLine===false||Date.now()-last<60000)return;
  const q=rd("bta_sync_"+u.id),P=q&&q.official&&q.official.P;if(!P||q.pend)return;
  busy=true;
  try{
    const ok=await window.BTA_API("/rest/v1/bta_attempts?select=module_id&kind=eq.examen&passed=is.true&student_id=eq."+u.id);
    const cat=await window.BTA_MODULES.catalog();
    const passed=new Set(ok.map(a=>a.module_id)),exists=new Set(cat.map(m=>m.module_id));
    const l=groups(u),cur=l.find(x=>!x.ids.every(i=>C[i]&&(P[i]||0)>=C[i][3])||(exists.has(x.ex)&&!passed.has(x.ex)))||l[l.length-1];
    wr("bta_gate_"+u.id,cur.ids);last=Date.now();
  }catch(e){}
  busy=false;
}
function allowed(u){
  const l=groups(u),s=rd("bta_gate_"+u.id);
  const hit=s&&l.find(x=>x.ids.join()===s.join());
  return(hit||l[0]).ids;
}
const locked=(i,u)=>navigator.onLine===false&&!!u&&u.role!=="admin"&&allowed(u).indexOf(i)<0;
const a=window.canAccessCourse,r=window.courseLockReason;
window.canAccessCourse=function(i,u){return a.apply(this,arguments)&&!locked(i,u)};
window.courseLockReason=function(i,u){
  if(locked(i,u))return g(()=>F(L),false)?"Tsy misy Internet : module iray ihany no misokatra. Mila Internet ny hafa.":"Hors ligne : un seul module est ouvert. Internet requis pour les autres.";
  return r.apply(this,arguments);
};
const again=()=>{g(()=>render())};
window.addEventListener("offline",again);
window.addEventListener("online",()=>{last=0;refresh();again()});
setInterval(refresh,15000);setTimeout(refresh,5000);
})();
