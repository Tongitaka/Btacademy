/* BRIEVILLE TECH ACADEMY — BTA AI (V1→V4) : assistant pédagogique. Module indépendant.
   V1: chat bilingue MG/FR, historique, quotas, domaines.
   V2: RAG cours, exercices/corrections/quiz/parcours.
   V3: reconnaissance vocale (mic), réponses audio (TTS), analyse texte PDF/images (extraction client).
   V4: suggestions de parcours personnalisées selon progression + domaine.
   Les appels IA passent exclusivement par le Worker "bta-ai" (config.js : ai). Aucune clé secrète côté app. */
(function(){
const B=()=>window.BTA_CLOUD||{};
const mg=()=>typeof L!=="undefined"&&L==="mg";
const T=(a,b)=>mg()?a:b;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const me=()=>(typeof U!=="undefined"?U:null);
const DOM=[["auto","✨","Rehetra","Tous"],["gen","🖥️","Informatika & Windows","Informatique & Windows"],["pc","🔧","PC (fanangonana)","Assemblage & maintenance PC"],["net","🌐","Tambajotra & MikroTik","Réseaux & MikroTik"],["and","📱","Android","Android"],["dev","💻","Programmation & web","Programmation & web"],["sec","🛡️","Fiarovana informatika","Cybersécurité"],["ele","⚡","Elektronika & herinaratra","Électronique & électricité"]];
const S=window.BTAAI={uid:null,conf:null,convs:[],cur:null,msgs:[],dom:"auto",busy:false,err:"",hist:false,loaded:false,draft:"",used:null,limit:null,pend:null,cb:[],mode:"chat",listening:false,speaking:false,attach:null};

/* ---------- CSS (isolé : préfixe ai-) ---------- */
const css=document.createElement("style");
css.textContent=`main[data-tab=ai]{display:flex;flex-direction:column;overflow:hidden;padding-bottom:calc(92px + env(safe-area-inset-bottom,0px))}
main[data-tab=ai]>.ai{flex:1;min-height:0;display:flex;flex-direction:column;width:100%}
.ai-h{display:flex;align-items:center;gap:8px;flex:none;margin-bottom:8px}.ai-h>div{flex:1;min-width:0}.ai-h b{display:block;font-size:22px;letter-spacing:-.02em}.ai-h small{color:var(--mut);font-size:12px}
.ai-h button{width:42px;height:42px;border-radius:50%;border:0;background:var(--card);color:var(--tx);font-size:18px;cursor:pointer;flex:none}
.ai-dm{display:flex;gap:6px;overflow-x:auto;flex:none;padding-bottom:8px;scrollbar-width:none}.ai-dm::-webkit-scrollbar{display:none}
.ai-dm button{flex:none;border:0;border-radius:99px;padding:7px 12px;background:var(--card);color:var(--tx);font:500 13px system-ui;cursor:pointer;white-space:nowrap}.ai-dm button.on{background:var(--navy);color:#fff}
.ai-ms{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:4px 0 8px;overscroll-behavior:contain}
.ai-ms>:first-child{margin-top:auto}
.ai-b{max-width:88%;padding:11px 14px;border-radius:20px;font-size:15px;line-height:1.45;word-wrap:break-word;overflow-wrap:anywhere}
.ai-b.u{align-self:flex-end;background:var(--navy);color:#fff;border-bottom-right-radius:6px;white-space:pre-wrap}
.ai-b.a{align-self:flex-start;background:var(--card);border-bottom-left-radius:6px;max-width:96%}
.ai-b code{background:rgba(128,128,128,.2);padding:1px 5px;border-radius:6px;font:13px ui-monospace,Consolas,monospace}
.ai-code{margin:8px 0;border-radius:14px;overflow:hidden;background:#0b1220;color:#d6e2ff}.ai-code>div{display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:rgba(255,255,255,.08);font-size:11px;color:#9fb0d0}
.ai-code button{border:0;background:transparent;color:#9fb0d0;font:600 11px system-ui;cursor:pointer}.ai-code pre{margin:0;padding:10px 12px;overflow-x:auto;font:13px/1.45 ui-monospace,Consolas,monospace;white-space:pre}.ai-code code{background:none;padding:0;font:inherit}
.ai-tw{overflow-x:auto;margin:8px 0}.ai-tw table{border-collapse:collapse;font-size:13px}.ai-tw th,.ai-tw td{border:1px solid rgba(128,128,128,.35);padding:5px 9px;text-align:left}.ai-tw th{background:rgba(128,128,128,.15)}
.ai-hd{display:block;font-size:16px;margin:6px 0 2px}
.ai-dots{display:inline-flex;gap:4px;padding:4px 2px}.ai-dots i{width:7px;height:7px;border-radius:50%;background:var(--mut);animation:aid 1s infinite}.ai-dots i:nth-child(2){animation-delay:.15s}.ai-dots i:nth-child(3){animation-delay:.3s}@keyframes aid{0%,80%,100%{opacity:.25}40%{opacity:1}}
.ai-er{background:var(--k);color:#111;border-radius:16px;padding:10px 14px;font-size:14px;flex:none;margin:4px 0}:root[data-theme=dark] .ai-er,:root:not([data-theme=light]) .ai-er{color:var(--tx)}.ai-er button{border:0;background:#111827;color:#fff;border-radius:99px;padding:6px 14px;margin-top:8px;font:600 13px system-ui;cursor:pointer;display:block}
.ai-wl{align-self:stretch;text-align:center;padding:8px 4px}.ai-wl img{width:72px;height:72px;border-radius:20px}.ai-wl h2{justify-content:center;margin:10px 0 4px}.ai-wl p{color:var(--mut);font-size:14px;margin-bottom:12px}
.ai-sg{display:flex;flex-direction:column;gap:8px}.ai-sg button{border:0;background:var(--card);color:var(--tx);border-radius:16px;padding:12px 14px;text-align:left;font:500 14px system-ui;cursor:pointer}
.ai-c{display:flex;gap:8px;align-items:flex-end;flex:none;padding-top:6px}
.ai-c textarea{flex:1;resize:none;border:0;outline:0;background:var(--card);color:var(--tx);border-radius:22px;padding:12px 16px;font:16px/1.35 system-ui;max-height:120px}
.ai-c button{width:46px;height:46px;border-radius:50%;border:0;background:var(--gold);color:#111;font-size:19px;cursor:pointer;flex:none}.ai-c button:disabled{opacity:.45}
.ai-c button.ai-mic{background:var(--card);color:var(--tx);font-size:20px}.ai-c button.ai-mic.on{background:#dc2626;color:#fff;animation:aimic 1.2s ease-in-out infinite}
.ai-c button.ai-att{background:var(--card);color:var(--tx);font-size:18px}
@keyframes aimic{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
.ai-spk{border:0;background:transparent;color:var(--mut);font-size:16px;cursor:pointer;padding:2px 6px;margin-left:4px;vertical-align:middle}
.ai-spk.on{color:var(--navy)}
.ai-attchip{display:inline-flex;align-items:center;gap:6px;background:var(--card);border-radius:99px;padding:4px 10px;font-size:12px;margin:4px 0 0;max-width:100%}
.ai-attchip button{border:0;background:transparent;color:var(--mut);cursor:pointer;font-size:14px;padding:0}
.ai-q{flex:none;font-size:11px;color:var(--mut);text-align:right;padding:2px 6px 0}
.ai-hl{flex:1;overflow-y:auto}.ai-hl .row{cursor:pointer}.ai-hl .row small{color:var(--mut)}.ai-hl .row button{border:0;background:transparent;font-size:18px;cursor:pointer;color:var(--mut);flex:none}
.ai-rf{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ai-rf button{border:0;border-radius:99px;padding:5px 10px;background:var(--b);color:#111;font:500 12px system-ui;cursor:pointer;text-align:left}:root[data-theme=dark] .ai-rf button,:root:not([data-theme=light]) .ai-rf button{color:var(--tx)}
.ai-md{display:flex;gap:6px;overflow-x:auto;flex:none;padding:2px 0 4px;scrollbar-width:none}.ai-md::-webkit-scrollbar{display:none}.ai-md button{flex:none;border:1.5px solid rgba(128,128,128,.3);background:transparent;color:var(--tx);border-radius:99px;padding:5px 11px;font:500 12px system-ui;cursor:pointer}.ai-md button.on{background:var(--gold);border-color:var(--gold);color:#111}
.ai-note{background:var(--y);color:#111;border-radius:18px;padding:14px;font-size:14px}
.ai-sug{margin-top:10px;padding:10px 12px;background:var(--card);border-radius:16px;font-size:13px}
.ai-sug b{display:block;margin-bottom:4px}.ai-sug button{border:0;background:var(--navy);color:#fff;border-radius:99px;padding:5px 12px;font:500 12px system-ui;cursor:pointer;margin:4px 4px 0 0}
.ai-eh{display:flex;align-items:center;gap:8px;font-size:15px;margin-bottom:4px}.ai-eh span{font-size:22px}.ai-erx{line-height:1.4}.ai-ea{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.ai-ea button{margin-top:4px!important}.ai-ea button.alt{background:rgba(17,24,39,.12)!important;color:inherit!important}
.ai-slow{font-size:12px;color:var(--mut);margin-top:4px}.ai-note .ai-nb{margin-top:10px;border:0;background:#111827;color:#fff;border-radius:99px;padding:8px 16px;font:600 13px system-ui;cursor:pointer}
@media(min-width:900px),(orientation:landscape) and (max-height:520px) and (min-width:560px){main[data-tab=ai]{padding-bottom:16px}}`;
document.head.appendChild(css);

/* ---------- Rendu Markdown léger et sûr (échappement d'abord) ---------- */
function md(s){
 s=String(s||"");const codes=[];
 s=s.replace(/```([\w+#-]*)[ \t]*\n?([\s\S]*?)```/g,(m,l,c)=>{codes.push([l,c.replace(/\n$/,"")]);return "\u0000C"+(codes.length-1)+"\u0000"});
 s=E(s);
 s=s.replace(/((?:^\|.*\|[ \t]*(?:\n|$))+)/gm,blk=>{
  const rows=blk.trim().split("\n").filter(r=>r.trim());
  if(rows.length<2||!/^\|?[\s:\-|]+\|?$/.test(rows[1]))return blk;
  const cells=r=>r.trim().replace(/^\||\|$/g,"").split("|").map(c=>c.trim());
  return '<div class="ai-tw"><table><thead><tr>'+cells(rows[0]).map(c=>"<th>"+c+"</th>").join("")+"</tr></thead><tbody>"+rows.slice(2).map(r=>"<tr>"+cells(r).map(c=>"<td>"+c+"</td>").join("")+"</tr>").join("")+"</tbody></table></div>";
 });
 s=s.replace(/`([^`\n]+)`/g,"<code>$1</code>").replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>")
  .replace(/^#{1,4}[ \t]+(.+)$/gm,'<b class="ai-hd">$1</b>').replace(/^[ \t]*[-*][ \t]+/gm,"• ");
 s=s.replace(/\n/g,"<br>").replace(/<br>(<div class="ai-tw">)/g,"$1").replace(/(<\/div>)<br>/g,"$1");
 return s.replace(/\u0000C(\d+)\u0000/g,(m,i)=>{const c=codes[+i];S.cb.push(c[1]);return '<div class="ai-code"><div><span>'+E(c[0]||"code")+'</span><button onclick="BTAAI.copy('+(S.cb.length-1)+',this)">'+T("Adikao","Copier")+'</button></div><pre><code>'+E(c[1])+'</code></pre></div>'});
}

/* ---------- Données (Supabase via BTA_API, session existante) ---------- */
const api=(p,o)=>window.BTA_API(p,o);
async function loadConf(){
 try{const r=await api("/rest/v1/ai_settings?id=eq.1&select=*");S.conf=r&&r[0]?r[0]:{enabled:true,daily_limit_student:30,daily_limit_admin:200}}
 catch(e){const m=String(e&&e.message||"");
  // tables absentes (SQL non exécuté) ≠ simple problème de connexion : l'élève ne doit jamais voir un message technique
  S.conf=/relation|schema cache|does not exist|PGRST20|42P01|HTTP 404/i.test(m)?{missing:true}:{unreachable:true}}
}
async function loadConvs(){try{S.convs=await api("/rest/v1/ai_conversations?select=id,title,domain,updated_at&order=updated_at.desc&limit=50")||[]}catch(e){S.convs=[]}}
async function init(){await loadConf();if(!S.conf.missing)await loadConvs();refresh()}
function reset(){Object.assign(S,{einfo:null,slow:false,conf:null,convs:[],cur:null,msgs:[],dom:"auto",busy:false,err:"",hist:false,loaded:false,draft:"",used:null,limit:null,pend:null,mode:"chat",listening:false,speaking:false,attach:null});try{speechSynthesis&&speechSynthesis.cancel()}catch(e){}}

/* ---------- Appel du Worker ---------- */
async function call(body,retry){
 const tok=window.BTA_TOKEN&&window.BTA_TOKEN();if(!tok)throw{code:"auth"};
 if(typeof navigator!=="undefined"&&navigator.onLine===false)throw{code:"net"};
 const ac=typeof AbortController!=="undefined"?new AbortController():null,tm=ac?setTimeout(()=>ac.abort(),55000):0;
 let r;try{r=await fetch(B().ai+"/chat",{method:"POST",signal:ac?ac.signal:undefined,headers:{"Content-Type":"application/json",Authorization:"Bearer "+tok},body:JSON.stringify(body)})}
 catch(e){clearTimeout(tm);throw{code:e&&e.name==="AbortError"?"timeout":"net"}}
 clearTimeout(tm);
 let j={};try{j=await r.json()}catch(e){}
 if(r.status===401&&!retry){try{await api("/rest/v1/ai_settings?id=eq.1&select=id")}catch(e){}return call(body,1)}
 if(!r.ok)throw{code:j.error||("http_"+r.status),j};
 return j;
}
/* Messages destinés aux élèves : clairs, rassurants, sans jargon, sans jamais nommer le fournisseur IA.
   [icône, titre, explication, peut réessayer, action]  (action : "login" | "lessons" | "") */
function errInfo(e){
 const c=e&&e.code,j=(e&&e.j)||{};
 const retryMsg=[T("Voatahiry ny hafatrao ary tsy lany ny fetranao.","Votre message est conservé et votre quota n'est pas consommé."),""];
 const I={
  net:["📡",T("Tsy misy aterineto","Pas de connexion"),T("Tsy tonga any amin'ny BTA AI ny hafatrao. Hamarino ny data na ny Wi-Fi, avy eo andramo indray.","Votre message n'a pas pu partir. Vérifiez vos données mobiles ou le Wi-Fi, puis réessayez."),1,""],
  timeout:["⏱️",T("Maharitra loatra","Réponse trop lente"),T("Tsy namaly tao anatin'ny fotoana ny BTA AI (mety miadana ny aterineto). ","La réponse a pris trop de temps (connexion lente ?). ")+retryMsg[0],1,""],
  ai_error:["😕",T("Tsy afaka namaly izao ny IA","L'assistant ne peut pas répondre"),T("Be asa ny IA na tsy mandeha vetivety. Efa nanandrana ny BTA AI hoentina amin'ny hafa. ","L'assistant est très sollicité ou momentanément indisponible. BTA AI a déjà essayé d'autres solutions. ")+retryMsg[0]+T(" Andramo indray afaka segondra vitsy."," Réessayez dans quelques secondes."),1,""],
  ai_unavailable:["🛠️",T("Mikarakara ny BTA AI","BTA AI en maintenance"),T("Tsy misy IA azo ampiasaina amin'izao fotoana izao. Ho vita tsy ho ela ny fikarakarana. Mandritra izany dia azonao atao ny manohy mianatra amin'ny lesona. ","Aucun assistant n'est disponible pour le moment. Le service sera rétabli bientôt. En attendant, continuez à apprendre avec les cours. ")+retryMsg[0],1,"lessons"],
  auth:["🔒",T("Tapitra ny session","Session expirée"),T("Midira indray mba hanohizana ny resaka.","Reconnectez-vous pour continuer la discussion."),0,"login"],
  forbidden:["⏳",T("Mbola mandeha ny fanamarinana","Compte en attente"),T("Mbola tsy nekena ny kaontinao. Rehefa nekena dia azonao ampiasaina ny BTA AI.","Votre compte n'est pas encore validé. BTA AI sera disponible après validation."),0,""],
  ai_disabled:["⏸️",T("Vonoina vetivety","Service en pause"),T("Najanona vetivety ny BTA AI ataon'ny administrateur. Miverena afaka kelikely.","BTA AI est temporairement suspendu par l'administration. Revenez un peu plus tard."),0,"lessons"],
  forbidden_role:["🔐",T("Tsy mbola misokatra","Pas encore ouvert"),T("Voatokana ho an'ny administrateur ny BTA AI amin'izao fotoana izao.","BTA AI est réservé aux administrateurs pour le moment."),0,"lessons"],
  quota:["🌙",T("Tratra ny fetra androany","Limite du jour atteinte"),T("Efa nampiasa ny fangatahana "+(j.limit||"")+" ianao androany. Hiverina rahampitso ny fetra. Mandritra izany, mianara amin'ny lesona !","Vous avez utilisé vos "+(j.limit||"")+" demandes du jour. Elles reviennent demain. En attendant, révisez avec les cours !"),0,"lessons"],
  rate:["🐢",T("Mandeha haingana loatra","Un peu trop vite"),T("Andraso segondra vitsy, avy eo alefaso indray.","Patientez quelques secondes puis renvoyez votre message."),1,""],
  too_long:["✂️",T("Lava loatra ny hafatra","Message trop long"),T("2000 litera farafahabetsany. Ataovy fohy kokoa na zarao roa.","2000 caractères maximum. Raccourcissez-le ou envoyez-le en deux fois."),0,""],
  not_found:["🔎",T("Tsy hita ilay resaka","Discussion introuvable"),T("Manomboha resaka vaovao amin'ny bokotra ＋.","Démarrez une nouvelle discussion avec le bouton ＋."),0,""],
  not_configured:["🛠️",T("Mbola tsy vonona","Service non prêt"),T("Mbola mikarakara ny BTA AI ny administrateur. Miverena tsy ho ela.","L'administration prépare encore BTA AI. Revenez bientôt."),0,"lessons"]};
 if(I[c])return I[c];
 if(/^http_5|server_error|auth_unavailable|admin_error/.test(String(c||"")))return I.ai_error;
 return ["⚠️",T("Nisy olana kely","Un petit souci"),T("Tsy nahomby ny fangatahana. Andramo indray ary raha mitohy dia ampahafantaro ny administrateur.","La demande n'a pas abouti. Réessayez ; si le problème persiste, prévenez l'administration."),1,""];
}
function errTxt(e){const i=errInfo(e);return i[1]+" — "+i[2]}
function errBox(){
 const i=S.einfo;if(!i)return '<div class="ai-er"><div class="ai-erx">'+E(S.err)+'</div></div>';
 return '<div class="ai-er" role="alert"><div class="ai-eh"><span>'+i[0]+'</span><b>'+E(i[1])+'</b></div><div class="ai-erx">'+E(i[2])+'</div><div class="ai-ea">'
  +(i[3]&&S.draft?'<button onclick="BTAAI.retry()">↻ '+T("Andramo indray","Réessayer")+'</button>':"")
  +(i[4]==="login"?'<button onclick="BTAAI.relogin()">'+T("Midira indray","Se reconnecter")+'</button>':"")
  +(i[4]==="lessons"?'<button class="alt" onclick="BTAAI.toLessons()">📚 '+T("Hijery ny lesona","Voir les cours")+'</button>':"")
  +'<button class="alt" onclick="BTAAI.dismiss()">✕</button></div></div>';
}
S.dismiss=function(){S.err="";S.einfo=null;refresh()};
S.relogin=function(){try{window.logout&&window.logout()}catch(e){}};
S.toLessons=function(){try{window.go&&window.go("home")}catch(e){}};
S.reload=function(){S.conf=null;refresh();init()};

/* ---------- Actions ---------- */
S.send=async function(txt){
 if(S.busy)return;
 const el=document.getElementById("aiin");
 txt=String(txt!=null?txt:(el?el.value:S.draft)).trim();
 if(!txt&&!S.attach)return;
 if(txt.length>2000){S.err=errTxt({code:"too_long"});S.pend=null;return refresh()}
 // V3 : si pièce jointe, on l'ajoute au message envoyé au Worker (texte uniquement, pas d'upload binaire)
 let payload=txt;
 if(S.attach&&S.attach.text){
  payload=(txt?txt+"\n\n":"")+S.attach.text;
  if(payload.length>6000)payload=payload.slice(0,6000)+"…";
 }
 const display=txt||T("[Rakitra] ","[Fichier] ")+(S.attach?S.attach.name:"");
 if(el){el.value="";el.style.height="auto"}S.draft="";S.err="";S.einfo=null;S.slow=false;S.busy=true;S.pend=display;S.msgs.push({role:"user",content:display});const att=S.attach;S.attach=null;refresh();
 const slowT=setTimeout(()=>{if(S.busy){S.slow=true;refresh()}},9000);
 try{
  const j=await call({message:payload,conversation_id:S.cur,domain:S.dom,lang:mg()?"mg":"fr",mode:S.mode});
  S.cur=j.conversation_id;S.used=j.used;S.limit=j.limit;S.msgs.push({role:"assistant",content:j.reply,refs:j.refs||null});S.pend=null;S.mode="chat";
  loadConvs().then(()=>{if(S.hist)refresh()});
 }catch(e){S.einfo=errInfo(e);S.err=errTxt(e);S.msgs.pop();S.draft=txt;S.attach=att;
  if(e&&e.code==="quota"){S.used=e.j.used;S.limit=e.j.limit;S.draft="";S.attach=null}}
 clearTimeout(slowT);S.slow=false;S.busy=false;refresh();
};
S.retry=function(){const t=S.draft;S.err="";S.einfo=null;S.send(t)};
S.ask=function(t){S.send(t)};
S.newChat=function(){if(S.busy)return;S.cur=null;S.msgs=[];S.err="";S.einfo=null;S.hist=false;S.draft="";refresh()};
S.toggleHist=function(){S.hist=!S.hist;refresh()};
S.setDom=function(k){S.dom=k;refresh()};
const MODES=[["exercise","📝",["Fanazaran-tena","Exercice"],["Omeo fanazaran-tena momba ny lohahevitra teo.","Donne-moi un exercice sur le sujet en cours."]],["quiz","❓",["Quiz","Quiz"],["Manaova quiz 5 fanontaniana momba ny lohahevitra teo.","Fais-moi un quiz de 5 questions sur le sujet en cours."]],["correct","✅",["Fanitsiana","Correction"],["Ity ny valiny: ","Voici ma réponse : "]],["path","🧭",["Lalana fianarana","Parcours"],["Manoroha lalana fianarana mifandimby ho ahy.","Propose-moi un parcours d'apprentissage progressif."]]];
S.setMode=function(k){
 if(S.busy)return;S.mode=S.mode===k?"chat":k;
 const m=MODES.find(x=>x[0]===k),el=document.getElementById("aiin");
 if(S.mode!=="chat"&&m&&(!el||!el.value.trim())){
  if(k==="correct"){S.draft=m[3][mg()?0:1];if(el)el.value=S.draft}
  else if(S.msgs.length){S.send(m[3][mg()?0:1]);return}}
 refresh();const t=document.getElementById("aiin");if(t){t.focus();if(k==="correct"&&S.mode==="correct"){t.setSelectionRange(t.value.length,t.value.length)}}
};
S.openRef=function(src){
 const m=/^course:(\d+):(\d+):(mg|fr)$/.exec(String(src||""));if(!m)return;
 try{tab="cours";view=+m[1];currentLesson=+m[2];qz=null;render()}catch(e){}
};
S.open=async function(id){
 if(S.busy)return;S.cur=id;S.hist=false;S.err="";S.msgs=[];
 const c=S.convs.find(x=>x.id==id);if(c)S.dom=c.domain||"auto";
 refresh();
 try{S.msgs=(await api("/rest/v1/ai_messages?conversation_id=eq."+encodeURIComponent(id)+"&select=role,content,refs&order=id.asc&limit=200"))||[]}
 catch(e){S.err=errTxt({code:"net"})}
 refresh();
};
S.del=async function(id,ev){
 if(ev)ev.stopPropagation();
 if(!confirm(T("Fafana ity resaka ity?","Supprimer cette discussion ?")))return;
 try{await api("/rest/v1/ai_conversations?id=eq."+encodeURIComponent(id),{method:"DELETE"});
  S.convs=S.convs.filter(x=>x.id!=id);if(S.cur==id){S.cur=null;S.msgs=[]}}
 catch(e){S.err=errTxt({code:"net"})}
 refresh();
};
S.copy=function(i,b){try{navigator.clipboard.writeText(S.cb[i]||"");const o=b.textContent;b.textContent="✓";setTimeout(()=>{b.textContent=o},1200)}catch(e){}};
S.grow=function(el){S.draft=el.value;el.style.height="auto";el.style.height=Math.min(el.scrollHeight,120)+"px"};
S.key=function(ev){if(ev.key==="Enter"&&!ev.shiftKey&&window.matchMedia("(min-width:900px)").matches){ev.preventDefault();S.send()}};

/* ---------- V3 : Voix (Web Speech API) + pièce jointe texte ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let _rec = null;
S.mic = function(){
 if(S.busy)return;
 if(S.listening){try{_rec&&_rec.stop()}catch(e){}S.listening=false;refresh();return}
 if(!SR){S.err=T("Tsy tohanana ny feo amin'ity navigateur ity.","La reconnaissance vocale n'est pas supportée par ce navigateur.");refresh();return}
 try{
  _rec = new SR();
  _rec.lang = mg() ? "fr-FR" : "fr-FR"; // MG souvent non dispo → FR + utilisateur parle
  _rec.interimResults = false;
  _rec.maxAlternatives = 1;
  _rec.onstart = ()=>{S.listening=true;S.err="";refresh()};
  _rec.onend = ()=>{S.listening=false;refresh()};
  _rec.onerror = e=>{S.listening=false;S.err=e.error==="not-allowed"?T("Azo atao ve ny microphone?","Autorisez le microphone."):T("Tsy nahomby ny feo.","Échec de la reconnaissance vocale.");refresh()};
  _rec.onresult = e=>{
   const t = (e.results[0]&&e.results[0][0]&&e.results[0][0].transcript)||"";
   if(t){S.draft=(S.draft?S.draft+" ":"")+t;const el=document.getElementById("aiin");if(el){el.value=S.draft;S.grow(el)}}
   S.listening=false;refresh();
  };
  _rec.start();
 }catch(e){S.err=T("Tsy afaka manomboka ny microphone.","Impossible de démarrer le microphone.");refresh()}
};
S.speak = function(txt, btn){
 if(!window.speechSynthesis){return}
 if(S.speaking){speechSynthesis.cancel();S.speaking=false;if(btn)btn.classList.remove("on");return}
 const u = new SpeechSynthesisUtterance(String(txt||"").replace(/```[\s\S]*?```/g," ").replace(/[#*_`|]/g," ").slice(0,1200));
 u.lang = mg() ? "fr-FR" : "fr-FR";
 u.rate = 0.95;
 const voices = speechSynthesis.getVoices();
 const fr = voices.find(v=>/fr[-_]/i.test(v.lang));
 if(fr)u.voice=fr;
 u.onend = ()=>{S.speaking=false;document.querySelectorAll(".ai-spk.on").forEach(b=>b.classList.remove("on"))};
 u.onerror = ()=>{S.speaking=false};
 S.speaking=true;if(btn)btn.classList.add("on");
 speechSynthesis.speak(u);
};
S.pickFile = function(){
 const inp=document.createElement("input");
 inp.type="file";inp.accept="image/*,.pdf,text/plain,.txt,.md,.csv";
 inp.onchange=async()=>{
  const f=inp.files&&inp.files[0];if(!f)return;
  if(f.size>2*1024*1024){S.err=T("Raha 2 Mo ny haben'ny rakitra.","Fichier limité à 2 Mo.");refresh();return}
  S.attach={name:f.name,type:f.type,text:""};
  try{
   if(/^image\//.test(f.type)){
    S.attach.text="[Image jointe : "+f.name+"]. Décris ce que tu vois si possible, sinon demande plus de détails à l'apprenant.";
   }else if(f.type==="application/pdf"||/\.pdf$/i.test(f.name)){
    // Extraction texte PDF limitée : on envoie le nom + demande à l'utilisateur de coller un extrait si besoin
    S.attach.text="[Document PDF joint : "+f.name+"]. L'utilisateur a joint un PDF. Demande-lui de coller l'extrait pertinent ou de préciser la page/question, car l'analyse complète PDF nécessite un modèle multimédia.";
   }else{
    S.attach.text = await f.text();
    if(S.attach.text.length>8000)S.attach.text=S.attach.text.slice(0,8000)+"…";
   }
  }catch(e){S.attach=null;S.err=T("Tsy afaka namaky ny rakitra.","Impossible de lire le fichier.")}
  refresh();
 };
 inp.click();
};
S.clearAttach=function(){S.attach=null;refresh()};

