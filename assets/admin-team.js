(()=>{"use strict";
function init(){
const nav=document.querySelector("#nav"),main=document.querySelector(".main");
if(!nav||!main)return;
const role=window.CURRENT_TEAM_ROLE||"viewer";
const full=["owner","founder","admin"].includes(role);
const editor=role==="editor";
const btn=document.createElement("button");btn.type="button";btn.dataset.teamOpen="1";btn.innerHTML='<span class="ico">♙</span>الفريق والصلاحيات';
const section=document.createElement("section");section.id="platform-team";section.className="page";
if(["owner","founder"].includes(role)){nav.append(btn);main.append(section);}
const style=document.createElement("style");
style.textContent=`
#platform-team .team-layout{display:grid;grid-template-columns:minmax(260px,360px) minmax(0,1fr);gap:14px}
#platform-team .team-panel{background:var(--panel);border:1px solid var(--line);border-radius:13px;padding:16px;min-width:0}
#platform-team .team-form{display:grid;gap:10px}
#platform-team label{font-size:13px;color:var(--muted);display:grid;gap:5px}
#platform-team input,#platform-team select{width:100%;padding:10px;border:1px solid var(--line);border-radius:9px;background:#090b11;color:var(--fg)}
#platform-team .team-row{display:grid;grid-template-columns:minmax(150px,1.3fr) minmax(100px,.7fr) minmax(110px,.7fr) auto;gap:8px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line)}
#platform-team .team-row:last-child{border:0}
#platform-team .team-actions{display:flex;gap:6px;flex-wrap:wrap}
#platform-team .team-note{color:var(--muted);font-size:12px}
#platform-team .team-status{font-size:12px;color:var(--muted)}
@media(max-width:850px){#platform-team .team-layout{grid-template-columns:1fr}#platform-team .team-row{grid-template-columns:1fr 1fr}#platform-team .team-actions{grid-column:1/-1}}
`;
document.head.append(style);
const safe=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const labels={owner:"Owner",founder:"Founder",admin:"Admin",instructor:"Instructor",moderator:"Moderator",editor:"Editor",viewer:"View"};
const statuses={active:"مفعّل",pending:"بانتظار القبول",suspended:"موقوف"};
async function call(path,options={}){const {data:{session}}=await sb.auth.getSession();if(!session)throw Error("انتهت الجلسة.");const r=await fetch("https://cctfavuavrbhgmlgtahg.supabase.co/functions/v1/site-control/"+path,{...options,headers:{"content-type":"application/json",apikey:"sb_publishable_hjpAeJNedMGWkRAVQh3Ugg_Wy757Ydk",Authorization:"Bearer "+session.access_token,...(options.headers||{})},cache:"no-store"});const d=await r.json().catch(()=>({error:"استجابة غير صالحة"}));if(!r.ok)throw Error(d.error||"تعذر تنفيذ الطلب.");return d;}
function open(){document.querySelectorAll(".main .page").forEach(x=>x.classList.toggle("active",x===section));document.querySelectorAll("#nav button").forEach(x=>x.classList.toggle("active",x===btn));document.querySelector("#pageTitle").textContent="الفريق والصلاحيات";document.querySelector("#pageSubtitle").textContent="الدعوات، الرتب، وحالة وصول كل عضو";document.querySelector("#sidebar").classList.remove("open");load();}
async function load(){section.innerHTML='<article class="team-panel">جارٍ تحميل أعضاء الفريق…</article>';try{const rows=await call("team");section.innerHTML='<div class="team-layout"><article class="team-panel"><h2>دعوة عضو جديد</h2><p class="team-note">سيصل إلى البريد رابط دعوة. بعد فتحه وتسجيل الدخول بالبريد نفسه، تتفعّل رتبته.</p><form id="team-invite" class="team-form"><label>البريد الإلكتروني<input type="email" name="email" placeholder="name@example.com" required maxlength="254"></label><label>الرتبة<select name="role"><option value="instructor">Instructor — إدارة الكورسات والجلسات المعيّنة</option><option value="moderator">Moderator — إشراف ومشاهدة الأكاديمية</option><option value="editor">Editor — تعديل المحتوى</option><option value="viewer">View — مشاهدة فقط</option><option value="admin">Admin — إدارة كاملة</option><option value="founder">Founder — صلاحيات كاملة وإدارة الفريق</option></select></label><button class="btn primary" type="submit">إرسال دعوة الانضمام</button><div id="team-feedback" class="team-note"></div></form><hr><h3>شرح الرتب</h3><p class="team-note"><b>Founder / Admin:</b> إدارة النظام والمحتوى والعملاء.</p><p class="team-note"><b>Instructor:</b> إدارة محتوى الكورسات والجلسات المباشرة.</p><p class="team-note"><b>Moderator:</b> إشراف ومشاهدة الأكاديمية.</p><p class="team-note"><b>Editor:</b> تحرير المحتوى المسموح دون إعدادات النظام.</p><p class="team-note"><b>View:</b> قراءة التقارير والآراء فقط، دون تعديل.</p></article><article class="team-panel"><div class="panel-head"><div><h2>أعضاء الفريق</h2><p class="team-note">إدارة الدور وحالة الدعوة والوصول</p></div><button class="btn small" id="team-refresh">تحديث</button></div><div id="team-list">'+(rows.map(x=>{const locked=x.email==="fares2k000@gmail.com";return '<div class="team-row" data-member="'+safe(x.email)+'"><div><b>'+safe(x.email)+'</b><div class="team-status">'+safe(statuses[x.status]||x.status)+'</div></div><label>الرتبة<select data-role '+(locked?'disabled':'')+'>'+["founder","admin","instructor","moderator","editor","viewer"].map(r=>'<option value="'+r+'" '+(x.role===r?'selected':'')+'>'+labels[r]+'</option>').join("")+'</select></label><label>الحالة<select data-status '+(locked?'disabled':'')+'>'+["pending","active","suspended"].map(st=>'<option value="'+st+'" '+(x.status===st?'selected':'')+'>'+statuses[st]+'</option>').join("")+'</select></label><div class="team-actions">'+(locked?'<span class="team-note">المالك الأساسي</span>':'<button class="btn small" data-save>حفظ</button><button class="btn danger small" data-remove>إزالة</button>')+'</div></div>';}).join("")||'<div class="platform-empty">لا يوجد أعضاء بعد.</div>')+'</div></article></div>';
document.querySelector("#team-refresh").onclick=load;
document.querySelector("#team-invite").onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,feedback=document.querySelector("#team-feedback"),data=Object.fromEntries(new FormData(f));feedback.textContent="جارٍ إرسال الدعوة…";try{const result=await call("team",{method:"POST",body:JSON.stringify(data)});feedback.textContent=!result.email_sent?"تم حفظ الطلب، لكن تعذّر إرسال البريد تلقائياً. تحقق من إعدادات البريد في Supabase.":result.email_type==="magic_link"?"تم إرسال رابط دخول آمن إلى "+result.email+"؛ عند فتحه سيُفعّل طلب الانضمام.":"تم إرسال دعوة الانضمام إلى "+result.email+".";f.reset();await load();}catch(err){feedback.textContent=err.message;}};
section.querySelectorAll("[data-save]").forEach(b=>b.onclick=async()=>{const row=b.closest("[data-member]"),email=row.dataset.member;try{await call("team/"+encodeURIComponent(email),{method:"PATCH",body:JSON.stringify({role:row.querySelector("[data-role]").value,status:row.querySelector("[data-status]").value})});await load();}catch(e){alert(e.message);}});
section.querySelectorAll("[data-remove]").forEach(b=>b.onclick=async()=>{const row=b.closest("[data-member]"),email=row.dataset.member;if(!confirm("إزالة "+email+" من الفريق؟"))return;try{await call("team/"+encodeURIComponent(email),{method:"DELETE"});await load();}catch(e){alert(e.message);}});
}catch(e){section.innerHTML='<article class="team-panel"><p>'+safe(e.message)+'</p><button class="btn" id="team-retry">إعادة المحاولة</button></article>';section.querySelector("#team-retry").onclick=load;}}
if(btn)btn.addEventListener("click",open);
if(!full){document.querySelectorAll('[data-platform-page="newsletter"],[data-platform-page="settings"]').forEach(x=>x.hidden=true);}
if(!["owner","founder"].includes(role)&&btn)btn.hidden=true;
if(role==="viewer"){document.querySelectorAll('[data-platform-page="media"],[data-platform-page="testimonials"]').forEach(x=>{if(x.dataset.platformPage==="media")x.hidden=true;});const st=document.createElement("style");st.textContent='[data-new],[data-edit],[data-delete],[data-toggle],[data-mark-sent],#platform-dialog,#testimonial-add,[data-test-edit],[data-test-delete]{display:none!important}';document.head.append(st);}
if(editor){const st=document.createElement("style");st.textContent='[data-edit="booking"],[data-edit="person"],[data-new="booking"],[data-new="person"],[data-delete="booking"],[data-delete="person"],[data-mark-sent]{display:none!important}';document.head.append(st);}
}
window.addEventListener("team-role-ready",init);
if(window.CURRENT_TEAM_ROLE)init();
})();