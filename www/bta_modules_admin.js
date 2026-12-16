/* Bouton "Modules hors ligne" dans l'administration (ajout seul) */
(function(){
const A=window.BTAAIADM;if(!A||!A.html)return;
const old=A.html;
A.html=function(){
  const h=old.apply(this,arguments);
  if(typeof U==="undefined"||!U||U.role!=="admin")return h;
  return '<h2>Modules hors ligne</h2><button type="button" onclick="BTA_MODADM()" style="width:100%;padding:14px;border:0;border-radius:10px;background:#4b3fd1;color:#fff;font-size:16px">📦 Modules hors ligne</button>'+h;
};
window.BTA_MODADM=function(){
  const d=document.createElement("div");
  d.style.cssText="position:fixed;inset:0;z-index:99999;background:#fff;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)";
  const b=document.createElement("button");b.textContent="✕ Hidio";b.style.cssText="padding:12px;border:0;background:#eee;color:#000;font-size:16px";b.onclick=()=>d.remove();
  const f=document.createElement("iframe");f.src="bta_modules_admin.html";f.style.cssText="flex:1;border:0;width:100%;background:#fff;color-scheme:light";
  d.append(b,f);document.body.appendChild(d);
};
})();
