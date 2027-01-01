(()=>{
"use strict";
const root=document.querySelector("#page-community"),$=s=>root.querySelector(s),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
titles.community=["إدارة المجتمع","القنوات والمشاركات والردود والإشراف على المحتوى"];

// Mount this module only for roles allowed to see its workspace.
function mountCommunityNavigation(){
  const role=window.CURRENT_TEAM_ROLE||"";
  if(!["owner","founder","admin"].includes(role))return;
  const nav=document.querySelector("#nav");
  if(!nav||nav.querySelector('[data-page="community"]'))return;
  const button=document.createElement("button");
  button.type="button";
  button.dataset.page="community";
  button.innerHTML='<span class="ico">◉</span>المجتمع';
  nav.append(button);
}
window.addEventListener("team-role-ready",mountCommunityNavigation);
if(window.CURRENT_TEAM_ROLE)mountCommunityNavigation();

let data={channels:[],posts:[],comments:[],reports:[]};
async function load(){root.innerHTML='<div class="loading">جارٍ تحميل المجتمع…</div>';try{data=await api("community");render();}catch(e){root.innerHTML='<article class="panel"><h2>تعذّر تحميل المجتمع</h2><p>'+esc(e.message)+'</p></article>';}}
function render(){root.innerHTML='<div class="panel-head"><div><h2>مجتمع Fares Badri</h2><p class="muted">إدارة المشاركات والإشراف على المحتوى المنشور.</p></div><button class="btn" id="community-reload">تحديث</button></div><div class="academy-grid">'+(data.channels||[]).map(c=>'<article class="academy-card"><b>'+esc(c.name_ar)+'</b><p class="muted">'+esc(c.slug)+'</p><span class="pill">'+(data.posts||[]).filter(p=>p.channel_id===c.id).length+' مشاركات ظاهرة</span></article>').join("")+'</div><div class="panel"><h3>المشاركات</h3>'+(data.posts||[]).map(p=>'<article class="academy-section"><div class="panel-head"><div><b>'+esc(p.body.slice(0,100))+'</b><div class="muted">'+esc((data.channels||[]).find(c=>c.id===p.channel_id)?.name_ar||"قناة")+' · '+new Date(p.created_at).toLocaleString("ar-JO")+' · '+esc(p.user_id)+'</div></div><button class="btn small danger" data-remove="'+esc(p.id)+'">حذف المشاركة</button></div><div class="muted">'+(data.comments||[]).filter(c=>c.post_id===p.id).length+' ردود</div></article>').join("")||'<div class="empty">لا توجد مشاركات.</div>'+'</div>';
root.insertAdjacentHTML("beforeend",'<div class="panel"><h3>البلاغات والإشراف</h3>'+(data.reports||[]).map(r=>'<article class="academy-section"><div class="panel-head"><div><b>'+esc(r.reason)+'</b><div class="muted">'+esc(r.status)+' · '+new Date(r.created_at).toLocaleString("ar-JO")+'</div></div><select class="field" data-report-status="'+esc(r.id)+'"><option value="open" '+(r.status==="open"?"selected":"")+'>مفتوح</option><option value="reviewing" '+(r.status==="reviewing"?"selected":"")+'>قيد المراجعة</option><option value="resolved" '+(r.status==="resolved"?"selected":"")+'>تم الحل</option><option value="dismissed" '+(r.status==="dismissed"?"selected":"")+'>مرفوض</option></select></div></article>').join("")||'<p class="muted">لا توجد بلاغات.</p>'+'</div>');root.querySelectorAll("[data-report-status]").forEach(s=>s.onchange=async()=>{try{await api("community-reports/"+s.dataset.reportStatus,{method:"PATCH",body:{status:s.value}});toast("تم تحديث البلاغ");}catch(e){toast(e.message,true);}});$("#community-reload").onclick=load;root.querySelectorAll("[data-remove]").forEach(b=>b.onclick=async()=>{if(!confirm("حذف المشاركة وجميع ردودها؟"))return;try{await api("community/"+b.dataset.remove,{method:"DELETE"});toast("تم حذف المشاركة");await load();}catch(e){toast(e.message,true);}});}
$("#nav").addEventListener("click",e=>{if(e.target.closest('[data-page="community"]'))load();},true);
})();