/* ---------- V4 : suggestion de parcours selon progression existante ---------- */
function suggestPath(){
 try{
  if(typeof PROGRESS==="undefined"||!PROGRESS||!me())return "";
  const map={gen:["win","and"],pc:["pc"],net:["net"],and:["and"],dev:["prog"],sec:["cyber"],ele:["elec"]};
  const keys=map[S.dom]||[];
  if(!keys.length)return "";
  // Trouver une leçon non terminée dans le domaine
  let tip="";
  if(typeof COURSES!=="undefined"&&Array.isArray(COURSES)){
   for(const k of keys){
    const c=COURSES.find(x=>x.id===k||(x.k&&x.k===k));
    if(!c)continue;
    const done=(PROGRESS[c.id]||PROGRESS[k]||{}).done||[];
    const total=(c.lessons&&c.lessons.length)||0;
    if(total&&done.length<total){
     tip=T("Soso-kevitra : tohizo ny lesona "+(done.length+1)+" amin'ny "+(c.n||k)+".","Suggestion : continuez la leçon "+(done.length+1)+" de "+(c.n||k)+".");
     break;
    }
   }
  }
  if(!tip)return "";
  return '<div class="ai-sug"><b>📍 '+T("Lalana manaraka","Parcours suivant")+'</b>'+E(tip)+'</div>';
 }catch(e){return ""}
}

