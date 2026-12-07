// 0xRakan, "Aozora". A paper plane flies my story as you scroll.
// Content lives in the HTML (it reads fine without this file); this adds the flight, the sky,
// the music and the detail sheets.
(function () {
  "use strict";

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var flight = $("#flight"), svg = $("#route"), todo = $("#route-todo"), done = $("#route-done"), plane = $("#plane");
  var vh = window.innerHeight, vw = window.innerWidth;

  // ------------------------------------------------------------------ route
  var anchors = [], total = 0, cur = 0, ready = false;
  function rel(el) { var r = el.getBoundingClientRect(), f = flight.getBoundingClientRect(); return { x: r.left - f.left + r.width / 2, y: r.top - f.top + r.height / 2 }; }
  function catmull(pts) {
    var segs = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      segs.push("C" + (p1.x + (p2.x - p0.x) / 6).toFixed(1) + "," + (p1.y + (p2.y - p0.y) / 6).toFixed(1) + " " +
        (p2.x - (p3.x - p1.x) / 6).toFixed(1) + "," + (p2.y - (p3.y - p1.y) / 6).toFixed(1) + " " + p2.x.toFixed(1) + "," + p2.y.toFixed(1));
    }
    return segs;
  }
  function build() {
    var W = flight.offsetWidth, H = flight.offsetHeight, mobile = W < 860;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var pts = [];
    $$(".wp", flight).forEach(function (el) {
      var p;
      if (el.dataset.anchor) {
        var f = flight.getBoundingClientRect(), b;
        if (mobile) { b = $(".pass").getBoundingClientRect(); p = { x: W * 0.5, y: b.bottom - f.top + 46 }; }
        else { b = $(".hero__go").lastElementChild.getBoundingClientRect(); p = { x: b.right - f.left + 56, y: b.top - f.top + b.height / 2 }; }
      } else if (el.closest(".leg")) {
        var leg = el.closest(".leg"), sib = $$(".wp", leg), k = sib.indexOf(el);
        var lr = rel(leg);
        p = { x: parseFloat(el.dataset.x) * W, y: lr.y - leg.offsetHeight / 2 + leg.offsetHeight * (k + 1) / (sib.length + 1) };
        if (mobile) p.x = 0.15 * W + parseFloat(el.dataset.x) * 0.7 * W;
        if (leg.classList.contains("leg--lap")) p.loop = k === 0;
      } else if (el.hasAttribute("data-pin")) {
        // fly down the gutter beside a stop, never across its text
        p = rel(el);
        var st = el.closest(".stop"), bottom = st.getBoundingClientRect().bottom - flight.getBoundingClientRect().top;
        pts.push({ x: p.x, y: p.y - 80, anchor: true });
        pts.push({ x: p.x, y: p.y, anchor: true });
        p = { x: p.x, y: bottom + 30 };
      } else {
        p = rel(el);
        if (el.dataset.x) p.x = parseFloat(el.dataset.x) * W;
      }
      p.anchor = true;
      pts.push(p);
    });
    // a little loop-the-loop on "same city" legs
    var all = [];
    pts.forEach(function (p) {
      all.push(p);
      if (p.loop && !REDUCED) {
        // a clean loop: start at the bottom of a circle and go all the way round
        var r = mobile ? 40 : 62;
        for (var k = 1; k <= 8; k++) { var th = Math.PI / 2 - k * Math.PI / 4; all.push({ x: p.x + r * Math.cos(th), y: p.y - r + r * Math.sin(th) }); }
      }
    });
    var segs = catmull(all), d = "M" + all[0].x.toFixed(1) + "," + all[0].y.toFixed(1), L = 0, tmp = document.createElementNS("http://www.w3.org/2000/svg", "path");
    svg.appendChild(tmp);
    all[0].L = 0;
    segs.forEach(function (s, i) {
      tmp.setAttribute("d", "M" + all[i].x + "," + all[i].y + s);
      L += tmp.getTotalLength();
      all[i + 1].L = L;
      d += s;
    });
    svg.removeChild(tmp);
    todo.setAttribute("d", d); done.setAttribute("d", d);
    total = L;
    anchors = all.filter(function (p) { return p.anchor; });
    ready = true;
    measureStops();
  }
  function targetLength() {
    var t = window.scrollY + vh * 0.55 - (flight.getBoundingClientRect().top + window.scrollY);
    if (!anchors.length || t <= anchors[0].y) return 0;
    for (var i = 0; i < anchors.length - 1; i++) {
      var a = anchors[i], b = anchors[i + 1];
      if (t < b.y) return a.L + (b.L - a.L) * Math.max(0, Math.min(1, (t - a.y) / Math.max(1, b.y - a.y)));
    }
    return total;
  }

  // ------------------------------------------------------------------ clouds
  var clouds = [];
  function makeClouds() {
    clouds.forEach(function (c) { c.el.remove(); });
    clouds = [];
    var W = flight.offsetWidth, H = flight.offsetHeight, n = Math.round(H / (W < 860 ? 700 : 520)), seed = 7;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (var i = 0; i < n; i++) {
      var el = document.createElement("i"), w = (W < 860 ? 6 : 9) + rnd() * (W < 860 ? 6 : 12), depth = 0.15 + rnd() * 0.6;
      el.className = "cloud";
      el.style.setProperty("--w", w + "rem");
      el.style.left = (rnd() * 110 - 10) + "%";
      el.style.top = ((i + rnd() * 0.8) / n * 100) + "%";
      el.style.opacity = 0.55 + depth * 0.5;
      flight.insertBefore(el, flight.firstChild);
      clouds.push({ el: el, depth: depth, phase: rnd() * 6.28, speed: 6 + rnd() * 10 });
    }
  }

  // ------------------------------------------------------------------ sky: bright blue to golden hour
  var SKY = [[0, "#4FA8F5", "#CDEBFF"], [0.55, "#3D97EE", "#DAF0FF"], [0.82, "#5C9FEA", "#FFE7C4"], [1, "#6F9BE0", "#FFC58C"]];
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mix(a, b, t) { a = hex(a); b = hex(b); return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(",") + ")"; }
  function sky(p) {
    for (var i = 0; i < SKY.length - 1; i++) {
      if (p <= SKY[i + 1][0]) {
        var t = (p - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]);
        root.style.setProperty("--sky-top", mix(SKY[i][1], SKY[i + 1][1], t));
        root.style.setProperty("--sky-bot", mix(SKY[i][2], SKY[i + 1][2], t));
        break;
      }
    }
    root.style.setProperty("--sun-y", (12 + Math.pow(p, 2.2) * 52) + "vh");
  }

  // ------------------------------------------------------------------ progress in the top bar
  var stops = $$(".stop[data-stop]"), stopTops = [], tripLinks = $$(".trip a"), tripEl = $(".trip");
  function measureStops() { stopTops = stops.map(function (s) { return s.getBoundingClientRect().top + window.scrollY; }); }
  function trip() {
    var y = window.scrollY + vh * 0.45, f = 0, on = -1;
    for (var i = 0; i < stopTops.length; i++) if (y >= stopTops[i]) on = i;
    if (on >= 0) {
      var next = stopTops[on + 1] || (stopTops[on] + (stops[on].offsetHeight || 1));
      f = Math.min(stops.length - 1, on + Math.min(1, (y - stopTops[on]) / Math.max(1, next - stopTops[on])));
    }
    tripEl.style.setProperty("--trip", (f / (stops.length - 1) * 100) + "%");
    tripLinks.forEach(function (a, i) { a.classList.toggle("is-on", i === on); a.classList.toggle("is-done", i < on); if (i === on) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current"); });
  }

  // ------------------------------------------------------------------ frame loop
  var t0 = performance.now();
  function frame(now) {
    var t = (now - t0) / 1000, sy = window.scrollY;
    if (ready) {
      var target = targetLength();
      cur = REDUCED ? target : cur + (target - cur) * 0.12;
      var a = todo.getPointAtLength(cur), b = todo.getPointAtLength(Math.min(total, cur + 2)), c = todo.getPointAtLength(Math.max(0, cur - 2));
      var ang = Math.atan2(b.y - c.y, b.x - c.x) * 180 / Math.PI;
      if (cur < 1) ang = 70;
      var bob = REDUCED ? 0 : Math.sin(t * 2.2) * 3;
      plane.style.transform = "translate(" + a.x.toFixed(1) + "px," + (a.y + bob).toFixed(1) + "px) rotate(" + (ang + 43).toFixed(1) + "deg)";
      done.style.strokeDasharray = cur.toFixed(1) + " " + (total + 10).toFixed(0);
    }
    if (!REDUCED) clouds.forEach(function (c) {
      c.el.style.transform = "translate3d(" + (Math.sin(t / c.speed + c.phase) * 40).toFixed(1) + "px," + (-sy * c.depth * 0.25).toFixed(1) + "px,0)";
    });
    requestAnimationFrame(frame);
  }
  function onScroll() {
    var max = Math.max(1, document.documentElement.scrollHeight - vh);
    sky(Math.min(1, window.scrollY / max));
    trip();
  }

  // ------------------------------------------------------------------ reveals and stamps
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add(e.target.classList.contains("stop") ? "is-in" : "is-on");
        if (e.target.classList.contains("pstamp") || e.target.classList.contains("card__stamp")) thud();
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
    $$(".stop, .pstamp, .card__stamp").forEach(function (el, i) {
      if (el.classList.contains("pstamp")) el.style.animationDelay = ((i % 5) * 0.12) + "s";
      io.observe(el);
    });
  } else $$(".stop").forEach(function (s) { s.classList.add("is-in"); });

  // ------------------------------------------------------------------ music
  var btn = $("#music"), audio = null, fadeT;
  var ac;
  function thud() {
    // a soft paper "thunk" when a stamp lands, only while music is on
    if (!audio || audio.paused) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain(), tt = ac.currentTime;
      o.frequency.setValueAtTime(140, tt); o.frequency.exponentialRampToValueAtTime(60, tt + 0.15);
      g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.12, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.25);
      o.connect(g); g.connect(ac.destination); o.start(tt); o.stop(tt + 0.3);
    } catch (e) {}
  }
  function fadeTo(v, after) {
    clearInterval(fadeT);
    fadeT = setInterval(function () {
      var d = v - audio.volume;
      if (Math.abs(d) < 0.03) { audio.volume = v; clearInterval(fadeT); if (after) after(); return; }
      audio.volume = Math.max(0, Math.min(1, audio.volume + d * 0.12));
    }, 40);
  }
  function setMusic(on) {
    if (!btn) return;
    if (!audio) { audio = new Audio(btn.dataset.src); audio.loop = true; audio.volume = 0; }
    if (on) {
      var p = audio.play();
      if (p && p.catch) p.catch(function () { setLabel(false); });
      fadeTo(0.55);
    } else fadeTo(0, function () { audio.pause(); });
    setLabel(on);
  }
  function setLabel(on) { btn.setAttribute("aria-pressed", String(on)); $(".music__label", btn).textContent = on ? "Pause music" : "Play music"; }
  if (btn) btn.addEventListener("click", function () { setMusic(btn.getAttribute("aria-pressed") !== "true"); });

  $("#takeoff").addEventListener("click", function () {
    if (btn) setMusic(true);
    flyTo($("#chicago"));
  });
  $("#just-read").addEventListener("click", function (e) { e.preventDefault(); flyTo($("#chicago")); });
  tripLinks.forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); flyTo($(a.getAttribute("href"))); }); });
  function flyTo(el) { if (!el) return; el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" }); }

  // ------------------------------------------------------------------ detail sheet
  var sheet = $("#sheet"), body = $("#sheet-body"), place = $("#sheet-place"), cards = $$(".card"), opened = null;
  function nameOf(c) { var code = $(".card__code", c); return (code ? code.textContent + " " : "") + $(".card__open", c).textContent; }
  function openCard(card, fromHash) {
    opened = card;
    body.innerHTML = "";
    place.textContent = (card.dataset.place || "") ;
    var top = $(".card__top", card).cloneNode(true); top.className = "sheet__top";
    var h = document.createElement("h2"); h.className = "sheet__title"; h.id = "sheet-title"; h.textContent = $(".card__open", card).textContent;
    body.appendChild(top); body.appendChild(h);
    var sum = $(".card__sum", card);
    if (sum) { var s = document.createElement("p"); s.className = "sheet__sum"; s.textContent = sum.textContent; body.appendChild(s); }
    var press = $(".press", card);
    if (press) { var pp = document.createElement("p"); pp.className = "sheet__press"; pp.appendChild(press.cloneNode(true)); body.appendChild(pp); }
    $$(".m", $(".card__more", card)).forEach(function (m) { body.appendChild(m.cloneNode(true)); });
    var i = cards.indexOf(card), prev = cards[(i - 1 + cards.length) % cards.length], next = cards[(i + 1) % cards.length];
    var nav = document.createElement("nav"); nav.className = "sheet__nav"; nav.setAttribute("aria-label", "More stops");
    [[prev, "Previous"], [next, "Next"]].forEach(function (x) {
      var b = document.createElement("button"); b.type = "button";
      b.appendChild(document.createTextNode(x[1])); var bb = document.createElement("b"); bb.textContent = nameOf(x[0]); b.appendChild(bb);
      b.addEventListener("click", function () { openCard(x[0]); x[0].scrollIntoView({ block: "center" }); });
      nav.appendChild(b);
    });
    body.appendChild(nav);
    body.scrollTop = 0;
    if (!sheet.open) { if (sheet.showModal) sheet.showModal(); else sheet.setAttribute("open", ""); }
    try { history.replaceState(null, "", "#" + card.id); } catch (e) {}
    if (fromHash) card.scrollIntoView({ block: "center" });
  }
  function closeSheet() { if (sheet.open) { if (sheet.close) sheet.close(); else sheet.removeAttribute("open"); } }
  sheet.addEventListener("close", function () { if (opened) { var o = opened; opened = null; try { history.replaceState(null, "", location.pathname); } catch (e) {} var b = $(".card__open", o); if (b) b.focus({ preventScroll: true }); } });
  sheet.addEventListener("click", function (e) { if (e.target === sheet) closeSheet(); });
  $("#sheet-close").addEventListener("click", closeSheet);
  cards.forEach(function (c) { $(".card__open", c).addEventListener("click", function () { openCard(c); }); });

  // ------------------------------------------------------------------ departures board
  var CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789%+.";
  $$(".flap").forEach(function (el) {
    var txt = el.textContent.trim().toUpperCase();
    el.setAttribute("aria-label", el.textContent.trim());
    el.textContent = "";
    txt.split(" ").forEach(function (word, wi) {
      // whole words stay together; lines only break between words
      if (wi) { var gap = document.createElement("span"); gap.className = "ch sp"; gap.dataset.c = " "; gap.textContent = "\u00a0"; gap.setAttribute("aria-hidden", "true"); el.appendChild(gap); }
      var w = document.createElement("span"); w.className = "w"; w.setAttribute("aria-hidden", "true");
      word.split("").forEach(function (c) { var s = document.createElement("span"); s.className = "ch"; s.textContent = c; s.dataset.c = c; w.appendChild(s); });
      el.appendChild(w);
    });
  });
  function flip(board) {
    if (REDUCED) return;
    $$("tbody tr", board).forEach(function (tr, r) {
      $$(".ch", tr).forEach(function (s, i) {
        if (s.dataset.c === " ") return;
        var n = 5 + Math.floor(Math.random() * 8), k = 0;
        s.textContent = CH[Math.floor(Math.random() * CH.length)];
        setTimeout(function tick() {
          if (++k >= n) { s.textContent = s.dataset.c; return; }
          s.textContent = CH[Math.floor(Math.random() * CH.length)];
          setTimeout(tick, 55);
        }, r * 120 + i * 18);
      });
    });
  }
  var board = $(".board");
  if (board && "IntersectionObserver" in window) {
    var bo = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { flip(board); bo.disconnect(); } }, { threshold: 0.3 });
    bo.observe(board);
  }
  $$(".board tbody tr").forEach(function (tr) {
    tr.addEventListener("click", function () {
      var t = document.getElementById(tr.dataset.open);
      if (!t) return;
      if (t.classList.contains("card")) { t.closest(".stop").classList.add("is-in"); t.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" }); setTimeout(function () { openCard(t); }, REDUCED ? 0 : 650); }
      else { t.closest(".stop").classList.add("is-in"); t.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" }); }
    });
  });
  var clock = $("#clock");
  function tickClock() {
    try { clock.textContent = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Los_Angeles" }).format(new Date()); } catch (e) {}
  }
  if (clock) { tickClock(); setInterval(tickClock, 15000); }

  // ------------------------------------------------------------------ contact, share, toast
  var toastEl = $("#toast"), toastT;
  function toast(html, ms) { toastEl.innerHTML = html; toastEl.classList.add("is-on"); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("is-on"); }, ms || 3200); }
  function copy(text, msg) {
    var ok = function () { toast(msg); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { toast("Copy didn't work. It's <b>" + text + "</b>"); });
    else toast("It's <b>" + text + "</b>");
  }
  $("#copy-email").addEventListener("click", function (e) { copy(e.currentTarget.dataset.email, "Email copied. Talk soon!"); });
  $("#share").addEventListener("click", function () {
    var url = location.origin + location.pathname;
    if (navigator.share) navigator.share({ title: document.title, text: "Take a flight through Rakan's security work", url: url }).catch(function () {});
    else copy(url, "Link copied. Send it to a friend!");
  });

  // ------------------------------------------------------------------ delight
  var loops = 0;
  plane.addEventListener("click", function () {
    plane.classList.remove("is-loop"); void plane.offsetWidth; plane.classList.add("is-loop");
    if (++loops === 1) toast("<b>Barrel roll.</b> You found the pilot's favorite button.");
    if (loops === 5) toast("<b>5 loops.</b> The plane is getting dizzy.");
  });
  function confetti() {
    if (REDUCED || !document.body.animate) return;
    for (var i = 0; i < 18; i++) (function (i) {
      var el = document.createElement("div"); el.className = "confetti";
      el.innerHTML = '<svg viewBox="0 0 64 64" width="100%" height="100%"><path d="M4 30 60 6 40 58 30 37Z" fill="' + ["#fff", "#FFC53D", "#E5482F"][i % 3] + '" stroke="#0F2240" stroke-width="3" stroke-linejoin="round"/></svg>';
      document.body.appendChild(el);
      var y = Math.random() * vh, x0 = -60, x1 = vw + 60, dy = (Math.random() - 0.5) * 300;
      el.animate([{ transform: "translate(" + x0 + "px," + y + "px) rotate(20deg)" }, { transform: "translate(" + x1 + "px," + (y + dy) + "px) rotate(" + (20 + dy / 10) + "deg)" }],
        { duration: 1600 + Math.random() * 1400, delay: i * 70, easing: "cubic-bezier(.3,.2,.6,1)" }).onfinish = function () { el.remove(); };
    })(i);
  }
  var kon = "ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a".split(" "), kp = 0;
  document.addEventListener("keydown", function (e) {
    kp = e.key === kon[kp] ? kp + 1 : (e.key === kon[0] ? 1 : 0);
    if (kp === kon.length) { kp = 0; toast("<b>+30 lives.</b> Wrong game, right instinct."); confetti(); }
  });

  // flag terminal: start typing "fl..." anywhere and a prompt shows what you type
  var FLAG = "flag{view_source_is_recon}", buf = "", term = null, termT;
  function showTerm() {
    if (!term) {
      term = document.createElement("div"); term.className = "term"; term.setAttribute("role", "status");
      term.innerHTML = '<span class="term__p">submit&gt;</span> <span class="term__t"></span><i class="term__c"></i><small>Enter to submit, Esc to cancel</small>';
      document.body.appendChild(term);
    }
    $(".term__t", term).textContent = buf;
    term.classList.add("is-on");
    clearTimeout(termT); termT = setTimeout(closeTerm, 8000);
  }
  function closeTerm() { buf = ""; if (term) term.classList.remove("is-on"); }
  function submitFlag() {
    var ok = buf === FLAG;
    closeTerm();
    if (ok) { toast("<b>Correct flag.</b> Recon is half the job. Nice work.", 4500); confetti(); }
    else toast("<b>Not quite.</b> The real flag is hiding in the page source.", 3800);
  }
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
    var open = term && term.classList.contains("is-on");
    if (open) {
      if (e.key === "Escape") { e.preventDefault(); closeTerm(); return; }
      if (e.key === "Enter") { e.preventDefault(); submitFlag(); return; }
      if (e.key === "Backspace") { e.preventDefault(); buf = buf.slice(0, -1); if (!buf) closeTerm(); else showTerm(); return; }
      if (e.key.length === 1) {
        e.preventDefault();
        buf = (buf + e.key).slice(0, 60); showTerm();
        if (e.key === "}") setTimeout(submitFlag, 250);
      }
      return;
    }
    if (e.key.length !== 1) return;
    var next = (buf + e.key).toLowerCase();
    if ("flag{".indexOf(next) === 0) { buf = next; if (buf.length >= 2) { e.preventDefault(); showTerm(); } }
    else buf = e.key.toLowerCase() === "f" ? "f" : "";
  });
  console.log("%c0xRakan", "font: 800 28px sans-serif; color: #E5482F", "\nOpening the console on a security engineer's site. Respect.\nThere's a flag in the page source. Type it anywhere on the page.");

  // ------------------------------------------------------------------ boot
  function layout() { vh = window.innerHeight; vw = window.innerWidth; makeClouds(); build(); onScroll(); }
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(layout, 150); });
  window.addEventListener("scroll", onScroll, { passive: true });
  layout();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  window.addEventListener("load", layout);
  cur = targetLength();
  requestAnimationFrame(frame);

  function route() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    var card = document.getElementById(id);
    if (card && card.classList.contains("card")) { $$(".stop").forEach(function (s) { s.classList.add("is-in"); }); setTimeout(function () { openCard(card, true); }, 250); }
  }
  route();
  window.addEventListener("hashchange", route);
})();
