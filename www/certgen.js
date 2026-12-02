/* BTA — génération du certificat (canvas) à partir du modèle cert_tpl.jpg */
(function(){
const W=1451,H=1084;let FL=null;
function fonts(){if(FL)return FL;FL=Promise.all([["BTA Script","fonts/great-vibes-latin-400-normal.woff2","400"],["BTA Sans","fonts/montserrat-latin-500-normal.woff2","500"],["BTA Sans","fonts/montserrat-latin-600-normal.woff2","600"]].map(f=>{try{const ff=new FontFace(f[0],"url("+f[1]+")",{weight:f[2]});return ff.load().then(x=>{document.fonts.add(x)}).catch(()=>{})}catch(e){return 0}}));return FL}
function tpl(){return new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error("cert_tpl.jpg introuvable"));i.src=window.BTA_CERT_TPL})}
function fit(c,txt,font,max,min){let s=font;for(;s>min;s-=2){c.font=font0(s);if(c.measureText(txt).width<=max)break}return s}
let FNT=(w,s,f)=>`${w} ${s}px "${f}",sans-serif`;let font0=null;
function wrap(c,txt,max){const ws=txt.split(/\s+/),L=[];let cur="";ws.forEach(w=>{const t=cur?cur+" "+w:w;if(c.measureText(t).width>max&&cur){L.push(cur);cur=w}else cur=t});if(cur)L.push(cur);return L}
async function render(f){await fonts();const im=await tpl();const cv=document.createElement("canvas");cv.width=W;cv.height=H;const c=cv.getContext("2d");c.drawImage(im,0,0,W,H);c.textAlign="center";c.textBaseline="alphabetic";c.fillStyle="#141b2d";
 // nom
 font0=s=>FNT("400",s,"BTA Script");let s=fit(c,f.name,104,900,40);c.font=font0(s);c.fillText(f.name,725,525);
 // module
 font0=s=>FNT("600",s,"BTA Sans");s=fit(c,f.mod,36,880,18);c.font=font0(s);c.fillText(f.mod,725,636);
 // détails
 c.fillStyle="#1a1a1a";let t="Détails des cours : "+f.det,sz=26,L;for(;sz>=15;sz-=1){font0=z=>FNT("500",z,"BTA Sans");c.font=font0(sz);L=wrap(c,t,650);if(L.length<=(sz>=20?2:3))break}
 const lh=sz*1.3,y0=684-(L.length>2?lh*.5:(L.length>1?lh*.15:-lh*.2));L.forEach((l,i)=>c.fillText(l,725,y0+i*lh));
 // date + ref
 c.textAlign="left";c.font=FNT("500",30,"BTA Sans");c.fillText(f.date,684,899);
 c.font=FNT("500",24,"BTA Sans");c.fillStyle="#1a1a1a";c.fillText("Réf : "+f.ref,1122,1003);
 return cv}
const pad=(n,k)=>String(n).padStart(k,"0");
const today=()=>{const d=new Date();return pad(d.getDate(),2)+"/"+pad(d.getMonth()+1,2)+"/"+d.getFullYear()};
function ref(id){return "BTA-"+pad(id,4)+"-"+new Date().getFullYear()}
function details(cr){try{const i=cr.course_idx||0;if(i===0){const n=[0,1,2].reduce((a,k)=>a+((typeof RICH!=="undefined"&&RICH[k])||[]).length,0);return `Word · Excel · PowerPoint — ${n} leçons, simulations et quiz final validés`}return `${C[i][0]} — ${(RICH[i]||[]).length} leçons, simulations et quiz final validés`}catch(e){return "Compétences validées lors du quiz final"}}
window.BTA_CERT={render,ref,today,details};
// ---------- Fenêtre admin ----------
let CG=null;
window.certOpen=function(reqId){const cr=(typeof CERT_CACHE!=="undefined"?CERT_CACHE:[]).find(x=>x.id==reqId);if(!cr)return;const st=(typeof ACC!=="undefined"?ACC:[]).find(a=>a.id===cr.uid);
 CG={id:cr.id,f:{name:(st?st.n:"").trim()||"Nom Prénom",mod:cr.course_title||"Bureautique",det:details(cr),date:today(),ref:ref(cr.id)}};
 const m=document.createElement("div");m.id="cgm";m.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.6);overflow:auto;padding:14px";
 const fld=(k,l)=>`<label style="font-size:12px;color:#555;display:block;margin-top:8px">${l}</label><input id="cg_${k}" value="${(CG.f[k]||"").replace(/"/g,"&quot;")}" style="width:100%;padding:9px;border:1px solid #ccc;border-radius:10px;font-size:14px;box-sizing:border-box" oninput="certPrev()">`;
 m.innerHTML=`<div style="max-width:720px;margin:0 auto;background:#fff;color:#111;border-radius:18px;padding:14px"><b style="font-size:16px">🎓 Certificat — ${st?st.n:""}</b>
 ${fld("name","Nom et prénom de l'apprenant")}${fld("mod","Module / Spécialisation")}${fld("det","Détails des cours")}${fld("date","Date")}${fld("ref","Référence")}
 <div style="margin:12px 0"><canvas id="cg_cv" style="width:100%;border:1px solid #ddd;border-radius:8px"></canvas></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="chip on" onclick="certSend()" id="cg_ok">✅ Valider et envoyer</button><button class="chip" onclick="certDl()">⇩ Télécharger</button><button class="chip" onclick="certClose()">✗ Fermer</button></div></div>`;
 document.body.appendChild(m);certPrev()};
window.certClose=function(){const m=document.getElementById("cgm");if(m)m.remove();CG=null};
let _t=null;window.certPrev=function(){clearTimeout(_t);_t=setTimeout(async()=>{if(!CG)return;["name","mod","det","date","ref"].forEach(k=>{const e=document.getElementById("cg_"+k);if(e)CG.f[k]=e.value.trim()});try{const cv=await render(CG.f),t=document.getElementById("cg_cv");if(!t)return;t.width=cv.width;t.height=cv.height;t.getContext("2d").drawImage(cv,0,0)}catch(e){alert(e.message)}},120)};
function blob(){return new Promise(ok=>document.getElementById("cg_cv").toBlob(ok,"image/jpeg",.92))}
window.certDl=async function(){const b=await blob(),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="Certificat_"+(CG.f.ref||"BTA")+".jpg";document.body.appendChild(a);a.click();a.remove()};
window.certSend=async function(){const bt=document.getElementById("cg_ok");try{if(!window.BTA_APPROVE_CERT){await certDl();return}bt.disabled=true;bt.textContent="…";const b=await blob();const file=new File([b],"cert_"+CG.id+".jpg",{type:"image/jpeg"});await window.BTA_APPROVE_CERT(CG.id,file,"Certificat généré par l'application",CG.f.ref);alert(F(L)?"Voaray sy nalefa ny certificat !":"Certificat généré et envoyé !");certClose();try{await refreshCertUI()}catch(e){}render()}catch(e){alert("Erreur : "+(e.message||e));if(bt){bt.disabled=false;bt.textContent="✅ Valider et envoyer"}}};
})();
