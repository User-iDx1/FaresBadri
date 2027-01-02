(()=>{"use strict";
const API="https://cctfavuavrbhgmlgtahg.supabase.co/functions/v1/membership-api";
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const grid=$("#plan-grid"),status=$("#plan-status");
$("#year").textContent=String(new Date().getFullYear());
async function loadPlans(){
 try{
  const r=await fetch(API+"/plans",{headers:{"apikey":"sb_publishable_hjpAeJNedMGWkRAVQh3Ugg_Wy757Ydk"},cache:"no-store"});
  if(!r.ok)throw new Error("Plans are temporarily unavailable.");
  const plans=await r.json();
  grid.innerHTML=plans.map(p=>{
   const free=p.id==="free",trial=Number(p.trial_days)>0;
   const price=p.price_minor===null?"Pricing coming soon":p.price_minor===0?"Free":(Number(p.price_minor)/1000).toFixed(3)+" "+esc(p.currency);
   const interval=p.billing_interval==="month"?" / month":p.billing_interval==="year"?" / year":"";
   const action=free?'<a class="btn primary" href="/FaresBadri/discord/">Join Free ↗</a>':trial?'<a class="btn primary" href="/FaresBadri/discord/?action=trial&amp;plan='+encodeURIComponent(p.id)+'">Start '+Number(p.trial_days)+'-Day Trial ↗</a>':'<a class="btn" href="/FaresBadri/discord/?plan='+encodeURIComponent(p.id)+'">Explore Membership ↗</a>';
   return '<article class="plan '+(p.id==="pro"?"featured":"")+'"><span class="label">'+esc(p.id.toUpperCase())+'</span><h3>'+esc(p.name)+'</h3><p class="muted">'+esc(p.tagline)+'</p><div class="price">'+price+'</div><div class="muted">'+interval+(trial?' · '+Number(p.trial_days)+'-day trial available':'')+'</div><ul>'+(p.features||[]).map(f=>'<li>'+esc(f)+'</li>').join("")+'</ul>'+action+'</article>';
  }).join("");
  if(!plans.length)throw new Error("No active membership plans have been published.");
 }catch(e){status.textContent=e.message||"Unable to load plans.";}
}
if("IntersectionObserver" in window&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
 const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");io.unobserve(e.target);}}),{threshold:.08});
 document.querySelectorAll(".section,.hero-inner,.card,.path,.plan,.banner").forEach(el=>{el.classList.add("reveal");io.observe(el);});
}
$("#lang-toggle")?.addEventListener("click",()=>{const next=document.documentElement.lang==="en"?"ar":"en";document.documentElement.lang=next;document.documentElement.dir=next==="ar"?"rtl":"ltr";$("#lang-toggle").textContent=next==="ar"?"EN":"AR";status.textContent=next==="ar"?"الواجهة العربية قيد الإعداد.":"English is the default platform language.";});
loadPlans();
})();