(()=>{
"use strict";
const root=document.querySelector("#page-payments"),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
titles.payments=["المدفوعات","سجل عمليات PayPal وحالات التحصيل وقيم التحويل."];

// Mount this module only for roles allowed to see its workspace.
function mountPaymentsNavigation(){
  const role=window.CURRENT_TEAM_ROLE||"";
  if(!["owner","founder","admin"].includes(role))return;
  const nav=document.querySelector("#nav");
  if(!nav||nav.querySelector('[data-page="payments"]'))return;
  const button=document.createElement("button");
  button.type="button";
  button.dataset.page="payments";
  button.innerHTML='<span class="ico">＄</span>المدفوعات';
  nav.append(button);
}
window.addEventListener("team-role-ready",mountPaymentsNavigation);
if(window.CURRENT_TEAM_ROLE)mountPaymentsNavigation();

let rows=[];
const label=s=>({pending:"بانتظار الدفع",created:"تم إنشاء الطلب",approved:"تمت الموافقة",paid:"مدفوع",failed:"فشل",refunded:"مسترد",cancelled:"ملغي"}[s]||s);
async function load(){root.innerHTML='<div class="loading">جارٍ تحميل المدفوعات…</div>';try{rows=await api("payments");render();}catch(e){root.innerHTML='<article class="panel"><h2>تعذّر تحميل المدفوعات</h2><p>'+esc(e.message)+'</p></article>';}}
function render(){const paid=rows.filter(x=>x.status==="paid"),sum=paid.reduce((n,x)=>n+x.jod_amount_minor,0);root.innerHTML='<div class="panel-head"><div><h2>المدفوعات</h2><p class="muted">الطلبات المسجلة من بوابة PayPal.</p></div><button class="btn" id="payments-reload">تحديث</button></div><div class="stats-grid"><article class="stat"><span>عدد العمليات</span><b>'+rows.length+'</b></article><article class="stat"><span>عمليات ناجحة</span><b>'+paid.length+'</b></article><article class="stat"><span>إجمالي المبيعات (JOD)</span><b>'+(sum/100).toFixed(2)+'</b></article></div><div class="panel"><div class="table-wrap"><table><thead><tr><th>الكورس</th><th>الطالب</th><th>الحالة</th><th>المبلغ بالدينار</th><th>المبلغ بالدولار</th><th>التاريخ</th><th>رقم PayPal</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.courses?.title_ar||x.courses?.title_en||x.course_id)+'</td><td>'+esc(x.payer_email||x.user_id)+'</td><td><span class="pill">'+esc(label(x.status))+'</span></td><td>'+(x.jod_amount_minor/100).toFixed(2)+' JOD</td><td>$'+(x.usd_amount_cents/100).toFixed(2)+'</td><td>'+new Date(x.created_at).toLocaleString("ar-JO")+'</td><td><code>'+esc(x.paypal_order_id||"—")+'</code></td></tr>').join("")+'</tbody></table></div>'+(rows.length?"":'<p class="muted">لا توجد عمليات دفع حتى الآن.</p>')+'</div>';root.querySelector("#payments-reload").onclick=load;}
document.querySelector("#nav").addEventListener("click",e=>{if(e.target.closest('[data-page="payments"]'))load();},true);
})();