/* BRIEVILLE TECH ACADEMY — BTA AI (étape 2) : section Administration.
   Réglages, statistiques, sources documentaires, erreurs. Réservé au rôle admin (RLS côté Supabase). */
(function(){
const mg=()=>typeof L!=="undefined"&&L==="mg";
const T=(a,b)=>mg()?a:b;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const api=(p,o)=>window.BTA_API(p,o);
const A=window.BTAAIADM={open:false,tab:"ia",prov:null,plog:null,busy:"",conf:null,rows:null,know:null,msg:"",err:""};
const nm=uid=>{try{const a=ACC.find(x=>x.id===uid);return a?a.n:T("Admin","Admin")}catch(e){return uid.slice(0,6)}};
const day=n=>{const d=new Date(Date.now()+3*3600e3-n*864e5);return d.toISOString().slice(0,10)}; // jour d'Antananarivo (UTC+3)

const css=document.createElement("style");
css.textContent=`.aa{margin-bottom:14px}.aa .seg2{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.aa label{display:block;font-size:12px;font-weight:600;color:var(--mut);margin:8px 0 4px 4px}
.aa textarea{width:100%;min-height:90px;border:0;border-radius:18px;padding:12px 14px;background:var(--card);color:var(--tx);font:15px system-ui;resize:vertical}
.aa input[type=text],.aa select{margin-bottom:4px}
.aa .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.aa .bar{display:flex;align-items:flex-end;gap:3px;height:70px;margin:8px 0}.aa .bar i{flex:1;background:var(--gold);border-radius:4px 4px 0 0;min-height:2px}
.aa .ok{color:#059669;font-size:13px;margin-top:6px}.aa .er{color:#dc2626;font-size:13px;margin-top:6px}
.aa .kr{display:flex;align-items:center;gap:8px;background:var(--card);border-radius:16px;padding:10px 12px;margin-bottom:6px}.aa .kr div{flex:1;min-width:0}.aa .kr small{display:block;color:var(--mut)}
.aa .pv{background:var(--card);border-radius:18px;padding:12px;margin-bottom:8px}.aa .pv h4{margin:0 0 4px;font:700 15px system-ui;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.aa .bd{font:700 11px system-ui;border-radius:99px;padding:3px 8px;background:rgba(128,128,128,.2)}.aa .bd.ok{background:#05966922;color:#059669}.aa .bd.cool{background:#d9770622;color:#d97706}.aa .bd.er{background:#dc262622;color:#dc2626}
.aa .pv .row2{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.aa .pv small{display:block;color:var(--mut);font-size:12px;margin-top:2px}
.aa .hero{border-radius:18px;padding:14px;margin-bottom:10px;font:600 15px system-ui}.aa .hero.ok{background:#05966922}.aa .hero.er{background:#dc262622}
.aa .kr button{border:0;background:rgba(128,128,128,.18);color:var(--tx);border-radius:99px;padding:6px 10px;cursor:pointer;font:600 12px system-ui}`;
document.head.appendChild(css);

const AIURL=()=>(window.BTA_CLOUD&&BTA_CLOUD.ai)||"";
async function wk(body){const tok=window.BTA_TOKEN&&window.BTA_TOKEN();if(!tok||!AIURL())throw new Error(T("Worker IA tsy voasoratra ao config.js","URL du Worker IA absente de config.js"));
 const r=await fetch(AIURL()+"/admin",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tok},body:JSON.stringify(body)});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error||("HTTP "+r.status))+(j.detail?" ["+j.detail+"]":""));return j}
async function loadProv(){A.err="";try{A.prov=await wk({action:"status"})}catch(e){A.prov=null;A.err=T("Tsy azo ny Worker IA : ","Worker IA injoignable : ")+(e.message||"")+" — "+T("(nalefa ve ny worker v2 sy bta_ai_multi.sql?)","(Worker v2 déployé et bta_ai_multi.sql exécuté ?)")}
 try{A.plog=await api("/rest/v1/ai_provider_log?ok=eq.false&select=at,provider,error&order=id.desc&limit=12")||[]}catch(e){A.plog=[]}}