/* ---------- Vues ---------- */
function note(t){return '<div class="ai-note">'+t+'</div>'}
function head(){return '<div class="ai-h"><div><b>BTA AI</b><small>'+T("Mianara ny teknolojia, mandroso isan'andro.","Apprenez la tech, avancez chaque jour.")+'</small></div><button onclick="BTAAI.toggleHist()" aria-label="historique">🕘</button><button onclick="BTAAI.newChat()" aria-label="nouveau">＋</button></div>'}
function doms(){return '<div class="ai-dm">'+DOM.map(d=>'<button class="'+(S.dom==d[0]?"on":"")+'" onclick="BTAAI.setDom(\''+d[0]+'\')">'+d[1]+" "+T(d[2],d[3])+'</button>').join("")+'</div>'}
function welcome(){
 const sg=mg()?["Inona no atao hoe RAM ary inona no ilàna azy?","Ahoana no ahafantarana ny adiresy IP ao amin'ny Windows?","Hazavao ahy ny fototry ny HTML amin'ny ohatra.","Ahoana no hiarovana ny tenimiafina sy ny kaonty?"]
  :["C'est quoi la RAM et à quoi sert-elle ?","Comment trouver mon adresse IP sous Windows ?","Explique-moi les bases du HTML avec un exemple.","Comment protéger mes mots de passe et mes comptes ?"];
 return '<div class="ai-wl"><img src="'+(typeof LOGO!=="undefined"?E(LOGO):"logo.jpg")+'" alt=""><h2>'+T("Salama! Izaho no BTA AI","Bonjour ! Je suis BTA AI")+'</h2><p>'+T("Manontanià zavatra rehetra momba ny teknolojia, amin'ny teny malagasy na frantsay.","Posez vos questions sur la tech, en malgache ou en français.")+'</p><div class="ai-sg">'+sg.map(x=>'<button onclick="BTAAI.ask(this.textContent)">'+E(x)+'</button>').join("")+'</div></div>';
}
function histHTML(){
 if(!S.convs.length)return '<div class="ai-hl"><p style="color:var(--mut);text-align:center;margin-top:30px">'+T("Mbola tsy misy resaka voatahiry.","Aucune discussion enregistrée.")+'</p></div>';
 return '<div class="ai-hl">'+S.convs.map(c=>{const d=DOM.find(x=>x[0]==c.domain)||DOM[0];
  return '<div class="row" onclick="BTAAI.open(\''+E(c.id)+'\')"><div><b>'+E(c.title||"…")+'</b><br><small>'+d[1]+" "+new Date(c.updated_at).toLocaleDateString("fr-FR",{day:"2-digit",month:"short"})+'</small></div><button onclick="BTAAI.del(\''+E(c.id)+'\',event)" aria-label="supprimer">🗑</button></div>'}).join("")+'</div>';
}
function refsHTML(r){
 if(!Array.isArray(r)||!r.length)return "";
 return '<div class="ai-rf">'+r.slice(0,4).map(x=>'<button '+(/^course:/.test(x.source||"")?'onclick="BTAAI.openRef(\''+E(x.source)+'\')"':'')+'>📚 '+E(x.module||"")+' · '+E(x.title||"")+'</button>').join("")+'</div>';
}
function modesHTML(){return '<div class="ai-md">'+MODES.map(m=>'<button class="'+(S.mode===m[0]?"on":"")+'" onclick="BTAAI.setMode(\''+m[0]+'\')">'+m[1]+" "+T(m[2][0],m[2][1])+'</button>').join("")+'</div>'}
function chatHTML(){
 S.cb=[];
 let h='<div class="ai-ms" id="aims">'+(S.msgs.length||S.busy?"":welcome()+suggestPath());
 S.msgs.forEach(m=>{
  if(m.role=="user")h+='<div class="ai-b u">'+E(m.content)+'</div>';
  else h+='<div class="ai-b a">'+md(m.content)+'<button class="ai-spk" title="'+T("Vakio","Lire")+'" onclick="BTAAI.speak('+JSON.stringify(String(m.content||"").slice(0,1500))+',this)">🔊</button>'+refsHTML(m.refs)+'</div>';
 });
 if(S.busy)h+='<div class="ai-b a"><span class="ai-dots"><i></i><i></i><i></i></span>'+(S.slow?'<div class="ai-slow">'+T("Mbola mikarakara… (mety hmaharitra kely noho ny mahazatra)","Je réfléchis encore… (un peu plus long que d\'habitude)")+'</div>':"")+'</div>';
 h+='</div>';
 if(S.err)h+=errBox();
 return h;
}
function composer(){
 const q=S.used!=null&&S.limit?'<div class="ai-q">'+T("Fampiasana androany","Aujourd'hui")+' : '+S.used+'/'+S.limit+'</div>':'';
 const att=S.attach?'<div class="ai-attchip">📎 '+E(S.attach.name)+' <button onclick="BTAAI.clearAttach()" aria-label="retirer">✕</button></div>':'';
 return q+modesHTML()+att+'<div class="ai-c"><button class="ai-att" onclick="BTAAI.pickFile()" '+(S.busy?"disabled":"")+' title="'+T("Rakitra / sary","Fichier / image")+'" aria-label="joindre">📎</button><button class="ai-mic'+(S.listening?" on":"")+'" onclick="BTAAI.mic()" '+(S.busy?"disabled":"")+' title="'+T("Feo","Micro")+'" aria-label="micro">🎤</button><textarea id="aiin" rows="1" maxlength="2000" placeholder="'+(S.mode==='chat'?T("Soraty eto...","Écrivez ici..."):S.mode==='correct'?T("Apetraho eto ny valinao...","Collez votre réponse..."):T("Lohahevitra (tsy voatery)...","Sujet (facultatif)..."))+'" oninput="BTAAI.grow(this)" onkeydown="BTAAI.key(event)"></textarea><button onclick="BTAAI.send()" '+(S.busy?"disabled":"")+' aria-label="envoyer">➤</button></div>';
}
function inner(){
 if(!B().enabled||!window.BTA_API)return head()+note(T("Mila aterineto sy kaonty ny BTA AI. Midira amin'ny kaontinao.","BTA AI nécessite Internet et un compte connecté. Connectez-vous."));
 if(!B().ai){const a=me()&&me().role==="admin";return head()+note(a?T("Tsy mbola voalamina ny Worker BTA AI : ampidiro ny URL ao amin'ny config.js (ai).","Worker BTA AI non configuré : renseignez son URL dans config.js (clé ai)."):'<b>🛠️ '+T("Mbola tsy vonona ny BTA AI","BTA AI n'est pas encore prêt")+'</b><br>'+T("Mikarakara azy ny administrateur.","L'administration le prépare."))}
 if(!S.conf)return head()+'<div class="ai-ms"><span class="ai-dots"><i></i><i></i><i></i></span></div>';
 const adm=me()&&me().role==="admin";
 if(S.conf.unreachable)return head()+note('<b>📡 '+T("Tsy azo ny serivisy izao","Service injoignable")+'</b><br>'+T("Hamarino ny aterineto avy eo tsindrio ny bokotra.","Vérifiez votre connexion puis touchez le bouton.")+'<br><button class="ai-nb" onclick="BTAAI.reload()">↻ '+T("Andramo indray","Réessayer")+'</button>');
 if(S.conf.missing)return head()+note(adm?T("Mbola tsy voaleha ny supabase/bta_ai.sql ao amin'ny Supabase.","supabase/bta_ai.sql n'a pas encore été exécuté dans Supabase."):'<b>🛠️ '+T("Mbola tsy vonona ny BTA AI","BTA AI n'est pas encore prêt")+'</b><br>'+T("Mikarakara azy ny administrateur. Miverena tsy ho ela.","L'administration le prépare. Revenez bientôt."));
 if(S.conf.access==="admin"&&(!me()||me().role!=="admin"))return head()+note(T("Voatokana ho an'ny admin ny BTA AI amin'izao.","BTA AI est réservé aux administrateurs pour le moment."));
 if(S.conf.enabled===false)return head()+note(T("Vonoina vetivety ny BTA AI ataon'ny admin.","BTA AI est temporairement désactivé par l'administration."));
 return head()+doms()+(S.hist?histHTML():chatHTML()+composer());
}
function refresh(){
 const el=document.getElementById("ai-root");if(!el)return;
 const ta=document.getElementById("aiin");if(ta)S.draft=ta.value;
 el.innerHTML=inner();
 const t2=document.getElementById("aiin");if(t2){t2.value=S.draft||"";if(S.draft)S.grow(t2)}
 const ms=document.getElementById("aims");if(ms)ms.scrollTop=ms.scrollHeight;
}
S.html=function(){
 const u=me();if(u&&S.uid!==u.id){reset();S.uid=u.id}
 return '<div class="ai" id="ai-root">'+inner()+'</div>';
};
S.after=function(){
 if(!S.loaded){S.loaded=true;if(B().enabled&&window.BTA_API&&B().ai)init()}
 const ms=document.getElementById("aims");if(ms)ms.scrollTop=ms.scrollHeight;
 const t2=document.getElementById("aiin");if(t2&&S.draft){t2.value=S.draft;S.grow(t2)}
};
})();
