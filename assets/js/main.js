(function () {
  "use strict";

  // 1. Bilingual EN / 中文 Toggle with localStorage persistence
  function setLang(lang) {
    var safe = lang === "zh" ? "zh" : "en";
    document.documentElement.dataset.lang = safe;
    document.documentElement.lang = safe === "zh" ? "zh-CN" : "en";
    document.querySelectorAll(".lang-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.lang === safe);
      btn.setAttribute("aria-pressed", btn.dataset.lang === safe ? "true" : "false");
    });
    try {
      localStorage.setItem("pref-lang", safe);
    } catch (e) {}
  }

  document.querySelectorAll(".lang-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setLang(btn.dataset.lang);
    });
  });
  setLang(document.documentElement.dataset.lang || "en");

  // 2. Mobile Hamburger Drawer
  var menuToggle = document.getElementById("menu-toggle");
  var mobileDrawer = document.getElementById("mobile-drawer");
  if (menuToggle && mobileDrawer) {
    var setOpen = function (open) {
      menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
      mobileDrawer.hidden = !open;
    };
    menuToggle.addEventListener("click", function () {
      setOpen(menuToggle.getAttribute("aria-expanded") !== "true");
    });
    mobileDrawer.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") setOpen(false);
    });
  }

  // 3. Inline CAPG Architecture Preview Toggle
  var archBtn = document.getElementById("toggleArchBtn");
  var archDrawer = document.getElementById("archDrawer");
  if (archBtn && archDrawer) {
    archBtn.addEventListener("click", function () {
      var open = archDrawer.classList.toggle("open");
      archBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // 4. Background Tabs (News | Education | Honours & Awards)
  var tabBtns = document.querySelectorAll(".tab-btn");
  var panels = document.querySelectorAll(".tab-panel");
  if (tabBtns.length) {
    tabBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        tabBtns.forEach(function (b) { b.classList.remove("active"); });
        panels.forEach(function (p) { p.classList.remove("active"); });
        btn.classList.add("active");
        var target = document.getElementById("tab-" + btn.dataset.tab);
        if (target) target.classList.add("active");
      });
    });
  }

  // 5. Click-to-Enlarge Schematic Modal (cards + CAPG figures)
  var modal = document.getElementById("zoomModal");
  var zoomImg = document.getElementById("zoomImg");
  var zoomTitle = document.getElementById("zoomTitle");
  var zoomClose = document.getElementById("zoomClose");
  if (modal && zoomImg) {
    var openZoom = function (src, title) {
      zoomImg.src = src;
      if (zoomTitle) zoomTitle.textContent = title || "Schematic";
      modal.classList.add("open");
    };
    document.querySelectorAll("[data-zoom-src]").forEach(function (el) {
      el.addEventListener("click", function () {
        openZoom(el.dataset.zoomSrc, el.dataset.zoomTitle);
      });
    });
    document.querySelectorAll(".ac-figure img").forEach(function (img) {
      img.addEventListener("click", function () {
        var fig = img.closest("figure");
        var cap = fig ? fig.querySelector("figcaption") : null;
        openZoom(img.getAttribute("src"), cap ? cap.textContent.trim().slice(0, 90) : img.alt);
      });
    });
    if (zoomClose) {
      zoomClose.addEventListener("click", function () { modal.classList.remove("open"); });
    }
    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) modal.classList.remove("open");
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") modal.classList.remove("open");
    });
  }

  // 6. Research page illustrative swarm canvas
  var canvas = document.getElementById("swarm-canvas");
  if (!canvas || !canvas.getContext) return;
  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  var ctx = canvas.getContext("2d");
  var width = 0, height = 0, dpr = 1, rafId = null;
  var ROBOT_COUNT = 20, LINK_RADIUS = 135;
  var robots = [], edges = [];
  var beacon = { x: 0.72, y: 0.48, pulse: 0 };

  function seedRobots() {
    robots = [];
    for (var i = 0; i < ROBOT_COUNT; i++) {
      var angle = (i / ROBOT_COUNT) * Math.PI * 2;
      var rx = 0.14 + (i % 5) * 0.15 + Math.sin(i * 1.7) * 0.05;
      var ry = 0.18 + Math.floor(i / 5) * 0.19 + Math.cos(i * 2.1) * 0.05;
      var x = Math.max(0.08, Math.min(0.92, rx)) * width;
      var y = Math.max(0.12, Math.min(0.88, ry)) * height;
      robots.push({ x: x, y: y, vx: Math.cos(angle) * 0.45, vy: Math.sin(angle) * 0.45, bx: x, by: y });
    }
  }

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (robots.length === 0) {
      seedRobots();
      if (reducedMotionQuery.matches) {
        for (var s = 0; s < 55; s++) stepSimulation(false);
      }
    }
  }

  function pickNextBeacon() {
    beacon.x = beacon.x > 0.5 ? 0.24 + Math.random() * 0.18 : 0.62 + Math.random() * 0.22;
    beacon.y = 0.25 + Math.random() * 0.5;
  }

  function stepSimulation(allowRelocate) {
    var tx = beacon.x * width, ty = beacon.y * height;
    beacon.pulse = (beacon.pulse + 0.04) % (Math.PI * 2);
    var nearCount = 0;
    for (var i = 0; i < robots.length; i++) {
      var r = robots[i];
      var dx = tx - r.x, dy = ty - r.y;
      var dist = Math.hypot(dx, dy) || 1;
      if (dist < 42) nearCount++;
      if (dist < Math.hypot(tx - r.bx, ty - r.by)) { r.bx = r.x; r.by = r.y; }
      r.vx = r.vx * 0.96 + (dx / dist) * 0.12 + (r.bx - r.x) * 0.006 + (Math.random() - 0.5) * 0.16;
      r.vy = r.vy * 0.96 + (dy / dist) * 0.12 + (r.by - r.y) * 0.006 + (Math.random() - 0.5) * 0.16;
      var speed = Math.hypot(r.vx, r.vy);
      if (speed > 1.85) { r.vx = (r.vx / speed) * 1.85; r.vy = (r.vy / speed) * 1.85; }
      r.x += r.vx; r.y += r.vy;
      if (r.x < 16) { r.x = 16; r.vx = Math.abs(r.vx); }
      if (r.x > width - 16) { r.x = width - 16; r.vx = -Math.abs(r.vx); }
      if (r.y < 16) { r.y = 16; r.vy = Math.abs(r.vy); }
      if (r.y > height - 16) { r.y = height - 16; r.vy = -Math.abs(r.vy); }
    }
    edges = [];
    for (var a = 0; a < robots.length; a++) {
      for (var b = a + 1; b < robots.length; b++) {
        var d = Math.hypot(robots[a].x - robots[b].x, robots[a].y - robots[b].y);
        if (d < LINK_RADIUS) {
          var hash = Math.sin(a * 12.9898 + b * 78.233 + beacon.pulse * 1.4);
          if (hash > 0.25) {
            edges.push({ a: robots[a], b: robots[b], alpha: (1 - d / LINK_RADIUS) * 0.42, blue: hash > 0.72 });
          }
        }
      }
    }
    if (allowRelocate && nearCount >= Math.floor(ROBOT_COUNT * 0.7)) {
      pickNextBeacon();
      for (var j = 0; j < robots.length; j++) { robots[j].bx = robots[j].x; robots[j].by = robots[j].y; }
    }
  }

  function drawFrame() {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "rgba(245, 245, 247, 0.06)";
    for (var gx = 32; gx < width; gx += 48) {
      for (var gy = 32; gy < height; gy += 48) ctx.fillRect(gx, gy, 1.5, 1.5);
    }
    var tx = beacon.x * width, ty = beacon.y * height;
    var ringRadius = 18 + Math.sin(beacon.pulse) * 6;
    var grad = ctx.createRadialGradient(tx, ty, 2, tx, ty, 64);
    grad.addColorStop(0, "rgba(59, 130, 246, 0.45)");
    grad.addColorStop(0.5, "rgba(59, 130, 246, 0.12)");
    grad.addColorStop(1, "rgba(59, 130, 246, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(tx, ty, 64, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(59, 130, 246, 0.45)";
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.arc(tx, ty, ringRadius, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#3b82f6";
    ctx.beginPath(); ctx.arc(tx, ty, 5.5, 0, Math.PI * 2); ctx.fill();
    for (var e = 0; e < edges.length; e++) {
      var edge = edges[e];
      ctx.strokeStyle = edge.blue
        ? "rgba(96, 165, 250, " + (edge.alpha * 1.35).toFixed(3) + ")"
        : "rgba(245, 245, 247, " + edge.alpha.toFixed(3) + ")";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(edge.a.x, edge.a.y); ctx.lineTo(edge.b.x, edge.b.y); ctx.stroke();
    }
    for (var i = 0; i < robots.length; i++) {
      ctx.fillStyle = "rgba(245, 245, 247, 0.88)";
      ctx.beginPath(); ctx.arc(robots[i].x, robots[i].y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  function loop() {
    stepSimulation(true);
    drawFrame();
    rafId = window.requestAnimationFrame(loop);
  }

  resizeCanvas();
  drawFrame();
  if (!reducedMotionQuery.matches) rafId = window.requestAnimationFrame(loop);
  window.addEventListener("resize", function () { resizeCanvas(); drawFrame(); });
})();
