/* Liaison BTA -> Offline Connect (ajout seul) : enregistre ce téléphone (bta_device_register) */
(function(){
const P=()=>window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.BtaConnect;
const MSG={oc_absent:"Tsy hita ny Offline Connect (version 0.13.0 na vaovao kokoa).",oc_refus:"Tsy namaly ny Offline Connect.",limite_3_appareils:"Efa feno ny téléphone 3 amin'ity kaonty ity.",appareil_revoque:"Voafoana ity téléphone ity. Anontanio ny admin.",compte_non_approuve:"Mbola tsy approuvé ny kaontinao.",bta_devices_active_idx:"Efa an'ny kaonty hafa ity téléphone ity."};
let busy=false;
window.BTA_OC_LINK=async function(){
  if(busy)return;busy=true;
  try{
    const d=await P().getIdentity();
    await window.BTA_API("/rest/v1/rpc/bta_device_register",{method:"POST",body:JSON.stringify({p_device_id:d.nodeId,p_enc_key:d.encKey,p_sig_key:d.sigKey})});
    alert("✅ Voasoratra ity téléphone ity ("+d.nodeId.slice(0,8)+").");
  }catch(e){
    const s=String((e&&(e.message||e.code))||e),k=Object.keys(MSG).find(x=>s.indexOf(x)>=0);
    alert(k?MSG[k]:"Tsy nety: "+s.slice(0,160));
  }
  busy=false;
};
const r=window.render;
if(typeof r==="function")window.render=function(){
  const x=r.apply(this,arguments);
  try{
    const a=document.querySelector(".bo-entry")||document.getElementById("bo-entry");
    if(P()&&a&&!document.getElementById("oc-link")){
      const b=document.createElement("div");b.id="oc-link";b.className="row";b.style.cursor="pointer";b.onclick=window.BTA_OC_LINK;
      b.innerHTML='<div class="ic" style="background:var(--g)">🔗</div><div><b>Offline Connect</b><small>Ampifandraiso ity téléphone ity</small></div>';
      a.insertAdjacentElement("afterend",b);
    }
  }catch(e){}
  return x;
};
})();
