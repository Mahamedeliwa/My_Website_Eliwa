(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  /* ---------- Theme + language ---------- */
  var MSG = {
    en: {
      fill: "Please fill in your name, email and a short brief.",
      preview: "Preview build — this form is not connected yet. Your brief was not sent.",
      sending: "Sending…",
      ok: "Brief received. We'll get back to you soon.",
      err: "Something went wrong while sending. Please try again."
    },
    ar: {
      fill: "من فضلك املأ الاسم والإيميل ونبذة قصيرة.",
      preview: "نسخة معاينة — الفورم مش مربوط لسه، وطلبك ما اتبعتش.",
      sending: "جاري الإرسال…",
      ok: "وصلنا طلبك. هنرجعلك قريب.",
      err: "حصلت مشكلة أثناء الإرسال. حاول تاني."
    }
  };
  function lang() { return root.lang === "ar" ? "ar" : "en"; }

  function applyLang(l) {
    root.lang = l;
    root.dir = l === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-en]").forEach(function (el) {
      var v = el.getAttribute(l === "ar" ? "data-ar" : "data-en");
      if (v !== null) el.textContent = v;
    });
    document.querySelectorAll("[data-ph-en]").forEach(function (el) {
      el.placeholder = el.getAttribute(l === "ar" ? "data-ph-ar" : "data-ph-en") || "";
    });
    var lt = document.getElementById("langToggle");
    if (lt) lt.textContent = l === "ar" ? "EN" : "AR";
    try { localStorage.setItem("meda-lang", l); } catch (e) {}
  }
  function applyTheme(t) {
    root.dataset.theme = t;
    try { localStorage.setItem("meda-theme", t); } catch (e) {}
  }
  applyLang(lang());

  function stripParams(){try{var u=new URL(location.href);u.searchParams.delete("theme");u.searchParams.delete("lang");history.replaceState(null,"",u);}catch(e){}}
  var langToggle = document.getElementById("langToggle");
  if (langToggle) langToggle.addEventListener("click", function () {
    stripParams(); applyLang(lang() === "ar" ? "en" : "ar");
  });
  var themeToggle = document.getElementById("themeToggle");
  if (themeToggle) themeToggle.addEventListener("click", function () {
    stripParams(); applyTheme(root.dataset.theme === "light" ? "dark" : "light");
  });

  /* ---------- Nav state + scroll progress ---------- */
  var nav = document.getElementById("nav");
  var progress = document.getElementById("progress");
  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle("scrolled", y > 24);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var burger = document.getElementById("burger");
  var actions = document.getElementById("navActions");
  if (burger && actions) {
    burger.addEventListener("click", function () {
      var open = actions.classList.toggle("open");
      burger.setAttribute("aria-expanded", open);
    });
    actions.addEventListener("click", function (e) {
      if (e.target.tagName === "A") actions.classList.remove("open");
    });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Animated counters ---------- */
  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10) || 0;
    if (reduced) { el.textContent = target; return; }
    var start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { animateCount(entry.target); cio.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(animateCount);
  }

  /* ---------- Light parallax ---------- */
  if (!reduced) {
    var layers = document.querySelectorAll("[data-parallax]");
    var ticking = false;
    function parallax() {
      var y = window.scrollY;
      layers.forEach(function (el) {
        var speed = parseFloat(el.getAttribute("data-parallax")) || 0;
        el.style.translate = "0 " + (y * speed).toFixed(1) + "px";
      });
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { requestAnimationFrame(parallax); ticking = true; }
    }, { passive: true });
  }

  /* ---------- Contact form (Supabase leads, insert-only) ---------- */
  var form = document.getElementById("contactForm");
  if (form) {
    var note = document.getElementById("formNote");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var m = MSG[lang()];
      var data = Object.fromEntries(new FormData(form).entries());
      if (!data.name || !data.email || !data.message) {
        note.textContent = m.fill;
        note.className = "form-note err";
        return;
      }
      var cfg = window.MEDA_CONFIG || {};
      if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
        note.textContent = m.preview;
        note.className = "form-note";
        return;
      }
      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      note.textContent = m.sending;
      note.className = "form-note";
      fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + (cfg.leadsTable || "leads"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": cfg.supabaseAnonKey,
          "Authorization": "Bearer " + cfg.supabaseAnonKey,
          "Prefer": "return=minimal"
        },
        body: JSON.stringify({
          name: data.name, email: data.email, company: data.company || null,
          interest: data.interest, message: data.message, source: "meda-website-v3"
        })
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        note.textContent = MSG[lang()].ok;
        note.className = "form-note ok";
        form.reset();
      }).catch(function () {
        note.textContent = MSG[lang()].err;
        note.className = "form-note err";
      }).finally(function () { btn.disabled = false; });
    });
  }


  /* ---------- v3: Interactive CV drawer ---------- */
  var DRAWER = {
    engineering:{k:{en:"Journey · 01",ar:"الرحلة · 01"},t:{en:"Mechanical Engineering",ar:"الهندسة الميكانيكية"},s:{en:"The foundation",ar:"الأساس"},b:{en:"Systems thinking: how things actually work, where they break, and how to make them reliable. The engineering mindset still runs every system Mohamed builds.",ar:"تفكير بالأنظمة: الحاجة بتشتغل إزاي فعلاً، وبتتكسر فين، وإزاي نخليها يعتمد عليها. عقلية المهندس لسه بتدير كل نظام بيبنيه محمد."},note:{en:"University, graduation year and certificates — to be added by Mohamed.",ar:"الجامعة وسنة التخرج والشهادات — هيضيفها محمد."}},
    sales:{k:{en:"Journey · 02",ar:"الرحلة · 02"},t:{en:"Industrial B2B Sales",ar:"المبيعات الصناعية B2B"},s:{en:"Pipelines, not luck",ar:"بايبلاين، مش حظ"},b:{en:"Years of industrial B2B sales and business development: opening pipelines, qualifying real clients, and follow-up discipline that turns conversations into revenue.",ar:"سنين مبيعات صناعية B2B وتطوير أعمال: فتح بايبلاين، تأهيل عملاء حقيقيين، وانضباط متابعة بيحوّل الكلام لإيرادات."},note:{en:"Companies, roles and dates — slots ready for Mohamed's real history.",ar:"الشركات والأدوار والتواريخ — خانات جاهزة لتاريخ محمد الحقيقي."}},
    marketing:{k:{en:"Journey · 03",ar:"الرحلة · 03"},t:{en:"Marketing & Personal Business",ar:"التسويق والبيزنس الشخصي"},s:{en:"Offers built from scratch",ar:"عروض اتبنت من الصفر"},b:{en:"Marketing and personal business alongside sales: building offers, brands and revenue from zero — the full picture of how a business actually grows.",ar:"تسويق وبيزنس شخصي جنب المبيعات: بناء عروض وبراندات وإيرادات من الصفر — الصورة الكاملة للبيزنس بيكبر إزاي فعلاً."},note:{en:"Projects and results — to be added by Mohamed.",ar:"المشاريع والنتائج — هيضيفها محمد."}},
    meda:{k:{en:"Journey · 04",ar:"الرحلة · 04"},t:{en:"Founder — MEDA's",ar:"مؤسس MEDA's"},s:{en:"Mohamed Eliwa's Digital Agents",ar:"وكلاء محمد عليوة الرقميون"},b:{en:"Now directing a named team of digital agents — architecture, coordination, operations, research and media — with human approval on everything that ships.",ar:"دلوقتي بيقود فريق وكلاء رقميين بأسماء وأدوار — معمارية وتنسيق وعمليات وبحث وميديا — وبموافقة إنسانية على كل حاجة بتطلع."},img:"assets/optimo.webp",note:{en:"Live work is published on the Interactive Environment wall.",ar:"الشغل الحي بيتنشر على حائط البيئة التفاعلية."}},
    pipe1:{k:{en:"Pipeline · 01",ar:"بايبلاين · 01"},t:{en:"Strategic Partnerships",ar:"شراكات استراتيجية"},s:{en:"Growth through allies",ar:"نمو عن طريق حلفاء"},b:{en:"Partnerships that open doors advertising cannot: complementary players, shared clients, shared credibility.",ar:"شراكات بتفتح أبواب الإعلانات ما تعرفش تفتحها: لاعبين مكملين، عملاء مشتركين، ومصداقية مشتركة."}},
    pipe2:{k:{en:"Pipeline · 02",ar:"بايبلاين · 02"},t:{en:"Tenders & Bids",ar:"مناقصات وتندرات"},s:{en:"Structured, winnable",ar:"منظمة وقابلة للفوز"},b:{en:"Reading tender pipelines early, qualifying hard, and bidding only where the win is realistic.",ar:"قراءة المناقصات بدري، تأهيل صارم، وتقديم بس في اللي الفوز فيه واقعي."}},
    pipe3:{k:{en:"Pipeline · 03",ar:"بايبلاين · 03"},t:{en:"Direct B2B",ar:"B2B مباشر"},s:{en:"Account by account",ar:"حساب حساب"},b:{en:"Direct industrial account development: the right factories, the right people, the right timing.",ar:"تطوير حسابات صناعية مباشرة: المصانع الصح، الناس الصح، التوقيت الصح."}},
    pipe4:{k:{en:"Pipeline · 04",ar:"بايبلاين · 04"},t:{en:"Industrial Directories",ar:"أدلة صناعية"},s:{en:"Maps of the market",ar:"خرائط السوق"},b:{en:"Industrial directories and factory guides as market maps — who exists, who buys, who decides.",ar:"الأدلة الصناعية وأدلة المصانع كخرائط للسوق — مين موجود، مين بيشتري، مين بيقرر."}},
    pipe5:{k:{en:"Pipeline · 05",ar:"بايبلاين · 05"},t:{en:"Exhibitions & Events",ar:"معارض وفعاليات"},s:{en:"Where the industry gathers",ar:"حيث الصناعة بتتجمع"},b:{en:"Exhibitions as pipeline: preparation before, conversations during, disciplined follow-up after.",ar:"المعارض كبايبلاين: تجهيز قبل، محادثات أثناء، ومتابعة منضبطة بعد."}},
    pipe6:{k:{en:"Pipeline · 06",ar:"بايبلاين · 06"},t:{en:"Distributors & Agents",ar:"موزعين ووكلاء"},s:{en:"Reach without headcount",ar:"انتشار من غير فريق كبير"},b:{en:"Building distributor and agent networks that extend reach into markets a small team cannot cover alone.",ar:"بناء شبكات موزعين ووكلاء توسّع الانتشار لأسواق فريق صغير ما يقدرش يغطيها لوحده."}},
    slot:{k:{en:"Experience slot",ar:"خانة خبرة"},t:{en:"Company details coming",ar:"تفاصيل الشركة قريباً"},s:{en:"Reserved for Mohamed's real history",ar:"محجوزة لتاريخ محمد الحقيقي"},b:{en:"This panel is the template: company logo, photos of the work, role, dates and a short brief — filled with real data, never invented.",ar:"البانل ده هو القالب: لوجو الشركة، صور الشغل، الدور، التواريخ ونبذة قصيرة — بيانات حقيقية، مش مخترعة."},note:{en:"Waiting on: company name, logo, role, period, photos.",ar:"مستنيين: اسم الشركة، اللوجو، الدور، الفترة، الصور."}}
  };
  var drawerEl=null, backdropEl=null, lastFocus=null;
  function buildDrawer(){
    backdropEl=document.createElement("div"); backdropEl.className="drawer-backdrop";
    drawerEl=document.createElement("aside"); drawerEl.className="drawer"; drawerEl.setAttribute("role","dialog"); drawerEl.setAttribute("aria-modal","true");
    document.body.appendChild(backdropEl); document.body.appendChild(drawerEl);
    backdropEl.addEventListener("click",closeDrawer);
  }
  function openDrawer(key){
    var d=DRAWER[key]; if(!d) return;
    if(!drawerEl) buildDrawer();
    lastFocus=document.activeElement;
    var l=lang();
    drawerEl.innerHTML=
      '<button class="drawer-close" type="button" aria-label="Close">✕</button>'+
      '<div class="drawer-logo">'+(d.img?'<img src="'+d.img+'" alt="">':(l==="ar"?"لوجو":"LOGO"))+'</div>'+
      '<h3>'+d.t[l]+'</h3>'+
      '<p class="drawer-sub">'+d.s[l]+'</p><p class="body">'+d.b[l]+'</p>'+
      '<div class="drawer-gallery"><figure>'+(l==="ar"?"صورة":"PHOTO")+'</figure><figure>'+(l==="ar"?"صورة":"PHOTO")+'</figure></div>'+
      (d.note?'<p class="drawer-note">'+d.note[l]+'</p>':"");
    drawerEl.querySelector(".drawer-close").addEventListener("click",closeDrawer);
    requestAnimationFrame(function(){ backdropEl.classList.add("open"); drawerEl.classList.add("open"); document.body.classList.add("locked"); drawerEl.querySelector(".drawer-close").focus(); });
  }
  function closeDrawer(){
    if(!drawerEl) return;
    backdropEl.classList.remove("open"); drawerEl.classList.remove("open"); document.body.classList.remove("locked");
    if(lastFocus&&lastFocus.focus) lastFocus.focus();
  }
  document.querySelectorAll("[data-drawer]").forEach(function(el){
    el.addEventListener("click",function(){ openDrawer(el.getAttribute("data-drawer")); });
  });

  /* ---------- v3: Hidden environment — 4 logo presses ---------- */
  var popupEl=null;
  function buildPopup(){
    popupEl=document.createElement("div"); popupEl.className="gate-popup-backdrop";
    popupEl.innerHTML='<div class="gate-popup" role="dialog" aria-modal="true">'+
      '<img src="assets/meda-logo.png" alt="">'+
      '<h3 data-en="The hidden environment" data-ar="البيئة المخفية"></h3>'+
      '<p data-en="Private entrance — sign-in is being prepared. This door opens soon." data-ar="مدخل خاص — تسجيل الدخول قيد التجهيز. الباب ده هيفتح قريباً."></p>'+
      '<button class="btn btn-gold" type="button" data-en="Back to the site" data-ar="رجوع للموقع"></button></div>';
    document.body.appendChild(popupEl);
    popupEl.addEventListener("click",function(e){ if(e.target===popupEl) closePopup(); });
    popupEl.querySelector("button").addEventListener("click",closePopup);
  }
  function openPopup(){
    if(!popupEl) buildPopup();
    applyLang(lang());
    requestAnimationFrame(function(){ popupEl.classList.add("open"); document.body.classList.add("locked"); popupEl.querySelector("button").focus(); });
  }
  function closePopup(){ if(popupEl){ popupEl.classList.remove("open"); document.body.classList.remove("locked"); } }
  document.querySelectorAll(".brand").forEach(function(brand){
    var clicks=0, timer=null;
    brand.addEventListener("click",function(e){
      e.preventDefault();
      clicks++;
      clearTimeout(timer);
      if(clicks>=4){ clicks=0; openPopup(); return; }
      var href=brand.getAttribute("href")||"index.html";
      timer=setTimeout(function(){ clicks=0; window.location.href=href; },650);
    });
  });
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"){ closeDrawer(); closePopup(); }
  });


  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();

