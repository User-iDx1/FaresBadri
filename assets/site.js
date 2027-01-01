"use strict";
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
    const waNumber = "962790025650";
    let language = "ar";
    const adminBackendEnabled = location.protocol !== "file:";
    const SUPABASE_URL = "https://cctfavuavrbhgmlgtahg.supabase.co";
    const SUPABASE_KEY = "sb_publishable_hjpAeJNedMGWkRAVQh3Ugg_Wy757Ydk";
    const SITE_API = SUPABASE_URL + "/functions/v1/site-api";
    const languageItems = $$("[data-en][data-ar]");
    let selectedDay = null;
    let monthView;
    let currentFilter = "All";
    function setLanguage(next) {
      language = next;
      document.documentElement.lang = next;
      document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
      for (const element of languageItems) element.textContent = element.dataset[next];
      $("#langLabel").textContent = next === "ar" ? "EN" : "AR";
      $("#lang").setAttribute("title", next === "ar" ? "Switch to English" : "التبديل إلى العربية");
      $("#lang").setAttribute("aria-label", next === "ar" ? "Switch to English" : "التبديل إلى العربية");
      $("#menu").setAttribute("aria-label",next==="ar"?"فتح القائمة":"Open menu");
      $("#navClose").setAttribute("aria-label",next==="ar"?"إغلاق القائمة":"Close menu");
      $("#supportOpen").textContent = next === "ar" ? "🎧 الدعم" : "🎧 Support";
      $("#storageConsentField").hidden = !adminBackendEnabled;
      $("#storageConsent").required = adminBackendEnabled;
      renderCalendar();
      renderBookingChoices();
      if(selectedDay)loadAvailability(selectedDay);
      renderBuilder();
      renderProjects(currentFilter);
      renderServices();
      renderSocials();
      renderFaq($("#faqSearch").value);
      loadPublicArticles();
      $("#selectedDate").textContent = selectedDay ? formatDate(selectedDay) : "";
    }
    $("#lang").addEventListener("click", () => setLanguage(language === "ar" ? "en" : "ar"));
    const nav=$("#nav"),navBackdrop=$("#navBackdrop"),menuButton=$("#menu");
    function closeNavigation(restoreFocus=false){
      nav.classList.remove("open");navBackdrop.classList.remove("open");
      nav.setAttribute("aria-hidden","true");menuButton.setAttribute("aria-expanded","false");
      document.body.classList.remove("nav-open");
      window.setTimeout(()=>{navBackdrop.hidden=true;},260);
      if(restoreFocus)menuButton.focus();
    }
    function openNavigation(){
      navBackdrop.hidden=false;
      requestAnimationFrame(()=>navBackdrop.classList.add("open"));
      nav.classList.add("open");nav.setAttribute("aria-hidden","false");
      menuButton.setAttribute("aria-expanded","true");document.body.classList.add("nav-open");
      $("#navClose").focus();
    }
    menuButton.setAttribute("aria-expanded","false");
    menuButton.addEventListener("click",()=>nav.classList.contains("open")?closeNavigation():openNavigation());
    $("#navClose").addEventListener("click",()=>closeNavigation(true));
    navBackdrop.addEventListener("click",()=>closeNavigation(true));
    nav.addEventListener("click",event=>{if(event.target.closest("a"))closeNavigation(false);});
    document.addEventListener("keydown",event=>{if(event.key==="Escape"&&nav.classList.contains("open"))closeNavigation(true);});
    window.addEventListener("resize",()=>{if(nav.classList.contains("open")&&window.innerWidth>0)nav.style.maxHeight="92svh";});
    $("#year").textContent = String(new Date().getFullYear());

    // Lightweight reveal motion; content remains visible when motion is reduced or observers are unavailable.
    if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.classList.add("reveal-ready");
      const revealObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        }
      }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
      $$("main section, footer .footer-card, footer .footer-title").forEach((element, index) => {
        element.classList.add("reveal-on-scroll");
        element.style.transitionDelay = (index % 3) * 70 + "ms";
        revealObserver.observe(element);
      });
    }

    // Keep the login destination predictable and same-origin.
    const loginLink = document.querySelector(".login-button");
    if (loginLink) loginLink.href = "/FaresBadri/admin/";

    let projects = [
      { title:"STREET RUSH", category:"Games", status:"In development", description:"Original 3D endless car runner, Android first.", description_ar:"لعبة سيارات ثلاثية الأبعاد بلا نهاية، للأندرويد أولاً.", features:"Three lanes, car upgrades, missions and unlockable worlds.", features_ar:"ثلاثة مسارات وتطوير سيارات ومهمات وعوالم قابلة للفتح.", tools:"3D · Mobile" },
      { title:"ZERO//TRACE: ECHO SHIFT", category:"Games", status:"In development", description:"Third-person sci-fi mystery set in 2097.", description_ar:"مغامرة غموض خيال علمي بمنظور الشخص الثالث.", features:"Record your movement and replay it as an echo to solve puzzles.", features_ar:"سجّل حركتك وأعدها كصدى لحل الألغاز.", tools:"Godot · GDScript" },
      { title:"AXOVIDEN OMEGA", category:"E-commerce", status:"In development", description:"3D fashion commerce concept, Jordan first.", description_ar:"تصور لمتجر أزياء ثلاثي الأبعاد، يبدأ من الأردن.", features:"3D showroom, Arabic and English, AI support concept.", features_ar:"معرض ثلاثي الأبعاد ودعم العربية والإنجليزية وفكرة مساعد ذكي.", tools:"Next.js · Three.js · Shopify" },
      { title:"NOVA OS 2027", category:"Applications", status:"Concept", description:"AI-native desktop experiment in the browser.", description_ar:"تجربة سطح مكتب ذكية داخل المتصفح.", features:"Files, apps, coding tools, games, accessibility and Arabic RTL.", features_ar:"ملفات وتطبيقات وأدوات برمجة وألعاب وإمكانية وصول وواجهة عربية RTL.", tools:"Web · AI concepts" },
      { title:"CeDa Group", category:"Applications", status:"In development", description:"A creative technology and digital services initiative.", description_ar:"مبادرة تقنية وإبداعية للخدمات والحلول الرقمية.", features:"Digital services, creative production and practical learning.", features_ar:"خدمات رقمية وإنتاج إبداعي وتعلّم عملي.", tools:"Technology · Creative services" }
    ];
    const projectCategories = {All:{en:"All",ar:"الكل"},Games:{en:"Games",ar:"ألعاب"},"E-commerce":{en:"E-commerce",ar:"تجارة إلكترونية"},Applications:{en:"Applications",ar:"تطبيقات"}};
    let services = [
      {icon:"◈",name:["Website development","تطوير المواقع"],summary:["Responsive landing pages, business websites and online stores.","صفحات هبوط ومواقع شركات ومتاجر إلكترونية متجاوبة."],deliverables:["Design and development for mobile and desktop; contact forms; basic SEO; one revision round.","تصميم وتطوير للموبايل والكمبيوتر؛ نماذج تواصل؛ SEO أساسي؛ جولة تعديلات واحدة."],forWho:["Businesses, creators and small shops.","الشركات وصنّاع المحتوى والمتاجر الصغيرة."],price:["150–650 JOD per website","150–650 ديناراً للموقع"],priceNote:["Small landing pages start lower; shops and custom integrations are quoted separately.","قد تبدأ صفحة الهبوط البسيطة بسعر أقل؛ المتاجر والتكاملات المخصصة تسعّر منفصلة."],whatsName:"Website development"},
      {icon:"✳",name:["AI features and integrations","مزايا وتكاملات الذكاء الاصطناعي"],summary:["AI chat, content-assisted answers and workflow prototypes.","محادثة ذكية وإجابات من المحتوى ونماذج سير عمل."],deliverables:["One defined AI feature, a simple interface and integration planning; API usage fees are not included.","ميزة AI محددة وواجهة بسيطة وتخطيط للتكامل؛ رسوم استخدام واجهات AI غير مشمولة."],forWho:["Teams seeking a focused AI feature or workflow proof of concept.","الفرق التي تريد ميزة ذكاء اصطناعي محددة أو نموذجاً أولياً لسير العمل."],price:["250–900 JOD per prototype","250–900 دينار للنموذج الأولي"],priceNote:["Production AI systems and paid provider usage require a separate scope and budget.","أنظمة الإنتاج ورسوم مزودي الذكاء الاصطناعي تحتاج نطاقاً وميزانية منفصلين."],whatsName:"AI development"},
      {icon:"⌘",name:["Game prototypes","نماذج الألعاب الأولية"],summary:["A small playable 2D/3D prototype built around one core game loop.","نموذج 2D أو 3D صغير قابل للعب يركز على فكرة لعب أساسية واحدة."],deliverables:["Core mechanic, basic controls, one test scene and a handoff build for feedback.","آلية اللعب الأساسية وتحكم مبدئي ومشهد تجريبي ونسخة للمراجعة."],forWho:["Indie creators validating a game concept before full production.","مطورو الألعاب المستقلون لاختبار الفكرة قبل الإنتاج الكامل."],price:["250–1,200 JOD per prototype","250–1,200 دينار للنموذج"],priceNote:["Art assets, multiple levels and store publishing are quoted separately.","الأصول الفنية والمراحل المتعددة والنشر على المتاجر تسعّر منفصلة."],whatsName:"Game prototype"},
      {icon:"▧",name:["Video editing and content","مونتاج الفيديو وصناعة المحتوى"],summary:["Short-form edits, captions, simple motion graphics and promotional clips.","مونتاج مقاطع قصيرة وترجمة وموشن بسيط وفيديوهات ترويجية."],deliverables:["Editing from supplied footage, one aspect ratio and one revision round per clip.","مونتاج من لقطات توفرها، ومقاس فيديو واحد وجولة تعديلات لكل مقطع."],forWho:["Creators and businesses publishing short-form social content.","صنّاع المحتوى والشركات التي تنشر مقاطع قصيرة."],price:["25–70 JOD per short clip","25–70 ديناراً للمقطع القصير"],priceNote:["Multi-video packages can be estimated after agreeing on length and quantity.","يمكن تسعير حزم الفيديو بعد تحديد المدة والعدد."],whatsName:"Video and content"},
      {icon:"✧",name:["UI/UX and digital design","تصميم UI/UX والهوية الرقمية"],summary:["Clear mobile/web screens, clickable prototypes and visual direction.","واجهات واضحة للموبايل والويب ونماذج تفاعلية وتوجه بصري."],deliverables:["A defined set of screens, a reusable style direction and one feedback round.","عدد محدد من الشاشات وتوجه تصميم قابل لإعادة الاستخدام وجولة مراجعة."],forWho:["New product concepts, redesigns and teams preparing a build.","الأفكار الجديدة وإعادة التصميم والفرق التي تجهز للتطوير."],price:["120–500 JOD per design scope","120–500 دينار لنطاق التصميم"],priceNote:["Final price depends on screen count and prototype detail.","السعر النهائي يعتمد على عدد الشاشات وتفاصيل النموذج."],whatsName:"UI/UX design"},
      {icon:"◎",name:["Digital consulting","الاستشارات الرقمية"],summary:["Practical guidance on websites, product planning and AI tools.","توجيه عملي للمواقع وتخطيط المنتجات وأدوات الذكاء الاصطناعي."],deliverables:["A focused remote session, action notes and agreed next steps.","جلسة عن بُعد مركزة وملاحظات تنفيذ وخطوات متفق عليها."],forWho:["Individuals and small teams who need a clear technical direction.","الأفراد والفرق الصغيرة التي تحتاج توجهاً تقنياً واضحاً."],price:["20–40 JOD per hour","20–40 ديناراً للساعة"],priceNote:["A minimum session length is agreed before booking.","يُتفق على الحد الأدنى لمدة الجلسة قبل الحجز."],whatsName:"Digital consulting"}
    ];
    function renderServices() {
      const root=$("#serviceGrid");
      root.replaceChildren();
      if(!services.length){const empty=document.createElement("p");empty.className="muted";empty.textContent=language==="ar"?"لا توجد خدمات منشورة حالياً.":"No services are currently published.";root.append(empty);return;}
      for(const service of services) {
        const card=document.createElement("article");
        card.className="card service-card";
        const icon=document.createElement("div");
        icon.className="symbol";
        icon.textContent=service.icon;
        const heading=document.createElement("h3");
        heading.textContent=service.name[language==="ar"?1:0];
        const summary=document.createElement("p");
        summary.textContent=service.summary[language==="ar"?1:0];
        const details=document.createElement("details");
        const summaryLabel=document.createElement("summary");
        summaryLabel.textContent=language==="ar"?"تفاصيل الخدمة":"Service details";
        const deliverables=document.createElement("p");
        deliverables.textContent=`${language==="ar"?"يشمل":"Includes"}: ${service.deliverables[language==="ar"?1:0]}`;
        const audience=document.createElement("p");
        audience.textContent=`${language==="ar"?"مناسب لـ":"Best for"}: ${service.forWho[language==="ar"?1:0]}`;
        details.append(summaryLabel,deliverables,audience);
        const price=document.createElement("p");
        price.className="price";
        price.textContent=service.price[language==="ar"?1:0];
        const priceNote=document.createElement("small");
        priceNote.textContent=service.priceNote[language==="ar"?1:0];
        price.append(priceNote);
        const action=document.createElement("a");
        action.className="btn primary service-action";
        action.target="_blank";
        action.rel="noopener noreferrer";
        const serviceName=service.name[language==="ar"?1:0];
        const estimate=service.price[language==="ar"?1:0];
        const message=language==="ar"
          ? `مرحباً فارس، أريد طلب خدمة: ${serviceName}.\nالسعر التقريبي المعروض: ${estimate}.\nتفاصيل الخدمة: ${service.deliverables[1]}\nتفاصيل مشروعي: `
          : `Hi Fares, I would like to request: ${serviceName}.\nDisplayed estimate: ${estimate}.\nService scope: ${service.deliverables[0]}\nMy project details: `;
        action.href=`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
        action.textContent=language==="ar"?"اطلب هذه الخدمة عبر واتساب":"Request this service on WhatsApp";
        card.append(icon,heading,summary,details,price,action);
        root.append(card);
      }
    }
    function renderProjects(filter) {
      currentFilter = filter;
      const filters = $("#projectFilters");
      filters.replaceChildren();
      for (const category of Object.keys(projectCategories)) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `btn${filter === category ? " selected" : ""}`;
        button.textContent = projectCategories[category][language];
        button.addEventListener("click", () => renderProjects(category));
        filters.append(button);
      }
      const grid = $("#projectGrid");
      grid.replaceChildren();
      for (const project of projects) {
        if (filter !== "All" && project.category !== filter) continue;
        const article = document.createElement("article");
        article.className = "card project-card";
        const mark = document.createElement("div");
        mark.className = "project-mark";
        mark.style.setProperty("--h", String((project.title.length * 47) % 360));
        mark.textContent = project.title;
        const meta = document.createElement("p");
        meta.className = "note";
        const categoryName=projectCategories[project.category]?.[language]||project.category;
        const statusName=language==="ar"?({Concept:"فكرة أولية","In development":"قيد التطوير",Live:"منشور",Archived:"مؤرشف"}[project.status]||project.status):project.status;
        meta.textContent = `${categoryName} · ${statusName}`;
        const description = document.createElement("p");
        description.textContent = language === "ar" ? (project.description_ar||project.description) : project.description;
        const details = document.createElement("details");
        const summary = document.createElement("summary");
        summary.textContent = language === "ar" ? "تفاصيل المشروع" : "Project details";
        const detailText = document.createElement("p");
        detailText.textContent = `${language === "ar" ? "المزايا المخططة: " : "Planned features: "}${language==="ar"?(project.features_ar||project.features):project.features}`;
        const toolText = document.createElement("p");
        toolText.textContent = `${language === "ar" ? "الأدوات: " : "Tools: "}${project.tools}`;
        details.append(summary, detailText, toolText);
        article.append(meta, mark, description, details);
        grid.append(article);
      }
      if(!grid.children.length){const empty=document.createElement("p");empty.className="muted";empty.textContent=language==="ar"?"لا توجد مشاريع منشورة ضمن هذا التصنيف.":"No projects are published in this category.";grid.append(empty);}
    }
    async function loadPublicArticles(){
      const root=$("#articleGrid");
      try{
        const response=await fetch(SITE_API+"/public/articles",{headers:{apikey:SUPABASE_KEY},cache:"no-store"});
        const articles=await response.json();if(!response.ok)throw new Error("Could not load articles.");
        root.replaceChildren();
        for(const article of articles){const card=document.createElement("article");card.className="card";const title=document.createElement("h3");title.textContent=language==="ar"?article.title_ar:article.title_en;const excerpt=document.createElement("p");excerpt.textContent=language==="ar"?article.excerpt_ar:article.excerpt_en;const body=document.createElement("p");body.textContent=language==="ar"?article.body_ar:article.body_en;const date=document.createElement("small");date.className="note";date.textContent=article.published_at?new Date(article.published_at).toLocaleDateString(language==="ar"?"ar-JO":"en-US"):"";card.append(date,title,excerpt);if(body.textContent.trim()){const details=document.createElement("details"),summary=document.createElement("summary");summary.textContent=language==="ar"?"اقرأ المقال":"Read article";details.append(summary,body);card.append(details);}root.append(card);}
        if(!articles.length){const empty=document.createElement("p");empty.className="note";empty.textContent=language==="ar"?"لا توجد مقالات منشورة حالياً.":"No articles published yet.";root.append(empty);}
      }catch(error){const empty=document.createElement("p");empty.className="note";empty.textContent=language==="ar"?"تعذّر تحميل المقالات حالياً.":"Articles are temporarily unavailable.";root.replaceChildren(empty);console.error("Public articles could not be loaded",error);}
    }
    async function loadPublicCatalog(){
      if(!adminBackendEnabled)return;
      try{
        const response=await fetch(SITE_API+"/public/catalog",{headers:{apikey:SUPABASE_KEY},cache:"no-store"});
        const data=await response.json();
        if(!response.ok)throw new Error(data.error||"تعذّر تحميل محتوى الموقع.");
        services=data.services.map(item=>({
          icon:item.icon,
          name:[item.name_en,item.name_ar],
          summary:[item.summary_en,item.summary_ar],
          deliverables:[item.deliverables_en,item.deliverables_ar],
          forWho:[item.audience_en,item.audience_ar],
          price:[item.price_en,item.price_ar],
          priceNote:[item.price_note_en,item.price_note_ar]
        }));
        projects=data.projects;
        $("#serviceCatalogStatus").hidden=true;
        $("#projectCatalogStatus").hidden=true;
        renderServices();
        renderProjects(currentFilter);
      }catch(error){
        const message=language==="ar"?"تعذّر الاتصال بمحتوى الإدارة؛ تظهر حالياً النسخة الاحتياطية.":"Could not reach the admin content service; showing the built-in content.";
        for(const selector of ["#serviceCatalogStatus","#projectCatalogStatus"]){const notice=$(selector);notice.textContent=message;notice.hidden=false;}
        console.error("Public catalog could not be loaded",error);
      }
    }
    renderProjects("All");

    const skillSets = {
      Development:["HTML5","CSS3","JavaScript","PHP","SQL","WordPress","WooCommerce","Shopify","Responsive Development"],
      "AI and Technology":["AI Tools","Prompt Engineering","AI-assisted Development","Replit AI","Vibe Coding","AI Content Creation","AI Workflow Concepts"],
      Design:["UI/UX","Canva","Visual Design","Digital Experiences"],
      "Video and 3D":["Adobe Premiere Pro","Autodesk Maya","Video Editing","Motion Graphics","3D Concepts"],
      Business:["Project Management","Digital Entrepreneurship","Creative Strategy","Product Development"]
    };
    const skillNames = {"AI and Technology":"الذكاء الاصطناعي والتقنية",Development:"البرمجة",Design:"التصميم","Video and 3D":"الفيديو و3D",Business:"الأعمال"};
    const skillIcons = {Development:"💻","AI and Technology":"🤖",Design:"🎨","Video and 3D":"🎬",Business:"🚀"};
    const skillsGrid = $("#skillsGrid");
    for (const [group, skills] of Object.entries(skillSets)) {
      const article = document.createElement("article");
      article.className = "card skill-card";
      const title = document.createElement("h3");
      title.textContent = `${skillIcons[group]} ${language === "ar" ? skillNames[group] : group}`;
      const count = document.createElement("p");
      count.className = "note";
      count.textContent = language === "ar" ? `${skills.length} مهارات` : `${skills.length} skills`;
      const tags = document.createElement("div");
      tags.className = "tags";
      for (const skill of skills) { const tag = document.createElement("span"); tag.textContent = skill; tags.append(tag); }
      article.append(title,count,tags);
      skillsGrid.append(article);
    }
    let sphereAngle = 0;
    const orb = $("#orb");
    const skillWords = Object.values(skillSets).flat();
    const orbNodes = skillWords.map((word, index) => {
      const element = document.createElement("span");
      element.textContent = word;
      orb.append(element);
      const y = 1 - 2 * (index + .5) / skillWords.length;
      const radius = Math.sqrt(1 - y * y);
      const angle = index * 2.39996;
      return {element,x:Math.cos(angle)*radius,y,z:Math.sin(angle)*radius};
    });
    function turnOrb() {
      const radius = Math.min(orb.clientWidth * .36, 300);
      const c = Math.cos(sphereAngle), s = Math.sin(sphereAngle);
      for (const dot of orbNodes) {
        const x = dot.x*c - dot.z*s, z = dot.x*s + dot.z*c;
        dot.element.style.transform = `translate(-50%,-50%) translate(${x*radius}px,${dot.y*100}px) scale(${.76+.22*z})`;
        dot.element.style.opacity = String(.25 + .4 * (z + 1));
      }
    }
    let orbVisible = false;
    const reduceOrbMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function animateOrb() { if (orbVisible && !reduceOrbMotion) { sphereAngle += .006; turnOrb(); requestAnimationFrame(animateOrb); } }
    if ("IntersectionObserver" in window) new IntersectionObserver(entries => {
      orbVisible = entries[0].isIntersecting;
      if (orbVisible) requestAnimationFrame(animateOrb);
    }).observe(orb);
    turnOrb(); addEventListener("resize",turnOrb);

    const builderOptions = {
      Website:["Arabic and English","Booking system","Contact form","Admin panel","SEO","3D animation"],
      "Online store":["Product pages","Cart and checkout","Online payment","Shopify","WooCommerce","Arabic and English"],
      "AI assistant":["Chat interface","Answers from your content","Automation","Website integration","Arabic and English"],
      "Mobile game":["3D graphics","Touch controls","Levels","Shop and upgrades","Daily rewards"],
      "Video content":["Reels","Motion graphics","AI video","Subtitles","Thumbnails"],
      "UI/UX design":["Mobile screens","Web screens","Prototype","Brand identity"]
    };
    const builderArabic = {"Website":"موقع","Online store":"متجر إلكتروني","AI assistant":"مساعد ذكي","Mobile game":"لعبة موبايل","Video content":"محتوى فيديو","UI/UX design":"تصميم UI/UX","Arabic and English":"عربي وإنجليزي","Booking system":"نظام حجز","Contact form":"نموذج تواصل","Admin panel":"لوحة تحكم","SEO":"الظهور في جوجل","3D animation":"أنيميشن 3D","Product pages":"صفحات منتجات","Cart and checkout":"سلة ودفع","Online payment":"دفع إلكتروني","Shopify":"Shopify","WooCommerce":"WooCommerce","Chat interface":"واجهة محادثة","Answers from your content":"أجوبة من محتواك","Automation":"أتمتة","Website integration":"ربط مع الموقع","3D graphics":"رسوميات 3D","Touch controls":"تحكم باللمس","Levels":"مراحل","Shop and upgrades":"متجر وتطويرات","Daily rewards":"جوائز يومية","Reels":"ريلز","Motion graphics":"موشن جرافيك","AI video":"فيديو AI","Subtitles":"ترجمة على الشاشة","Thumbnails":"صور مصغرة","Mobile screens":"شاشات موبايل","Web screens":"شاشات ويب","Prototype":"نموذج تفاعلي","Brand identity":"هوية بصرية","As soon as possible":"بأسرع وقت","Within a month":"خلال شهر","Flexible":"مرن","Project request":"طلب مشروع","Type":"النوع","Features":"المزايا","Timeline":"المدة","Notes":"ملاحظات"};
    const builderForm = $("#builderForm");
    const selectedValue = name => builderForm.querySelector(`input[name="${name}"]:checked`)?.value || "";
    function makeChip(type,name,value,checked=false) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = type; input.name = name; input.value = value; input.checked = checked;
      const span = document.createElement("span");
      span.textContent = language === "ar" ? (builderArabic[value] || value) : value;
      label.append(input,span);
      return label;
    }
    function renderBuilder() {
      const type = selectedValue("Kind") || "Website";
      const features = new Set([...builderForm.querySelectorAll('input[name="Feature"]:checked')].map(input => input.value));
      const timeline = selectedValue("When") || "As soon as possible";
      $("#projectTypes").replaceChildren(...Object.keys(builderOptions).map((value,index) => makeChip("radio","Kind",value,index===0 && !selectedValue("Kind") || value===type)));
      $("#featureChoices").replaceChildren(...builderOptions[type].map(value => makeChip("checkbox","Feature",value,features.has(value))));
      $("#timelineChoices").replaceChildren(...["As soon as possible","Within a month","Flexible"].map((value,index) => makeChip("radio","When",value,index===0 && !selectedValue("When") || value===timeline)));
      const picked = [...builderForm.querySelectorAll('input[name="Feature"]:checked')].map(input => language === "ar" ? (builderArabic[input.value] || input.value) : input.value);
      const notes = $("#builderNotes").value.trim();
      const typeName = language === "ar" ? builderArabic[type] : type;
      const timelineName = language === "ar" ? builderArabic[timeline] : timeline;
      const lines = [language==="ar"?"طلب مشروع":"Project request",`${language==="ar"?"النوع":"Type"}: ${typeName}`,`${language==="ar"?"المزايا":"Features"}: ${picked.join(", ") || "-"}`,`${language==="ar"?"المدة":"Timeline"}: ${timelineName}`];
      if(notes) lines.push(`${language==="ar"?"ملاحظات":"Notes"}: ${notes}`);
      $("#builderSummary").value = lines.join("\n");
      $("#builderWhatsApp").href = `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
    }
    builderForm.addEventListener("change",event => {
      if(event.target.name==="Kind") renderBuilder();
      else renderBuilder();
    });
    $("#builderNotes").addEventListener("input",renderBuilder);
    renderBuilder();

    const socialLinks=[["📸","Instagram","https://instagram.com/iFaresBadri","@iFaresBadri"],["🎵","TikTok","https://www.tiktok.com/@iFaresBadri","@iFaresBadri"],["▶️","YouTube","https://www.youtube.com/results?search_query=Fares+Badri","Fares Badri"]];
    function renderSocials(){
      const root=$("#socials");
      root.replaceChildren();
      for(const [icon,name,url,handle] of socialLinks){const link=document.createElement("a");link.className="social";link.href=url;link.target="_blank";link.rel="noopener noreferrer";const emoji=document.createElement("b");emoji.textContent=icon;const label=document.createElement("span");label.textContent=`${name} · ${handle}`;link.append(emoji,label);root.append(link);}
    }

    const closedDays=[5],appointmentTimes=["10:00","12:00","14:00","16:00","18:00","20:00"];
    let unavailableTimes=new Set(),availabilityRequest=0;
    const appointmentTopics=["Website development","Online store","Web application","Mobile application","AI integration","Game development","Video editing","Content creation","UI/UX design","Brand identity","Digital consulting","Technical support","Partnership","Other"];
    const topicsAr=["تطوير موقع","متجر إلكتروني","تطبيق ويب","تطبيق موبايل","تكامل ذكاء اصطناعي","تطوير ألعاب","مونتاج فيديو","صناعة محتوى","تصميم UI/UX","هوية بصرية","استشارة رقمية","دعم فني","شراكة","غير ذلك"];
    const today=new Date();today.setHours(0,0,0,0);
    monthView=new Date(today.getFullYear(),today.getMonth(),1);
    const dateLocale=()=>language==="ar"?"ar-JO-u-nu-latn":"en-GB";
    function formatDate(date){return date.toLocaleDateString(dateLocale(),{weekday:"long",day:"numeric",month:"long",year:"numeric"});}
    function renderCalendar(){const year=monthView.getFullYear(),month=monthView.getMonth();$("#monthLabel").textContent=monthView.toLocaleDateString(dateLocale(),{month:"long",year:"numeric"});const days=$("#days");days.replaceChildren();const weekdayLabels=language==="ar"?["ح","ن","ث","ر","خ","ج","س"]:["Su","Mo","Tu","We","Th","Fr","Sa"];for(const weekday of weekdayLabels){const label=document.createElement("b");label.textContent=weekday;days.append(label);}for(let blank=0;blank<new Date(year,month,1).getDay();blank++)days.append(document.createElement("span"));for(let number=1;number<=new Date(year,month+1,0).getDate();number++){const date=new Date(year,month,number),button=document.createElement("button");button.type="button";button.textContent=String(number);button.disabled=date<today||closedDays.includes(date.getDay());button.className=selectedDay&&date.toDateString()===selectedDay.toDateString()?"selected":"";button.setAttribute("aria-label",formatDate(date));button.addEventListener("click",()=>selectDay(date));days.append(button);}$("#prevMonth").disabled=monthView.getFullYear()===today.getFullYear()&&monthView.getMonth()<=today.getMonth();const maxMonth=new Date(today.getFullYear()+1,today.getMonth(),1);$("#nextMonth").disabled=monthView>=maxMonth;}
    function makeAppointmentChip(type,name,value,labelText){const label=document.createElement("label"),input=document.createElement("input"),span=document.createElement("span");input.type=type;input.name=name;input.value=value;span.textContent=labelText;label.append(input,span);return label;}
    function renderBookingChoices(){const selectedTime=$("#timeChoices input:checked")?.value,selectedTopics=new Set($$("#topicChoices input:checked").map(input=>input.value)),timeRoot=$("#timeChoices"),topicRoot=$("#topicChoices");timeRoot.replaceChildren();topicRoot.replaceChildren();appointmentTimes.forEach((time,index)=>{const chip=makeAppointmentChip("radio","Time",time,language==="ar"?["10:00 ص","12:00 م","2:00 م","4:00 م","6:00 م","8:00 م"][index]:time),input=chip.querySelector("input");input.disabled=unavailableTimes.has(time);input.checked=time===selectedTime&&!input.disabled;chip.classList.toggle("unavailable",input.disabled);if(input.disabled)chip.querySelector("span").textContent+=" · "+(language==="ar"?"محجوز":"Booked");timeRoot.append(chip);});appointmentTopics.forEach((topic,index)=>{const chip=makeAppointmentChip("checkbox","Topic",topic,language==="ar"?topicsAr[index]:topic);chip.querySelector("input").checked=selectedTopics.has(topic);topicRoot.append(chip);});}
    async function loadAvailability(date){const request=++availabilityRequest;unavailableTimes=new Set();renderBookingChoices();const note=$("#availabilityNote");note.textContent=language==="ar"?"جارٍ التحقق من الأوقات المتاحة…":"Checking available times…";try{const iso=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;const response=await fetch(`${SITE_API}/public/availability?date=${encodeURIComponent(iso)}`,{headers:{apikey:SUPABASE_KEY},cache:"no-store"});const data=await response.json();if(!response.ok)throw new Error(data.error||"Availability unavailable");if(request!==availabilityRequest)return;unavailableTimes=new Set(Array.isArray(data.bookedTimes)?data.bookedTimes:[]);renderBookingChoices();const free=appointmentTimes.filter(time=>!unavailableTimes.has(time));note.textContent=free.length?(language==="ar"?`متاح ${free.length} أوقات. الأوقات المحجوزة معطّلة.`:`${free.length} times available. Booked times are disabled.`):(language==="ar"?"كل الأوقات محجوزة لهذا اليوم. اختر يوماً آخر.":"All times are booked for this day. Choose another date.");}catch(error){if(request!==availabilityRequest)return;note.textContent=language==="ar"?"تعذّر تحديث التوفر الآن؛ سيتحقق النظام من التعارض عند إرسال الطلب.":"Live availability is temporarily unavailable; the server will validate the slot when you submit.";console.warn("Availability lookup failed",error);}}
    function selectDay(date){selectedDay=date;unavailableTimes=new Set();$("#pickMessage").hidden=true;$("#bookingDone").hidden=true;$("#bookingForm").hidden=false;$("#selectedDate").textContent=formatDate(date);$$(".steps span").forEach((step,index)=>step.classList.toggle("active",index<2));renderCalendar();loadAvailability(date);$("#bookingForm").scrollIntoView({block:"nearest",behavior:"smooth"});}
    $("#prevMonth").addEventListener("click",()=>{monthView=new Date(monthView.getFullYear(),monthView.getMonth()-1,1);renderCalendar();});
    $("#nextMonth").addEventListener("click",()=>{monthView=new Date(monthView.getFullYear(),monthView.getMonth()+1,1);renderCalendar();});
    renderCalendar();renderBookingChoices();
    $("#bookingForm").addEventListener("submit",async event=>{
      event.preventDefault();
      const form=event.currentTarget;
      if(!form.reportValidity())return;
      const data=new FormData(form),topics=data.getAll("Topic"),button=form.querySelector('button[type="submit"]');
      if(!data.get("Time")||!topics.length){$("#bookingError").textContent=language==="ar"?"اختر الوقت وموضوعاً واحداً على الأقل.":"Choose a time and at least one topic.";return;}
      $("#bookingError").textContent="";
      button.disabled=true;
      try{
        let message;
        if(adminBackendEnabled){
          const response=await fetch(SITE_API+"/bookings",{method:"POST",headers:{"content-type":"application/json","apikey":SUPABASE_KEY},body:JSON.stringify({
            name:data.get("Name"),contact:data.get("Contact"),booking_date:`${selectedDay.getFullYear()}-${String(selectedDay.getMonth()+1).padStart(2,"0")}-${String(selectedDay.getDate()).padStart(2,"0")}`,
            booking_time:data.get("Time"),topics,meeting_method:data.get("Meeting"),budget:data.get("Budget")||"",details:data.get("Details"),
            consent:$("#storageConsent").checked,website:$("#bookingWebsite").value,language
          })});
          const result=await response.json().catch(()=>({error:"تعذّر قراءة استجابة النظام."}));
          if(!response.ok)throw new Error(result.error||"تعذّر حفظ طلب الحجز.");
          message=result.message;
          $("#bookingSaved").textContent=language==="ar"?"تم حفظ الطلب في لوحة الإدارة بعد موافقتك. أرسل الرسالة عبر واتساب؛ لن يتأكد الموعد حتى يتم الرد.":"Your request was saved in the admin dashboard with your consent. Send the WhatsApp message; the appointment is not confirmed until you receive a reply.";
        }else{
          const fields=[[language==="ar"?"التاريخ":"Date",formatDate(selectedDay)],[language==="ar"?"الوقت":"Time",data.get("Time")],[language==="ar"?"الاسم":"Name",data.get("Name")],[language==="ar"?"التواصل":"Contact",data.get("Contact")],[language==="ar"?"الموضوع":"Topic",topics.map(topic=>language==="ar"?(topicsAr[appointmentTopics.indexOf(topic)]||topic):topic).join(", ")],[language==="ar"?"طريقة اللقاء":"Meeting",$("#meetingMethod").selectedOptions[0].textContent],[language==="ar"?"الميزانية":"Budget",data.get("Budget")||"-"],[language==="ar"?"التفاصيل":"Details",data.get("Details")]];
          message=`${language==="ar"?"طلب موعد":"Appointment request"}\n${fields.map(([key,value])=>`${key}: ${value}`).join("\n")}`;
          $("#bookingSaved").textContent=language==="ar"?"لم يُحفظ الطلب على هذا الموقع؛ أرسله عبر واتساب. لا يتأكد الموعد حتى يتم الرد.":"This site did not save your request; send it through WhatsApp. The appointment is not confirmed until you receive a reply.";
        }
        $("#bookingMessage").value=message;
        $("#bookingWhatsApp").href=`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
        $("#bookingForm").hidden=true;$("#bookingDone").hidden=false;
        $$$(".steps span").forEach((step,index)=>step.classList.toggle("active",index<3));
      }catch(error){$("#bookingError").textContent=error instanceof Error?error.message:(language==="ar"?"تعذّر حفظ الطلب. حاول مرة أخرى.":"Could not save your request. Please try again.");}
      finally{button.disabled=false;}
    });
    $("#copyBooking").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#bookingMessage").value);$("#copyBooking").textContent=language==="ar"?"تم النسخ":"Copied";}catch{$("#bookingMessage").focus();$("#bookingMessage").select();}});

    const faqs=[
      ["What services do you offer?","Website and web-app development, online stores, AI integrations, game prototypes, video/content editing, UI/UX, visual identity and digital consulting.","ما الخدمات التي تقدمها؟","تطوير المواقع وتطبيقات الويب والمتاجر وتكاملات الذكاء الاصطناعي ونماذج الألعاب ومونتاج الفيديو وصناعة المحتوى وتصميم UI/UX والهوية البصرية والاستشارات الرقمية."],
      ["How much does a service cost?","The listed JOD ranges are estimates, not binding quotes. A final quote follows a review of scope, content, integrations, timeline and revisions.","كم تكلفة الخدمة؟","الأسعار المعروضة بالدينار الأردني تقديرية وليست عرضاً ملزماً. يصدر السعر النهائي بعد مراجعة النطاق والمحتوى والتكاملات والمدة والتعديلات."],
      ["What is included in the estimate?","Each service card lists a typical scope. Hosting, paid APIs, third-party subscriptions, premium assets and work outside that scope are not included unless agreed.","ماذا يشمل السعر التقديري؟","توضح بطاقة كل خدمة نطاقاً معتاداً. الاستضافة وواجهات API المدفوعة والاشتراكات الخارجية والأصول المدفوعة والعمل خارج النطاق لا يشملها السعر إلا باتفاق."],
      ["How do I request a quote?","Use the WhatsApp button on the relevant service card or the project builder. Add your requirements and I will review them before confirming price and timing.","كيف أطلب عرض سعر؟","استخدم زر واتساب في بطاقة الخدمة المناسبة أو مُجهّز طلب المشروع. أضف متطلباتك وسأراجعها قبل تأكيد السعر والمدة."],
      ["How do I book a consultation?","Choose an available day, select a time and one or more topics, then prepare and send the request through WhatsApp.","كيف أحجز استشارة؟","اختر يوماً متاحاً ووقتاً وموضوعاً واحداً أو أكثر، ثم جهّز الطلب وأرسله عبر واتساب."],
      ["Is my appointment confirmed automatically?","No. The calendar prepares a request only; the appointment is confirmed after a reply and mutual agreement.","هل يتأكد الموعد تلقائياً؟","لا. التقويم يجهّز طلباً فقط؛ يتأكد الموعد بعد الرد والاتفاق بيننا."],
      ["Can we meet on Google Meet or Zoom?","Yes. Choose Google Meet or Zoom in the form. A meeting link is shared after the time is confirmed.","هل يمكن الاجتماع عبر Google Meet أو Zoom؟","نعم. اختر Google Meet أو Zoom في النموذج، ويُرسل رابط الاجتماع بعد تأكيد الموعد."],
      ["Can I choose a phone call or messages instead?","Yes. The booking form also offers a phone call or written messages.","هل يمكن اختيار مكالمة هاتفية أو رسائل؟","نعم. يتضمن نموذج الحجز أيضاً مكالمة هاتفية أو رسائل مكتوبة."],
      ["Which days and times are available?","The calendar shows available dates up to one year ahead. Fridays are currently closed; displayed times are preferred times, not live availability.","ما الأيام والأوقات المتاحة؟","يعرض التقويم التواريخ المتاحة لمدة سنة. الجمعة مغلقة حالياً؛ والأوقات المعروضة أوقات مفضلة وليست توفراً مباشراً."],
      ["How should I describe my project?","Share the goal, audience, required features, examples you like, budget range and desired timeline. Avoid sending passwords or sensitive data.","كيف أشرح مشروعي؟","اذكر الهدف والجمهور والمزايا المطلوبة وأمثلة تعجبك والميزانية والمدة. تجنب إرسال كلمات المرور أو البيانات الحساسة."],
      ["How long does delivery take?","Timing depends on the project scope and is agreed before work starts. A small prototype generally takes less time than a custom store or full product.","كم يستغرق التنفيذ؟","تعتمد المدة على نطاق المشروع ونتفق عليها قبل البدء. النموذج الأولي الصغير عادة أسرع من متجر مخصص أو منتج كامل."],
      ["How many revisions are included?","The listed service scope describes the typical revision allowance. Additional revisions or scope changes may affect price and timing.","كم جولة تعديل يشمل العمل؟","يوضح نطاق الخدمة عدد جولات التعديل المعتادة. قد تؤثر التعديلات الإضافية أو تغييرات النطاق على السعر والمدة."],
      ["Do you work with clients outside Jordan?","Yes. Remote work and online meetings are possible. Estimates are shown in JOD; any payment method or currency is agreed directly.","هل تعمل مع عملاء خارج الأردن؟","نعم. يمكن تنفيذ العمل والاجتماعات عن بُعد. الأسعار بالدينار الأردني، ونتفق مباشرة على العملة وطريقة الدفع."],
      ["Do you offer ongoing maintenance?","Maintenance and ongoing support can be discussed and priced separately based on the platform and response needs.","هل تقدم صيانة مستمرة؟","يمكن مناقشة الصيانة والدعم المستمر وتسعيرهما بشكل منفصل حسب المنصة واحتياجات الاستجابة."],
      ["Do you provide hosting or domain names?","Hosting and domains are third-party services. I can advise on setup; recurring provider charges are paid separately by the site owner.","هل توفر الاستضافة واسم النطاق؟","الاستضافة والنطاق خدمات خارجية. يمكنني المساعدة في الإعداد، أما الرسوم المتكررة فيدفعها مالك الموقع لمزود الخدمة."],
      ["Are AI provider costs included?","No. Usage fees for AI APIs or other paid providers are separate and should be owned and monitored by the client.","هل رسوم مزودي الذكاء الاصطناعي مشمولة؟","لا. رسوم استخدام واجهات AI أو الخدمات المدفوعة منفصلة، ومن الأفضل أن تكون باسم العميل وتحت متابعته."],
      ["Does this site store my booking or contact details?","On the static GitHub Pages version, requests are not stored. On the admin-enabled site, details are stored only after you consent and are managed in the private dashboard.","هل يحفظ الموقع بيانات الحجز أو التواصل؟","نسخة GitHub Pages الثابتة لا تحفظ الطلبات. في نسخة الإدارة، تُحفظ البيانات فقط بعد موافقتك وتُدار من لوحة خاصة."],
      ["How can I support your work?","Use the separate Ko-fi support link in the social section. Instagram, TikTok and YouTube are listed there as social channels.","كيف يمكنني دعم عملي؟","استخدم رابط Ko-fi المنفصل في قسم الحسابات. وتجد هناك حساباتي على إنستغرام وتيك توك ويوتيوب."],
      ["Can you guarantee a site is impossible to hack?","No website can be guaranteed unhackable. This static site minimizes data collection and uses browser security policy, but hosting and account security also depend on the provider and account settings.","هل تضمن أن الموقع لا يمكن اختراقه؟","لا يمكن ضمان أن أي موقع محصن تماماً من الاختراق. يقلل هذا الموقع الثابت جمع البيانات ويستخدم سياسات حماية للمتصفح، لكن أمان الاستضافة والحساب يعتمد أيضاً على المزود وإعدادات الحساب."],
      ["How do I contact you if my project is unusual?","Choose Other in the booking topics or send a short description through the project request button; I will let you know whether it fits.","كيف أتواصل إذا كان مشروعي مختلفاً؟","اختر غير ذلك في مواضيع الحجز أو أرسل وصفاً مختصراً عبر زر طلب المشروع، وسأخبرك إن كان مناسباً."]
    ];
    function renderFaq(query=""){const root=$("#faqList");root.replaceChildren();let matches=0;for(const faq of faqs){const question=faq[language==="ar"?2:0],answer=faq[language==="ar"?3:1];if(!`${question} ${answer}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))continue;const details=document.createElement("details"),summary=document.createElement("summary"),paragraph=document.createElement("p");summary.textContent=question;paragraph.className="muted";paragraph.textContent=answer;details.append(summary,paragraph);root.append(details);matches++;}if(!matches){const empty=document.createElement("p");empty.className="muted";empty.textContent=language==="ar"?"لا توجد أسئلة تطابق بحثك.":"No questions match your search.";root.append(empty);}}
    $("#faqSearch").addEventListener("input",event=>renderFaq(event.target.value));
    function setSupport(open){$("#supportPanel").hidden=!open;$("#supportOpen").hidden=open;if(open)$("#faqSearch").focus();}
    $("#supportOpen").addEventListener("click",()=>setSupport(true));$("#supportClose").addEventListener("click",()=>setSupport(false));
    $$("[data-support-close]").forEach(link=>link.addEventListener("click",()=>setSupport(false)));
    $$("[data-support-open]").forEach(button=>button.addEventListener("click",()=>setSupport(true)));
    document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!$("#supportPanel").hidden)setSupport(false);});
    $("#supportForm").addEventListener("submit",event=>{event.preventDefault();const form=event.currentTarget;if(!form.reportValidity())return;const type=$("#supportType").selectedOptions[0].textContent,name=$("#supportName").value.trim(),contact=$("#supportContact").value.trim(),message=$("#supportText").value.trim(),text=`${language==="ar"?"طلب دعم":"Support request"}\n${language==="ar"?"النوع":"Type"}: ${type}\n${language==="ar"?"الاسم":"Name"}: ${name}\n${language==="ar"?"التواصل":"Contact"}: ${contact}\n${language==="ar"?"الرسالة":"Message"}: ${message}`;const link=document.createElement("a");link.className="btn primary";link.target="_blank";link.rel="noopener noreferrer";link.href=`https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;link.textContent=language==="ar"?"إرسال الطلب عبر واتساب":"Send request on WhatsApp";$("#supportStatus").replaceChildren(link);});

    const canvas=$("#particleCanvas"),context=canvas.getContext("2d",{alpha:true}),reduceMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
    let particles=[],pointer={x:-9999,y:-9999},frame;
    function resizeCanvas(){const rect=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(rect.width*ratio);canvas.height=Math.round(rect.height*ratio);context.setTransform(ratio,0,0,ratio,0,0);particles=Array.from({length:innerWidth<650?65:115},()=>({x:Math.random()*rect.width,y:Math.random()*rect.height,vx:(Math.random()-.5)*.55,vy:(Math.random()-.5)*.55}));drawParticles();}
    function drawParticles(){const {width,height}=canvas.getBoundingClientRect();context.clearRect(0,0,width,height);for(let i=0;i<particles.length;i++){const point=particles[i],dx=pointer.x-point.x,dy=pointer.y-point.y,distance=Math.hypot(dx,dy);if(distance<110&&distance>0){point.vx-=dx/distance*.035;point.vy-=dy/distance*.035;}point.vx=Math.max(-1.1,Math.min(1.1,point.vx*.992));point.vy=Math.max(-1.1,Math.min(1.1,point.vy*.992));point.x+=point.vx;point.y+=point.vy;if(point.x<0||point.x>width)point.vx*=-1;if(point.y<0||point.y>height)point.vy*=-1;context.fillStyle=i%6===0?"#968bff":"#cdd2e1";context.globalAlpha=.68;context.fillRect(point.x,point.y,2,2);for(let j=i+1;j<particles.length;j++){const other=particles[j],distance=Math.hypot(point.x-other.x,point.y-other.y);if(distance<78){context.strokeStyle="#968bff";context.globalAlpha=(1-distance/78)*.17;context.beginPath();context.moveTo(point.x,point.y);context.lineTo(other.x,other.y);context.stroke();}}}context.globalAlpha=1;if(!reduceMotion)frame=requestAnimationFrame(drawParticles);}
    $("#home").addEventListener("pointermove",event=>{const rect=canvas.getBoundingClientRect();pointer={x:event.clientX-rect.left,y:event.clientY-rect.top};});
    $("#home").addEventListener("pointerleave",()=>{pointer={x:-9999,y:-9999};});
    addEventListener("resize",()=>{cancelAnimationFrame(frame);resizeCanvas();});
    if("IntersectionObserver"in window){new IntersectionObserver(entries=>{if(entries[0].isIntersecting&&!reduceMotion&&!frame)drawParticles();else if(!entries[0].isIntersecting){cancelAnimationFrame(frame);frame=undefined;}}).observe($("#home"));}
    resizeCanvas();
    if("IntersectionObserver"in window){const activeNav=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)$$('#nav a').forEach(link=>link.classList.toggle("active",link.hash===`#${entry.target.id}`));}),{rootMargin:"-42% 0px -52% 0px"});$$("main section").forEach(section=>activeNav.observe(section));}
    renderSocials();renderFaq();
    setLanguage("ar");
    loadPublicCatalog();
    loadPublicArticles();