async function loadConf(){try{const r=await api("/rest/v1/ai_settings?id=eq.1&select=*");A.conf=(r&&r[0])||null;A.err=A.conf?"":T("Mbola tsy voaleha ny bta_ai.sql.","bta_ai.sql non exécuté.")}catch(e){A.err=T("Tsy afaka namaky ny ai_settings (bta_ai.sql sy bta_ai_admin.sql voaleha ve?).","Lecture de ai_settings impossible (bta_ai.sql et bta_ai_admin.sql exécutés ?).")}}
async function loadRows(){try{A.rows=await api("/rest/v1/ai_usage?day=gte."+day(13)+"&select=uid,day,requests,errors,last_error,last_at&order=day.desc&limit=3000")||[]}catch(e){A.rows=[];A.err=T("Tsy afaka namaky ny ai_usage.","Lecture de ai_usage impossible.")}}
async function loadKnow(){try{A.know=await api("/rest/v1/ai_knowledge?select=id,title,module,lang,validated,created_at&order=id.desc&limit=100")||[]}catch(e){A.know=[];A.err=T("Tsy afaka namaky ny ai_knowledge.","Lecture de ai_knowledge impossible.")}}
async function ensure(){
 A.err="";
 if(A.tab==="ia"&&!A.prov)await loadProv();
 if(A.tab==="set"&&!A.conf)await loadConf();
 if((A.tab==="sta"||A.tab==="err")&&!A.rows)await loadRows();
 if(A.tab==="src"&&!A.know)await loadKnow();
 refresh();
}
A.toggle=function(){A.open=!A.open;if(A.open)ensure();else refresh()};
A.go=function(t){A.tab=t;A.msg="";ensure()};

function pill(){return '<div class="pill" style="background:var(--card);margin-bottom:10px" onclick="BTAAIADM.toggle()"><span>'+(A.open?"▼ ":"▶ ")+T("BTA AI — fanamboarana sy antontan'isa","BTA AI — réglages et statistiques")+'</span><span>✨</span></div>'}
function tabs(){return '<div class="seg2">'+[["ia",T("IA miasa","IA")],["set",T("Fanamboarana","Réglages")],["sta",T("Antontan'isa","Statistiques")],["src",T("Loharano","Sources")],["err",T("Hadisoana","Erreurs")]].map(x=>'<span class="chip '+(A.tab===x[0]?"on":"")+'" onclick="BTAAIADM.go(\''+x[0]+'\')">'+x[1]+'</span>').join("")+'</div>'}
const st=()=>(A.err?'<div class="er">'+E(A.err)+'</div>':"")+(A.msg?'<div class="ok">'+E(A.msg)+'</div>':"");

