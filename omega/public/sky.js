(() => {
  const canvas = document.querySelector("#sky"),
    g = canvas.getContext("2d"),
    planet = document.querySelector("#home .planet"),
    button = document.querySelector("#motion");
  const { sin, cos, PI } = Math,
    tau = 2 * PI;
  let seed = 3981;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({ length: 1700 }, () => [
    rand(),
    rand(),
    rand() ** 3,
    rand() * tau,
  ]);
  // Plasma texture: correlated filaments concentrated just above the limb.
  const cloud = document.createElement("canvas");
  cloud.width = cloud.height = 800;
  const ctx = cloud.getContext("2d");
  ctx.translate(400, 400);
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 1600; i++) {
    const a = rand() * tau,
      h =
        (0.14 + 0.08 * sin(5 * a) + 0.05 * cos(13 * a) + 0.03 * cos(37 * a)) *
          rand() +
        0.05;
    ctx.beginPath();
    for (let j = 0; j < 60; j++) {
      const u = j / 60,
        r = 240 * (0.98 + h * sin(u * PI)),
        b = a + u * h * 0.9 + 0.006 * sin(16 * u + 5 * a) + 0.004 * rand();
      ctx.lineTo(r * cos(b), r * sin(b));
    }
    ctx.strokeStyle = "rgba(255,48,43,.038)";
    ctx.stroke();
  }
  function glow(x, y, r, color) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "transparent");
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function disk(x, y, r, fill) {
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fillStyle = fill;
    g.fill();
  }
  function draw(t) {
    const w = innerWidth,
      h = innerHeight,
      d = Math.min(devicePixelRatio, 2),
      rect = planet.getBoundingClientRect(),
      R = rect.width / 2;
    if (
      canvas.width !== Math.round(d * w) ||
      canvas.height !== Math.round(d * h)
    ) {
      canvas.width = Math.round(d * w);
      canvas.height = Math.round(d * h);
    }
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < Math.min(stars.length, (w * h) / 950); i++) {
      const [x, y, z, p] = stars[i],
        X = (x * w + t * (0.45 + z * 2)) % w,
        Y = y * h + sin(p + t * 0.24) * 3;
      g.globalAlpha =
        (0.32 + z * 0.45 + 0.19 * sin(p + t * (0.5 + z))) * (R ? 1 : 0.47);
      if (z > 0.964) glow(X, Y, 6, "#ff946b");
      disk(X, Y, 0.35 + z * 0.68, i % 3 ? "#ffe3d6" : "#ff987d");
    }
    g.globalAlpha = 1;
    if (!R) return;
    g.translate(rect.left + R, rect.top + R);
    const peak = -1.96 + 0.3 * sin(0.36 * t);
    g.globalCompositeOperation = "lighter";
    glow(0, -0.38 * R, R * 1.8, "#ca133a");
    glow(R * cos(peak), R * sin(peak), R * 0.82, "#ff544e");
    for (let i = 0; i < 2; i++) {
      g.save();
      g.rotate(t * (i ? -0.065 : 0.105) + i * 2);
      g.globalAlpha = 0.55 + 0.14 * sin(t + i);
      const size = (R * 800) / 240;
      g.drawImage(cloud, -size / 2, -size / 2, size, size);
      g.restore();
    }
    g.globalCompositeOperation = "source-over";
    function orbit(front) {
      for (let j = 0; j < 2; j++) {
        g.save();
        g.rotate(-0.29 - j * 0.36 + 0.055 * sin(t * 0.22 + j));
        const a = R * (1.65 + j * 0.13),
          b = R * (0.51 - j * 0.11),
          angle = (t * (j ? 0.38 : 0.54) + j * PI + 0.2) % tau;
        g.beginPath();
        g.ellipse(0, 0, a, b, 0, front ? 0 : PI, front ? PI : tau);
        g.strokeStyle = front ? "#ffc0a55c" : "#ff8f784d";
        g.lineWidth = 0.7;
        g.stroke();
        for (let k = 0; k < 2; k++) {
          const v = angle + k * PI;
          if (sin(v) > 0 !== front) continue;
          const x = a * cos(v),
            y = b * sin(v),
            s = 1 + sin(v) * 0.38;
          glow(x, y, 13 * s, "#ff774e");
          disk(x, y, 1.85 * s, "#fff4d7");
        }
        g.restore();
      }
    }
    orbit(false);
    const rim = g.createLinearGradient(0, -R, 0, R);
    rim.addColorStop(0, "#fff6d9");
    rim.addColorStop(0.17, "#ff8277");
    rim.addColorStop(0.6, "#9c233a");
    rim.addColorStop(1, "#280912");
    g.shadowColor = "#ff344b";
    g.shadowBlur = 14;
    disk(0, 0, R + 1.4, rim);
    g.shadowBlur = 0;
    const shade = g.createRadialGradient(0, R * 0.13, R * 0.6, 0, 0, R);
    shade.addColorStop(0, "#040205");
    shade.addColorStop(0.85, "#10050b");
    shade.addColorStop(1, "#370e19");
    disk(0, 0, R, shade);
    glow(R * cos(peak), R * sin(peak), R * 0.13, "#fff4c9");
    orbit(true);
  }
  let paused =
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      localStorage.shadowMotion === "off",
    t = 0,
    last = 0,
    id;
  function tick(now) {
    if (now - last >= 33) {
      t += Math.min((now - last) / 1000, 0.08);
      last = now;
      draw(t);
    }
    id = requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(id);
    button.textContent = paused ? "Activar movimiento" : "Pausar movimiento";
    draw(t);
    if (!paused && !document.hidden) id = requestAnimationFrame(tick);
  }
  button.onclick = () => {
    paused = !paused;
    localStorage.shadowMotion = paused ? "off" : "on";
    update();
  };
  new ResizeObserver(() => draw(t)).observe(planet);
  addEventListener("resize", update);
  document.addEventListener("visibilitychange", update);
  update();
})();
