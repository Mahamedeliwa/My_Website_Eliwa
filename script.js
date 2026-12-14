(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Nav state + scroll progress */
  var nav = document.getElementById("nav");
  var progress = document.getElementById("progress");
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("scrolled", y > 24);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var burger = document.getElementById("burger");
  var links = document.getElementById("navLinks");
  burger.addEventListener("click", function () {
    var open = links.classList.toggle("open");
    burger.setAttribute("aria-expanded", open);
  });
  links.addEventListener("click", function (e) {
    if (e.target.tagName === "A") links.classList.remove("open");
  });

  /* Scroll reveal */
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

  /* Animated counters */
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

  /* Light parallax (hero visual + floating logo) */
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

  /* Accordion */
  document.querySelectorAll(".acc-item").forEach(function (item) {
    var head = item.querySelector(".acc-head");
    var body = item.querySelector(".acc-body");
    function sync() {
      var open = item.classList.contains("open");
      body.style.maxHeight = open ? body.scrollHeight + "px" : "0px";
      head.setAttribute("aria-expanded", open);
    }
    head.addEventListener("click", function () {
      var wasOpen = item.classList.contains("open");
      document.querySelectorAll(".acc-item.open").forEach(function (other) {
        other.classList.remove("open");
        other.querySelector(".acc-body").style.maxHeight = "0px";
        other.querySelector(".acc-head").setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) item.classList.add("open");
      sync();
    });
    sync();
  });

  /* Contact form — review mode until Supabase public config is filled.
     When configured, inserts into the `leads` table via Supabase REST
     using only the publishable/anon key (RLS must allow INSERT only). */
  var form = document.getElementById("contactForm");
  var note = document.getElementById("formNote");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = Object.fromEntries(new FormData(form).entries());
    if (!data.name || !data.email || !data.message) {
      note.textContent = "Please fill in your name, email and a short brief.";
      note.className = "form-note err";
      return;
    }
    var cfg = window.MEDA_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
      note.textContent = "Preview build — this form is not connected yet. Your brief was not sent.";
      note.className = "form-note";
      return;
    }
    var btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    note.textContent = "Sending…";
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
        interest: data.interest, message: data.message, source: "meda-website-v1"
      })
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      note.textContent = "Brief received. We'll get back to you soon.";
      note.className = "form-note ok";
      form.reset();
    }).catch(function () {
      note.textContent = "Something went wrong while sending. Please try again.";
      note.className = "form-note err";
    }).finally(function () { btn.disabled = false; });
  });

  document.getElementById("year").textContent = new Date().getFullYear();
})();