function setHTML(){
 const c=A.conf;if(!c)return A.err?"":'<small style="color:var(--mut)">…</small>';
 const sel=(id,v,o)=>'<select id="'+id+'">'+o.map(x=>'<option value="'+x[0]+'"'+(String(v)===String(x[0])?" selected":"")+'>'+E(x[1])+'</option>').join("")+'</select>';
 return '<label>'+T("Serivisy IA","Service IA")+'</label>'+sel("aa_en",c.enabled,[[true,T("Mandeha","Activé")],[false,T("Voatsipika","Désactivé")]])
 +'<label>'+T("Fahafahana miditra","Accès selon le rôle")+'</label>'+sel("aa_ac",c.access||"all",[["all",T("Mpianatra nekena + admin","Élèves validés + admins")],["admin",T("Admin ihany","Admins seulement")]])
 +'<label>'+T("Fanovana IA ho azy raha lany","Bascule automatique vers une autre IA")+'</label>'+sel("aa_fb",c.fallback!==false,[[true,T("Mandeha (atolotra)","Activée (recommandé)")],[false,T("Voatsipika","Désactivée")]])+'<small style="color:var(--mut);font-size:11px">'+T("Ny IA, ny modely ary ny laharana dia ao amin'ny tab « IA miasa ».","Les fournisseurs, modèles et priorités se gèrent dans l'onglet « IA ».")+'</small>'
 +'<div class="g2"><div><label>'+T("RAG (lesona)","RAG (cours)")+'</label>'+sel("aa_rg",c.use_rag!==false,[[true,T("Mandeha","Activé")],[false,T("Voatsipika","Désactivé")]])+'</div><div><label>'+T("Isan'ny extrait (1-6)","Extraits utilisés (1-6)")+'</label><input type="text" inputmode="numeric" id="aa_rt" value="'+(c.rag_top||3)+'"></div></div>'
 +'<div class="g2"><div><label>'+T("Fetra/andro (mpianatra)","Limite/jour (élèves)")+'</label><input type="text" inputmode="numeric" id="aa_ls" value="'+c.daily_limit_student+'"></div><div><label>'+T("Fetra/andro (admin)","Limite/jour (admins)")+'</label><input type="text" inputmode="numeric" id="aa_la" value="'+c.daily_limit_admin+'"></div>'
 +'<div><label>'+T("Hafatra tsiambaratelo (0-30)","Historique envoyé (0-30)")+'</label><input type="text" inputmode="numeric" id="aa_mh" value="'+c.max_history+'"></div><div><label>'+T("Halavan\'ny valiny (100-2000)","Longueur réponse (100-2000)")+'</label><input type="text" inputmode="numeric" id="aa_mt" value="'+c.max_tokens+'"></div></div>'
 +'<label>'+T("Toromarika ho an'ny mpanabe (2000 litera)","Instructions pédagogiques (2000 car.)")+'</label><textarea id="aa_in" maxlength="2000">'+E(c.instructions||"")+'</textarea>'
 +'<div class="pill" onclick="BTAAIADM.save()"><span>'+T("Tehirizo","Enregistrer")+'</span><span>✓</span></div>'
 +'<p style="font-size:12px;color:var(--mut);margin-top:8px">'+T("Ny fanalahidy API dia ao amin'ny secrets Worker ihany, tsy eto.","Les clés API se configurent uniquement dans les secrets du Worker, jamais ici.")+'</p>';
}
A.save=async function(){
 const v=id=>document.getElementById(id).value,n=(id,a,b)=>{const x=parseInt(v(id),10);return Number.isInteger(x)&&x>=a&&x<=b?x:null};
 const o={enabled:v("aa_en")==="true",access:v("aa_ac"),fallback:v("aa_fb")==="true",use_rag:v("aa_rg")==="true",rag_top:n("aa_rt",1,6),daily_limit_student:n("aa_ls",0,10000),daily_limit_admin:n("aa_la",0,10000),max_history:n("aa_mh",0,30),max_tokens:n("aa_mt",100,2000),instructions:v("aa_in").slice(0,2000),updated_at:new Date().toISOString()};
 A.msg="";A.err="";
 if(Object.values(o).some(x=>x===null))A.err=T("Hamarino ny isa (fetra).","Vérifiez les valeurs numériques.");
 if(A.err)return refresh();
 try{await api("/rest/v1/ai_settings?id=eq.1",{method:"PATCH",body:JSON.stringify(o)});Object.assign(A.conf,o);A.msg=T("✓ Voatahiry","✓ Enregistré")}
 catch(e){A.err=T("Tsy voatahiry : ","Échec de l'enregistrement : ")+(e.message||"")}
 refresh();
};

