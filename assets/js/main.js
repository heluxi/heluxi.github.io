(function () {
  "use strict";

  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  // 1. Dark / Light theme toggle
  var themeToggle = document.getElementById("theme-toggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem("pref-theme", next);
      } catch (e) {
        // Ignore storage restrictions
      }
    });
  }

  // 2. Mobile hamburger menu
  var menuToggle = document.getElementById("menu-toggle");
  var mobileDrawer = document.getElementById("mobile-drawer");
  if (menuToggle && mobileDrawer) {
    var setMenuOpen = function (open) {
      menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
      mobileDrawer.hidden = !open;
    };

    menuToggle.addEventListener("click", function () {
      var isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      setMenuOpen(!isOpen);
    });

    mobileDrawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenuOpen(false);
      });
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        setMenuOpen(false);
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 768) {
        setMenuOpen(false);
      }
    });
  }

  // 3. IntersectionObserver scroll fade-in
  var revealEls = document.querySelectorAll("[data-reveal]");
  if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  } else {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
    );

    revealEls.forEach(function (el) {
      observer.observe(el);
    });
  }

  // 4. Swarm robotics PSO beacon search canvas
  var canvas = document.getElementById("swarm-canvas");
  if (!canvas || !canvas.getContext) {
    return;
  }

  var ctx = canvas.getContext("2d");
  var width = 0;
  var height = 0;
  var dpr = 1;
  var rafId = null;

  var ROBOT_COUNT = 20;
  var LINK_RADIUS = 135;
  var robots = [];
  var edges = [];
  var beacon = { x: 0.72, y: 0.48, pulse: 0 };

  function seedRobots() {
    robots = [];
    for (var i = 0; i < ROBOT_COUNT; i++) {
      var angle = (i / ROBOT_COUNT) * Math.PI * 2;
      var rx = 0.14 + (i % 5) * 0.15 + Math.sin(i * 1.7) * 0.05;
      var ry = 0.18 + Math.floor(i / 5) * 0.19 + Math.cos(i * 2.1) * 0.05;
      robots.push({
        x: Math.max(0.08, Math.min(0.92, rx)) * width,
        y: Math.max(0.12, Math.min(0.88, ry)) * height,
        vx: Math.cos(angle) * 0.45,
        vy: Math.sin(angle) * 0.45,
        bx: 0,
        by: 0
      });
      robots[i].bx = robots[i].x;
      robots[i].by = robots[i].y;
    }
  }

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (robots.length === 0) {
      seedRobots();
      if (reducedMotionQuery.matches) {
        for (var s = 0; s < 55; s++) {
          stepSimulation(false);
        }
      }
    }
  }

  function pickNextBeacon() {
    var curX = beacon.x;
    var nextX = curX > 0.5 ? 0.24 + Math.random() * 0.18 : 0.62 + Math.random() * 0.22;
    var nextY = 0.25 + Math.random() * 0.5;
    beacon.x = nextX;
    beacon.y = nextY;
  }

  function stepSimulation(allowRelocate) {
    var tx = beacon.x * width;
    var ty = beacon.y * height;
    beacon.pulse = (beacon.pulse + 0.04) % (Math.PI * 2);

    var nearCount = 0;
    for (var i = 0; i < robots.length; i++) {
      var r = robots[i];
      var dx = tx - r.x;
      var dy = ty - r.y;
      var dist = Math.hypot(dx, dy) || 1;
      if (dist < 42) {
        nearCount++;
      }

      // Update personal best approximation toward beacon
      var bestDist = Math.hypot(tx - r.bx, ty - r.by);
      if (dist < bestDist) {
        r.bx = r.x;
        r.by = r.y;
      }

      // PSO-like velocity update with small stochastic exploration
      var pull = 0.015;
      var pPull = 0.006;
      r.vx = r.vx * 0.96 + (dx / dist) * pull * 8 + (r.bx - r.x) * pPull + (Math.random() - 0.5) * 0.16;
      r.vy = r.vy * 0.96 + (dy / dist) * pull * 8 + (r.by - r.y) * pPull + (Math.random() - 0.5) * 0.16;

      var speed = Math.hypot(r.vx, r.vy);
      var maxSpeed = 1.85;
      if (speed > maxSpeed) {
        r.vx = (r.vx / speed) * maxSpeed;
        r.vy = (r.vy / speed) * maxSpeed;
      }

      r.x += r.vx;
      r.y += r.vy;

      // Soft boundary reflection
      if (r.x < 16) { r.x = 16; r.vx = Math.abs(r.vx); }
      if (r.x > width - 16) { r.x = width - 16; r.vx = -Math.abs(r.vx); }
      if (r.y < 16) { r.y = 16; r.vy = Math.abs(r.vy); }
      if (r.y > height - 16) { r.y = height - 16; r.vy = -Math.abs(r.vy); }
    }

    // Update intermittent communication links
    edges = [];
    for (var a = 0; a < robots.length; a++) {
      for (var b = a + 1; b < robots.length; b++) {
        var d = Math.hypot(robots[a].x - robots[b].x, robots[a].y - robots[b].y);
        if (d < LINK_RADIUS) {
          // Deterministic-feeling intermittent drop based on pair phase & noise
          var hash = Math.sin(a * 12.9898 + b * 78.233 + beacon.pulse * 1.4);
          if (hash > 0.25) {
            edges.push({
              a: robots[a],
              b: robots[b],
              alpha: (1 - d / LINK_RADIUS) * 0.42,
              blue: hash > 0.72
            });
          }
        }
      }
    }

    if (allowRelocate && nearCount >= Math.floor(ROBOT_COUNT * 0.7)) {
      pickNextBeacon();
      for (var j = 0; j < robots.length; j++) {
        robots[j].bx = robots[j].x;
        robots[j].by = robots[j].y;
      }
    }
  }

  function drawFrame() {
    if (!width || !height) {
      return;
    }

    ctx.clearRect(0, 0, width, height);

    // Subtle background grid points
    ctx.fillStyle = "rgba(245, 245, 247, 0.06)";
    for (var gx = 32; gx < width; gx += 48) {
      for (var gy = 32; gy < height; gy += 48) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }

    // Beacon glow
    var tx = beacon.x * width;
    var ty = beacon.y * height;
    var ringRadius = 18 + Math.sin(beacon.pulse) * 6;

    var grad = ctx.createRadialGradient(tx, ty, 2, tx, ty, 64);
    grad.addColorStop(0, "rgba(0, 113, 227, 0.45)");
    grad.addColorStop(0.5, "rgba(0, 113, 227, 0.12)");
    grad.addColorStop(1, "rgba(0, 113, 227, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(tx, ty, 64, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(0, 113, 227, 0.45)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(tx, ty, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#0071e3";
    ctx.beginPath();
    ctx.arc(tx, ty, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Intermittent communication links
    for (var e = 0; e < edges.length; e++) {
      var edge = edges[e];
      ctx.strokeStyle = edge.blue
        ? "rgba(0, 113, 227, " + (edge.alpha * 1.35).toFixed(3) + ")"
        : "rgba(245, 245, 247, " + edge.alpha.toFixed(3) + ")";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(edge.a.x, edge.a.y);
      ctx.lineTo(edge.b.x, edge.b.y);
      ctx.stroke();
    }

    // Robot particles
    for (var i = 0; i < robots.length; i++) {
      var r = robots[i];
      ctx.fillStyle = "rgba(245, 245, 247, 0.88)";
      ctx.beginPath();
      ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop() {
    stepSimulation(true);
    drawFrame();
    rafId = window.requestAnimationFrame(loop);
  }

  resizeCanvas();
  drawFrame();

  if (!reducedMotionQuery.matches) {
    rafId = window.requestAnimationFrame(loop);
  }

  window.addEventListener("resize", function () {
    resizeCanvas();
    drawFrame();
  });

  if (reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener("change", function (ev) {
      if (ev.matches && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
        drawFrame();
      } else if (!ev.matches && rafId === null) {
        rafId = window.requestAnimationFrame(loop);
      }
    });
  }
})();
