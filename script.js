(function () {
  "use strict";

  /* ---------- Opening curtain ---------- */
  var intro = document.getElementById("intro");
  var openBtn = document.getElementById("openBtn");

  /* ---------- Background music ---------- */
  var music = document.getElementById("bgMusic");
  var musicBtn = document.getElementById("musicBtn");
  var fadeTimer;
  var CHORUS_START = 53;   // seconds: where the song starts on first open
  var startedOnce = false;

  function setBtn(playing) {
    musicBtn.classList.toggle("playing", playing);
    musicBtn.classList.toggle("muted", !playing);
    musicBtn.setAttribute("aria-label", playing ? "Pause music" : "Play music");
  }

  function playMusic() {
    clearInterval(fadeTimer);
    music.volume = 0;
    if (!startedOnce) {
      startedOnce = true;
      if (music.readyState >= 1) music.currentTime = CHORUS_START;
      else music.addEventListener("loadedmetadata", function () {
        music.currentTime = CHORUS_START;
      }, { once: true });
    }
    var p = music.play();
    if (p && p.catch) p.catch(function () { setBtn(false); });
    setBtn(true);
    fadeTimer = setInterval(function () {
      music.volume = Math.min(0.7, music.volume + 0.05);
      if (music.volume >= 0.7) clearInterval(fadeTimer);
    }, 150);
  }

  musicBtn.addEventListener("click", function () {
    if (music.paused) playMusic();
    else { clearInterval(fadeTimer); music.pause(); setBtn(false); }
  });

  function openInvite() {
    musicBtn.hidden = false;
    playMusic();
    intro.classList.add("open");
    document.body.classList.remove("locked");
    startPetals();
    setTimeout(function () { intro.style.display = "none"; }, 1700);
  }
  openBtn.addEventListener("click", openInvite);

  /* ---------- Countdown (26 Dec 2026, 8:00 PM Pakistan time) ---------- */
  var target = new Date("2026-12-26T20:00:00+05:00").getTime();
  var els = {
    d: document.getElementById("cd-days"),
    h: document.getElementById("cd-hours"),
    m: document.getElementById("cd-mins"),
    s: document.getElementById("cd-secs")
  };
  function pad(n) { return String(n).padStart(2, "0"); }
  function tick() {
    var diff = target - Date.now();
    if (diff <= 0) {
      els.d.textContent = els.h.textContent = els.m.textContent = els.s.textContent = "00";
      document.getElementById("cdDone").hidden = false;
      clearInterval(timer);
      return;
    }
    els.d.textContent = pad(Math.floor(diff / 86400000));
    els.h.textContent = pad(Math.floor((diff / 3600000) % 24));
    els.m.textContent = pad(Math.floor((diff / 60000) % 60));
    els.s.textContent = pad(Math.floor((diff / 1000) % 60));
  }
  var timer = setInterval(tick, 1000);
  tick();

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- Falling rose petals ---------- */
  var canvas = document.getElementById("petals");
  var ctx = canvas.getContext("2d");
  var petals = [];
  var running = false;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var colors = ["#8e1b33", "#a3243f", "#c23b55", "#d4af6a", "#7a1428"];

  function resize() {
    var dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function makePetal(fromTop) {
    return {
      x: Math.random() * window.innerWidth,
      y: fromTop ? -20 - Math.random() * window.innerHeight : -20,
      size: 6 + Math.random() * 8,
      speed: 0.6 + Math.random() * 1.2,
      drift: (Math.random() - 0.5) * 0.6,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.04,
      sway: Math.random() * Math.PI * 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 0.55 + Math.random() * 0.4
    };
  }

  function drawPetal(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.6, p.size * 0.7, p.size * 0.7, 0, p.size);
    ctx.bezierCurveTo(-p.size * 0.7, p.size * 0.7, -p.size * 0.9, -p.size * 0.6, 0, -p.size);
    ctx.fill();
    ctx.restore();
  }

  function loop() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    petals.forEach(function (p, i) {
      p.sway += 0.02;
      p.x += p.drift + Math.sin(p.sway) * 0.5;
      p.y += p.speed;
      p.angle += p.spin;
      if (p.y > window.innerHeight + 20) petals[i] = makePetal(false);
      drawPetal(p);
    });
    requestAnimationFrame(loop);
  }

  function startPetals() {
    if (running || reduce) return;
    running = true;
    var count = window.innerWidth < 600 ? 22 : 38;
    for (var i = 0; i < count; i++) petals.push(makePetal(true));
    loop();
  }
})();