/* ---------- v4: Interactive CV (scoped to body.cvx) ---------- */
(function () {
  "use strict";
  if (!document.body.classList.contains("cvx")) return;
  var root = document.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function L() { return root.lang === "ar" ? "ar" : "en"; }
  function t(o) { return o[L()] || o.en; }

  /* Page-1 entrance: JS-triggered so it always plays visibly (Mohamed explicitly wants it; ignore reduced-motion here) */
  var s1 = document.querySelector(".cvx-s1");
  if (s1) {
    s1.classList.add("cvx-prep");
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      s1.classList.add("cvx-play");
      setTimeout(function () { s1.classList.remove("cvx-prep"); }, 3800);
    }); });
  }

  /* Arch hero photo rotator: 3 real photos, crossfade + Ken Burns, 3s */
  var arch = document.getElementById("cvxArch");
  if (arch) {
    var imgs = Array.prototype.slice.call(arch.querySelectorAll(".cvx-arch-img"));
    var archDots = Array.prototype.slice.call(document.querySelectorAll("[data-arch-dot]"));
    var N = imgs.length, idx = 0, timer = null;
    function show(i) {
      idx = ((i % N) + N) % N;
      imgs.forEach(function (im, j) { im.classList.toggle("is-on", j === idx); });
      archDots.forEach(function (d, j) { d.classList.toggle("is-on", j === idx); });
      arch.dataset.front = idx;
    }
    function step() { show(idx + 1); }
    /* dwell: first photo 7s, then 5s each (manual click resets at 5s) */
    function schedule(ms) {
      if (timer) clearTimeout(timer);
      arch.style.setProperty("--dwell", (ms / 1000) + "s");
      var dotsEl = document.querySelector(".cvx-arch-dots");
      if (dotsEl) dotsEl.style.setProperty("--dwell", (ms / 1000) + "s");
      timer = setTimeout(function tick() {
        if (document.hidden) { timer = setTimeout(tick, 1000); return; }
        schedule(5000); step();
      }, ms);
    }
    function restart() { schedule(5000); }
    show(0); schedule(7000);
    arch.addEventListener("click", function () { restart(); step(); });
    archDots.forEach(function (d) { d.addEventListener("click", function () { restart(); show(parseInt(d.getAttribute("data-arch-dot"), 10)); }); });
  }

  /* Screen mini-map */
  var dots = document.querySelectorAll("[data-cvx-dot]");
  if ("IntersectionObserver" in window) {
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) dots.forEach(function (d) { d.classList.toggle("on", d.getAttribute("data-cvx-dot") === e.target.getAttribute("data-cvx-screen")); }); });
    }, { threshold: 0.35 });
    document.querySelectorAll("[data-cvx-screen]").forEach(function (s) { sio.observe(s); });
  }

  /* Environments: selection = coordinates, element becomes the place */
  var Q = { en: "? — question for Mohamed", ar: "؟ — سؤال لمحمد" };
  function companySlots() {
    return [
      { b: { en: "Capability he walked out with", ar: "القدرة اللي خرج بيها" }, q: Q },
      { b: { en: "A number that proves it", ar: "رقم يثبتها" }, q: Q },
      { b: { en: "Client type he can now reach", ar: "نوع العميل اللي بقى يوصل له" }, q: Q }
    ];
  }
  var ZONES = {
    solar: { en: "Solar Energy", ar: "طاقة شمسية" }, outdoor: { en: "Outdoor Advertising", ar: "إعلانات خارجية" },
    realestate: { en: "Real Estate", ar: "عقارات" }, retail: { en: "Retail", ar: "ريتيل" },
    digital: { en: "Digital Marketing", ar: "تسويق رقمي" }, leadgen: { en: "Lead Generation & CRM", ar: "Lead Generation و CRM" }
  };
  function slot(bEn,bAr,vEn,vAr){return{b:{en:bEn,ar:bAr},v:{en:vEn,ar:vAr}};}
  var ENV = {
    europa:{screen:3,name:{en:"Europa Solar",ar:"أوروبا سولار"},role:{en:"Sales Executive · Aug 2025–Aug 2026 · Shibin El-Kom",ar:"تنفيذي مبيعات · أغسطس 2025–أغسطس 2026 · شبين الكوم"},fact:ZONES.solar,photos:true,logoQ:true,slots:[
      slot("Capability he walked out with","القدرة اللي خرج بيها","CRM design + Apps Script automation — lead scoring, WhatsApp shortcuts, stage history, duplicate prevention, reminders — adopted company-wide","تصميم CRM + أتمتة Apps Script — تقييم عملاء، اختصارات واتساب، تاريخ مراحل، منع تكرار، تنبيهات — اتعممت على الشركة كلها"),
      slot("The number","الرقم","~420 active leads managed · 10+ contracts signed","حوالي 420 عميل محتمل نشط · +10 عقود موقعة"),
      slot("Client type he can now reach","نوع العميل اللي بقى يوصل له","Residential + commercial solar buyers","عملاء طاقة شمسية سكني وتجاري")]},
    srgroup:{screen:3,name:{en:"SR-Group",ar:"SR-Group"},role:{en:"Sales Representative · Aug 2020–Feb 2024 · Shibin El-Kom / Benha / Tanta",ar:"مندوب مبيعات · أغسطس 2020–فبراير 2024 · شبين الكوم / بنها / طنطا"},fact:ZONES.outdoor,photos:true,logoQ:true,slots:[
      slot("Capability he walked out with","القدرة اللي خرج بيها","Full-cycle ROI selling — prospecting to renewal, with zero company marketing or CRM support","بيع ROI بدورة كاملة — من التنقيب للتجديد، من غير أي دعم تسويق أو CRM من الشركة"),
      slot("The number","الرقم","EGP 400,000 — largest single contract in agency history · SME renewals >40%","400,000 جنيه — أكبر عقد في تاريخ الوكالة · تجديدات SME أكتر من 40%"),
      slot("Client type he can now reach","نوع العميل اللي بقى يوصل له","SMEs across 3 governorates","شركات صغيرة ومتوسطة في 3 محافظات")]},
    makkawy:{screen:3,name:{en:"Makkawy Real Estate",ar:"مكاوي للاستثمار العقاري"},role:{en:"Sales Agent · Oct 2024–Jan 2025 · Shibin El-Kom",ar:"وكيل مبيعات · أكتوبر 2024–يناير 2025 · شبين الكوم"},fact:ZONES.realestate,photos:true,logoQ:true,slots:[
      slot("Capability he walked out with","القدرة اللي خرج بيها","Consultative comparison selling across concurrent developments","بيع استشاري بالمقارنة بين مشروعات متزامنة"),
      slot("The number","الرقم","Closed a residential unit within 3 months","قفل وحدة سكنية في 3 شهور"),
      slot("Client type he can now reach","نوع العميل اللي بقى يوصل له","Delta buyers of off-plan Greater Cairo + North Coast — across the trust/distance gap","مشترين من الدلتا لمشروعات القاهرة الكبرى والساحل الشمالي — عبر فجوة الثقة والمسافة")]},
    agayeb:{screen:3,name:{en:"Agayeb Sports Wear",ar:"عجايب للملابس الرياضية"},role:{en:"Retail Sales Associate · Jan 2018–Jan 2020 · Shibin El-Kom",ar:"مبيعات ريتيل · يناير 2018–يناير 2020 · شبين الكوم"},fact:ZONES.retail,photos:true,logoQ:true,slots:[
      slot("Capability he walked out with","القدرة اللي خرج بيها","High-volume face-to-face selling, multi-branch","بيع مباشر بحجم عالي، في فروع متعددة"),
      slot("The number","الرقم","30–40 customer interactions/day · daily sales >EGP 6,000 vs EGP 300 average item","30–40 تفاعل عميل يومياً · مبيعات يومية أكتر من 6,000 جنيه مقابل متوسط قطعة 300 جنيه"),
      slot("Client type he can now reach","نوع العميل اللي بقى يوصل له","Walk-in retail customers","عملاء ريتيل مباشرين")]},
    se:{screen:3,name:{en:"SE Digital Agency",ar:"SE Digital Agency"},role:{en:"Sales Team Leader · Sep 2026–Present · Heliopolis, Cairo",ar:"قائد فريق مبيعات · سبتمبر 2026–حالياً · مصر الجديدة، القاهرة"},fact:ZONES.leadgen,photos:true,logoQ:true,slots:[
      slot("Capability he walked out with","القدرة اللي خرج بيها","Leading a sales team; managing the B2B pipeline for digital marketing services","قيادة فريق مبيعات وإدارة بايبلاين B2B لخدمات التسويق الرقمي"),
      slot("The number","الرقم","? — question for Mohamed","؟ — سؤال لمحمد"),
      slot("Client type he can now reach","نوع العميل اللي بقى يوصل له","Businesses buying digital marketing services","شركات بتشتري خدمات تسويق رقمي")]},
    meda:{screen:3,name:{en:"MEDA's",ar:"MEDA's"},role:{en:"Founder — Mohamed Eliwa's Digital Agents",ar:"المؤسس — وكلاء محمد عليوة الرقميون"},fact:ZONES.digital,photos:true,logo:"assets/meda-logo.png",slots:[
      slot("Capability","القدرة","Directing a named team of digital agents with human approval on everything that ships","قيادة فريق وكلاء رقميين بأسماء وأدوار وبموافقة إنسانية على كل حاجة بتطلع"),
      slot("The number","الرقم","? — question for Mohamed","؟ — سؤال لمحمد"),
      slot("Client type","نوع العميل","? — question for Mohamed","؟ — سؤال لمحمد")]},
    "project-crm":{screen:4,name:{en:"CRM & AI Proposal Tools",ar:"أدوات CRM ومقترحات ذكاء اصطناعي"},role:{en:"Internal tools, built by vibe-coding",ar:"أدوات داخلية، اتبنت بالـvibe-coding"},fact:{en:"Projects",ar:"المشاريع"},photos:true,logoQ:true,slots:[
      slot("What it is","إيه ده","Custom CRM on Google Sheets + Apps Script + Cloudflare; AI presentation/proposal templates","CRM مخصص على Google Sheets + Apps Script + Cloudflare؛ قوالب عروض ومقترحات بالذكاء الاصطناعي"),
      slot("Result","النتيجة","Europa's CRM adopted company-wide","CRM أوروبا اتعمم على الشركة كلها"),
      slot("Link / preview","لينك / معاينة","? — question for Mohamed","؟ — سؤال لمحمد")]},
    "project-shibinbook":{screen:4,name:{en:"ShibinBook",ar:"ShibinBook"},role:{en:"Founder · Aug 2021–Jun 2022",ar:"المؤسس · أغسطس 2021–يونيو 2022"},fact:{en:"Projects",ar:"المشاريع"},photos:true,logoQ:true,slots:[
      slot("What it was","كان إيه","Local business directory for Shibin El-Kom, outsourced dev team","دليل أعمال محلي لشبين الكوم، بفريق تطوير خارجي"),
      slot("The number","الرقم","150+ listings · operated 2 months, paused on liquidity","أكتر من 150 نشاط · اشتغل شهرين وتوقف بسبب السيولة"),
      slot("The lesson","الدرس","Capital runway + phased MVP","مدرج رأس مال + MVP على مراحل")]},
    "project-meda":{screen:4,name:{en:"MEDA's",ar:"MEDA's"},role:{en:"Digital agents, directed by a human",ar:"وكلاء رقميون، بقيادة إنسان"},fact:{en:"Projects",ar:"المشاريع"},photos:true,logo:"assets/meda-logo.png",slots:[
      slot("What it is","إيه ده","A team of named digital agents — architecture, coordination, operations, research, media","فريق وكلاء رقميين بأسماء — معمارية وتنسيق وعمليات وبحث وميديا"),
      slot("Result so far","النتيجة لحد دلوقتي","? — question for Mohamed","؟ — سؤال لمحمد"),
      slot("Link / preview","لينك / معاينة","The Interactive Environment wall","حائط البيئة التفاعلية")]},
    "course-sales":{screen:5,name:{en:"Strategic Sales Management",ar:"إدارة المبيعات الاستراتيجية"},role:{en:"Specialization — FIA via Coursera · 2025–2026, in progress",ar:"تخصص — FIA عبر Coursera · 2025–2026، قيد الدراسة"},fact:{en:"Courses",ar:"الكورسات"},photos:false,logoQ:true,slots:[
      slot("Provider","الجهة","FIA via Coursera","FIA عبر Coursera"),slot("Year","السنة","2025–2026 (in progress)","2025–2026 (قيد الدراسة)"),
      slot("Certificate","الشهادة","? — question for Mohamed","؟ — سؤال لمحمد")]},
    "course-ibnsouq":{screen:5,name:{en:"Ibn Souq 24h Business",ar:"ابن سوق 24 ساعة بيزنس"},role:{en:"Udemy — 6-course series",ar:"Udemy — سلسلة 6 كورسات"},fact:{en:"Courses",ar:"الكورسات"},photos:false,logoQ:true,slots:[
      slot("Focus","التركيز","Business planning & project development","تخطيط أعمال وتطوير مشاريع"),slot("Provider","الجهة","Udemy","Udemy"),
      slot("Year","السنة","? — question for Mohamed","؟ — سؤال لمحمد")]},
    "course-ai":{screen:5,name:{en:"AI Automation Kickstart",ar:"AI Automation Kickstart"},role:{en:"Udemy",ar:"Udemy"},fact:{en:"Courses",ar:"الكورسات"},photos:false,logoQ:true,slots:[
      slot("Focus","التركيز","Workflow mapping & design","رسم وتصميم سير العمل"),slot("Provider","الجهة","Udemy","Udemy"),
      slot("Year","السنة","? — question for Mohamed","؟ — سؤال لمحمد")]}
  };
  var envEl = null, envKey = null, lastEl = null, lastRect = null, closing = false;
  function clipFromRect(r) {
    var top = Math.max(r.top, 0), left = Math.max(r.left, 0);
    var bottom = Math.max(window.innerHeight - r.bottom, 0), right = Math.max(window.innerWidth - r.right, 0);
    return "inset(" + top + "px " + right + "px " + bottom + "px " + left + "px round 20px)";
  }
  function renderEnv() {
    var d = ENV[envKey]; if (!d || !envEl) return;
    var mini = "";
    for (var i = 1; i <= 7; i++) mini += '<span class="' + (i === d.screen ? "on" : "") + '">0' + i + "</span>";
    envEl.innerHTML = '<div class="cvx-env-inner">' +
      '<div class="cvx-env-top"><button class="cvx-env-back" type="button">' + (L() === "ar" ? "رجوع ←" : "← Back") + '</button>' +
      '<div class="cvx-env-minimap" aria-hidden="true">' + mini + "</div></div>" +
      '<div class="cvx-env-center">' +
      '<div class="cvx-env-logo">' + (d.logo ? '<img src="' + d.logo + '" alt="">' : (L() === "ar" ? "؟ لوجو" : "? LOGO")) + "</div>" +
      '<h3 class="cvx-env-name">' + t(d.name) + '</h3><p class="cvx-env-role">' + t(d.role) + "</p>" +
      '<div class="cvx-env-derived">' + d.slots.map(function (s) { return '<div class="cvx-env-slot"><b>' + t(s.b) + "</b>" + t(s.v) + "</div>"; }).join("") + "</div>" +
      (d.photos ? '<div class="cvx-env-photos"><figure>' + (L() === "ar" ? "؟ صورة" : "? PHOTO") + '</figure><figure>' + (L() === "ar" ? "؟ صورة" : "? PHOTO") + "</figure></div>" : "") +
      "</div>" +
      '<div class="cvx-env-footer"><span>' + t(d.name) + '</span><span class="cvx-env-fact">' + t(d.fact) + "</span></div>" +
      "</div>";
    envEl.querySelector(".cvx-env-back").addEventListener("click", closeEnv);
  }
  function openEnv(key, el) {
    if (!ENV[key]) return;
    envKey = key; lastEl = el; lastRect = el.getBoundingClientRect(); closing = false;
    if (!envEl) {
      envEl = document.createElement("div");
      envEl.className = "cvx-env"; envEl.setAttribute("role", "dialog"); envEl.setAttribute("aria-modal", "true");
      document.body.appendChild(envEl);
    }
    renderEnv();
    envEl.scrollTop = 0;
    envEl.style.clipPath = reduced ? "inset(0 round 0px)" : clipFromRect(lastRect);
    envEl.classList.add("open");
    document.body.classList.add("locked", "cvx-env-open");
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      envEl.style.clipPath = "inset(0px 0px 0px 0px round 0px)";
      var b = envEl.querySelector(".cvx-env-back"); if (b) b.focus();
    }); });
  }
  function closeEnv() {
    if (!envEl || closing || !envEl.classList.contains("open")) return;
    closing = true;
    var r = lastEl ? lastEl.getBoundingClientRect() : lastRect;
    envEl.style.clipPath = reduced ? "inset(0 round 0px)" : clipFromRect(r);
    document.body.classList.remove("cvx-env-open");
    setTimeout(function () {
      envEl.classList.remove("open"); document.body.classList.remove("locked"); closing = false;
      if (lastEl && lastEl.focus) lastEl.focus();
    }, reduced ? 0 : 460);
  }
  document.querySelectorAll("[data-env]").forEach(function (el) {
    el.addEventListener("click", function () { openEnv(el.getAttribute("data-env"), el); });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeEnv(); });
  var lt = document.getElementById("langToggle");
  if (lt) lt.addEventListener("click", function () { setTimeout(function () { if (envEl && envEl.classList.contains("open")) renderEnv(); layoutSkills(currentSkill); }, 0); });

  /* Skills constellation: click re-centers the field */
  var field = document.getElementById("cvxField"), lines = document.getElementById("cvxFieldLines"), proof = document.getElementById("cvxProof");
  var skills = Array.prototype.slice.call(document.querySelectorAll(".cvx-skill"));
  var RELATED = {
    pipeline:["cold","crm","retention"], cold:["pipeline","campaign","market"],
    closing:["retention","proposal","relationships"], retention:["closing","relationships","pipeline"],
    crm:["pipeline","ai","cold"], ai:["crm","proposal","campaign"],
    market:["campaign","cold"], campaign:["market","ai","cold"],
    proposal:["closing","ai"], relationships:["retention","closing"]
  };
  var PROOF = {
    pipeline:{en:"Proof: ~420-lead pipeline at Europa Solar; B2B pipeline at SE Digital Agency.",ar:"الدليل: بايبلاين حوالي 420 عميل في أوروبا سولار؛ وبايبلاين B2B في SE Digital Agency."},
    cold:{en:"Proof: 420 leads from Sahara Expo 2024/2025, structured follow-up + technical qualification.",ar:"الدليل: 420 عميل من Sahara Expo 2024/2025، متابعة منظمة وتأهيل تقني."},
    closing:{en:"Proof: EGP 400,000 contract — the largest in SR-Group history; 10+ solar contracts.",ar:"الدليل: عقد 400,000 جنيه — الأكبر في تاريخ SR-Group؛ وأكتر من 10 عقود طاقة شمسية."},
    retention:{en:"Proof: SME renewal rate above 40% at SR-Group.",ar:"الدليل: نسبة تجديد SME أكتر من 40% في SR-Group."},
    crm:{en:"Proof: built Europa's Sheets + Apps Script CRM — now used company-wide.",ar:"الدليل: بنى CRM أوروبا على Sheets + Apps Script — وبيتستخدم في الشركة كلها دلوقتي."},
    ai:{en:"Proof: AI proposal/presentation tools; AI Automation Kickstart (Udemy).",ar:"الدليل: أدوات مقترحات وعروض بالذكاء الاصطناعي؛ كورس AI Automation Kickstart على Udemy."},
    market:{en:"Proof: reframed Europa's pitch against above-market pricing — quality + post-sale support.",ar:"الدليل: أعاد صياغة عرض أوروبا ضد تسعير فوق السوق — جودة ودعم ما بعد البيع."},
    campaign:{en:"Proof: targeted campaigns across solar, outdoor and digital marketing.",ar:"الدليل: حملات مستهدفة عبر الطاقة الشمسية والإعلانات الخارجية والتسويق الرقمي."},
    proposal:{en:"Proof: AI presentation/proposal templates built for internal sales use.",ar:"الدليل: قوالب عروض ومقترحات بالذكاء الاصطناعي للاستخدام الداخلي في المبيعات."},
    relationships:{en:"Proof: >40% SME renewals across 3 governorates at SR-Group.",ar:"الدليل: تجديدات SME أكتر من 40% في 3 محافظات في SR-Group."}
  };
  var currentSkill = null, lastSkillEl = null;
  function pos(el, x, y) { el.style.left = (L() === "ar" ? 100 - x : x) + "%"; el.style.top = y + "%"; }
  function drawLines() {
    if (!field || !lines) return;
    var W = field.offsetWidth, H = field.offsetHeight, html = "";
    skills.forEach(function (a) {
      (RELATED[a.getAttribute("data-skill")] || []).forEach(function (k) {
        var b = skills.filter(function (s) { return s.getAttribute("data-skill") === k; })[0]; if (!b) return;
        var dim = currentSkill && a.getAttribute("data-skill") !== currentSkill && k !== currentSkill;
        html += '<line x1="' + parseFloat(a.style.left) / 100 * W + '" y1="' + parseFloat(a.style.top) / 100 * H + '" x2="' + parseFloat(b.style.left) / 100 * W + '" y2="' + parseFloat(b.style.top) / 100 * H + '" opacity="' + (dim ? ".25" : "1") + '"/>';
      });
    });
    lines.setAttribute("viewBox", "0 0 " + W + " " + H);
    lines.innerHTML = html;
  }
  function layoutSkills(centerKey) {
    currentSkill = centerKey;
    if (!centerKey) {
      skills.forEach(function (el) { pos(el, +el.getAttribute("data-x"), +el.getAttribute("data-y")); el.classList.remove("is-sun", "is-far"); });
      if (proof) proof.hidden = true;
    } else {
      var rel = RELATED[centerKey] || [], ri = 0, fi = 0;
      var FAR = [[12,13],[88,13],[10,52],[90,52],[18,74],[82,74],[50,77]];
      skills.forEach(function (el) {
        var k = el.getAttribute("data-skill");
        el.classList.toggle("is-sun", k === centerKey);
        if (k === centerKey) { pos(el, 50, 30); el.classList.remove("is-far"); }
        else if (rel.indexOf(k) > -1) {
          var a = (ri++ / Math.max(rel.length, 1)) * Math.PI * 2 - Math.PI / 2;
          pos(el, 50 + Math.cos(a) * 26, 30 + Math.sin(a) * 20); el.classList.remove("is-far");
        } else {
          var s = FAR[fi++ % FAR.length];
          pos(el, s[0], s[1]); el.classList.add("is-far");
        }
      });
      if (proof) { proof.hidden = false; var pt=document.getElementById("cvxProofText"); if(pt&&PROOF[centerKey]) pt.textContent=t(PROOF[centerKey]); }
    }
    setTimeout(drawLines, reduced ? 0 : 470);
    drawLines();
  }
  skills.forEach(function (el) {
    el.addEventListener("click", function () {
      var k = el.getAttribute("data-skill");
      if (currentSkill === k) { layoutSkills(null); }
      else { lastSkillEl = el; layoutSkills(k); }
    });
  });
  var proofBack = document.getElementById("cvxProofBack");
  if (proofBack) proofBack.addEventListener("click", function () { layoutSkills(null); if (lastSkillEl) lastSkillEl.focus(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && currentSkill) layoutSkills(null); });
  layoutSkills(null);
  window.addEventListener("resize", drawLines);
})();
