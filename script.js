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
  // when animating, each item is wrapped in a <g> that CSS grows in ("bloom")
  var animCtx = null; // { W: width } while building an animated garland
  function wrap(g, node, cls, x) {
    if (!animCtx) { g.appendChild(node); return; }
    var w = el("g", { "class": cls });
    var dist = Math.abs(x - animCtx.W / 2) / animCtx.W;          // 0 centre … .5 ends
    w.style.transitionDelay = (0.15 + dist * 1.6 + (cls === "bloom" ? 0.25 : 0)).toFixed(2) + "s";
    w.appendChild(node); g.appendChild(w);
  }
  function addLeaf(g, x, y, len, angle) {
    var h = len * 24 / 44;
    wrap(g, useSym("leaf", x, y - h / 2, len, h, angle, x, y), "leaf-grow", x);
  }
  function addSprig(g, x, y, len, angle) {
    var h = len / 2;
    wrap(g, useSym("sprig", x, y - h / 2, len, h, angle, x, y), "leaf-grow", x);
  }
  function addRose(g, x, y, size, angle) {
    wrap(g, useSym("rose", x - size / 2, y - size / 2, size, size, angle, x, y), "bloom", x);
  }
  function addBud(g, x, y, r) {
    wrap(g, el("circle", { cx: x, cy: y, r: r, fill: "url(#gPetalMid)", stroke: "#2a0207", "stroke-opacity": ".4" }), "bloom", x);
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
      animCtx = type.indexOf("hero") === 0 ? null : { W: W };
      box.appendChild(garland(W, H, seed, garlandOpts[type]));
      animCtx = null;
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

  /* ---------- velvet curtain, drawn on canvas ---------- */
  var curtain = (function () {
    var cv = document.getElementById("curtainCanvas");
    var c = cv.getContext("2d");
    var W = 0, H = 0, dpr = 1;
    var STR = 130, ROWS = 22;
    var DUR = 2.7, LAG = 0.55, SETTLE = 3.2;
    var openAt = null, done = false, raf = 0;

    function shades(seed) {
      var r = rng(seed), a = [], p1 = r() * 6, p2 = r() * 6;
      var f = Math.max(4.2, (window.innerWidth / 2) / 46) * (0.95 + r() * 0.1);
      for (var i = 0; i < STR; i++) {
        var u = (i + 0.5) / STR;
        var ph = u * f * Math.PI * 2 + 0.8 * Math.sin(u * 9.1 + p1) + 0.45 * Math.sin(u * 21.7 + p2);
        a.push(Math.sin(ph) + 0.22 * Math.sin(ph * 2.3 + 0.7));
      }
      return a;
    }
    var shadeL, shadeR;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      shadeL = shades(3); shadeR = shades(8);
    }
    function ease(x) { return x <= 0 ? 0 : x >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x); }

    // how far each row of the curtain has travelled (0 closed … 1 gathered)
    function rowProgress(T, v) {
      if (T === null) return 0;
      var p = ease((T - v * LAG) / DUR);
      var after = T - DUR - v * LAG;
      if (after > 0) p += v * v * 0.06 * Math.sin(after * 7) * Math.exp(-after * 2); // hem swings, then settles
      return p;
    }
    function colour(s) {
      var b = Math.max(0, Math.min(1, (s + 1) / 2));
      b = Math.pow(b, 1.25);
      var lo, hi, t;
      if (b < 0.6) { lo = [28, 2, 7]; hi = [118, 13, 27]; t = b / 0.6; }
      else { lo = [118, 13, 27]; hi = [200, 56, 66]; t = (b - 0.6) / 0.4; }
      return "rgb(" + Math.round(lo[0] + (hi[0] - lo[0]) * t) + "," + Math.round(lo[1] + (hi[1] - lo[1]) * t) + "," + Math.round(lo[2] + (hi[2] - lo[2]) * t) + ")";
    }

    function drawSide(T, time, shade) {
      var Wh = W / 2 + 2;
      var gTop = Math.max(W * 0.085, 30), gBot = gTop * 1.5;
      var prog = [], idle = [], pAvg = 0;
      for (var r = 0; r <= ROWS; r++) {
        var v = r / ROWS;
        prog.push(rowProgress(T, v)); pAvg += prog[r];
      }
      pAvg /= ROWS + 1;
      // x of every strip boundary on every row
      var X = [];
      for (var i = 0; i <= STR; i++) {
        var u = i / STR, col = [];
        for (var rr = 0; rr <= ROWS; rr++) {
          var vv = rr / ROWS, p = prog[rr];
          var closed = u * Wh, open = Math.pow(u, 0.92) * (gTop + (gBot - gTop) * vv);
          var breeze = Math.sin(time * 1.1 + u * 5 + vv * 2) * 2.4 * vv * vv * (1 - Math.min(1, p));
          col.push(closed + (open - closed) * p + breeze);
        }
        X.push(col);
      }
      // soft shadow cast by the leading edge
      c.save();
      c.shadowColor = "rgba(0,0,0,.65)"; c.shadowBlur = 28; c.shadowOffsetX = 6;
      c.fillStyle = "#1c0205";
      c.beginPath(); c.moveTo(0, 0);
      for (var a = 0; a <= ROWS; a++) c.lineTo(X[STR][a], (a / ROWS) * H);
      c.lineTo(0, H); c.closePath(); c.fill();
      c.restore();
      // velvet folds
      var depth = 0.85 + 0.4 * pAvg;
      for (var k = 0; k < STR; k++) {
        c.fillStyle = colour(shade[k] * depth);
        c.beginPath();
        for (var q = 0; q <= ROWS; q++) c.lineTo(X[k][q] - 0.4, (q / ROWS) * H);
        for (var w = ROWS; w >= 0; w--) c.lineTo(X[k + 1][w] + 0.4, (w / ROWS) * H);
        c.closePath(); c.fill();
      }
      // gold braid + fringe along the hem
      c.strokeStyle = "rgba(214,178,105,.9)"; c.lineWidth = 2.2;
      c.beginPath();
      for (var b = 0; b <= STR; b++) c.lineTo(X[b][ROWS], H - 13);
      c.stroke();
      c.strokeStyle = "rgba(201,163,95,.75)"; c.lineWidth = 1;
      c.beginPath();
      for (var f = 0; f <= STR; f += 1) { c.moveTo(X[f][ROWS], H - 12); c.lineTo(X[f][ROWS] + 0.5, H); }
      c.stroke();
    }

    function draw(time) {
      var T = openAt === null ? null : (time - openAt);
      c.clearRect(0, 0, W, H);
      drawSide(T, time, shadeL);
      c.save(); c.translate(W, 0); c.scale(-1, 1);
      drawSide(T, time, shadeR);
      c.restore();
      // lighting: warm top light, darker floor
      c.globalCompositeOperation = "source-atop";
      var g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "rgba(255,190,150,.12)"); g.addColorStop(0.3, "rgba(0,0,0,0)");
      g.addColorStop(0.8, "rgba(0,0,0,.22)"); g.addColorStop(1, "rgba(0,0,0,.5)");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      var rg = c.createRadialGradient(W / 2, H * 0.3, 0, W / 2, H * 0.3, Math.max(W, H) * 0.55);
      rg.addColorStop(0, "rgba(255,170,120,.16)"); rg.addColorStop(1, "rgba(255,170,120,0)");
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = "source-over";
    }

    function loop(ms) {
      var time = ms / 1000;
      draw(time);
      if (openAt !== null && time - openAt > DUR + LAG + SETTLE) { done = true; return; }
      raf = requestAnimationFrame(loop);
    }

    resize();
    draw(performance.now() / 1000);
    if (!reduceMotion) raf = requestAnimationFrame(loop);
    window.addEventListener("resize", function () {
      resize();
      draw(done ? 1e9 : performance.now() / 1000);
    });

    return {
      open: function () {
        var now = performance.now() / 1000;
        if (reduceMotion) { openAt = now - 100; done = true; draw(now); return; }
        openAt = now;
        if (done || !raf) raf = requestAnimationFrame(loop);
      }
    };
  })();

  /* ---------- floating gold dust in the hero ---------- */
  (function () {
    if (reduceMotion) return;
    var cv = document.getElementById("dustCanvas"), c = cv.getContext("2d");
    var W, H, parts = [], visible = true;
    function resize() {
      var d = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);
    var n = W < 600 ? 38 : 70;
    function make(anyY) {
      return { x: Math.random() * W, y: anyY ? Math.random() * H : H + 10,
        r: 0.5 + Math.random() * 1.6, vy: 0.12 + Math.random() * 0.35, vx: (Math.random() - 0.5) * 0.15,
        ph: Math.random() * 6.28, sp: 0.02 + Math.random() * 0.04 };
    }
    for (var i = 0; i < n; i++) parts.push(make(true));
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) requestAnimationFrame(tick); }).observe(hero);
    }
    function tick() {
      if (!visible) return;
      c.clearRect(0, 0, W, H);
      c.globalCompositeOperation = "lighter";
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y -= p.vy; p.x += p.vx + Math.sin(p.ph) * 0.12; p.ph += p.sp;
        if (p.y < -10) parts[i] = p = make(false);
        var a = 0.35 + 0.65 * Math.abs(Math.sin(p.ph * 1.7));
        c.fillStyle = "rgba(255,214,150," + (a * 0.18).toFixed(3) + ")";
        c.beginPath(); c.arc(p.x, p.y, p.r * 3.2, 0, 6.283); c.fill();
        c.fillStyle = "rgba(255,236,190," + (a * 0.9).toFixed(3) + ")";
        c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.fill();
      }
      c.globalCompositeOperation = "source-over";
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  function openInvitation() {
    if (!hero.classList.contains("is-closed")) return;
    hero.classList.remove("is-closed");
    hero.classList.add("is-open");
    curtain.open();
    hero.removeAttribute("role");
    hero.removeAttribute("tabindex");
    hero.setAttribute("aria-label", "Wedding invitation");
    musicBtn.hidden = false;
    playMusic();
    setTimeout(function () { startPetals(16); }, 2200);
    setTimeout(function () { document.body.classList.remove("locked"); }, reduceMotion ? 0 : 3400);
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
  function setNum(node, val) {
    if (node.textContent === val) return;
    node.textContent = val;
    node.classList.remove("tick"); void node.offsetWidth; node.classList.add("tick");
  }
  function tick() {
    var diff = target - Date.now();
    if (diff <= 0) {
      cd.d.textContent = cd.h.textContent = cd.m.textContent = cd.s.textContent = "00";
      document.getElementById("cdDone").hidden = false;
      clearInterval(cdTimer);
      return;
    }
    setNum(cd.d, pad(Math.floor(diff / 86400000)));
    setNum(cd.h, pad(Math.floor(diff / 3600000) % 24));
    setNum(cd.m, pad(Math.floor(diff / 60000) % 60));
    setNum(cd.s, pad(Math.floor(diff / 1000) % 60));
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
    document.querySelectorAll(".floral-divider").forEach(function (n) { io.observe(n); });
  } else {
    document.querySelectorAll(".floral-divider").forEach(function (n) { n.classList.add("visible"); });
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