function staHTML(){
 const R=A.rows;if(!R)return "";
 const tot=a=>a.reduce((s,r)=>s+r.requests,0),today=day(0),d7=day(6);
 const rt=R.filter(r=>r.day===today),r7=R.filter(r=>r.day>=d7);
 const days=[...Array(14)].map((_,i)=>day(13-i)),vals=days.map(d=>tot(R.filter(r=>r.day===d))),mx=Math.max(1,...vals);
 const by={};r7.forEach(r=>{by[r.uid]=(by[r.uid]||0)+r.requests});
 const top=Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const c=(a,b)=>'<div class="c" style="background:var(--b);min-height:74px"><b style="font-size:26px">'+a+'</b><small>'+b+'</small></div>';
 return '<div class="grid">'+c(tot(rt),T("Fangatahana androany","Requêtes aujourd'hui"))+c(rt.filter(r=>r.requests>0).length,T("Mpampiasa androany","Utilisateurs aujourd'hui"))+c(tot(r7),T("Fangatahana 7 andro","Requêtes 7 jours"))+c(r7.reduce((s,r)=>s+r.errors,0),T("Hadisoana 7 andro","Erreurs 7 jours"))+'</div>'
 +'<label style="margin-top:12px">'+T("Fangatahana isan'andro (14 andro)","Requêtes par jour (14 jours)")+'</label><div class="bar">'+vals.map((x,i)=>'<i title="'+days[i]+" : "+x+'" style="height:'+Math.round(x/mx*100)+'%"></i>').join("")+'</div>'
 +'<label>'+T("Mpampiasa be indrindra (7 andro)","Plus actifs (7 jours)")+'</label>'+(top.map(x=>'<div class="kr"><div><b>'+E(nm(x[0]))+'</b></div><b>'+x[1]+'</b></div>').join("")||'<small style="color:var(--mut)">—</small>')
 +'<p style="font-size:12px;color:var(--mut);margin-top:8px">'+T("Ny fanaraha-maso dia isaky ny fangatahana (tsy misy tokens).","Consommation suivie en nombre de requêtes (pas de tokens ni de contenu des échanges).")+'</p>';
}
function errHTML(){
 const R=A.rows;if(!R)return "";
 const l=R.filter(r=>r.errors>0||r.last_error).slice(0,30);
 return l.length?l.map(r=>'<div class="kr"><div><b>'+E(r.last_error||"error")+'</b><small>'+E(r.day)+' · '+E(nm(r.uid))+'</small></div><b>×'+r.errors+'</b></div>').join(""):'<small style="color:var(--mut)">'+T("Tsy misy hadisoana tato ho tato.","Aucune erreur récente.")+'</small>';
}
function srcHTML(){
 const K=A.know;if(!K)return "";
 return '<div class="pill" onclick="BTAAIADM.importCourses()"><span>'+T("Ampidiro ny lesona rehetra (MG + FR)","Importer tous les cours (MG + FR)")+'</span><span>⇪</span></div><p style="font-size:12px;color:var(--mut);margin:6px 2px 10px">'+T("Ny lesona nampidirina dia nekena ho azy. Ny RAG dia mampiasa ny loharano nekena ihany.","Les cours importés sont validés d'office. Le RAG n'utilise que les sources validées.")+'</p><label>'+T("Ampidiro ny loharano vaovao","Ajouter une source")+'</label>'
 +'<input type="text" id="ak_t" placeholder="'+T("Lohateny","Titre")+'" maxlength="120"><div class="g2"><input type="text" id="ak_m" placeholder="Module (Word, Réseau…)" maxlength="60"><select id="ak_l"><option value="mg">Malagasy</option><option value="fr">Français</option></select></div>'
 +'<textarea id="ak_c" maxlength="20000" placeholder="'+T("Votoaty","Contenu")+'"></textarea><div class="pill" onclick="BTAAIADM.addK()"><span>'+T("Ampio","Ajouter")+'</span><span>＋</span></div>'
 +'<label style="margin-top:12px">'+T("Loharano ("+K.length+")","Sources ("+K.length+")")+'</label>'
 +(K.map(k=>'<div class="kr"><div><b>'+E(k.title||"—")+'</b><small>'+E(k.module)+' · '+E(k.lang)+' · '+(k.validated?T("nekena","validée"):T("tsy mbola nekena","non validée"))+'</small></div><button onclick="BTAAIADM.valK('+k.id+','+(!k.validated)+')">'+(k.validated?T("Esory","Retirer"):T("Ekeo","Valider"))+'</button><button onclick="BTAAIADM.delK('+k.id+')">🗑</button></div>').join("")||'<small style="color:var(--mut)">—</small>');
}
A.importCourses=async function(){
 if(typeof RICH==="undefined"||typeof C==="undefined")return;
 if(!confirm(T("Ampidirina ao amin'ny BTA AI ny lesona rehetra (MG sy FR) ? Azo averina atao foana.","Importer tous les cours (MG et FR) dans BTA AI ? Opération répétable sans doublons.")))return;
 const plain=h=>{const t=new DOMParser().parseFromString(String(h||"").replace(/<br\s*\/?>/gi,"\n"),"text/html").body.textContent||"";return t.replace(/\n{3,}/g,"\n\n").trim()};
 const rows=[],add=(m,i,lang,x)=>{const body=plain(x.c)+(x.p?"\n"+(lang==="mg"?"Fanazaran-tena : ":"Pratique : ")+plain(x.p):"");rows.push({source:"course:"+m+":"+i+":"+lang,title:String(x.t||"").slice(0,120),module:C[m][0],lang,content:body.slice(0,5000),validated:true})};
 for(let m=0;m<C.length;m++){(RICH[m]||[]).forEach((x,i)=>add(m,i,"fr",x));((window.MGL&&MGL[m])||[]).forEach((x,i)=>add(m,i,"mg",x))}
 A.err="";let done=0;
 try{
  for(let i=0;i<rows.length;i+=20){
   A.msg=T("Mampiditra… ","Import… ")+done+"/"+rows.length;refresh();
   await api("/rest/v1/ai_knowledge?on_conflict=source",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(rows.slice(i,i+20))});done=Math.min(rows.length,i+20)}
  A.msg=T("✓ Voampidirina ny lesona: ","✓ Cours importés : ")+rows.length;
 }catch(e){A.err=T("Tapaka ny fampidirana (bta_ai_v2.sql voaleha ve?) : ","Import interrompu (bta_ai_v2.sql exécuté ?) : ")+(e.message||"")}
 A.know=null;ensure();
};
A.addK=async function(){
 const v=id=>document.getElementById(id).value.trim(),t=v("ak_t"),c=v("ak_c");A.msg="";A.err="";
 if(!t||!c){A.err=T("Fenoy ny lohateny sy ny votoaty.","Titre et contenu requis.");return refresh()}
 try{await api("/rest/v1/ai_knowledge",{method:"POST",body:JSON.stringify({source:"manual:"+Date.now(),title:t.slice(0,120),module:v("ak_m").slice(0,60),lang:v("ak_l")==="fr"?"fr":"mg",content:c.slice(0,20000),validated:false})});A.know=null;A.msg=T("✓ Nampiana","✓ Ajouté")}
 catch(e){A.err=e.message||"erreur"}
 ensure();
};
A.valK=async function(id,val){try{await api("/rest/v1/ai_knowledge?id=eq."+id,{method:"PATCH",body:JSON.stringify({validated:!!val})});A.know=null}catch(e){A.err=e.message}ensure()};
A.delK=async function(id){if(!confirm(T("Fafana ity loharano ity?","Supprimer cette source ?")))return;try{await api("/rest/v1/ai_knowledge?id=eq."+id,{method:"DELETE"});A.know=null}catch(e){A.err=e.message}ensure()};

