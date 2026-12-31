(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (document.body.dataset.page === "app") return; 

  const canvas = document.createElement("canvas");
  canvas.id = "ceWallpaperCanvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let mouse = { x: 0.5, y: 0.35 };
  let smoothMouse = { x: 0.5, y: 0.35 };

  const orbs = [
    { bx: 0.16, by: 0.22, r: 240, vx: 0.00022, vy: 0.00016, phase: 0.2, color: "rgba(29, 95, 214, 0.14)" },
    { bx: 0.84, by: 0.20, r: 270, vx: -0.00018, vy: 0.00020, phase: 1.7, color: "rgba(14, 165, 233, 0.13)" },
    { bx: 0.72, by: 0.78, r: 290, vx: 0.00015, vy: -0.00019, phase: 3.1, color: "rgba(59, 130, 246, 0.11)" },
    { bx: 0.28, by: 0.82, r: 220, vx: -0.00021, vy: -0.00014, phase: 4.5, color: "rgba(6, 182, 212, 0.10)" }
  ];

  const floatingCrosses = Array.from({ length: 10 }, (_, i) => ({
    x: ((i * 137) % 100) / 100,
    y: ((i * 73 + 15) % 100) / 100,
    size: 7 + (i % 4) * 2.5,
    speed: 0.00012 + (i % 3) * 0.00005,
    rot: (i * 0.5) % (Math.PI * 2),
    rotSpeed: (i % 2 === 0 ? 1 : -1) * 0.00035,
    alpha: 0.07 + (i % 3) * 0.025
  }));

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    mouse.x = e.clientX / Math.max(w, 1);
    mouse.y = e.clientY / Math.max(h, 1);
  });

  resize();

  function drawPlus(x, y, size, angle, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "#1d5fd6";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";

    const arm = size * 0.45;
    ctx.beginPath();
    ctx.moveTo(-arm, 0);
    ctx.lineTo(arm, 0);
    ctx.moveTo(0, -arm);
    ctx.lineTo(0, arm);
    ctx.stroke();
    ctx.restore();
  }

  function drawWaveRibbon(t, offsetY, amp, freq, color, lineW) {
    ctx.save();
    ctx.beginPath();
    const step = 18;
    for (let x = -step; x <= w + step; x += step) {
      const nx = x / Math.max(w, 1);
      const y =
        offsetY +
        Math.sin(nx * Math.PI * 2 * freq + t) * amp +
        Math.cos(nx * Math.PI * 1.5 - t * 0.7) * (amp * 0.35);
      if (x === -step) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    ctx.stroke();
    ctx.restore();
  }

  let startTime = performance.now();

  function render(now) {
    const elapsed = (now - startTime) * 0.001;
    smoothMouse.x += (mouse.x - smoothMouse.x) * 0.04;
    smoothMouse.y += (mouse.y - smoothMouse.y) * 0.04;

    ctx.clearRect(0, 0, w, h);

  
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    const night = document.documentElement.dataset.theme === "night";
    bgGrad.addColorStop(0, night ? "#07111f" : "#f4f8fb");
    bgGrad.addColorStop(0.55, night ? "#0c1d33" : "#edf4f8");
    bgGrad.addColorStop(1, night ? "#09182a" : "#eaf2f8");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    
    const px = (smoothMouse.x - 0.5) * 34;
    const py = (smoothMouse.y - 0.5) * 28;

    orbs.forEach((o, idx) => {
      const ox = (o.bx + Math.sin(elapsed * 0.35 + o.phase) * 0.06) * w + px * (0.4 + idx * 0.12);
      const oy = (o.by + Math.cos(elapsed * 0.28 + o.phase) * 0.05) * h + py * (0.4 + idx * 0.12);
      const radius = o.r + Math.sin(elapsed * 0.8 + o.phase) * 18;

      const grad = ctx.createRadialGradient(ox, oy, radius * 0.05, ox, oy, radius);
      grad.addColorStop(0, o.color);
      grad.addColorStop(1, "rgba(29, 95, 214, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ox, oy, radius, 0, Math.PI * 2);
      ctx.fill();
    });

  
    drawWaveRibbon(elapsed * 0.65, h * 0.28, 22, 1.3, night ? "rgba(45, 212, 191, 0.12)" : "rgba(29, 95, 214, 0.055)", 1.5);
    drawWaveRibbon(elapsed * 0.48 + 1.4, h * 0.68, 28, 1.1, night ? "rgba(56, 189, 248, 0.10)" : "rgba(14, 165, 233, 0.055)", 1.5);

  
    floatingCrosses.forEach((c) => {
      const cx = ((c.x + elapsed * c.speed) % 1.1 - 0.05) * w + px * 0.25;
      const cy = ((c.y + Math.sin(elapsed * 0.5 + c.rot) * 0.025) % 1.1 - 0.05) * h + py * 0.25;
      drawPlus(cx, cy, c.size, c.rot + elapsed * c.rotSpeed * 120, c.alpha);
    });

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
