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
          interest: data.interest, message: data.message, source: "meda-website-v2"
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

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