const hh=t=>{try{return new Date(t).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}catch(e){return ""}};
const lbl=p=>({off:T("Voatsipika","Désactivé"),nokey:T("Tsy misy fanalahidy","Clé absente"),cool:T("Miala sasatra","En pause"),cap:T("Tratra ny fetra androany","Plafond du jour atteint"),paidmodel:T("Modely tsy maimaim-poana","Modèle non gratuit"),ok:T("Vonona","Disponible")}[p.state]);
function iaHTML(){
 const P=A.prov;if(!P)return A.err?"":'<small style="color:var(--mut)">…</small>';
 if(!P.providers)return '';
 const act=P.providers.find(x=>x.id===P.active);
 const hero=act?'<div class="hero ok">🟢 '+T("IA miasa izao : ","IA active maintenant : ")+'<b>'+E(act.label)+'</b><small style="font-weight:400">'+E(act.model||"")+" · "+(P.fallback?T("fallback ho azy mandeha","bascule auto activée"):T("fallback voatsipika","bascule auto désactivée"))+'</small></div>'
  :'<div class="hero er">🔴 '+T("Tsy misy IA vonona ! Ampidiro fanalahidy na ampandehano ny fournisseur.","Aucune IA disponible ! Ajoutez une clé ou activez un fournisseur.")+'</div>';
 const rows=P.providers.map((p,i)=>{
  const cls=p.state==="ok"?"ok":(p.state==="cool"||p.state==="cap")?"cool":(p.state==="nokey"||p.state==="paidmodel")?"er":"";
  const isAct=P.active===p.id;
  return '<div class="pv"><h4>'+(isAct?"🟢":p.state==="ok"?"🟡":(p.state==="cool"||p.state==="cap")?"🟠":(p.state==="nokey"||p.state==="paidmodel")?"⚪":"⏸")+" "+E(p.label)+' <span class="bd '+cls+'">'+lbl(p)+'</span><span class="bd ok">'+T("maimaim-poana ihany","mode gratuit seulement")+'</span>'+(isAct?'<span class="bd ok">'+T("MIASA","ACTIVE")+'</span>':"")+'</h4>'
  +'<small>#'+(i+1)+' · '+T("Androany","Aujourd'hui")+' : ✔ '+(p.day===dayStr()?p.ok_day:0)+' · ✖ '+(p.day===dayStr()?p.fail_day:0)+' · '+T("Total","Total")+' ✔ '+p.ok_total+' ✖ '+p.fail_total+'</small>'
  +(p.state==="cool"?'<small>⏳ '+T("Hiverina amin'ny ","Reprise vers ")+hh(p.cooldown_until)+'</small>':"")
  +(p.last_error?'<small>⚠ '+E(p.last_error)+(p.last_error_at?" · "+hh(p.last_error_at):"")+'</small>':"")
  +'<div class="row2"><input type="text" id="pm_'+p.id+'" value="'+E(p.model||"")+'" maxlength="120" style="flex:1;min-width:150px;margin:0" placeholder="model"><button onclick="BTAAIADM.pmodel(\''+p.id+'\')">'+T("Tehirizo","OK")+'</button></div>'
  +'<div class="row2" style="align-items:center"><span style="font-size:12px;color:var(--mut)">'+T("Fetra/andro (0 = tsy voafetra)","Plafond/jour (0 = illimité)")+'</span><input type="text" inputmode="numeric" id="pc_'+p.id+'" value="'+(p.daily_cap||0)+'" style="width:70px;margin:0"><button onclick="BTAAIADM.pcap(\''+p.id+'\')">OK</button></div><div class="row2"><button onclick="BTAAIADM.ptoggle(\''+p.id+'\','+(!p.enabled)+')">'+(p.enabled?T("Vonoy","Désactiver"):T("Alefaso","Activer"))+'</button><button onclick="BTAAIADM.pmove(\''+p.id+'\',-1)">↑</button><button onclick="BTAAIADM.pmove(\''+p.id+'\',1)">↓</button><button onclick="BTAAIADM.ptest(\''+p.id+'\')">'+(A.busy===p.id?"…":T("Fitsapana","Tester"))+'</button>'+(p.state==="cool"?'<button onclick="BTAAIADM.preset(\''+p.id+'\')">'+T("Avereno","Réactiver")+'</button>':"")+'</div></div>'}).join("");
 const lg=(A.plog||[]).map(x=>'<div class="kr"><div><b>'+E(x.provider)+'</b><small>'+E(x.error||"")+' · '+hh(x.at)+'</small></div></div>').join("");
 return hero+'<div class="pill" onclick="BTAAIADM.rl()"><span>'+T("Havaozina","Actualiser")+'</span><span>↻</span></div><p style="font-size:12px;color:var(--mut);margin:8px 2px">'+T("MODE MAIMAIM-POANA IHANY: tsy mampiasa vola mihitsy ny rafitra (fetra isan'andro isaky ny IA, valiny fohy, modely :free ho an'ny OpenRouter). Aza mametraka karatra banky na vola ao amin'ny kaonty IA. ","MODE GRATUIT UNIQUEMENT : le système n'engage jamais de dépense (plafond quotidien par IA, réponses courtes, modèles :free pour OpenRouter). N'enregistrez aucune carte bancaire ni crédit payant chez ces fournisseurs. ")+T("Ny mpianatra dia tsy mahita izay IA miasa. Rehefa lany ny gratuit na misy hadisoana dia mandeha ho azy ny manaraka araka ny laharana.","Les élèves ne voient jamais quelle IA répond. En cas de quota épuisé ou d'erreur, la suivante prend le relais automatiquement selon l'ordre ci-dessous.")+'</p>'+rows
  +'<label style="margin-top:12px">'+T("Hadisoana farany","Derniers incidents")+'</label>'+(lg||'<small style="color:var(--mut)">'+T("Tsy misy","Aucun")+'</small>');
}
const dayStr=()=>day(0);
async function patchProv(id,o){await api("/rest/v1/ai_providers?id=eq."+id,{method:"PATCH",body:JSON.stringify(Object.assign({},o,{updated_at:new Date().toISOString()}))})}
A.rl=async function(){A.prov=null;A.msg="";await ensure()};
A.pmodel=async function(id){const v=document.getElementById("pm_"+id).value.trim();A.msg="";A.err="";try{await patchProv(id,{model:v});A.msg="✓ "+T("Voatahiry","Enregistré")}catch(e){A.err=e.message}A.prov=null;await ensure()};
A.ptoggle=async function(id,on){if(!A.prov)return;
 A.msg="";A.err="";try{await patchProv(id,{enabled:!!on})}catch(e){A.err=e.message}A.prov=null;await ensure()};
