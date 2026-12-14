/* Etape 2 : contenu des cours géré par l'admin (leçons, quiz, simulations), en direct ou par fichier JSON.
   - Stockage : SET.cl (leçons + quiz) et SET.sims (simulations, mécanisme déjà existant) -> table settings (Supabase) / localStorage.
   - Les contenus ajoutés sont AJOUTÉS à la fin des cours existants ; rien d'existant n'est modifié ni supprimé.
   - Aucune nouvelle table SQL. */
(function(){
const T=(a,b)=>F(L)?a:b;
const ea=t=>esc(t).replace(/"/g,"&quot;");
const br=t=>esc(t).replace(/\n/g,"<br>");
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const S={m:0,t:"lesson",e:{i:-1,lang:"fr",t:"",c:"",p:""},l:{w:"",t:"",c:"",p:"",s:""},q:{q:"",o:["","","",""],a:0},s:{t:"",k:"html",ic:"🧪",d:"",c:""}};
const TA='style="width:100%;border:0;border-radius:20px;padding:14px;background:var(--card);color:var(--tx);font:13px ui-monospace,Consolas,monospace;margin-bottom:10px"';
let sig=null,q0=null;const bk={};

/* Injecte les contenus admin dans RICH (leçons) et QB (quiz) : appelé à chaque render, idempotent. */
function apply(){
 const cl=SET.cl||[];
 if(!q0){q0={};Object.keys(QB).forEach(k=>q0[k]=QB[k])}
 Object.keys(RICH).forEach(k=>{const A=RICH[k];if(!Array.isArray(A))return;for(let j=A.length-1;j>=0;j--)if(A[j]&&A[j]._x)A.splice(j,1)});
 /* modifications de leçons existantes (SET.ov["module:index"]={fr:{t,c,p},mg:{t,c,p}}) : on remet d'abord l'original, puis on réapplique */
 Object.keys(bk).forEach(k=>{const a=k.split(":"),b=bk[k];if(RICH[a[0]])RICH[a[0]][a[1]]=b.r;if(window.MGL&&MGL[a[0]]){if(b.g===undefined)delete MGL[a[0]][a[1]];else MGL[a[0]][a[1]]=b.g}delete bk[k]});
 const ov=SET.ov||{};
 Object.keys(ov).forEach(k=>{const a=k.split(":"),m=+a[0],i=+a[1],A=RICH[m],e=ov[k];if(!A||!A[i]||!e)return;
  bk[k]={r:A[i],g:window.MGL&&MGL[m]?MGL[m][i]:undefined};
  if(e.fr)A[i]=Object.assign({},A[i],e.fr);
  if(e.mg&&window.MGL){MGL[m]=MGL[m]||[];MGL[m][i]=Object.assign({},bk[k].g||{},e.mg)}});
 if(window.BTA_ASTUCES&&window.MGQ&&!MGQ.__astuces){Object.keys(BTA_ASTUCES.mgq).forEach(k=>{if(!(k in MGQ))MGQ[k]=BTA_ASTUCES.mgq[k]});try{Object.defineProperty(MGQ,"__astuces",{value:1,enumerable:false})}catch(e){}}
 if(U&&U.skipAst===undefined){try{U.skipAst=localStorage.getItem("bta_sk_"+U.id)?1:0}catch(e){U.skipAst=0}}
 cl.filter(x=>x.k=="l"&&RICH[x.m]).forEach(x=>{const A=RICH[x.m],w=+x.w||(A.length?A[A.length-1].w:1);A.push({w:w,t:x.t,c:x.c,p:x.p||"",simk:x.s||"",_x:1})});
 Object.keys(RICH).forEach(k=>{if(C[k]&&Array.isArray(RICH[k]))C[k][3]=RICH[k].length});
 C.forEach((_,i)=>{const cq=cl.filter(x=>x.k=="q"&&x.m==i).map(x=>[x.q,x.o.slice(),x.a]);
  if(cq.length)QB[i]=(q0[i]||Q).concat(cq);else if(q0[i])QB[i]=q0[i];else delete QB[i]});
 const s=JSON.stringify(cl);if(s!==sig){sig=s;Object.keys(QSC).forEach(k=>delete QSC[k])}
}

function room(){try{return JSON.stringify(SET).length<900000}catch(e){return false}}
function addSim(o){SET.sims=SET.sims||[];SET.sims.push({t:o.t,ic:o.ic||"🧪",k:o.k=="term"?"term":"html",d:o.d||"",c:o.c});return SET.sims.length-1}

/* ---------- ajout direct ---------- */
function build(kinds){
 const err=[],out={l:null,q:null,s:null};
 if(kinds.indexOf("l")>=0){const x=S.l;if(x.t.trim()||x.c.trim()){if(!x.t.trim()||!x.c.trim())err.push(T("Lesona: fenoy ny lohateny sy ny votoatiny.","Leçon : titre et contenu requis."));else out.l=x}}
 if(kinds.indexOf("q")>=0){const x=S.q;if(x.q.trim()||x.o.some(o=>o.trim())){const o=x.o.map(a=>a.trim()),ch=o[x.a];if(!x.q.trim()||o.filter(Boolean).length<2||!ch)err.push(T("Quiz: fanontaniana, safidy 2 farafahakeliny ary valiny marina (tsy foana).","Quiz : question, 2 choix minimum et bonne réponse non vide."));else out.q={q:x.q.trim(),o:o.filter(Boolean),a:o.filter(Boolean).indexOf(ch)}}}
 if(kinds.indexOf("s")>=0){const x=S.s;if(x.t.trim()||x.c.trim()){if(!x.t.trim()||!x.c.trim())err.push(T("Simulation: fenoy ny lohateny sy ny votoatiny.","Simulation : titre et contenu requis."));else out.s=x}}
 if(!err.length&&!out.l&&!out.q&&!out.s)err.push(T("Tsy misy voasoratra.","Rien à ajouter."));
 return{err,out};
}
function addDirect(){
 const kinds=S.t=="all"?["l","q","s"]:[S.t=="lesson"?"l":S.t=="quiz"?"q":"s"];
 const r=build(kinds);if(r.err.length)return alert(r.err.join("\n"));
 if(!room())return alert(T("Be loatra ny angona.","Volume de données trop grand."));
 SET.cl=SET.cl||[];let si=null;
 if(r.out.s){si=addSim(r.out.s);S.s={t:"",k:"html",ic:"🧪",d:"",c:""}}
 if(r.out.l){const x=r.out.l;SET.cl.push({id:uid(),k:"l",m:S.m,w:+x.w||"",t:esc(x.t.trim()),c:br(x.c),p:br(x.p),s:x.s.trim()||(si!=null&&S.t=="all"?"x"+si:"")});S.l={w:"",t:"",c:"",p:"",s:""}}
 if(r.out.q){SET.cl.push({id:uid(),k:"q",m:S.m,q:esc(r.out.q.q),o:r.out.q.o.map(esc),a:r.out.q.a});S.q={q:"",o:["","","",""],a:0}}
 save();render();
}
function del(id){SET.cl=(SET.cl||[]).filter(x=>x.id!=id);save();render()}

/* ---------- modifier un cours existant ---------- */
const nb=m=>(RICH[m]||[]).filter(l=>!l._x).length;               /* leçons d'origine du module */
const hasMG=(m,i)=>!!(window.MGL&&MGL[m]&&MGL[m][i]);
const plain=t=>String(t||"").replace(/<[^>]*>/g,"");
function eLoad(){
 const e=S.e,A=RICH[S.m]||[],l=A[e.i];if(!l){e.t=e.c=e.p="";return}
 const mg=e.lang=="mg"&&e.i<nb(S.m)&&hasMG(S.m,e.i),x=mg?Object.assign({},l,MGL[S.m][e.i]):l;
 e.t=x.t||"";e.c=x.c||"";e.p=x.p||"";
}
function eSel(i,lang){const e=S.e;e.i=+i;if(lang)e.lang=lang;if(e.i>=nb(S.m)||!hasMG(S.m,e.i))e.lang="fr";eLoad();render()}
function eSave(){
 const e=S.e,m=S.m,i=e.i,A=RICH[m]||[];if(!A[i])return alert(T("Fidio aloha ny lesona.","Choisissez d'abord une leçon."));
 if(!e.t.trim()||!e.c.trim())return alert(T("Lohateny sy votoatiny ilaina.","Titre et contenu requis."));
 const t=e.t.trim().replace(/</g,"&lt;").replace(/>/g,"&gt;");
 if(i>=nb(m)){const it=(SET.cl||[]).filter(x=>x.k=="l"&&x.m==m)[i-nb(m)];if(!it)return;it.t=t;it.c=e.c;it.p=e.p}
 else{SET.ov=SET.ov||{};const k=m+":"+i,o=SET.ov[k]=SET.ov[k]||{};o[e.lang=="mg"&&hasMG(m,i)?"mg":"fr"]={t:t,c:e.c,p:e.p}}
 if(!room())return alert(T("Be loatra ny angona.","Volume de données trop grand."));
 save();render();alert(T("Voatahiry ny fanovana.","Modification enregistrée."));
}
function eReset(){
 const e=S.e,k=S.m+":"+e.i;if(!SET.ov||!SET.ov[k])return;
 if(!confirm(T("Averina ny lesona tany am-boalohany?","Restaurer la leçon d'origine ?")))return;
 delete SET.ov[k];save();render();eLoad();render();
}
/* ---------- import JSON ---------- */
const modOk=n=>Number.isInteger(n)&&n>=0&&n<C.length;
function parse(j){
 const err=[],res={l:[],q:[],s:[],mods:{},replace:!!(j&&j.replace)};
 if(!j||typeof j!="object"||Array.isArray(j))return{err:[T("Tsy objet JSON ny rakitra.","Le fichier doit être un objet JSON.")]};
 const dm=j.module!=null?+j.module:S.m;
 const str=v=>typeof v=="string"&&v.trim()!="";
 (j.sims||[]).forEach((x,i)=>{if(!x||!str(x.t)||!str(x.c))err.push("sims["+i+"] : t, c requis");else res.s.push({t:x.t.trim(),ic:x.ic,k:x.k,d:x.d,c:x.c})});
 (j.lessons||[]).forEach((x,i)=>{const m=x&&x.mod!=null?+x.mod:dm;
  if(!x||!str(x.t)||!str(x.c))return err.push("lessons["+i+"] : t, c requis");
  if(!modOk(m))return err.push("lessons["+i+"] : module invalide");
  if(x.sim!=null&&!(Number.isInteger(x.sim)&&x.sim>=0&&x.sim<res.s.length))return err.push("lessons["+i+"] : sim invalide");
  res.mods[m]=1;res.l.push({m:m,w:+x.w||"",t:esc(x.t.trim()),c:String(x.c),p:typeof x.p=="string"?x.p:"",s:typeof x.simk=="string"?x.simk.trim():"",sim:x.sim})});
 (j.quiz||[]).forEach((x,i)=>{const m=x&&x.mod!=null?+x.mod:dm,a=x&&x.a!=null?+x.a:0;
  if(!x||!str(x.q)||!Array.isArray(x.o)||x.o.length<2||x.o.length>6||!x.o.every(str))return err.push("quiz["+i+"] : q et o (2 à 6 textes) requis");
  if(!modOk(m))return err.push("quiz["+i+"] : module invalide");
  if(!Number.isInteger(a)||a<0||a>=x.o.length)return err.push("quiz["+i+"] : a invalide");
  res.mods[m]=1;res.q.push({m:m,q:esc(x.q.trim()),o:x.o.map(o=>esc(o.trim())),a:a})});
 if(!res.l.length&&!res.q.length&&!res.s.length&&!err.length)err.push(T("Tsy misy lesona/quiz/simulation ao amin'ny rakitra.","Aucune leçon, quiz ou simulation dans le fichier."));
 return{err,res};
}
function imp(el){
 const f=el.files[0];el.value="";if(!f)return;
 if(f.size>1500000)return alert(T("Be loatra ny rakitra (max 1,5 Mo).","Fichier trop gros (max 1,5 Mo)."));
 const r=new FileReader();
 r.onload=()=>{let j;try{j=JSON.parse(r.result)}catch(e){return alert(T("JSON diso : ","JSON invalide : ")+e.message)}
  const p=parse(j);if(p.err.length)return alert(T("Nofoanana ny import :\n","Import annulé :\n")+p.err.slice(0,8).join("\n"));
  const R=p.res;
  const bak=JSON.stringify([SET.cl,SET.sims]);
  if(R.replace)SET.cl=(SET.cl||[]).filter(x=>!R.mods[x.m]);
  SET.cl=SET.cl||[];const base=(SET.sims||[]).length;
  R.s.forEach(addSim);
  R.l.forEach(x=>SET.cl.push({id:uid(),k:"l",m:x.m,w:x.w,t:x.t,c:x.c,p:x.p,s:x.s||(x.sim!=null?"x"+(base+x.sim):"")}));
  R.q.forEach(x=>SET.cl.push({id:uid(),k:"q",m:x.m,q:x.q,o:x.o,a:x.a}));
  if(!room()){const b=JSON.parse(bak);SET.cl=b[0];SET.sims=b[1];alert(T("Be loatra ny angona, tsy voatahiry.","Volume trop grand : import refusé."));return}
  save();render();
  alert(T("Vita : ","Terminé : ")+R.l.length+" "+T("lesona","leçon(s)")+", "+R.q.length+" quiz, "+R.s.length+" simulation(s).");
 };
 r.readAsText(f);
}
function tpl(){
 const o={module:3,replace:false,
  lessons:[{w:1,t:"Titre de la leçon",c:"<b>Objectif :</b> ...<br>• point 1<br>• point 2",p:"Exercice pratique à faire",sim:0}],
  quiz:[{q:"Question ?",o:["Bonne réponse","Mauvaise 1","Mauvaise 2"],a:0}],
  sims:[{t:"Ma simulation",ic:"🧪",k:"term",d:"Tapez : ping",c:"ping => Réponse : 14 ms"}]};
 const t=JSON.stringify(o,null,2);
 try{const a=document.createElement("a");a.href="data:application/json;charset=utf-8,"+encodeURIComponent(t);a.download="bta_modele_contenu.json";a.click()}catch(e){}
 try{navigator.clipboard.writeText(t)}catch(e){}
}
function simFile(el){const f=el.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{S.s.c=r.result;if(!S.s.t)S.s.t=f.name.replace(/\.\w+$/,"");render()};r.readAsText(f)}

/* ---------- interface admin ---------- */
function html(){
 if(!U||U.role!="admin")return "";
 const cl=SET.cl||[],mine=cl.filter(x=>x.m==S.m),k=S.t,inp=(v,ph,fn,ty)=>`<input type="${ty||"text"}" placeholder="${ph}" aria-label="${ph}" value="${ea(v)}" oninput="${fn}">`;
 const showL=k=="lesson"||k=="all",showQ=k=="quiz"||k=="all",showS=k=="sim"||k=="all";
 let h=`<h2>${T("Votoatin'ny cours","Contenu des cours")}</h2><small style="color:var(--mut)">${T("Ampidirina amin'ny farany ny cours misy. Tsy misy fafana.","Ajouté à la fin des cours existants. Rien n'est supprimé.")}</small>`
 +`<select aria-label="module" onchange="BTACT.s.m=+this.value;BTACT.s.e.i=-1;render()">${C.map((c,i)=>`<option value="${i}" ${S.m==i?"selected":""}>${c[1]} ${esc(c[0])}</option>`).join("")}</select>`
 +`<select aria-label="type" onchange="BTACT.s.t=this.value;render()">${[["lesson",T("Lesona","Leçon")],["quiz","Quiz"],["sim","Simulation"],["all",T("Rehetra mitambatra","Tout ensemble")]].map(x=>`<option value="${x[0]}" ${k==x[0]?"selected":""}>${x[1]}</option>`).join("")}</select>`;
 if(showL)h+=`<b style="display:block;margin:8px 0">📖 ${T("Lesona","Leçon")}</b>${inp(S.l.t,T("Lohateny","Titre"),"BTACT.s.l.t=this.value")}${inp(S.l.w,T("Herinandro (isa)","Semaine (numéro)"),"BTACT.s.l.w=this.value","number")}<textarea rows="6" aria-label="contenu de la leçon" placeholder="${T("Votoatin'ny lesona","Contenu de la leçon")}" oninput="BTACT.s.l.c=this.value" ${TA}>${esc(S.l.c)}</textarea><textarea rows="3" aria-label="exercice" placeholder="${T("Fanazaran-tena","Exercice pratique")}" oninput="BTACT.s.l.p=this.value" ${TA}>${esc(S.l.p)}</textarea>${k=="lesson"?inp(S.l.s,T("Simulation (tsy voatery : x0, x1… na kisary efa misy)","Simulation liée (facultatif : x0, x1… ou clé existante)"),"BTACT.s.l.s=this.value"):""}`;
 if(showQ)h+=`<b style="display:block;margin:8px 0">❓ Quiz</b>${inp(S.q.q,T("Fanontaniana","Question"),"BTACT.s.q.q=this.value")}${S.q.o.map((o,i)=>inp(o,T("Safidy ","Choix ")+(i+1),"BTACT.s.q.o["+i+"]=this.value")).join("")}<select aria-label="bonne réponse" onchange="BTACT.s.q.a=+this.value">${S.q.o.map((_,i)=>`<option value="${i}" ${S.q.a==i?"selected":""}>${T("Valiny marina : safidy ","Bonne réponse : choix ")}${i+1}</option>`).join("")}</select>`;
 if(showS)h+=`<b style="display:block;margin:8px 0">🧪 Simulation</b>${inp(S.s.t,T("Lohateny","Titre"),"BTACT.s.s.t=this.value")}<select aria-label="type sim" onchange="BTACT.s.s.k=this.value;render()"><option value="html" ${S.s.k=="html"?"selected":""}>HTML / JS</option><option value="term" ${S.s.k=="term"?"selected":""}>Terminal (commande => réponse)</option></select>${inp(S.s.d,T("Toromarika","Consigne"),"BTACT.s.s.d=this.value")}<textarea rows="5" aria-label="contenu simulation" placeholder="${S.s.k=="html"?T("Apetraho ny code HTML feno","Collez le code HTML complet"):"ipconfig => IPv4 : 192.168.1.2"}" oninput="BTACT.s.s.c=this.value" ${TA}>${esc(S.s.c)}</textarea>${S.s.k=="html"?`<input type="file" accept=".html,.htm,text/html" aria-label="fichier html" onchange="BTACT.simFile(this)" style="font-size:12px;max-width:100%;margin-bottom:10px">`:""}`;
 h+=`<div class="pill" onclick="BTACT.addDirect()"><span>${T("Ampidirina","Ajouter")}${k=="all"?" ("+T("rehetra","tout")+")":""}</span><span>＋</span></div>`;
 {const e=S.e,A=RICH[S.m]||[],n0=nb(S.m),ed=e.i>=0&&A[e.i],hm=ed&&e.i<n0&&hasMG(S.m,e.i),k=S.m+":"+e.i,mod=!!(SET.ov&&SET.ov[k]);
  h+=`<b style="display:block;margin:14px 0 6px">✎ ${T("Hanova cours efa misy","Modifier un cours existant")}</b><select aria-label="leçon à modifier" onchange="BTACT.eSel(this.value)"><option value="-1">${T("— Fidio ny lesona —","— Choisir une leçon —")}</option>${A.map((l,i)=>`<option value="${i}" ${e.i==i?"selected":""}>${i+1}. ${esc(plain(l.t).replace(/^\d+\.\s*/,"").slice(0,60))}${SET.ov&&SET.ov[S.m+":"+i]?" ✎":""}${i>=n0?" (+)":""}</option>`).join("")}</select>`;
  if(ed){
   if(hm)h+=`<select aria-label="langue" onchange="BTACT.eSel(BTACT.s.e.i,this.value)"><option value="fr" ${e.lang=="fr"?"selected":""}>FR</option><option value="mg" ${e.lang=="mg"?"selected":""}>MG</option></select>`;
   h+=inp(e.t,T("Lohateny","Titre"),"BTACT.s.e.t=this.value")+`<textarea rows="9" aria-label="contenu à modifier" placeholder="HTML" oninput="BTACT.s.e.c=this.value" ${TA}>${esc(e.c)}</textarea><textarea rows="3" aria-label="exercice à modifier" oninput="BTACT.s.e.p=this.value" ${TA}>${esc(e.p)}</textarea><div class="pill" onclick="BTACT.eSave()"><span>${T("Tehirizo ny fanovana","Enregistrer la modification")}</span><span>✓</span></div>`+(mod?`<span class="chip" onclick="BTACT.eReset()">↺ ${T("Averina ny tany am-boalohany","Restaurer l'original")}</span>`:"");
  }}
 h+=`<b style="display:block;margin:14px 0 6px">${T("Fampidirana rakitra JSON","Import par fichier JSON")}</b><input type="file" accept=".json,application/json" aria-label="fichier json" onchange="BTACT.imp(this)" style="font-size:12px;max-width:100%;margin-bottom:8px"><span class="chip" onclick="BTACT.tpl()">${T("Modely JSON ⇩","Modèle JSON ⇩")}</span>`;
 h+=`<b style="display:block;margin:14px 0 6px">${T("Nampiana ao amin'ity module ity","Ajoutés à ce module")} (${mine.length})</b>`
 +(mine.map(x=>`<div class="row"><div class="ic" style="background:var(--${x.k=="l"?"b":"y"})">${x.k=="l"?"📖":"❓"}</div><div style="flex:1"><b style="font-size:14px">${x.k=="l"?x.t:x.q}</b><small>${x.k=="l"?T("Herinandro ","Semaine ")+(x.w||"—")+(x.s?" · "+esc(x.s):""):x.o.length+" "+T("safidy","choix")}</small></div><span class="chip" onclick="BTACT.del('${x.id}')">✗</span></div>`).join("")||`<small style="color:var(--mut)">—</small>`);
 const sl=SET.sims||[];if(sl.length)h+=`<small style="display:block;margin-top:8px;color:var(--mut)">${T("Simulation misy : ","Simulations existantes : ")}${sl.map((x,i)=>"x"+i+" = "+esc(x.t)).join(" · ")}</small>`;
 return h;
}
window.BTACT={s:S,apply,html,addDirect,del,imp,tpl,simFile,eSel,eSave,eReset};
try{apply()}catch(e){}
})();
