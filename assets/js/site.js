// Rakan Almutairi. The page reads fine without this file; this adds the x-ray lens,
// count-ups, filters, the detail modal and the timeline progress.
(function () {
  "use strict";

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ------------------------------------------------------------------ x-ray lens
  var stage = $("#stage"), xray = $(".layer--xray"), lens = $("#lens"), hint = $("#hint");
  var L = { x: 0, y: 0, r: 0 }, T = { x: 0, y: 0, r: 0 }, pointer = false, lastMove = 0, visible = true, t0 = performance.now(), paused = REDUCED, pauseAt = 0;
  function idleTarget(now) {
    var w = stage.offsetWidth, h = stage.offsetHeight, t = (paused ? pauseAt : now - t0) / 1000;
    T.x = w * (0.34 + 0.24 * Math.sin(t * 0.45));
    T.y = h * (0.5 + 0.16 * Math.sin(t * 0.83 + 1));
  }
  function radius() { return stage.offsetWidth < 680 ? 96 : 150; }
  function lensFrame(now) {
    requestAnimationFrame(lensFrame);
    if (!visible || document.hidden) return;
    if (!pointer || now - lastMove > 2600) idleTarget(now);
    T.r = now - t0 > 700 ? radius() : 0;
    var k = REDUCED ? 1 : (pointer ? 0.22 : 0.06);
    L.x += (T.x - L.x) * k; L.y += (T.y - L.y) * k; L.r += (T.r - L.r) * (REDUCED ? 1 : 0.08);
    xray.style.setProperty("--lx", L.x.toFixed(1) + "px");
    xray.style.setProperty("--ly", L.y.toFixed(1) + "px");
    xray.style.setProperty("--lr", L.r.toFixed(1) + "px");
    lens.style.transform = "translate(" + L.x.toFixed(1) + "px," + L.y.toFixed(1) + "px)";
    lens.style.setProperty("--lr", L.r.toFixed(1) + "px");
  }
  if (stage) {
    idleTarget(t0); L.x = T.x; L.y = T.y;
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      T.x = e.clientX - r.left; T.y = e.clientY - r.top; pointer = true; lastMove = performance.now();
      if (hint && e.pointerType === "mouse") hint.classList.add("is-gone");
    });
    stage.addEventListener("pointerleave", function () { pointer = false; });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(stage);
    if (window.matchMedia("(pointer: coarse)").matches && hint) $(".hint__txt", hint).textContent = "Drag across my name to look closer";
    var lt = $("#lens-toggle");
    function setPaused(v) { if (v && !paused) pauseAt = performance.now() - t0; if (!v && paused) t0 = performance.now() - pauseAt; paused = v; lt.setAttribute("aria-pressed", String(v)); lt.textContent = v ? "Play animation" : "Pause animation"; }
    if (lt) { setPaused(paused); lt.addEventListener("click", function () { setPaused(!paused); }); }
    requestAnimationFrame(lensFrame);
  }

  // ------------------------------------------------------------------ spotlight on tiles and cards
  document.addEventListener("pointermove", function (e) {
    var el = e.target.closest && e.target.closest(".tile, .card");
    if (!el) return;
    var r = el.getBoundingClientRect();
    el.style.setProperty("--mx", (e.clientX - r.left) + "px");
    el.style.setProperty("--my", (e.clientY - r.top) + "px");
  });

  // ------------------------------------------------------------------ count-ups
  function countUp(el) {
    var to = parseFloat(el.dataset.count), from = parseFloat(el.dataset.from || 0), dec = parseInt(el.dataset.dec || 0, 10), start = performance.now(), dur = REDUCED ? 0 : 1500;
    (function step(now) {
      var k = dur ? Math.min(1, (now - start) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
      el.textContent = (from + (to - from) * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
    })(start);
  }

  // ------------------------------------------------------------------ reveals
  $$(".sec__head, .tile, .step, .about, .cta").forEach(function (el) { el.classList.add("rv"); });
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      $$("[data-count]", e.target).forEach(countUp);
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }) : null;
  $$(".rv").forEach(function (el, i) {
    if (el.classList.contains("tile")) el.style.transitionDelay = ((i % 3) * 0.08) + "s";
    if (io) io.observe(el); else el.classList.add("is-in");
  });

  // ------------------------------------------------------------------ filters
  var cards = $$(".card"), moreBtn = $("#more"), filter = "all", expanded = false, LIMIT = 9;
  function applyFilter(animate) {
    var shown = 0;
    cards.forEach(function (c) {
      var match = filter === "all" || (" " + c.dataset.tags + " ").indexOf(" " + filter + " ") > -1;
      var show = match && (filter !== "all" || expanded || shown < LIMIT);
      if (show) shown++;
      var was = !c.classList.contains("is-hidden");
      c.classList.toggle("is-hidden", !show);
      if (show && animate && !REDUCED) { c.classList.remove("is-pop"); void c.offsetWidth; c.style.animationDelay = Math.min(shown, 12) * 0.03 + "s"; c.classList.add("is-pop"); }
      else if (show && !was) c.classList.add("is-pop");
    });
    moreBtn.parentNode.hidden = !(filter === "all" && !expanded && cards.length > LIMIT);
  }
  $$(".filters button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$(".filters button").forEach(function (x) { x.classList.toggle("is-on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      filter = b.dataset.f; applyFilter(true);
    });
  });
  moreBtn.addEventListener("click", function () { expanded = true; applyFilter(true); });
  applyFilter(false);

  // ------------------------------------------------------------------ detail modal
  var modal = $("#modal"), body = $("#modal-body"), crumb = $("#modal-crumb"), opener = null, openId = null;
  function open(id, mi, from) {
    var src = document.getElementById("d-" + id);
    if (!src) return;
    opener = from || document.activeElement; openId = id;
    body.innerHTML = src.innerHTML;
    var t = $(".detail__title", body); if (t) t.id = "modal-title";
    var all = $$(".details .detail"), i = all.indexOf(src), prev = all[(i - 1 + all.length) % all.length], next = all[(i + 1) % all.length];
    var nav = document.createElement("nav"); nav.className = "modal__nav"; nav.setAttribute("aria-label", "More projects");
    [[prev, "Previous"], [next, "Next"]].forEach(function (x) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = x[1];
      var bb = document.createElement("b"); bb.textContent = $(".detail__title", x[0]).textContent; b.appendChild(bb);
      b.addEventListener("click", function () { open(x[0].dataset.id, null, opener); });
      nav.appendChild(b);
    });
    body.appendChild(nav);
    crumb.textContent = $$(".detail__meta span", src).map(function (s) { return s.textContent.trim(); }).join(" / ");
    if (!modal.open) { if (modal.showModal) modal.showModal(); else modal.setAttribute("open", ""); }
    body.scrollTop = 0;
    if (mi != null && mi !== "") {
      var m = $$(".m", body)[+mi];
      if (m && +mi > 0) setTimeout(function () { body.scrollTo({ top: m.offsetTop - 20, behavior: REDUCED ? "auto" : "smooth" }); }, 80);
      if (m) m.classList.add("is-target");
    }
    try { history.replaceState(null, "", "#" + id); } catch (e) {}
  }
  function close() { if (modal.open) { if (modal.close) modal.close(); else modal.removeAttribute("open"); } }
  modal.addEventListener("close", function () {
    openId = null;
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  });
  modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
  $("#modal-close").addEventListener("click", close);
  document.addEventListener("click", function (e) {
    if (e.target.closest("a")) return;
    var el = e.target.closest("[data-open]");
    if (el && !modal.contains(el)) open(el.dataset.open, el.dataset.m, el);
  });
  $$(".tile[data-open]").forEach(function (t) {
    t.setAttribute("tabindex", "0"); t.setAttribute("role", "button");
    t.setAttribute("aria-label", "Open details: " + $(".tile__title", t).textContent);
    t.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target === t) { e.preventDefault(); open(t.dataset.open, null, t); } });
  });

  // ------------------------------------------------------------------ nav, timeline progress
  var nav = $("#nav"), links = $$(".nav__links a"), secs = links.map(function (a) { return $(a.getAttribute("href")); }), toTop = $("#to-top"), menu = $("#menu");
  function setMenu(v) { nav.classList.toggle("is-open", v); menu.setAttribute("aria-expanded", String(v)); }
  menu.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
  links.forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) setMenu(false); });
  var path = $(".path"), fill = $("#path-fill"), steps = $$(".step");
  function onScroll() {
    nav.classList.toggle("is-scrolled", window.scrollY > 20);
    var y = window.innerHeight * 0.4, on = -1;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= y) on = i; });
    links.forEach(function (a, i) { a.classList.toggle("is-on", i === on); if (i === on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    toTop.classList.toggle("is-on", window.scrollY > window.innerHeight);
    if (path) {
      var r = path.getBoundingClientRect(), mark = window.innerHeight * 0.6;
      var p = Math.max(0, Math.min(1, (mark - r.top) / Math.max(1, r.height - 40)));
      fill.style.setProperty("--p", (p * 100).toFixed(1) + "%");
      fill.parentNode.style.setProperty("--p", (p * 100).toFixed(1) + "%");
      steps.forEach(function (s) { s.classList.toggle("is-lit", $(".step__dot", s).getBoundingClientRect().top < mark); });
    }
  }
  fill && (fill.style.height = "var(--p)");
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ------------------------------------------------------------------ contact
  var toastEl = $("#toast"), toastT;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add("is-on"); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2600); }
  $("#copy").addEventListener("click", function (e) {
    var v = e.currentTarget.dataset.email;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(function () { toast("Email copied"); }, function () { toast(v); });
    else toast(v);
  });

  // ------------------------------------------------------------------ deep links
  function route() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (id && document.getElementById("d-" + id) && id !== openId) open(id, null, null);
  }
  window.addEventListener("hashchange", route);
  route();
})();
