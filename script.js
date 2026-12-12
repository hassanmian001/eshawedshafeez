(function () {
  "use strict";

  var SVGNS = "http://www.w3.org/2000/svg";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =========================================================
     Rose garlands & clusters (drawn with SVG, seeded so they
     look the same on every visit)
     ========================================================= */
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function el(name, attrs) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function useSym(id, x, y, w, h, rot, cx, cy) {
    var u = el("use", { href: "#" + id, x: x, y: y, width: w, height: h });
    if (rot) u.setAttribute("transform", "rotate(" + rot + " " + cx + " " + cy + ")");
    return u;
  }
  function addLeaf(g, x, y, len, angle) {
    var h = len * 24 / 44;
    g.appendChild(useSym("leaf", x, y - h / 2, len, h, angle, x, y));
  }
  function addSprig(g, x, y, len, angle) {
    var h = len / 2;
    g.appendChild(useSym("sprig", x, y - h / 2, len, h, angle, x, y));
  }
  function addRose(g, x, y, size, angle) {
    g.appendChild(useSym("rose", x - size / 2, y - size / 2, size, size, angle, x, y));
  }
  function addBud(g, x, y, r) {
    g.appendChild(el("circle", { cx: x, cy: y, r: r, fill: "url(#gPetalMid)", stroke: "#2a0207", "stroke-opacity": ".4" }));
  }

  // a horizontal garland that fills a W x H box
  function garland(W, H, seed, opts) {
    opts = opts || {};
    var r = rng(seed);
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none" });
    var gLeaves = el("g", {}), gGold = el("g", {}), gRoses = el("g", {});
    svg.appendChild(gLeaves); svg.appendChild(gGold); svg.appendChild(gRoses);

    var mid = H / 2, taper = opts.taper !== false;
    var maxRose = opts.maxRose || H * 0.62;
    var step = maxRose * 0.55;
    var roses = [];

    for (var x = step * 0.5; x < W - step * 0.3; x += step * (0.75 + r() * 0.5)) {
      var t = x / W;
      var s = taper ? (0.42 + 0.58 * Math.sin(Math.PI * t)) : (0.8 + 0.2 * r());
      var size = maxRose * s * (0.78 + r() * 0.3);
      var y = mid + (r() - 0.5) * H * 0.22;
      roses.push([x, y, size, r() * 360]);

      // leaves around each rose
      var nl = 2 + Math.floor(r() * 2);
      for (var i = 0; i < nl; i++) {
        var a = (r() < 0.5 ? -1 : 1) * (25 + r() * 70) + (r() < 0.5 ? 0 : 180);
        addLeaf(gLeaves, x + (r() - 0.5) * size * 0.4, y + (r() - 0.5) * size * 0.3, size * (0.7 + r() * 0.35), a);
      }
      if (r() < 0.55) {
        addSprig(gGold, x + (r() - 0.5) * size, y, size * (0.8 + r() * 0.4), (r() < 0.5 ? -1 : 1) * (15 + r() * 50) + (r() < 0.5 ? 0 : 180));
      }
      if (r() < 0.45) addBud(gRoses, x + (r() - 0.5) * size * 1.2, y + (r() < 0.5 ? -1 : 1) * size * 0.5, size * 0.12 + 1.5);
    }
    // small trailing leaves at both ends
    addLeaf(gLeaves, step * 0.2, mid, maxRose * 0.55, 180 + (r() - 0.5) * 30);
    addLeaf(gLeaves, W - step * 0.2, mid, maxRose * 0.55, (r() - 0.5) * 30);

    roses.sort(function (a, b) { return a[2] - b[2]; });
    roses.forEach(function (p) { addRose(gRoses, p[0], p[1], p[2], p[3]); });
    return svg;
  }

  // a heaped bouquet of roses for the hero's bottom corners
  function cluster(W, H, seed, mirror) {
    var r = rng(seed);
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "xMidYMax meet" });
    var gLeaves = el("g", {}), gGold = el("g", {}), gRoses = el("g", {});
    svg.appendChild(gLeaves); svg.appendChild(gGold); svg.appendChild(gRoses);
    var cx = mirror ? W * 0.62 : W * 0.38, cy = H * 0.95;
    var roses = [];

    for (var i = 0; i < 22; i++) {
      var ang = Math.PI + r() * Math.PI;          // upper half-disc
      var rad = Math.sqrt(r()) * W * 0.5;
      var x = cx + Math.cos(ang) * rad * 1.05;
      var y = cy + Math.sin(ang) * rad * 0.85;
      var size = W * (0.16 + r() * 0.12) * (1 - rad / (W * 0.9));
      roses.push([x, y, size + W * 0.05, r() * 360]);
    }
    for (var j = 0; j < 26; j++) {
      var a2 = 180 + r() * 180;
      addLeaf(gLeaves, cx + (r() - 0.5) * W * 0.5, cy - r() * H * 0.45, W * (0.14 + r() * 0.1), a2);
    }
    for (var k = 0; k < 9; k++) {
      addSprig(gGold, cx + (r() - 0.5) * W * 0.4, cy - r() * H * 0.5, W * (0.18 + r() * 0.12), 180 + r() * 180);
    }
    roses.sort(function (a, b) { return a[2] - b[2]; });
    roses.forEach(function (p) { addRose(gRoses, p[0], p[1], p[2], p[3]); });
    return svg;
  }

  var garlandSeeds = { "hero-top": 11, "hero-bottom": 23, "divider": 7, "frame-top": 31, "frame-bottom": 47 };
  var garlandOpts = {
    "hero-top": { taper: false },
    "hero-bottom": { taper: false },
    "divider": {},
    "frame-top": {},
    "frame-bottom": {}
  };

  function drawFlorals() {
    var dividerCount = 0;
    document.querySelectorAll("[data-garland]").forEach(function (box) {
      var type = box.getAttribute("data-garland");
      var W = Math.max(120, Math.round(box.clientWidth)), H = Math.max(30, Math.round(box.clientHeight));
      var seed = garlandSeeds[type] + (type === "divider" ? (dividerCount++ % 3) * 101 : 0);
      box.innerHTML = "";
      box.appendChild(garland(W, H, seed, garlandOpts[type]));
    });
    document.querySelectorAll("[data-cluster]").forEach(function (box) {
      var W = Math.round(box.clientWidth), H = Math.round(box.clientHeight);
      box.innerHTML = "";
      box.appendChild(cluster(W, H, 90 + +box.getAttribute("data-cluster"), box.classList.contains("br")));
    });
  }
  drawFlorals();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawFlorals);
  var lastW = window.innerWidth, resizeT;
  window.addEventListener("resize", function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () {
      if (Math.abs(window.innerWidth - lastW) > 40) { lastW = window.innerWidth; drawFlorals(); }
    }, 250);
  });

  /* =========================================================
     Background music
     ========================================================= */
  var music = document.getElementById("bgMusic");
  var musicBtn = document.getElementById("musicToggle");
  var fadeT;

  function setMusicUI(playing) {
    musicBtn.classList.toggle("playing", playing);
    musicBtn.setAttribute("aria-label", playing ? "Pause music" : "Play music");
  }
  function playMusic() {
    clearInterval(fadeT);
    music.volume = 0;
    var p = music.play();
    if (p && p.catch) p.catch(function () { setMusicUI(false); });
    setMusicUI(true);
    fadeT = setInterval(function () {
      music.volume = Math.min(0.75, music.volume + 0.05);
      if (music.volume >= 0.75) clearInterval(fadeT);
    }, 160);
  }
  musicBtn.addEventListener("click", function () {
    if (music.paused) playMusic();
    else { clearInterval(fadeT); music.pause(); setMusicUI(false); }
  });

  /* =========================================================
     Opening
     ========================================================= */
  var hero = document.getElementById("hero");
  function openInvitation() {
    if (!hero.classList.contains("is-closed")) return;
    hero.classList.remove("is-closed");
    hero.classList.add("is-open");
    hero.removeAttribute("role");
    hero.removeAttribute("tabindex");
    hero.setAttribute("aria-label", "Wedding invitation");
    musicBtn.hidden = false;
    playMusic();
    setTimeout(function () { startPetals(16); }, 900);
    setTimeout(function () { document.body.classList.remove("locked"); }, reduceMotion ? 0 : 2400);
  }
  hero.addEventListener("click", openInvitation);
  hero.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openInvitation(); }
  });

  /* =========================================================
     Scratch to reveal
     ========================================================= */
  var canvas = document.getElementById("scratchCanvas");
  var ctx = canvas.getContext("2d");
  var revealed = false, scratching = false, lastPt = null, moves = 0;

  function paintCover() {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var w = rect.width, h = rect.height;

    var g = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.5, w * 0.7);
    g.addColorStop(0, "#c21f32"); g.addColorStop(0.55, "#8d1020"); g.addColorStop(1, "#4d0610");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    // velvet sheen
    for (var x = 0; x < w; x += 9) {
      ctx.fillStyle = "rgba(0,0,0," + (0.05 + 0.06 * Math.abs(Math.sin(x * 0.11))) + ")";
      ctx.fillRect(x, 0, 4, h);
    }
    // glitter
    var r = rng(5);
    for (var i = 0; i < 260; i++) {
      ctx.fillStyle = r() < 0.7 ? "rgba(255,230,190," + (0.25 + r() * 0.6) + ")" : "rgba(236,211,154," + (0.4 + r() * 0.5) + ")";
      var s = r() * 1.6 + 0.4;
      ctx.beginPath(); ctx.arc(r() * w, r() * h, s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(236,211,154,.95)";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = Math.round(Math.min(w * 0.12, 44)) + "px Allura, cursive";
    ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 6;
    ctx.fillText("Scratch here", w / 2, h / 2 - 6);
    ctx.shadowBlur = 0;
    ctx.font = "600 10px 'DM Sans', sans-serif";
    ctx.fillStyle = "rgba(241,227,206,.8)";
    ctx.fillText("✦  REVEAL THE DATE  ✦", w / 2, h / 2 + Math.min(w * 0.09, 32));
  }

  function pointFrom(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  function scratchTo(p) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = 38; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    var from = lastPt || p;
    ctx.moveTo(from.x, from.y); ctx.lineTo(p.x + 0.01, p.y);
    ctx.stroke();
    lastPt = p;
    if (++moves % 8 === 0) checkCleared();
  }
  function checkCleared() {
    var data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    var clear = 0, total = 0, stride = 4 * 12;
    for (var i = 3; i < data.length; i += stride) { total++; if (data[i] < 40) clear++; }
    if (clear / total > 0.48) reveal();
  }
  function reveal() {
    if (revealed) return;
    revealed = true;
    canvas.classList.add("cleared");
    document.getElementById("scratchHeading").textContent = "Our forever begins";
    document.getElementById("scratchNote").textContent = "We would be honoured by your presence, InshaAllah.";
    burstPetals();
  }

  canvas.addEventListener("pointerdown", function (e) {
    if (revealed) return;
    scratching = true; lastPt = null;
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    scratchTo(pointFrom(e));
  });
  canvas.addEventListener("pointermove", function (e) { if (scratching && !revealed) scratchTo(pointFrom(e)); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
    canvas.addEventListener(ev, function () { if (scratching) { scratching = false; lastPt = null; if (!revealed) checkCleared(); } });
  });
  canvas.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); reveal(); }
  });

  paintCover();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!revealed) paintCover(); });
  window.addEventListener("resize", function () { if (!revealed) paintCover(); });

  /* =========================================================
     Countdown — 26 Dec 2026, 8:00 PM Pakistan time
     ========================================================= */
  var target = new Date("2026-12-26T20:00:00+05:00").getTime();
  var cd = {
    d: document.getElementById("cdDays"), h: document.getElementById("cdHours"),
    m: document.getElementById("cdMins"), s: document.getElementById("cdSecs")
  };
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  var cdTimer;
  function tick() {
    var diff = target - Date.now();
    if (diff <= 0) {
      cd.d.textContent = cd.h.textContent = cd.m.textContent = cd.s.textContent = "00";
      document.getElementById("cdDone").hidden = false;
      clearInterval(cdTimer);
      return;
    }
    cd.d.textContent = pad(Math.floor(diff / 86400000));
    cd.h.textContent = pad(Math.floor(diff / 3600000) % 24);
    cd.m.textContent = pad(Math.floor(diff / 60000) % 60);
    cd.s.textContent = pad(Math.floor(diff / 1000) % 60);
  }
  tick();
  cdTimer = setInterval(tick, 1000);

  /* =========================================================
     Reveal on scroll
     ========================================================= */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach(function (n) { io.observe(n); });
  } else {
    reveals.forEach(function (n) { n.classList.add("visible"); });
  }

  /* =========================================================
     Falling petals
     ========================================================= */
  var pc = document.getElementById("petals");
  var px = pc.getContext("2d");
  var petals = [], baseCount = 0, running = false;
  var colors = ["#8e1b33", "#a51520", "#c23b55", "#6f0b17", "#c9a35f", "#b3172a"];

  function sizePetals() {
    var dpr = window.devicePixelRatio || 1;
    pc.width = window.innerWidth * dpr; pc.height = window.innerHeight * dpr;
    px.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  sizePetals();
  window.addEventListener("resize", sizePetals);

  function makePetal(burst) {
    var w = window.innerWidth;
    return {
      x: burst ? w * (0.2 + Math.random() * 0.6) : Math.random() * w,
      y: burst ? -10 - Math.random() * 120 : -20 - Math.random() * window.innerHeight * 0.8,
      size: 5 + Math.random() * 7,
      vy: 0.7 + Math.random() * 1.3,
      vx: (Math.random() - 0.5) * (burst ? 2.2 : 0.6),
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.06,
      sway: Math.random() * 6.28,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 0.6 + Math.random() * 0.35,
      temp: !!burst
    };
  }
  function drawPetal(p) {
    px.save();
    px.translate(p.x, p.y); px.rotate(p.rot);
    px.globalAlpha = p.alpha; px.fillStyle = p.color;
    px.beginPath();
    px.moveTo(0, -p.size);
    px.bezierCurveTo(p.size * 0.9, -p.size * 0.6, p.size * 0.7, p.size * 0.7, 0, p.size);
    px.bezierCurveTo(-p.size * 0.7, p.size * 0.7, -p.size * 0.9, -p.size * 0.6, 0, -p.size);
    px.fill();
    px.restore();
  }
  function frame() {
    var H = window.innerHeight;
    px.clearRect(0, 0, window.innerWidth, H);
    for (var i = petals.length - 1; i >= 0; i--) {
      var p = petals[i];
      p.sway += 0.02;
      p.x += p.vx + Math.sin(p.sway) * 0.5;
      p.y += p.vy; p.rot += p.vr;
      if (p.y > H + 20) {
        if (p.temp) petals.splice(i, 1);
        else petals[i] = makePetal(false);
        continue;
      }
      drawPetal(p);
    }
    if (petals.length) requestAnimationFrame(frame);
    else running = false;
  }
  function run() { if (!running) { running = true; requestAnimationFrame(frame); } }
  function startPetals(n) {
    if (reduceMotion) return;
    baseCount = window.innerWidth < 600 ? n : Math.round(n * 1.6);
    for (var i = 0; i < baseCount; i++) petals.push(makePetal(false));
    run();
  }
  function burstPetals() {
    if (reduceMotion) return;
    for (var i = 0; i < 45; i++) petals.push(makePetal(true));
    run();
  }
})();
