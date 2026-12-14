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
      '<p class="drawer-kicker">'+d.k[l]+'</p><h3>'+d.t[l]+'</h3>'+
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
