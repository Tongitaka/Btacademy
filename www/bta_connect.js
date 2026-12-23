/* BTA Connect (étape 2) : onglet « OC » du menu principal + connexion directe entre téléphones + messages texte.
   Sans plugin natif (navigateur, EXE, APK normal) : ne fait rien (aucun bouton). AJOUT SEUL : rien d'existant réécrit. */
(function(){
const cap=window.Capacitor;
const native=()=>!!(cap&&cap.isNativePlatform&&cap.isNativePlatform()&&cap.Plugins&&cap.Plugins.BtaConnect);
if(!native())return;
const P=()=>cap.Plugins.BtaConnect;
const mg=()=>{try{return typeof F==="function"&&F(L)}catch(e){return false}};
const T=(a,b)=>mg()?a:b;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const me=()=>{try{return typeof U!=="undefined"?U:null}catch(e){return null}};
const okUser=()=>{const u=me();return !!u&&(u.role==="admin"||u.status==="approved")};
const curTab=()=>{try{return tab}catch(e){return null}};
const myName=()=>String((me()||{}).n||"BTA").slice(0,40);

const css=document.createElement("style");
css.textContent=`nav.n7 button{width:46px;height:46px}nav.n7 .sv{width:20px;height:20px}
.oc-c{background:var(--card);border-radius:24px;padding:14px;margin-bottom:10px}
.oc-r{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid rgba(128,128,128,.2)}.oc-r:first-child{border-top:0}
.oc-r div{flex:1;min-width:0}.oc-r b{display:block;font-size:15px;overflow-wrap:anywhere}.oc-r small{color:var(--mut);font-size:12px}
.oc-b{border:0;border-radius:99px;padding:10px 16px;background:var(--navy);color:#fff;font:600 13px system-ui;cursor:pointer;white-space:nowrap}
.oc-b.s{background:rgba(128,128,128,.18);color:var(--tx)}.oc-b.r{background:#b91c1c}.oc-b[disabled]{opacity:.45}
.oc-t{display:flex;align-items:center;gap:10px;margin-bottom:12px}.oc-t h1{flex:1;font-size:22px}
.oc-e{margin-top:8px;font-size:13px;line-height:1.4;color:#b91c1c}.oc-n{color:var(--mut);font-size:12.5px;line-height:1.4;margin-top:8px}
.oc-ms{display:flex;flex-direction:column;gap:6px;max-height:calc(100vh - 290px);overflow:auto;padding:4px 2px}
.oc-m{max-width:80%;padding:9px 12px;border-radius:18px;font-size:14px;line-height:1.35;overflow-wrap:anywhere}
.oc-m.me{align-self:flex-end;background:var(--navy);color:#fff;border-bottom-right-radius:6px}
.oc-m.th{align-self:flex-start;background:var(--card);border-bottom-left-radius:6px}
.oc-m small{display:block;opacity:.6;font-size:10.5px;margin-top:2px}
.oc-in{display:flex;gap:8px;margin-top:10px}.oc-in input{flex:1;border:1px solid rgba(128,128,128,.35);background:var(--card);color:var(--tx);border-radius:99px;padding:12px 16px;font-size:15px}
.oc-dot{position:absolute;top:8px;right:8px;width:10px;height:10px;border-radius:50%;background:#e11d48;border:2px solid var(--card)}`;
document.head.appendChild(css);

/* ---------- état ---------- */
const S={call:{state:"idle"},callTm:null,radio:null,rj:"",running:false,busy:false,peers:{},conn:{},req:null,chat:null,err:"",st:null,log:[],unread:{},hooked:false};
const key=()=>"bta_ocmsg_"+((me()||{}).id||"x");
const load=()=>{try{return JSON.parse(localStorage.getItem(key())||"{}")||{}}catch(e){return {}}};
const save=h=>{try{localStorage.setItem(key(),JSON.stringify(h))}catch(e){}};
function addMsg(name,who,text,ts){const h=load();(h[name]=h[name]||[]).push({w:who,t:text,ts:ts||Date.now()});if(h[name].length>200)h[name]=h[name].slice(-200);save(h)}
function note(t){S.log.unshift(new Date().toLocaleTimeString()+" "+t);S.log=S.log.slice(0,15)}

/* messages d'erreur compréhensibles (codes Nearby) */
function friendly(e){
 const m=String((e&&(e.message||e))||"");const c=(m.match(/\b(8\d{3}|13|15)\b/)||[])[1];
 if(/permission_refusee/.test(m))return T("Ekeo ny fahazoan-dalana angatahina (Bluetooth, Appareils à proximité, Toerana).","Autorisez les permissions demandées (Bluetooth, Appareils à proximité, Localisation).");
 if(/bluetooth_absent/.test(m))return T("Tsy misy Bluetooth ao amin'ity finday ity.","Cet appareil n'a pas de Bluetooth.");
 if(/reglages/.test(m))return T("Tsy azo nosokafana ny fandrafetana.","Impossible d'ouvrir les réglages.");
 if(/permission_micro_refusee/.test(m))return T("Ekeo ny fahazoan-dalana mikrô mba hiantso.","Autorisez le micro pour téléphoner.");
 if(/deja_en_appel/.test(m))return T("Efa misy antso mitohy.","Un appel est déjà en cours.");
 if(/non_connecte/.test(m))return T("Tsy mifandray amin'io finday io intsony.","Cet appareil n'est plus connecté.");
 if(/play_services/.test(m))return T("Mila Google Play Services ity fanamarihana ity.","Google Play Services est requis pour cette fonction.");
 if(c==="8007")return T("Tsy mandeha ny radio. Alefaso ny Bluetooth, ny Wi-Fi ary ny Toerana (Localisation), avy eo avereno.","Radio indisponible. Activez Bluetooth, Wi-Fi et Localisation, puis réessayez.");
 if(c==="8001"||c==="8002")return T("Efa mandeha ny fikarohana.","La recherche est déjà active.");
 if(c==="8009")return T("Efa voaray io fangatahana io. Andramo indray raha tsy mifandray.","Cette étape a déjà été traitée. Réessayez si la connexion n'est pas établie.");
 if(c==="8004")return T("Nolavina ny fifandraisana.","Connexion refusée.");
 if(c==="8012"||c==="8000")return T("Tapaka ny fifandraisana. Mba ho akaiky kokoa ary andramo indray.","Liaison interrompue. Rapprochez les téléphones et réessayez.");
 return m||T("Hadisoana tsy fantatra.","Erreur inconnue.");
}

/* ---------- événements natifs ---------- */
function hook(){
 if(S.hooked)return;S.hooked=true;
 P().addListener("peerFound",o=>{S.peers[o.id]=o.name;note("+ "+o.name);paint()});
 P().addListener("peerLost",o=>{delete S.peers[o.id];paint()});
 P().addListener("connRequest",o=>{if(S.conn[o.id])return;S.req=o;note((o.incoming?"demande de ":"connexion à ")+o.name);paint()});
 P().addListener("connResult",o=>{
  if(S.req&&S.req.id===o.id)S.req=null;
  if(o.ok){S.conn[o.id]=o.name;note("connecté : "+o.name)}else{delete S.conn[o.id];note("échec connexion "+o.name);if(curTab()==="oc")S.err=T("Tsy tafiditra ny fifandraisana.","Connexion non établie.")}
  paint()});
 P().addListener("disconnected",o=>{delete S.conn[o.id];if(S.chat&&S.chat.id===o.id)S.err=T("Tapaka ny fifandraisana.","Liaison perdue.");note("déconnecté : "+o.name);paint()});
 P().addListener("callState",onCall);
 P().addListener("message",o=>{
  addMsg(o.name,"th",o.text,o.ts);
  if(S.chat&&S.chat.id===o.id&&curTab()==="oc")drawMsgs();
  else{S.unread[o.name]=(S.unread[o.name]||0)+1;dot();paint()}});
}

/* ---------- actions ---------- */
async function refresh(){try{S.st=await P().status();S.running=!!S.st.running}catch(e){S.st={err:String(e.message||e)}}}
async function checkRadios(){try{const r=await P().radios();const j=JSON.stringify(r);const ch=j!==S.rj;S.rj=j;S.radio=r;return ch}catch(e){return false}}
const missing=()=>{const r=S.radio,m=[];if(!r)return m;if(r.btExists&&!r.bluetooth)m.push("bt");if(r.locationNeeded&&!r.location)m.push("loc");return m};
async function enableBt(){S.err="";try{await P().enableBluetooth()}catch(e){S.err=friendly(e)}await checkRadios();paint()}
function openSet(what){P().openSettings({what}).catch(e=>{S.err=friendly(e);paint()})}
/* ---------- appels ---------- */
const callMsg=(r,n)=>({refuse:T("Nolavin'i "+n+" ny antso","Appel refusé par "+n),busy:T(n+" dia mahandry","Interlocuteur occupé"),sans_reponse:T("Tsy namaly","Sans réponse"),perdu:T("Tapaka ny fifandraisana","Liaison perdue"),micro:T("Tsy azo ampiasaina ny mikrô","Micro indisponible")})[r]||"";
const missedTxt=()=>"📞 "+T("Antso tsy voaly","Appel manqué");
const mmss=ms=>{const t=Math.max(0,Math.floor(ms/1000));return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0")};
function onCall(o){
 const prev=S.call.state;
 if(o.state==="idle"){
  S.call={state:"idle"};hideCallUI();
  if(!document.hidden&&prev==="incoming"&&(o.reason==="distant"||o.reason==="manque")&&o.name)addMsg(o.name,"th",missedTxt());
  const m=callMsg(o.reason,o.name||"");if(m){S.err=m;const el=document.getElementById("oc-er");if(el)el.textContent=m}
  if(curTab()==="oc")paint();return;
 }
 S.call=Object.assign({muted:false,speaker:false},o);showCallUI();
}
function hideCallUI(){clearInterval(S.callTm);S.callTm=null;const d=document.getElementById("oc-call");if(d)d.remove()}
function showCallUI(){
 const c=S.call;if(!c||c.state==="idle")return;
 let d=document.getElementById("oc-call");
 if(!d){d=document.createElement("div");d.id="oc-call";
  d.style.cssText="position:fixed;inset:0;z-index:100000;background:linear-gradient(#0b1220,#16254a);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(56px + env(safe-area-inset-top,0px)) 24px calc(40px + env(safe-area-inset-bottom,0px));text-align:center";
  document.body.appendChild(d)}
 const btn=(bg,ic,lab,fn,on)=>"<div style='display:flex;flex-direction:column;align-items:center;gap:8px'><button onclick='"+fn+"' style='width:68px;height:68px;border-radius:50%;border:0;background:"+(on?"#fff":bg)+";color:"+(on?"#111":"#fff")+";font-size:26px'>"+ic+"</button><small style='opacity:.8'>"+lab+"</small></div>";
 const status=c.state==="incoming"?T("Antso miditra","Appel entrant"):c.state==="outgoing"?T("Miantso…","Appel en cours…"):"<span id='oc-ct'>"+mmss(Date.now()-(c.startedAt||Date.now()))+"</span>";
 let btns="";
 if(c.state==="incoming")btns=btn("#16a34a","📞",T("Ekeo","Répondre"),"BTAOC.callAccept()")+btn("#dc2626","✕",T("Lavo","Refuser"),"BTAOC.callReject()");
 else if(c.state==="outgoing")btns=btn("#dc2626","✕",T("Foano","Annuler"),"BTAOC.callEnd()");
 else btns=btn("#475569","🎙",c.muted?T("Tsy mandre","Micro coupé"):T("Mikrô","Micro"),"BTAOC.callMute()",c.muted)+btn("#475569","🔊",T("Haino","Haut-parleur"),"BTAOC.callSpeaker()",c.speaker)+btn("#dc2626","✕",T("Faranana","Raccrocher"),"BTAOC.callEnd()");
 d.innerHTML="<div><div style='font-size:64px'>👤</div><h2 style='font-size:26px;margin:10px 0 4px'>"+E(c.name||"")+"</h2><div style='opacity:.85;font-size:16px'>"+status+"</div></div><div style='display:flex;gap:28px;justify-content:center'>"+btns+"</div>";
 clearInterval(S.callTm);S.callTm=null;
 if(c.state==="active")S.callTm=setInterval(()=>{const e=document.getElementById("oc-ct");if(e)e.textContent=mmss(Date.now()-(S.call.startedAt||Date.now()))},1000);
}
async function callPeer(){if(!S.chat)return;try{await P().callStart({id:S.chat.id})}catch(e){S.err=friendly(e);const el=document.getElementById("oc-er");if(el)el.textContent=S.err}}
async function callAccept(){try{await P().callAccept()}catch(e){S.err=friendly(e)}}
async function callReject(){try{await P().callReject()}catch(e){}}
async function callEnd(){try{await P().callEnd()}catch(e){}}
async function callMute(){S.call.muted=!S.call.muted;try{await P().callMute({muted:S.call.muted})}catch(e){}showCallUI()}
async function callSpeaker(){S.call.speaker=!S.call.speaker;try{await P().callSpeaker({on:S.call.speaker})}catch(e){}showCallUI()}
async function syncNative(){
 try{
  const ib=await P().drainInbox(),items=ib.items||[];
  items.forEach(m=>{addMsg(m.name,"th",m.text,m.ts);if(!(S.chat&&S.chat.id===m.id&&curTab()==="oc"))S.unread[m.name]=(S.unread[m.name]||0)+1});
  if(items.length)dot();
  const pr=await P().pendingRequests();
  if(!S.req&&(pr.items||[]).length)S.req=pr.items[0];
  const st=await P().status();S.st=st;S.running=!!st.running;
  if(st.connectedList){const c={};st.connectedList.forEach(x=>{c[x.id]=x.name});S.conn=c}
  if(st.peersList){const q={};st.peersList.forEach(x=>{q[x.id]=x.name});S.peers=q}
  if(S.chat&&!S.conn[S.chat.id]&&!S.running)S.chat=null;
  const cs=await P().callStatus();
  if(cs.state&&cs.state!=="idle"){S.call=Object.assign({muted:false,speaker:false},S.call.state===cs.state?S.call:{},cs);showCallUI()}
  else if(S.call.state!=="idle"){S.call={state:"idle"};hideCallUI()}
  if(cs.action==="accept"&&cs.state==="incoming")callAccept();
  else if(cs.action==="reject"&&cs.state==="incoming")callReject();
 }catch(e){}
}
async function start(){
 if(S.busy)return;S.busy=true;S.err="";paint();
 await checkRadios();
 if(S.radio&&S.radio.btExists&&!S.radio.bluetooth){await enableBt();await checkRadios()}
 const mi=missing();
 if(mi.length){S.busy=false;S.err=mi.includes("bt")?T("Tsy mbola mandeha ny Bluetooth. Alefaso azy dia tsindrio Alefaso indray.","Le Bluetooth est toujours éteint. Activez-le puis appuyez de nouveau sur Démarrer."):T("Alefaso ny Toerana (Localisation) dia tsindrio Alefaso indray.","Activez la Localisation puis appuyez de nouveau sur Démarrer.");paint();return}
 try{await P().start({name:myName()});S.running=true;note("démarré");if(!S.notifAsked){S.notifAsked=true;P().requestNotifications().catch(()=>{})}}
 catch(e){S.err=friendly(e);note("erreur : "+(e.message||e))}
 S.busy=false;await refresh();paint();
}
async function stop(){try{await P().stop()}catch(e){}S.running=false;S.peers={};S.conn={};S.req=null;S.chat=null;note("arrêté");await refresh();paint()}
async function connect(id){S.err="";try{await P().connect({id,name:myName()})}catch(e){S.err=friendly(e)}paint()}
async function accept(id){if(S.req&&S.req.id===id)S.req=null;paint();try{await P().accept({id})}catch(e){if(!/\b8009\b/.test(String((e&&e.message)||e))&&!S.conn[id])S.err=friendly(e)}paint()}
async function rejectReq(id){try{await P().reject({id})}catch(e){}S.req=null;paint()}
async function disc(id){try{await P().disconnect({id})}catch(e){}delete S.conn[id];if(S.chat&&S.chat.id===id)S.chat=null;paint()}
async function send(){
 const i=document.getElementById("oc-i");if(!i||!S.chat)return;const t=i.value.trim();if(!t)return;
 try{await P().send({id:S.chat.id,text:t});addMsg(S.chat.name,"me",t);i.value="";drawMsgs()}
 catch(e){S.err=friendly(e);const el=document.getElementById("oc-er");if(el)el.textContent=S.err}
}
function openChat(id){S.chat={id,name:S.conn[id]||S.peers[id]||id};delete S.unread[S.chat.name];dot();paint()}
function closeChat(){S.chat=null;paint()}
function open(){tab="oc";try{view=null}catch(e){}hook();try{render()}catch(e){}try{P().clearNotifications()}catch(e){}syncNative().then(()=>checkRadios()).then(paint)}
const dot=()=>{const b=document.getElementById("oc-dot");if(b)b.style.display=Object.keys(S.unread).length?"block":"none"};

/* ---------- affichage ---------- */
function paint(){if(curTab()==="oc"&&okUser())try{render()}catch(e){}}
function msgsHTML(){const h=(load()[S.chat.name]||[]);
 return h.map(m=>"<div class='oc-m "+(m.w==="me"?"me":"th")+"'>"+E(m.t)+"<small>"+new Date(m.ts).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+"</small></div>").join("")||"<div class='oc-n' style='text-align:center'>"+T("Mbola tsy misy hafatra.","Aucun message pour l'instant.")+"</div>"}
function drawMsgs(){const b=document.getElementById("oc-ms");if(b){b.innerHTML=msgsHTML();b.scrollTop=b.scrollHeight}}
function head(title,back){return "<div class='oc-t'>"+(back?"<button class='ib' onclick='"+back+"' aria-label='retour'>‹</button>":"")+"<h1>"+E(title)+"</h1></div>"}
function radioHTML(){
 const r=S.radio;if(!r)return "";
 if(!missing().length&&r.wifi)return "<p class='oc-n' style='margin:0 0 8px'>✅ Bluetooth · Wi-Fi"+(r.locationNeeded?" · "+T("Toerana","Localisation"):"")+"</p>";
 const row=(ok,label,hint,btn)=>"<div class='oc-r'><div><b>"+(ok?"✅ ":"⚠️ ")+label+"</b>"+(ok?"":"<small>"+hint+"</small>")+"</div>"+(ok?"":btn)+"</div>";
 let h="<div class='oc-c'>";
 h+=r.btExists?row(r.bluetooth,"Bluetooth",T("Tsy mandeha. Ilaina mba hahitana finday hafa.","Éteint. Nécessaire pour trouver d'autres téléphones."),"<button class='oc-b' onclick='BTAOC.enableBt()'>"+T("Alefaso","Activer")+"</button>")
  :row(false,"Bluetooth",T("Tsy misy Bluetooth ao amin'ity finday ity.","Cet appareil n'a pas de Bluetooth."),"");
 h+=row(r.wifi,"Wi-Fi",T("Soso-kevitra (haingana kokoa ny famindrana).","Recommandé (transferts plus rapides)."),"<button class='oc-b s' onclick='BTAOC.openSet(\"wifi\")'>"+T("Alefaso","Activer")+"</button>");
 if(r.locationNeeded)h+=row(r.location,T("Toerana","Localisation"),T("Ilaina amin'ny Android 12 sy ambany mba hahitana finday akaiky.","Requise sur Android 12 et moins pour détecter les appareils proches."),"<button class='oc-b' onclick='BTAOC.openSet(\"location\")'>"+T("Alefaso","Activer")+"</button>");
 return h+"</div>";
}
function listHTML(){
 const st=S.st||{};
 let h=head("Offline Connect","go(\"home\")")+radioHTML();
 h+="<div class='oc-c'><div class='oc-r'><div><b>"+(S.running?T("Mandeha ny fikarohana","Recherche active"):T("Tsy mandeha","Arrêté"))+"</b><small>"
   +T("Alefaso ny Bluetooth, Wi-Fi ary Toerana. Tsy mila Internet.","Activez Bluetooth, Wi-Fi et Localisation. Aucun Internet requis.")+"</small></div>"
   +(S.running?"<button class='oc-b s' onclick='BTAOC.stop()'>"+T("Atsaharo","Arrêter")+"</button>":"<button class='oc-b' "+(S.busy?"disabled":"")+" onclick='BTAOC.start()'>"+(S.busy?"…":T("Alefaso","Démarrer"))+"</button>")+"</div>"
   +(S.err?"<div class='oc-e' id='oc-er'>"+E(S.err)+"</div>":"")+"</div>";
 if(S.req){const r=S.req;
  h+="<div class='oc-c' style='border:2px solid var(--gold,#d4a017)'><b>"+(r.incoming?E(r.name)+" "+T("te-hifandray aminao","souhaite se connecter"):T("Fifandraisana amin'i ","Connexion à ")+E(r.name))+"</b>"
   +"<p class='oc-n'>"+T("Jereo fa mitovy amin'ny an'ny finday hafa ity kaody ity:","Vérifiez que ce code est identique sur l'autre téléphone :")+"</p>"
   +"<div style='font-size:30px;font-weight:700;letter-spacing:4px;text-align:center;margin:8px 0'>"+E(r.code)+"</div>"
   +"<div style='display:flex;gap:8px'><button class='oc-b' style='flex:1' onclick='BTAOC.accept(\""+E(r.id)+"\")'>"+T("Ekeo","Accepter")+"</button><button class='oc-b r' style='flex:1' onclick='BTAOC.rejectReq(\""+E(r.id)+"\")'>"+T("Lavo","Refuser")+"</button></div></div>"}
 const ids=Object.keys(S.peers),cids=Object.keys(S.conn);
 h+="<div class='oc-c'><b>"+T("Finday akaiky","Appareils proches")+"</b>";
 if(!ids.length&&!cids.length)h+="<p class='oc-n'>"+(S.running?T("Mitady… alefaso koa ny OC amin'ny finday faharoa.","Recherche en cours… lancez aussi OC sur l'autre téléphone."):T("Alefaso aloha ny fikarohana.","Lancez d'abord la recherche."))+"</p>";
 cids.forEach(id=>{const n=S.conn[id],u=S.unread[n]||0;
  h+="<div class='oc-r'><div><b>"+E(n)+"</b><small>✅ "+T("Mifandray","Connecté")+(u?" · "+u+" "+T("vaovao","nouveau(x)"):"")+"</small></div>"
   +"<button class='oc-b' onclick='BTAOC.chat(\""+E(id)+"\")'>"+T("Resaho","Discuter")+"</button><button class='oc-b s' onclick='BTAOC.disc(\""+E(id)+"\")'>✕</button></div>"});
 ids.filter(id=>!S.conn[id]).forEach(id=>{
  h+="<div class='oc-r'><div><b>"+E(S.peers[id])+"</b><small>"+T("Hita akaiky","À proximité")+"</small></div><button class='oc-b' onclick='BTAOC.connect(\""+E(id)+"\")'>"+T("Mifandray","Se connecter")+"</button></div>"});
 h+="</div>";
 h+="<details class='oc-n'><summary>"+T("Diagnostika","Diagnostic")+"</summary><p>Android API "+E(st.sdk)+" · Play : "+(st.play?"oui":"non")+" · "+T("Fanekena","Autorisations")+" : "+(st.permissions?"oui":"non")+"</p><pre style='white-space:pre-wrap;font-size:11px'>"+E(S.log.join("\n"))+"</pre></details>";
 h+="<p class='oc-n'>"+T("Fifandraisana mivantana, hafatra ary antso audio 1:1 (tsindrio 📞 ao amin'ny chat). Mbola tsy misy vondrona, video na mesh. Mijanona mandeha ao ambadika ny OC raha tsy atsoahina ny app.","Liaison directe, messages et appels audio 1:1 (appuyez sur 📞 dans le chat). Pas encore de groupes, de vidéo ni de mesh. OC reste actif en arrière-plan tant que l'application n'est pas fermée.")+"</p>";
 return h;
}
function chatHTML(){
 return "<div class='oc-t'><button class='ib' onclick='BTAOC.closeChat()' aria-label='retour'>‹</button><h1>"+E(S.chat.name)+"</h1><button class='oc-b' onclick='BTAOC.callPeer()' aria-label='"+T("Antso","Appeler")+"'>📞</button></div>"+(S.err?"<div class='oc-e' id='oc-er'>"+E(S.err)+"</div>":"<div id='oc-er' class='oc-e'></div>")
  +"<div class='oc-ms' id='oc-ms'>"+msgsHTML()+"</div>"
  +"<div class='oc-in'><input id='oc-i' type='text' maxlength='1000' placeholder='"+T("Soraty ny hafatra…","Votre message…")+"' onkeydown='if(event.key===\"Enter\")BTAOC.send()'><button class='oc-b' onclick='BTAOC.send()'>"+T("Alefa","Envoyer")+"</button></div>";
}
function screen(){
 try{nav();clearInterval(tm)}catch(e){}
 const v=document.querySelector("#v");if(!v)return;
 v.dataset.tab="oc";v.dataset.view="";
 if(S.chat&&document.getElementById("oc-i")&&v.dataset.oc==="chat"){drawMsgs();const el=document.getElementById("oc-er");if(el)el.textContent=S.err||"";return} /* ne pas casser la saisie */
 let top="";try{top=topbar()}catch(e){}
 v.dataset.oc=S.chat?"chat":"list";
 v.innerHTML=(S.chat?"":top)+(S.chat?chatHTML():listHTML());
 if(S.chat)setTimeout(()=>{const b=document.getElementById("oc-ms");if(b)b.scrollTop=b.scrollHeight},0);
}

/* ---------- intégration (enveloppes, rien n'est réécrit) ---------- */
const ICON="<svg class='sv' viewBox='0 0 24 24' width='22' height='22' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='12' cy='12' r='2'/><path d='M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8'/></svg>";
function addBtn(){
 const n=document.getElementById("nv");if(!n||!okUser()||n.style.display==="none")return;
 if(n.querySelector("[data-oc]"))return;
 const b=document.createElement("button");b.setAttribute("data-oc","1");b.setAttribute("aria-label","Offline Connect");
 if(curTab()==="oc")b.className="on";
 b.innerHTML=ICON+"<span>OC</span><i class='nbd' id='oc-dot' style='display:"+(Object.keys(S.unread).length?"block":"none")+"'></i>";
 b.onclick=open;n.appendChild(b);n.classList.add("n7");
}
const n0=window.nav;
if(typeof n0==="function")window.nav=function(){const x=n0.apply(this,arguments);try{addBtn()}catch(e){}return x};
const r0=window.render;
if(typeof r0==="function")window.render=function(){
 if(curTab()==="oc"&&okUser()){hook();screen();return}
 return r0.apply(this,arguments)};
const b0=window.goBack;
if(typeof b0==="function")window.goBack=function(){
 try{if(curTab()==="oc"){if(S.chat){closeChat();return true}go("home");return true}}catch(e){}
 return b0.apply(this,arguments)};
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;syncNative().then(()=>{dot();if(curTab()==="oc"&&!S.chat)return checkRadios().then(paint);paint()})});
setInterval(()=>{if(curTab()==="oc"&&!S.chat&&!document.hidden)checkRadios().then(ch=>{if(ch)paint()})},2500);
hook();syncNative().then(()=>dot());
window.BTAOC={callPeer,callAccept,callReject,callEnd,callMute,callSpeaker,open,enableBt,openSet,start,stop,connect,accept,rejectReq,disc,chat:openChat,closeChat,send};
window.BTA_CONNECT={status:()=>P().status(),start:n=>P().start({name:n||myName()}),stop:()=>P().stop(),on:(e,f)=>P().addListener(e,f)};
})();