A.pmove=async function(id,d){if(!A.prov)return;const L=A.prov.providers,i=L.findIndex(x=>x.id===id),j=i+d;if(j<0||j>=L.length)return;
 const a=L[i],b=L[j];let pa=a.priority,pb=b.priority;if(pa===pb)pb=pa+(d>0?1:-1);
 try{await patchProv(a.id,{priority:pb});await patchProv(b.id,{priority:pa})}catch(e){A.err=e.message}A.prov=null;await ensure()};
A.pcap=async function(id){const v=parseInt(document.getElementById("pc_"+id).value,10);A.msg="";A.err="";if(!Number.isInteger(v)||v<0||v>100000){A.err=T("Isa tsy mety.","Valeur invalide.")}else{try{await patchProv(id,{daily_cap:v});A.msg="✓ "+T("Voatahiry","Enregistré")}catch(e){A.err=e.message}}A.prov=null;await ensure()};
A.preset=async function(id){try{await patchProv(id,{cooldown_until:null})}catch(e){A.err=e.message}A.prov=null;await ensure()};
A.ptest=async function(id){A.busy=id;A.msg="";A.err="";refresh();
 try{const r=await wk({action:"test",id});if(r.ok)A.msg="✓ "+id+" : OK ("+r.ms+" ms)";else A.err=id+" : "+(r.error==="no_key"?T("fanalahidy tsy hita ao amin'ny Worker","clé absente du Worker"):r.error)}
 catch(e){A.err=e.message}A.busy="";A.prov=null;await ensure()};

function inner(){return pill()+(A.open?tabs()+st()+({ia:iaHTML,set:setHTML,sta:staHTML,src:srcHTML,err:errHTML}[A.tab]||setHTML)():"")}
function refresh(){const el=document.getElementById("aiadm");if(el)el.innerHTML=inner()}
A.html=function(){if(typeof U==="undefined"||!U||U.role!=="admin")return "";return '<h2>BTA AI</h2><div class="aa" id="aiadm">'+inner()+'</div>'};
})();
