(() => {
  "use strict";
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  // A miniatura é uma ilustração feita para o portfólio.
  const { cos, sin, PI, max, min, abs } = Math;
  const tau = PI * 2;
  const randomStream = (seed) => () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;

  function polygon(ctx, p, fill, stroke, width = 1) {
    ctx.beginPath();
    ctx.moveTo(...p[0]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(...p[i]);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function ellipse(ctx, x, y, w, h, fill, stroke, width = 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, tau);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  function shine(ctx, x, y, r, color, squash = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, squash);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    ctx.restore();
  }

  // Perfis da base, estrutura, telhado e remate da lanterna de pedra.
  function lantern(ctx, yaw) {
    const tilt = 0.27;
    const proj = (r, y, a) => [r * sin(a), r * cos(a) * tilt - y];
    const mix = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    const inside = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) < (q[1] - p[1]) * (r[0] - p[0]);
    const stone = (l, t) => `rgb(${l * 1.04 + t} ${l * 0.98 + t * 0.47} ${l * 0.9 + 4 + t * 0.06})`;
    const make = (rings, n = 8, offset = 0) => {
      const ring = (i, k) => proj(rings[i][1], rings[i][0], yaw + offset + (k - 0.5) * tau / n);
      for (let i = 0; i < rings.length - 1; i++) {
        const [y, r, base = 100, kind] = rings[i];
        const dy = rings[i + 1][0] - y, dr = r - rings[i + 1][1];
        const a = Math.atan2(dr, dy);
        for (let k = 0; k < n; k++) {
          const p = ring(i, k), q = ring(i, k + 1), s = ring(i + 1, k + 1), t = ring(i + 1, k);
          if (!inside(p, q, t)) continue;
          const theta = yaw + offset + k * tau / n;
          const normal = 0.78 * sin(a) + 0.64 * cos(a) * cos(theta + 0.98);
          const light = base * (0.53 + 0.55 * normal + 0.12 * abs(sin(theta))) + 6;
          const bounce = max(0, 1 - abs(y - 364) / 110) * (kind === "paper" ? 0 : 60);
          const color = stone(light, bounce);
          const face = [p, q, s, t];
          polygon(ctx, face, color, color, 0.86);
          const at = (x, y2) => mix(mix(p, t, y2), mix(q, s, y2), x);
          const quad = (x1, y1, x2, y2, col) => polygon(ctx, [at(x1, y1), at(x2, y1), at(x2, y2), at(x1, y2)], col);
          if (kind === "paper") {
            let g = ctx.createLinearGradient(...p, ...t);
            g.addColorStop(0, "#df7322");
            g.addColorStop(0.46, "#fff7be");
            g.addColorStop(1, "#ee9b32");
            quad(0.085, 0.045, 0.915, 0.955, g);
            for (let j = 1; j < 4; j++) quad(j * 0.2 + 0.092, 0.035, j * 0.2 + 0.108, 0.965, "#3c241be0");
            for (const j of [0.18, 0.79]) quad(0.075, j, 0.925, j + 0.018, "#302219e3");
            quad(0.076, 0.03, 0.105, 0.965, "#271c17");
            quad(0.89, 0.03, 0.924, 0.965, "#271c17");
            quad(0.018, 0, 0.045, 1, "#f4c78857");
          }
        }
      }
    };
    shine(ctx, 0, -361, 255, "#fc92362f");
    make([[0, 135, 58], [12, 139, 91], [29, 139, 146], [42, 119, 95], [49, 119, 50], [52, 106, 126], [69, 104, 137], [76, 88, 75], [79,
    80, 126], [98, 47, 85], [106, 47, 75], [111, 40, 98], [209, 40, 85], [219, 47, 122], [229, 48, 84], [245, 83, 50], [252, 105, 110],
    [266, 120, 73], [270, 142, 91], [286, 142, 127], [295, 132, 149], [296, 0]]);
    make([
      [295, 100, 92],
      [306, 99, 78],
      [311, 88, 72, "paper"],
      [414, 88, 92],
      [419, 104, 105],
      [432, 108, 85],
      [435, 0]
    ], 6);
    make([[434, 104, 62], [449, 151, 47], [463, 184, 112], [473, 188, 146], [488, 123, 144], [503, 82, 139], [524, 48, 134], [539, 37, 83],
    [544, 37, 130], [550, 0]], 8);
    make([
      [548, 34, 89],
      [552, 35, 150],
      [559, 26, 80],
      [570, 16, 84],
      [576, 25, 123],
      [590, 25, 152],
      [600, 18, 145],
      [615, 0]
    ], 10);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    shine(ctx, 0, -358, 147, "#fc8b193c");
    shine(ctx, 0, -356, 85, "#ffc74331");
    ctx.restore();
  }

  function drawGarden(canvas, ctx) {
    const btn = document.querySelector("[data-water]");
    const status = document.querySelector(".water-status");
    const bg = document.createElement("canvas");
    bg.width = canvas.width;
    bg.height = canvas.height;
    const c = bg.getContext("2d"), rand = randomStream(8238);
    const pick = (a) => a[Math.floor(rand() * a.length)];
    const circle = (x, y, w, h, fill, stroke, a) => ellipse(c, x, y, w, h, fill, stroke, a);
    const shape = (p, fill, border, w) => polygon(c, p, fill, border, w);

    function gradient(x, y, x1, y1, colors) {
      const g = c.createLinearGradient(x, y, x1, y1);
      colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
      return g;
    }

    // Bacia de cerâmica, linhas do esmalte e reflexos.
    shine(c, 440, 620, 439, "#000000ef", 0.17);
    shine(c, 420, 410, 404, "#9b783327", 0.72);
    const pot = gradient(85, 0, 789, 0, ["#160f0b", "#513429", "#291c1a", "#35271f", "#564333", "#271f1c", "#16110e"]);
    circle(440, 550, 312, 113, pot, "#886446", 2);
    circle(440, 536, 337, 120, pot, "#292222", 2);
    circle(440, 520, 354, 126, pot, "#9f7851", 2);
    circle(440, 507, 363, 130, pot, "#170e0c", 4);
    circle(440, 501, 362, 129, "#423428", "#a48359", 2);
    circle(440, 499, 355, 126, "#161d1d", "#64533b", 1.5);
    circle(440, 504, 349, 118, gradient(260, 387, 384, 642, ["#182321", "#17352e", "#1c5a57", "#255f62", "#184044"]), "#090d0b", 4);
    c.save();
    c.clip();
    shine(c, 338, 490, 337, "#071b19bf", 0.46);
    shine(c, 642, 472, 115, "#f99d4083", 1.46);
    for (let i = 0; i < 410; i++) {
      const x = 90 + rand() * 698, y = 416 + rand() * 218;
      const b = abs(x - 633) < rand() * 72 ? "#ffc363" : "#80c1b2";
      c.globalAlpha = rand() * 0.31;
      circle(x, y, rand() * 26, 0.3 + rand(), b);
    }
    c.globalAlpha = 1;
    for (let j = 0; j < 54; j++) {
      const y = 421 + rand() * 161;
      circle(645 + (rand() - 0.55) * 66, y, rand() * 19, 0.7 + rand(), pick(["#ffd67e70", "#fff3c199", "#ffab5f99"]));
    }

    function fish(x, y, r, k) {
      c.save();
      c.translate(x, y);
      c.rotate(r);
      c.scale(k, k * 0.75);
      c.fillStyle = "#0d282963";
      c.beginPath();
      c.ellipse(-4, 10, 41, 11, 0.08, 0, tau);
      c.fill();
      shape([[-9, -6], [-25, -19], [-10, -18], [6, -6]], "#ffe8b494");
      shape([[-10, 6], [-29, 19], [-7, 18], [4, 8]], "#f5dfae94");
      shape([[-29, -6], [-60, -16], [-53, -3], [-62, 2], [-30, 4]], "#fecca4bb");
      c.beginPath();
      c.moveTo(30, 5);
      c.bezierCurveTo(32, -12, -3, -20, -43, -2);
      c.bezierCurveTo(-20, -4, 2, 25, 30, 5);
      c.fillStyle = "#ffedc7";
      c.fill();
      shape([[5, -10], [19, -8], [27, -2], [18, 4], [20, 10], [7, 10], [3, 4]], "#e66227");
      shape([[-7, -7], [-4, 2], [-16, 6], [-22, -5], [-14, -9]], "#d65221");
      circle(23, 6, 1.6, 1.6, "#251612");
      c.restore();
    }
    fish(491, 556, -0.33, 0.95);
    fish(431, 526, 0.31, 0.63);
    c.restore();

    function rock(x, y, w, h, moss = false) {
      const n = 7;
      const p = Array.from({ length: n }, (_, i) => {
        const a = tau * (i + 0.05) / n;
        return [x + w * cos(a) * (0.86 + rand() * 0.14), y + h * sin(a) * 0.33];
      });
      circle(x, y + 2, w, h * 0.36, "#0c1917a8");
      const t = p.map(([u, v]) => [x + (u - x) * (0.45 + rand() * 0.35), y - h * (0.63 + rand() * 0.38) + (v - y) * 0.62]);
      const dark = moss ? ["#464922", "#232d1a", "#475628", "#353e20", "#36441b"] : ["#302d2e", "#3f3a38", "#4c4940", "#272929", "#575347"];
      const top = moss ? ["#72752b", "#8e9038", "#9f963c", "#676c25", "#56631f"] : ["#8f826a", "#75746a", "#63665d", "#988c75", "#68665d"];
      for (let i = n - 1; i >= 0; i--) {
        const j = (i + 1) % n;
        shape([p[i], p[j], t[j], t[i]], pick(dark));
        shape([p[i], p[j], t[i]], pick(dark));
      }
      for (let i = 0; i < n; i++) shape([[x - w * 0.04, y - h * 0.89], t[i], t[(i + 1) % n]], pick(top));
      if (moss) for (let i = 0; i < w * 2; i++) {
        const v = rand() * tau, d = rand();
        const u = x + cos(v) * w * d * 0.82, f = y - h * 0.84 + sin(v) * h * d * 0.27;
        circle(u, f, 1 + rand() * 5, 1 + rand() * 2, pick(top));
      }
    }

    function tuft(x, y, size) {
      for (let i = -7; i < 8; i++) {
        const dx = (i + rand()) * size * 0.08, dy = -size * (0.34 + rand() * 0.67) * (1 - 0.65 * abs(i) / 9);
        shape([[x, y], [x + dx * 0.4 - 3, y + dy * 0.67], [x + dx, y + dy], [x + dx * 0.4 + 3, y + dy * 0.67]], pick(["#5c662e", "#899652", "#394624", "#ced075", "#404a24"]));
      }
    }
    rock(378, 414, 92, 75);
    rock(508, 426, 102, 57, true);
    rock(477, 440, 85, 80);
    rock(528, 449, 63, 42, true);
    tuft(561, 432, 56);
    rock(222, 457, 110, 72);
    rock(320, 451, 113, 66, true);
    rock(155, 484, 68, 69, true);
    rock(185, 478, 38, 59);
    rock(284, 475, 138, 48, true);
    rock(695, 440, 60, 54);
    rock(636, 456, 93, 43, true);
    rock(645, 454, 78, 29);

    // A lanterna ilumina a margem direita.
    c.save();
    c.translate(643, 429);
    c.scale(0.397, 0.397);
    lantern(c, 0.31);
    c.restore();
    rock(726, 475, 62, 55, true);
    rock(699, 483, 32, 40);
    tuft(724, 446, 78);
    tuft(571, 454, 61);
    rock(570, 466, 45, 35);
    rock(592, 479, 32, 22, true);
    rock(470, 465, 46, 25, true);
    rock(451, 473, 30, 25);

    // Galhos construídos por segmentos com arestas de casca.

    function trunk(points) {
      for (let i = 1; i < points.length; i++) {
        const [x, y, r] = points[i - 1], [u, v, s] = points[i], a = Math.atan2(v - y, u - x) - PI / 2;
        const fx = (h = 0.5) => [x + cos(a) * r * h, y + sin(a) * r * h];
        const fu = (h = 0.5) => [u + cos(a) * s * h, v + sin(a) * s * h];
        shape([fx(-1), fx(1), fu(1), fu(-1)], "#30211b");
        shape([fx(-0.52), fx(-0.05), fu(-0.02), fu(-0.83)], "#533428");
        shape([fx(0.15), fx(0.59), fu(0.42), fu(0.18)], "#201715");
        shape([fx(0.85), fx(1), fu(1), fu(0.58)], "#a05c37");
        circle(u, v, s * 0.85, s * 0.72, "#39231c");
      }
    }
    trunk([[290, 430, 39], [317, 378, 28], [309, 326, 23], [275, 285, 17], [278, 228, 9], [331, 173, 4], [345, 108, 1]]);
    trunk([[321, 354, 17], [375, 321, 11], [397, 267, 7], [468, 235, 4], [498, 178, 1]]);
    trunk([[387, 295, 6], [423, 279, 4], [482, 275, 3], [526, 256, 1]]);
    trunk([[323, 371, 17], [258, 332, 9], [222, 330, 8], [171, 284, 4], [131, 259, 2]]);
    trunk([[231, 333, 7], [197, 308, 5], [196, 240, 1]]);
    trunk([[282, 301, 13], [231, 255, 8], [190, 244, 4], [173, 210, 1]]);
    trunk([[272, 245, 9], [242, 202, 6], [262, 119, 2]]);
    trunk([[316, 324, 10], [352, 259, 8], [336, 194, 4], [379, 114, 2]]);
    trunk([[343, 246, 6], [395, 197, 3], [412, 137, 1]]);
    for (let i = 0; i < 9; i++) {
      const x = 190 + rand() * 192;
      trunk([[296 + rand() * 13, 400, 13], [x * 0.6 + 116, 424, 8], [x, 435 + rand() * 12, 1]]);
    }
    rock(226, 465, 50, 31, true);
    rock(262, 476, 29, 28);
    rock(386, 478, 46, 46);
    rock(326, 481, 42, 21, true);
    tuft(360, 457, 63);
    tuft(182, 453, 49);
    tuft(139, 432, 76);
    tuft(292, 455, 35);
    for (let j = 0; j < 6; j++) {
      const x = 132 + 40 * j + sin(j * 1.2) * 27, y = 503 + j * 17;
      rock(x, y, 29 + rand() * 11, 12 + rand() * 7);
    }

    // Folhagem facetada em grupos de luz e sombra.
    const oranges = ["#6b2418", "#8f2c19", "#ad3518", "#c04720", "#de591b", "#ed7421", "#f89028", "#ffb337", "#fac855"];

    function leaf(brush, x, y, r, angle, color) {
      brush.save();
      brush.translate(x, y);
      brush.rotate(angle);
      brush.scale(r, r);
      polygon(brush, [[0, 0.9], [-0.29, 0.3], [-1, 0.18], [-0.57, -0.13], [-0.65, -0.66], [-0.2, -0.38], [0, -1.1], [0.18, -0.46], [
      0.69, -0.73], [0.54, -0.14], [1, 0.07], [0.31, 0.26]], color);
      brush.restore();
    }

    function crown(x, y, w, h, k) {
      const color = (v) => oranges[max(0, min(8, Math.floor(v + k)))];
      for (let j = 0; j < 44; j++) {
        const a = rand() * tau, d = rand() ** 0.52, u = x + cos(a) * w * d, v = y + sin(a) * h * d;
        const light = 2.7 + rand() * 1.3 + (u - x) / w * 0.77 - (v - y) / h * 1.7;
        const r = 12 + rand() * 18;
        shape([[u - r * 1.5, v], [u - r * 0.29, v - r * 0.6], [u + r, v - r * 0.45], [u + r * 1.34, v], [u + r * 0.12, v + r * 0.61], [
        u - r, v + r * 0.3]], color(light - 1));
        for (let i = 0; i < 11; i++) {
          const ex = (rand() - 0.45) * r * 2.7, ey = (rand() - 0.5) * r * 1.34;
          leaf(c, u + ex, v + ey, 3 + rand() * 8.2, rand() * tau, color(light + rand() * 2 - 1 - ey / r * 1.87));
        }
      }
      for (let i = 0; i < 49; i++) {
        const a = rand() * tau, d = 0.98 + rand() * 0.44;
        leaf(c, x + w * cos(a) * d, y + h * sin(a) * d, 3 + rand() * 6, rand() * tau, color(rand() * 4.8 + 1));
      }
    }
    crown(140, 258, 77, 35, -1);
    crown(233, 229, 83, 45, 0);
    crown(344, 215, 64, 33, -1.6);
    crown(477, 259, 77, 28, 0);
    crown(179, 171, 91, 43, 0.4);
    crown(404, 152, 98, 44, 0);
    crown(458, 195, 96, 28, 0.3);
    crown(320, 157, 104, 45, -0.3);
    crown(302, 99, 92, 40, 1.5);
    crown(236, 133, 78, 34, 1);
    crown(118, 224, 61, 23, 1.3);
    crown(270, 254, 56, 23, 0.65);
    crown(336, 196, 64, 30, 1.25);
    crown(437, 158, 67, 26, 1.8);
    crown(376, 106, 56, 24, 1.1);
    for (let i = 0; i < 40; i++) {
      const x = 79 + rand() * 722, y = 65 + rand() * 372;
      if (i % 4 === 0) leaf(c, x, y, 4 + rand() * 6, rand() * tau, pick(oranges.slice(3)));
      else circle(x, y, 1.2, 1.2, "#f6ba6aba");
    }
    for (let i = 0; i < 68; i++) {
      const x = 161 + rand() * 558, y = 425 + rand() * 164;
      if ((x - 440) ** 2 / 330 ** 2 + (y - 505) ** 2 / 107 ** 2 > 1 || x > 405 && x < 544 && y > 500 && y < 570) continue;
      c.save();
      c.translate(x, y);
      c.scale(1, 0.51);
      leaf(c, 0, 0, 3 + rand() * 7, rand() * tau, pick(oranges.slice(3)));
      c.restore();
    }
    circle(358, 523, 28, 8, null, "#ead69981", 1.4);
    circle(358, 523, 48, 14, null, "#ead69952", 1.5);

    // Guardar a composição pronta evita redesenhar a copa em cada quadro das ondas.
    let frame, seq = 0;

    function render(u, v, t) {
      ctx.clearRect(0, 0, 880, 690);
      ctx.drawImage(bg, 0, 0);
      if (!t) return;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(440, 504, 347, 116, 0, 0, tau);
      ctx.clip();
      ctx.beginPath();
      ctx.rect(85, 484, 705, 140);
      ctx.clip();
      for (let i = 0; i < 4; i++) {
        const progress = (t - i * 0.082) / 0.75;
        if (progress < 0 || progress >= 1) continue;
        const r = 4 + 153 * (1 - (1 - progress) ** 1.62);
        ctx.globalAlpha = (1 - progress) ** 1.15;
        ellipse(ctx, u, v, r, r * 0.35, null, "#05272f", 4);
        ellipse(ctx, u, v - 2, r, r * 0.35, null, "#f9d694", 3.2);
      }
      ctx.restore();
      if (t < 0.42 && !motion.matches) for (let i = 0; i < 14; i++) {
        const s = t / 0.42;
        ellipse(ctx, u + sin(5 * i) * s * 71, v - s * (1 - s) * (69 + i % 4 * 48) + s * cos(5 * i) * 17, 2 * (1 - s), 4 * (1 - s), "#fee7b1");
      }
    }
    render();
    canvas.closest("figure").hidden = false;

    function resetWater() {
      cancelAnimationFrame(frame);
      render();
    }
    motion.addEventListener("change", resetWater);
    window.addEventListener("pagehide", resetWater);
    btn.addEventListener("click", (e) => {
      cancelAnimationFrame(frame);
      const rect = canvas.getBoundingClientRect();
      let u = (e.clientX - rect.x) * 880 / rect.width, v = (e.clientY - rect.y) * 690 / rect.height;
      if (!e.detail || v > 620 || u < 90 || u > 790) {
        u = 410 + rand() * 110;
        v = 540;
      }
      u = min(744, max(155, u));
      v = min(499 + 103 * Math.sqrt(1 - ((u - 440) / 338) ** 2), max(506, v));
      const start = performance.now();
      status.textContent = ++seq % 2 ? "Ondas se espalham na água." : "Novas ondas se formam no lago.";
      if (motion.matches) {
        render(u, v, 0.29);
        return;
      }
      function tick(now) {
        const t = max(0, (now - start) / 1650);
        render(u, v, t);
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    });
  }

  // Brisa. A última folha apresenta a interação com a água.
  function openGarden(garden) {
    if (location.hash || motion.matches || !Element.prototype.animate) return;

    // As mesmas pontas da folhagem do jardim, com dobras que aparecem de perto.
    const palettes = [
      ["#9a311a", "#d74b1c", "#f27b27", "#ffc369"],
      ["#8a3411", "#d56818", "#f69a2c", "#ffdc81"],
      ["#702213", "#b5371e", "#ea551d", "#ff9b43"]
    ];

    function maple(i) {
      const [shadow, base, light, edge] = palettes[i % 3];
      return `<svg aria-hidden="true" viewBox="-52 -52 104 104" width="100%" height="100%" style="display:block">
      <path d="M0 11Q-4 29 11 44" fill="none" stroke="${light}" stroke-width="2" stroke-linecap="round"/>
      <path fill="${base}" d="M0 20 -19 28 -16 20 -35 20 -30 13 -48 3 -37 1 -41 -6 -19 -3 -31 -31 -21 -24 -20 -30 -8 -15 -5 -32 -3 -28 1 -49 6 -28 9 -33 10 -13 24 -30 23 -22 36 -30 22 -2 40 -7 36 0 49 3 30 14 35 19 15 20 18 27Z"/>
      <path fill="${shadow}" d="M0 19 1 -49 6 -28 9 -33 10 -13ZM0 19 -31 -31 -21 -24 -20 -30 -8 -15ZM0 19 36 -30 22 -2ZM0 19 49 3 30 14 35 19 15 20 18 27ZM0 19 -16 20 -35 20 -30 13 -48 3Z"/>
      <path fill="${light}" d="M0 19 -8 -15 -5 -32 -3 -28 1 -49ZM0 19 -31 -31 -19 -3ZM0 19 -48 3 -37 1 -41 -6 -19 -3ZM0 19 10 -13 24 -30 23 -22 36 -30ZM0 19 22 -2 40 -7 36 0 49 3Z"/>
      <path d="M0 19 1 -43 M-40 5 0 19 42 5M-25 -22 0 19 29 -20" fill="none" stroke="${edge}" stroke-width="1.65" opacity=".7"/>
    </svg>`;
    }
    const animations = [];
    const listeners = new AbortController();
    const { signal } = listeners;
    const layer = document.createElement("div");

    function stop() {
      listeners.abort();
      for (const a of animations) a.cancel();
      layer.remove();
    }
    const clamp = (x) => max(0, min(1, x));
    const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
    const mix = (a, b, t) => a + (b - a) * t;

    function play() {
      if (signal.aborted || motion.matches || document.hidden || scrollY > 4 || document.querySelector("dialog[open]")) return;
      const rect = garden.getBoundingClientRect();
      const copy = document.querySelector(".garden .copy").getBoundingClientRect();
      const top = max(0, document.querySelector(".site-header").getBoundingClientRect().bottom);
      const width = document.documentElement.clientWidth, height = innerHeight;
      const small = width < 760 || height < 480;
      const stacked = rect.top > copy.top;
      const lakeX = rect.left + rect.width * 384 / 880, lakeY = rect.top + rect.height * 553 / 690;
      const lift = min(height - top, max(1, lakeY - top));
      const count = small ? 4 : 8;
      const scale = min(1.23, max(0.66, width / 1290));
      layer.dataset.folhas = "brisa";
      layer.setAttribute("aria-hidden", "true");
      layer.style.clipPath = `inset(${top}px 0 0)`;
      // Todos os caminhos são amostrados uma vez. Só transform e opacity mudam durante o voo.
      function animate(el, keys, flightTime, delay = 0) {
        const a = el.animate(keys, { duration: flightTime, delay, fill: "both", easing: "linear" });
        animations.push(a);
        return a;
      }
      function flight(i, leafSize, depth, fn, flightTime, delay = 0) {
        const el = document.createElement("div");
        el.className = "maple";
        el.style.cssText = `width:${leafSize}px;height:${leafSize}px;z-index:${depth}`;
        el.innerHTML = maple(i);
        if (depth === 3) el.firstChild.style.filter = `blur(${leafSize * 0.032}px)`;
        layer.append(el);
        const keys = [];
        for (let j = 0; j <= 64; j++) {
          const t = j / 64;
          const [x, y, z, spin, pitch, roll, alpha] = fn(t);
          // A corrente passa por trás da área de leitura, sobretudo ao cruzar a coluna estreita.
          const dx = min(x - copy.left, copy.right - x), dy = min(y - copy.top, copy.bottom - y);
          const fade = smooth((min(dx, dy) + leafSize * 0.66) / (leafSize + 0.5));
          const opacity = alpha * (1 - fade * (stacked ? 0.79 : 0.83));
          keys.push({ opacity, transform: `translate3d(${(x - leafSize * 0.5).toFixed(1)}px,${(y - leafSize * 0.5).toFixed(1)}px,0) perspective(550px) rotateZ(${spin.toFixed(1)}deg) rotateX(${pitch.toFixed(1)}deg) rotateY(${roll.toFixed(1)}deg) scale(${z.toFixed(3)})` });
        }
        return animate(el, keys, flightTime, delay);
      }
      // Altura, desnível, profundidade, largura, atraso e tempo de travessia.
      const trails = [
        [0.11, 0.33, 2, 38, 0, 2320],
        [0.81, 0.16, 3, 67, 410, 1900],
        [0.44, 0.19, 1, 26, 650, 2150],
        [0.26, 0.15, 1, 21, 205, 2400],
        [0.92, 0.12, 2, 34, 50, 2340],
        [0.61, 0.18, 1, 23, 270, 2450],
        [0.12, 0.41, 2, 44, 565, 2040]
      ];
      trails.slice(0, count - 1).forEach(([h, drop, depth, leafSize, delay, flightTime], i) => {
        leafSize *= scale;
        const phi = i * 2.39, dir = i % 2 ? 1 : -1;
        flight(i + 1, leafSize, depth, (t) => {
          const f = t + 0.027 * sin(2 * PI * t);
          const flutter = phi + t * PI * 2.6;
          let x = mix(-leafSize, width + leafSize, f);
          let y = top + lift * (h + drop * t + sin(flutter) * (0.046 + 0.009 * depth));
          if (stacked) {
            y += lift * 0.2 * sin(PI * t);
            if (i === 0) y = mix(copy.bottom + 8, rect.top + rect.height * 0.42, t) + sin(flutter) * rect.height * 0.11;
          }
          return [x, y, 0.94 + sin(flutter) * 0.12, dir * (18 + i * 19 + t * 164 + 20 * sin(flutter)), 40 * sin(flutter), 72 * cos(flutter *
          0.89), [0, 0.68, 0.96, 0.73][depth]];
        }, flightTime, delay);
      });
      // A folha que perde velocidade tem um percurso próprio, ancorado na água.
      const landing = 2740;
      const size = scale * 54;
      const startX = stacked ? width + size : -size;
      const startY = stacked ? copy.bottom - copy.height * 0.38 : top + lift * 0.11;
      const apexX = rect.left + rect.width * (stacked ? 0.78 : 0.7), apexY = rect.top + rect.height * (stacked ? 0.14 : 0.27);
      const duration = landing + 910;
      flight(0, size, 2, (t) => {
        const time = t * duration;
        const p = clamp(time / landing);
        const glide = clamp(p / 0.56);
        const drift = stacked ? 1 - (1 - glide) ** 1.75 : smooth(glide);
        const fall = clamp((p - 0.47) / 0.53);
        const flutter = (p * 4.3 + 0.16) * PI;
        const bend = sin(p * PI);
        const x = mix(mix(startX, apexX, drift), lakeX, fall) + sin(fall * PI * 2) * sin(fall * PI) * rect.width * 0.081 + cos(flutter) *
        bend * rect.width * 0.048;
        const y = mix(mix(startY, apexY, drift), lakeY, fall ** 1.27) + sin(flutter) * bend * lift * 0.042;
        const touch = clamp((time - landing) / 890);
        const z = mix(1, max(0.32, rect.width * 0.028 / size), smooth(fall));
        const tilt = smooth((p - 0.85) / 0.15);
        const spin = 12 + drift * 182 + sin(flutter) * 34 * (1 - tilt) - fall * 24;
        return [x + touch * rect.width * 0.016, y + sin(touch * PI) * 1.6, z, mix(spin, 172, tilt), mix(46 * cos(flutter), 59, tilt), sin(
        flutter * 0.94) * 67 * (1 - tilt), 1 - smooth((touch - 0.52) / 0.48)];
      }, duration);
      // O anel nasce no mesmo ponto da folha, sem simular clique ou disparar o leitor de tela.
      const landingLeaf = layer.lastElementChild;
      const rings = document.createElement("div");
      rings.className = "rings";
      rings.style.cssText = `left:${lakeX}px;top:${lakeY}px`;
      for (let i = 0; i < 3; i++) {
        const ring = document.createElement("i");
        const r = rect.width * (0.124 - i * 0.016);
        ring.style.cssText = `inset:${-r}px auto auto ${-r}px;width:${2 * r}px;height:${2 * r}px`;
        rings.append(ring);
        animate(ring, [{ transform: "scale(.02)", opacity: 0 }, { transform: "scale(.26)", opacity: 0.95, offset: 0.109 }, { transform: "scale(.76)", opacity: 0.54, offset: 0.48 }, { transform: "scale(1)", opacity: 0 }], 890 - 110 * i, landing + i * 110);
      }
      // A origem dos anéis permanece fixa enquanto a cor da folha se dissolve.
      const base = document.createElement("div");
      base.className = "landing";
      base.append(rings, landingLeaf);
      layer.append(base);
      document.body.append(layer);
      const start = performance.now();
      for (const animation of animations) animation.startTime = start;
      animations.at(-1).finished.then(stop, () => {
      });
    }

    // A primeira rolagem ou ação do visitante encerra a abertura de vez.
    window.addEventListener("pagehide", stop, { signal });
    window.addEventListener("resize", stop, { passive: true, signal });
    window.addEventListener("scroll", () => {
      if (scrollY > 4) stop();
    }, { passive: true, signal });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
    }, { signal });
    motion.addEventListener("change", stop, { signal });
    document.addEventListener("click", (e) => {
      if (e.target.closest("a,button")) stop();
    }, { capture: true, signal });
    document.fonts.ready.then(() => requestAnimationFrame(play));
  }

  // Os links continuam abrindo o Vimeo sem JavaScript.
  function setupVideo() {
    const dialog = document.getElementById("video");
    if (!dialog.showModal) return;
    const screen = dialog.querySelector(".screen");
    let opener;
    for (const link of document.querySelectorAll("a[data-demo]")) {
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", (event) => {
        if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
        event.preventDefault();
        opener = link;
        const frame = document.createElement("iframe");
        frame.title = "Demonstração de VR Zen Garden";
        frame.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
        frame.allowFullscreen = true;
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        frame.src = "https://player.vimeo.com/video/1182458238?autoplay=1&dnt=1&title=0&byline=0&portrait=0";
        screen.replaceChildren(frame);
        dialog.showModal();
      });
    }
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      screen.replaceChildren();
      opener?.focus({ preventScroll: true });
    });
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientY < r.top || event.clientX > r.right || event.clientY > r.bottom) dialog.close();
    });
  }

  setupVideo();
  const canvas = document.querySelector(".island canvas");
  const context = canvas.getContext("2d");
  if (context) {
    drawGarden(canvas, context);
    openGarden(canvas);
  } else {
    canvas.closest("figure").remove();
  }
})();
