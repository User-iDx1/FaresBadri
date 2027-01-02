"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const orders=[
{id:"ORD-1032",client:"دار الياسمين",channel:"جملة",date:"02/01/2027",total:640,status:"قيد التجهيز"},
{id:"ORD-1031",client:"متجر بيتنا",channel:"قطاعي",date:"01/01/2027",total:185,status:"مؤكد"},
{id:"ORD-1030",client:"شركة الضيافة",channel:"جملة",date:"31/12/2026",total:1280,status:"تم التسليم"},
{id:"ORD-1029",client:"ليان أحمد",channel:"قطاعي",date:"30/12/2026",total:92,status:"قيد التجهيز"},
{id:"ORD-1028",client:"فندق السرو",channel:"جملة",date:"28/12/2026",total:920,status:"متأخر"}
];
let items=[
{name:"طين أبيض",sku:"RAW-001",category:"مواد خام",warehouse:"المواد الأولية",qty:24,unit:"كغم",cost:0.7,min:50},
{name:"طين أحمر",sku:"RAW-002",category:"مواد خام",warehouse:"المواد الأولية",qty:180,unit:"كغم",cost:0.55,min:40},
{name:"طلاء شفاف",sku:"RAW-003",category:"مواد خام",warehouse:"المواد الأولية",qty:62,unit:"لتر",cost:2.1,min:20},
{name:"مزهرية أندلسية",sku:"FG-101",category:"منتج جاهز",warehouse:"المنتجات الجاهزة",qty:86,unit:"قطعة",cost:8.4,min:10},
{name:"طقم فناجين عربي",sku:"FG-102",category:"منتج جاهز",warehouse:"المنتجات الجاهزة",qty:42,unit:"طقم",cost:12.5,min:8},
{name:"طبق زخرفي",sku:"FG-103",category:"منتج جاهز",warehouse:"المنتجات الجاهزة",qty:115,unit:"قطعة",cost:5.2,min:12}
];
const names={overview:"الرئيسية",inventory:"المخزون والمستودعات",production:"الإنتاج والتصنيع",orders:"المبيعات والطلبات",purchases:"المشتريات والموردون",quality:"مراقبة الجودة",finance:"المالية والحسابات",employees:"الموظفون والصلاحيات",reports:"التقارير والتحليلات",settings:"الإعدادات"};
let lang="ar",toastTimer;
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
function money(n){return Number(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})+" د.أ"}
function status(s){const c=s==="تم التسليم"?"green":s==="متأخر"?"red":s==="مؤكد"?"blue":"amber";return '<span class="pill '+c+'">'+s+'</span>'}
function renderOrders(){const html=orders.map(o=>'<tr><td><b>'+o.id+'</b></td><td>'+o.client+'</td><td>'+o.channel+'</td><td>'+o.date+'</td><td>'+money(o.total)+'</td><td>'+status(o.status)+'</td></tr>').join("");$("#ordersTable").innerHTML=html;$("#recentOrders").innerHTML=orders.slice(0,4).map(o=>'<tr><td><b>'+o.id+'</b></td><td>'+o.client+'</td><td>'+o.date+'</td><td>'+money(o.total)+'</td><td>'+status(o.status)+'</td></tr>').join("")}
function renderItems(q=""){const rows=items.filter(x=>(x.name+" "+x.sku+" "+x.category).toLowerCase().includes(q.toLowerCase()));$("#itemsTable").innerHTML=rows.map(x=>'<tr><td><b>'+x.name+'</b></td><td>'+x.sku+'</td><td>'+x.category+'</td><td>'+x.warehouse+'</td><td>'+x.qty+' '+x.unit+'</td><td>'+money(x.cost)+'</td><td>'+(x.qty<=x.min?'<span class="pill red">مخزون منخفض</span>':'<span class="pill green">متوفر</span>')+'</td></tr>').join("")||'<tr><td colspan="7">لا توجد نتائج مطابقة.</td></tr>';$("#itemCount").textContent=items.length}
function go(page){$$(".page").forEach(x=>x.classList.toggle("active",x.id==="page-"+page));$$(".nav-item").forEach(x=>x.classList.toggle("active",x.dataset.page===page));$("#pageCrumb").textContent=names[page]||names.overview;$("#sidebar").classList.remove("open");}
$$("[data-page]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.page)));
$("#menuBtn").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
$("#langBtn").addEventListener("click",()=>{lang=lang==="ar"?"en":"ar";document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";$("#langBtn").textContent=lang==="ar"?"EN":"AR";$$("[data-ar][data-en]").forEach(e=>e.textContent=e.dataset[lang]);toast(lang==="ar"?"تم التبديل إلى العربية":"Language switched to English")});
$("#itemSearch").addEventListener("input",e=>renderItems(e.target.value));
$("#orderSearch").addEventListener("input",e=>{const q=e.target.value.toLowerCase();$("#ordersTable").innerHTML=orders.filter(o=>(o.id+" "+o.client).toLowerCase().includes(q)).map(o=>'<tr><td><b>'+o.id+'</b></td><td>'+o.client+'</td><td>'+o.channel+'</td><td>'+o.date+'</td><td>'+money(o.total)+'</td><td>'+status(o.status)+'</td></tr>').join("")});
function openModal(title,fields,submit){$("#modalTitle").textContent=title;$("#modalFields").innerHTML=fields;$("#modal").hidden=false;$("#modalForm").onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));submit(data);$("#modal").hidden=true;e.currentTarget.reset()}}
function closeModal(){$("#modal").hidden=true}
$("#modalClose").onclick=closeModal;$("#cancelModal").onclick=closeModal;$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")closeModal()});
$$("[data-action]").forEach(b=>b.addEventListener("click",()=>{
const a=b.dataset.action;
if(a==="add-item")openModal("إضافة صنف جديد",'<label>اسم الصنف<input name="name" required maxlength="80"></label><label>SKU<input name="sku" required maxlength="30"></label><label>الفئة<select name="category"><option>مواد خام</option><option>منتج جاهز</option></select></label><label>المستودع<input name="warehouse" required value="المستودع الرئيسي"></label><label>الكمية الافتتاحية<input name="qty" type="number" min="0" step=".01" required></label><label>تكلفة الوحدة (JOD)<input name="cost" type="number" min="0" step=".01" required></label>',d=>{if(items.some(x=>x.sku.toLowerCase()===d.sku.toLowerCase()))return toast("رمز SKU مستخدم مسبقاً");items.push({...d,qty:+d.qty,cost:+d.cost,min:0,unit:d.category==="مواد خام"?"كغم":"قطعة"});renderItems($("#itemSearch").value);toast("أضيف الصنف إلى بيانات المعاينة فقط")});
else if(a==="new-order")openModal("إنشاء طلب تجريبي",'<label>اسم العميل<input name="client" required></label><label>نوع البيع<select name="channel"><option>جملة</option><option>قطاعي</option></select></label><label>قيمة الطلب (JOD)<input name="total" type="number" min=".01" step=".01" required></label>',d=>{orders.unshift({id:"ORD-"+(1033+orders.length-5),client:d.client,channel:d.channel,date:"02/01/2027",total:+d.total,status:"جديد"});renderOrders();toast("تمت إضافة الطلب للمعاينة فقط")});
else if(a==="new-production")openModal("أمر إنتاج جديد",'<label>المنتج<input name="product" required></label><label>الكمية<input name="qty" type="number" min="1" required></label><label>موعد التسليم<input name="date" type="date" required></label>',()=>toast("تم حفظ نموذج أمر الإنتاج في المعاينة فقط"));
else if(a==="new-purchase")openModal("طلب شراء",'<label>اسم المورد<input name="supplier" required></label><label>المادة<input name="material" required></label><label>الكمية<input name="qty" type="number" min="1" required></label>',()=>toast("تم حفظ نموذج الشراء في المعاينة فقط"));
else if(a==="new-quality")openModal("تسجيل فحص جودة",'<label>رقم الدفعة<input name="batch" required></label><label>نوع الفحص<input name="type" required></label><label>النتيجة<select name="result"><option>مطابق</option><option>غير مطابق</option><option>بانتظار الفحص</option></select></label>',()=>toast("تم حفظ نموذج الفحص في المعاينة فقط"));
else if(a==="new-expense")openModal("تسجيل مصروف",'<label>بيان المصروف<input name="description" required></label><label>القيمة (JOD)<input name="amount" type="number" min=".01" step=".01" required></label>',()=>toast("هذا نموذج فقط؛ لم يتم إنشاء قيد محاسبي"));
else if(a==="invite")openModal("إضافة مستخدم",'<label>البريد الإلكتروني<input name="email" type="email" required></label><label>الدور<select name="role"><option>Manager</option><option>Warehouse</option><option>Production</option><option>Accountant</option><option>Sales</option><option>Employee</option><option>Viewer</option></select></label>',()=>toast("لن يتم إرسال دعوة قبل تفعيل المصادقة والصلاحيات"));
else if(a==="export")toast("سيصبح تصدير التقارير متاحاً بعد ربط البيانات الحقيقية");
}));
renderItems();renderOrders();
