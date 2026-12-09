/* Christmas 2026 dressing for the home page only. Active through 2026-12-25 (JST); ?xmas=1 / ?xmas=0 or ?now= override.
   Everything is built here, so outside the season the page has no extra DOM, requests or animation.
   Garland and Santa hat art: generated with Gemini, cut into a branch layer + swinging ornaments (DESIGN.md).

   Layers inside the hero (back to front):
     photo → snow canvas (depth-layered flakes + a snowdrift that grows where flakes land) → headline/copy
     → garland (branch + pendulum ornaments) → light canvas (fairy lights on the garland, shooting stars, tap sparkles)
   One wind value drives the snow, the ornaments and the lights, so gusts move everything together. */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('is-xmas')) return;
  var hero = document.querySelector('.hero.hero-v2');
  if (!hero) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BASE = './images/xmas/';
  var ORN = [
    { f: 'orn1', l: 5.6, t: 50, w: 4, p: 50 }, { f: 'orn2', l: 11.7, t: 55, w: 3.75, p: 48 },
    { f: 'orn3', l: 26.2, t: 53.6, w: 4, p: 51.2 }, { f: 'orn4', l: 34.2, t: 45, w: 4, p: 47.5 },
    { f: 'orn5', l: 43.3, t: 48, w: 4, p: 33.8 }, { f: 'orn6', l: 60.4, t: 43, w: 5.4, p: 43.5 },
    { f: 'orn7', l: 71.8, t: 48, w: 3.9, p: 50 }, { f: 'orn8', l: 84.3, t: 48, w: 3.8, p: 38.2 },
    { f: 'orn9', l: 90.3, t: 48, w: 3.9, p: 50 }
  ];
  var TAU = Math.PI * 2;
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var easeOut = function (x) { return 1 - Math.pow(1 - x, 3); };

  /* ================= Garland ================= */
  var wrap = document.createElement('div');
  wrap.className = 'xmas-garlands';
  wrap.setAttribute('aria-hidden', 'true');
  var garlands = [], bobs = [];
  for (var g = 0; g < 2; g++) {
    var gar = document.createElement('div');
    gar.className = 'xmas-garland' + (g ? ' xmas-garland--mirror' : '');
    var branch = document.createElement('img');
    branch.className = 'xmas-branch'; branch.src = BASE + 'garland-branch.webp'; branch.alt = ''; branch.decoding = 'async';
    gar.appendChild(branch);
    ORN.forEach(function (o) {
      var im = document.createElement('img');
      im.className = 'xmas-orn'; im.src = BASE + o.f + '.webp'; im.alt = ''; im.decoding = 'async';
      im.style.left = o.l + '%'; im.style.top = o.t + '%'; im.style.width = o.w + '%';
      im.style.transformOrigin = o.p + '% 0';
      gar.appendChild(im);
      bobs.push({
        el: im, half: g, u: (o.l + o.w / 2) / 100,
        a: 0, v: 0, k: rand(0.0016, 0.0028), phase: rand(0, TAU), sway: rand(1.2, 2.6),
        y: reduce ? 0 : -70, vy: 0, dropped: reduce, opacity: reduce ? 1 : 0
      });
    });
    wrap.appendChild(gar);
    garlands.push(gar);
  }
  hero.appendChild(wrap);
  if (!reduce) garlands.forEach(function (gEl) { gEl.style.clipPath = 'inset(-20% 100% -80% 0)'; });
  bobs.forEach(function (b) { b.el.style.opacity = b.opacity; });

  /* ================= Santa hats ================= */
  var sticker = hero.querySelector('.hero-sticker');
  var hat = null;
  if (sticker) {
    hat = document.createElement('img');
    hat.className = 'xmas-hat'; hat.src = BASE + 'santa-hat.webp'; hat.alt = ''; hat.setAttribute('aria-hidden', 'true');
    sticker.parentNode.appendChild(hat);
    sticker.style.cursor = 'pointer';
    sticker.addEventListener('click', function () {
      [sticker, hat].forEach(function (el) { el.classList.remove('xmas-hop'); void el.offsetWidth; el.classList.add('xmas-hop'); });
    });
  }
  function placeHat() {
    if (!hat || !sticker) return;
    var w = sticker.offsetWidth;
    if (!w) { hat.style.display = 'none'; return; }
    hat.style.display = '';
    hat.style.width = (w * 0.5) + 'px';
    hat.style.left = (sticker.offsetLeft + w * 0.25) + 'px';
    hat.style.top = (sticker.offsetTop - w * 0.08) + 'px';
  }
  var logo = document.querySelector('.brand--logo');
  var logoHat = null, logoImg = logo && logo.querySelector('img');
  if (logo) {
    logoHat = document.createElement('img');
    logoHat.className = 'xmas-logo-hat'; logoHat.src = BASE + 'santa-hat.webp'; logoHat.alt = ''; logoHat.setAttribute('aria-hidden', 'true');
    logo.appendChild(logoHat);
  }
  function placeLogoHat() {
    if (!logoHat || !logoImg || !logoImg.offsetWidth) return;
    logoHat.style.width = (logoImg.offsetWidth * 0.13) + 'px';
    logoHat.style.left = (logoImg.offsetLeft + logoImg.offsetWidth * 0.205) + 'px';
    logoHat.style.top = (logoImg.offsetTop - logoImg.offsetHeight * 0.1) + 'px';
  }
  function placeHats() { placeHat(); placeLogoHat(); }
  placeHats();
  if (sticker) sticker.addEventListener('load', placeHats);
  if (logoImg) logoImg.addEventListener('load', placeHats);
  setTimeout(placeHats, 1100);

  /* ================= Canvases & sprites ================= */
  var back = document.createElement('canvas'); back.className = 'xmas-snow';
  var front = document.createElement('canvas'); front.className = 'xmas-fx';
  [back, front].forEach(function (c) { c.setAttribute('aria-hidden', 'true'); hero.appendChild(c); });
  var bx = back.getContext('2d'), fx = front.getContext('2d');
  var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2), small = false;

  function sprite(size, draw) {
    var c = document.createElement('canvas'); c.width = c.height = Math.ceil(size * DPR);
    var x = c.getContext('2d'); x.scale(DPR, DPR); draw(x, size); return c;
  }
  function hexA(h, a) { var n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  // Soft flake: white core and a faint blue-grey rim, so it reads on paper as well as on the photo.
  var SOFT = sprite(24, function (x, s) {
    var gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.95)');
    gr.addColorStop(0.55, 'rgba(160,180,205,.4)'); gr.addColorStop(1, 'rgba(160,180,205,0)');
    x.fillStyle = gr; x.fillRect(0, 0, s, s);
  });
  function crystal(s) {
    return sprite(s, function (x) {
      x.translate(s / 2, s / 2); x.lineCap = 'round';
      var arm = s * 0.42;
      [['rgba(110,130,160,.6)', 2.6], ['#fff', 1.3]].forEach(function (st) {
        x.strokeStyle = st[0]; x.lineWidth = st[1];
        for (var i = 0; i < 6; i++) {
          x.save(); x.rotate(i * TAU / 6); x.beginPath();
          x.moveTo(0, 0); x.lineTo(0, -arm);
          x.moveTo(0, -arm * 0.55); x.lineTo(-arm * 0.22, -arm * 0.76);
          x.moveTo(0, -arm * 0.55); x.lineTo(arm * 0.22, -arm * 0.76);
          x.moveTo(0, -arm * 0.3); x.lineTo(-arm * 0.15, -arm * 0.44);
          x.moveTo(0, -arm * 0.3); x.lineTo(arm * 0.15, -arm * 0.44);
          x.stroke(); x.restore();
        }
      });
    });
  }
  var CRYSTALS = [crystal(18), crystal(24), crystal(32)];
  var BULB_COLORS = ['#ffe3a0', '#ffc23d', '#ff5547', '#55e095', '#7fbfff'];
  var GLOWS = BULB_COLORS.map(function (c) {
    return sprite(44, function (x, s) {
      var gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gr.addColorStop(0, '#fff'); gr.addColorStop(0.1, c); gr.addColorStop(0.38, hexA(c, 0.38)); gr.addColorStop(1, hexA(c, 0));
      x.fillStyle = gr; x.fillRect(0, 0, s, s);
    });
  });
  var STAR = sprite(32, function (x, s) {
    x.translate(s / 2, s / 2);
    var gr = x.createRadialGradient(0, 0, 0, 0, 0, s / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,232,160,.95)'); gr.addColorStop(1, 'rgba(255,214,110,0)');
    x.fillStyle = gr; x.beginPath();
    for (var i = 0; i < 8; i++) { var r = i % 2 ? s * 0.09 : s * 0.5, an = i * Math.PI / 4; x.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    x.closePath(); x.fill();
  });

  // Deeper gold star for tap bursts: it has to read on the light paper background, not only on the photo.
  var GOLD = sprite(36, function (x, s) {
    x.translate(s / 2, s / 2);
    var gr = x.createRadialGradient(0, 0, 0, 0, 0, s / 2);
    gr.addColorStop(0, '#fff7d6'); gr.addColorStop(0.3, '#ffc23d'); gr.addColorStop(0.75, '#e08a00'); gr.addColorStop(1, 'rgba(224,138,0,0)');
    x.fillStyle = gr; x.beginPath();
    for (var i = 0; i < 8; i++) { var r = i % 2 ? s * 0.13 : s * 0.5, an = i * Math.PI / 4 - Math.PI / 2; x.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    x.closePath(); x.fill();
  });
  var CONFETTI = ['#e85a24', '#273870', '#1f6b45', '#d8352b', '#ffc23d'];

  /* ================= State ================= */
  var visible = true;
  var flakes = [], drift = null, DRIFT_STEP = 4, lights = [], sparks = [], stars = [];
  var wind = 0, gust = 0, gustTarget = 0, nextGust = rand(5, 8);
  var mx = -9999, my = -9999, pmx = -9999;
  var prog = reduce ? 1 : 0, t0 = performance.now(), nextStar = rand(3.5, 6);

  function mkFlake(initial) {
    var r = Math.random(), layer = r < 0.45 ? 0 : r < 0.88 ? 1 : 2; // far, mid, near
    return {
      layer: layer, x: rand(-20, W + 20), y: initial ? rand(-H * 0.1, H) : rand(-70, -10),
      s: layer === 0 ? rand(3, 6) : layer === 1 ? rand(6, 10) : rand(15, 28),
      vy: layer === 0 ? rand(0.25, 0.5) : layer === 1 ? rand(0.5, 0.95) : rand(0.8, 1.3),
      ph: rand(0, TAU), sway: rand(0.3, 1.1), rot: rand(0, TAU), vr: rand(-0.012, 0.012), vx: 0,
      img: layer === 2 ? CRYSTALS[(Math.random() * 3) | 0] : SOFT, alpha: layer === 0 ? rand(0.55, 0.8) : rand(0.85, 1)
    };
  }
  // Shooting stars stay over the storefront photo, where a light streak is visible.
  function photoBox() {
    var sl = hero.querySelector('.hero-slides'), hr = hero.getBoundingClientRect();
    var r = sl ? sl.getBoundingClientRect() : hr;
    return { x0: r.left - hr.left, x1: r.right - hr.left, y0: r.top - hr.top, w: r.width, h: Math.min(r.height, H) };
  }
  function driftBase() {
    var bar = hero.querySelector('.hero-schedule');
    if (bar && bar.offsetHeight && getComputedStyle(bar).display !== 'none') return bar.offsetTop;
    return H;
  }
  function layout() {
    W = hero.clientWidth; H = hero.clientHeight; small = W < 700;
    [back, front].forEach(function (c) {
      c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); c.style.width = W + 'px'; c.style.height = H + 'px';
    });
    bx.setTransform(DPR, 0, 0, DPR, 0, 0); fx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var want = Math.round(Math.min(150, Math.max(55, W / 9)));
    while (flakes.length < want) flakes.push(mkFlake(true));
    flakes.length = want;
    var cols = Math.ceil(W / DRIFT_STEP) + 1, old = drift;
    drift = new Float32Array(cols);
    for (var i = 0; i < cols; i++) drift[i] = old && i < old.length ? old[i] : 8 + Math.sin(i * 0.21) * 2 + Math.sin(i * 0.057 + 2) * 3.5;
    buildLights();
    placeHats();
    if (reduce) drawLights(0, true);
  }

  /* Fairy lights: a wire draped in loops along each garland branch, bulbs every ~22–26px. */
  function buildLights() {
    lights = [];
    var hr = hero.getBoundingClientRect();
    garlands.forEach(function (gEl, gi) {
      if (getComputedStyle(gEl).display === 'none') return;
      var r = gEl.getBoundingClientRect();
      if (!r.width) return;
      var x0 = r.left - hr.left + r.width * 0.03, x1 = r.left - hr.left + r.width * 0.97;
      var n = Math.max(12, Math.round((x1 - x0) / (small ? 20 : 25)));
      var bulbs = [];
      for (var i = 0; i < n; i++) bulbs.push({ u: (i + 0.5) / n, c: (i * 3 + gi) % BULB_COLORS.length, tw: rand(0, TAU), sp: rand(1.4, 3.2) });
      lights.push({ gi: gi, x0: x0, x1: x1, top: r.top - hr.top, gh: r.height, loops: small ? 4 : 5, bulbs: bulbs });
    });
  }
  function wireX(L, u) { return L.gi === 0 ? L.x0 + (L.x1 - L.x0) * u : L.x1 - (L.x1 - L.x0) * u; }
  function wireY(L, u, t) {
    var f = (u * L.loops) % 1;
    return L.top + L.gh * 0.35 + Math.sin(f * Math.PI) * L.gh * 0.11 + Math.sin(t * 1.3 + u * 7) * wind * 1.2;
  }
  // Light programmes, 7s each: twinkle → chase → breathe → alternate
  function bulbLevel(b, i, t) {
    var mode = Math.floor(t / 7) % 4, x;
    if (mode === 0) x = 0.55 + 0.45 * Math.sin(t * b.sp + b.tw);
    else if (mode === 1) { x = (Math.sin(i * 0.55 - t * 6) + 1) / 2; x = 0.15 + 0.85 * x * x * x; }
    else if (mode === 2) x = 0.35 + 0.65 * (Math.sin(t * 2.2) + 1) / 2;
    else x = ((i + Math.floor(t * 2.5)) % 2) ? 1 : 0.2;
    return x;
  }

  /* ================= Input ================= */
  hero.addEventListener('pointermove', function (ev) {
    var r = hero.getBoundingClientRect();
    pmx = mx; mx = ev.clientX - r.left; my = ev.clientY - r.top;
    var dx = pmx > -9000 ? mx - pmx : 0;
    if (!dx) return;
    for (var i = 0; i < bobs.length; i++) {
      var b = bobs[i], br = b.el.getBoundingClientRect();
      if (ev.clientX > br.left - 18 && ev.clientX < br.right + 18 && ev.clientY > br.top - 12 && ev.clientY < br.bottom + 12) {
        b.v += Math.max(-2, Math.min(2, dx * 0.09)) * (b.half ? -1 : 1);
      }
    }
  }, { passive: true });
  hero.addEventListener('pointerleave', function () { mx = my = pmx = -9999; });
  hero.addEventListener('pointerdown', function (ev) {
    if (reduce) return;
    var r = hero.getBoundingClientRect();
    burst(ev.clientX - r.left, ev.clientY - r.top);
    bobs.forEach(function (b) {
      var br = b.el.getBoundingClientRect(), d = Math.abs(ev.clientX - (br.left + br.width / 2));
      if (d < 170 && ev.clientY < br.bottom + 170) b.v += (Math.random() < .5 ? -1 : 1) * (2 - d / 100);
    });
  }, { passive: true });
  var lastScroll = window.scrollY;
  window.addEventListener('scroll', function () {
    var dy = window.scrollY - lastScroll; lastScroll = window.scrollY;
    var kick = Math.max(-2.5, Math.min(2.5, dy * 0.04));
    for (var i = 0; i < bobs.length; i++) bobs[i].v += kick * (i % 2 ? 0.5 : -0.5);
  }, { passive: true });

  function burst(x, y) {
    var n = small ? 20 : 28;
    for (var i = 0; i < n; i++) {
      var an = rand(0, TAU), sp = rand(1.5, 6.5);
      sparks.push({ kind: 'gold', x: x, y: y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 2, life: 1, decay: rand(0.012, 0.022), s: rand(14, 26), rot: rand(0, TAU) });
    }
    for (var c = 0; c < (small ? 16 : 24); c++) {
      var a2 = rand(-Math.PI * 0.95, -Math.PI * 0.05), sp2 = rand(3, 8.5);
      sparks.push({ kind: 'confetti', x: x, y: y, vx: Math.cos(a2) * sp2, vy: Math.sin(a2) * sp2, life: 1, decay: rand(0.006, 0.011),
        s: rand(5, 8), rot: rand(0, TAU), flip: rand(0, TAU), col: CONFETTI[c % CONFETTI.length] });
    }
    for (var k = 0; k < 4; k++) {
      sparks.push({ kind: 'chip', x: x, y: y, vx: rand(-3.5, 3.5), vy: rand(-8, -4.5), life: 1, decay: 0.008, s: rand(12, 17),
        rot: rand(0, TAU), flip: rand(0, TAU), col: ['#d8352b', '#1f6b45', '#273870', '#f26b38'][k % 4] });
    }
    if (sparks.length > 240) sparks.splice(0, sparks.length - 240);
  }

  /* ================= Drawing ================= */
  function drawSnow(f, t) {
    bx.clearRect(0, 0, W, H);
    var base = driftBase();
    for (var j = 0; j < flakes.length; j++) {
      var p = flakes[j];
      p.ph += 0.013 * f;
      var dxm = p.x - mx, dym = p.y - my, d2 = dxm * dxm + dym * dym;
      if (d2 < 12000) p.vx += (dxm > 0 ? 1 : -1) * (1 - d2 / 12000) * 0.7;
      p.vx *= 0.94;
      var depth = p.layer === 0 ? 0.5 : p.layer === 1 ? 0.85 : 1.25;
      p.x += (Math.sin(p.ph) * p.sway * 0.4 + p.vx + wind * depth) * f;
      p.y += p.vy * f * (1 + Math.abs(gust) * 0.08);
      p.rot += (p.vr + wind * 0.004) * f;
      if (p.x < -40) p.x += W + 80; else if (p.x > W + 40) p.x -= W + 80;
      var ci = Math.max(0, Math.min(drift.length - 1, Math.round(p.x / DRIFT_STEP)));
      if (p.layer > 0 && p.y >= base - drift[ci]) { settle(ci, p.layer === 2 ? 1.1 : 0.45); flakes[j] = mkFlake(false); continue; }
      if (p.y > H + 30) { flakes[j] = mkFlake(false); continue; }
      bx.globalAlpha = p.alpha;
      if (p.layer === 2) {
        bx.save(); bx.translate(p.x, p.y); bx.rotate(p.rot); bx.drawImage(p.img, -p.s / 2, -p.s / 2, p.s, p.s); bx.restore();
      } else {
        var s2 = p.s * 2; bx.drawImage(SOFT, p.x - s2 / 2, p.y - s2 / 2, s2, s2);
      }
    }
    bx.globalAlpha = 1;
    drawDrift(base, t);
  }
  function settle(ci, amt) {
    var maxH = small ? 16 : 24;
    for (var k = -4; k <= 4; k++) {
      var c = ci + k; if (c < 0 || c >= drift.length) continue;
      drift[c] = Math.min(maxH, drift[c] + amt * Math.exp(-(k * k) / 6));
    }
  }
  function drawDrift(base, t) {
    for (var i = 1; i < drift.length - 1; i++) drift[i] = drift[i] * 0.96 + (drift[i - 1] + drift[i + 1]) * 0.02;
    bx.beginPath(); bx.moveTo(0, base + 2);
    for (var c = 0; c < drift.length; c++) bx.lineTo(c * DRIFT_STEP, base - drift[c]);
    bx.lineTo(W, base + 2); bx.closePath();
    var gr = bx.createLinearGradient(0, base - 26, 0, base);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#e6ecf4');
    bx.fillStyle = gr; bx.fill();
    bx.strokeStyle = 'rgba(110,130,160,.4)'; bx.lineWidth = 1; bx.stroke();
    for (var s = 0; s < 7; s++) {
      var gx = (s * 197 + Math.floor(t * 0.7 + s) * 131) % Math.max(1, W);
      var gi = Math.min(drift.length - 1, Math.round(gx / DRIFT_STEP));
      var a = Math.sin(t * 3 + s * 1.7);
      if (a > 0.6 && drift[gi] > 4) { bx.globalAlpha = (a - 0.6) * 2.5; bx.drawImage(STAR, gx - 7, base - drift[gi] - 7, 14, 14); }
    }
    bx.globalAlpha = 1;
  }
  function drawLights(t, still) {
    fx.clearRect(0, 0, W, H);
    var shown = still ? 1 : easeOut(prog);
    for (var li = 0; li < lights.length; li++) {
      var L = lights[li];
      fx.beginPath();
      for (var k = 0; k <= 90; k++) {
        var u = k / 90; if (u > shown) break;
        var x = wireX(L, u), y = wireY(L, u, t);
        if (k) fx.lineTo(x, y); else fx.moveTo(x, y);
      }
      fx.strokeStyle = 'rgba(28,40,30,.6)'; fx.lineWidth = 1.2; fx.stroke();
      for (var i = 0; i < L.bulbs.length; i++) {
        var b = L.bulbs[i]; if (b.u > shown) continue;
        var lv = still ? 0.9 : bulbLevel(b, i + li * 40, t);
        var gs = (small ? 30 : 44) * (0.5 + lv * 0.7);
        fx.globalAlpha = 0.15 + lv * 0.85;
        fx.drawImage(GLOWS[b.c], wireX(L, b.u) - gs / 2, wireY(L, b.u, t) + 5 - gs / 2, gs, gs);
      }
      fx.globalAlpha = 1;
      var bs = small ? 0.85 : 1.1;
      for (var j = 0; j < L.bulbs.length; j++) {
        var bb = L.bulbs[j]; if (bb.u > shown) continue;
        var px = wireX(L, bb.u), py = wireY(L, bb.u, t);
        var on = still ? 0.9 : bulbLevel(bb, j + li * 40, t);
        fx.fillStyle = '#26332a'; fx.fillRect(px - 1.6 * bs, py, 3.2 * bs, 3 * bs);
        fx.beginPath(); fx.ellipse(px, py + 6.4 * bs, 3 * bs, 4.6 * bs, 0, 0, TAU);
        fx.fillStyle = BULB_COLORS[bb.c]; fx.globalAlpha = 0.55 + on * 0.45; fx.fill();
        fx.beginPath(); fx.ellipse(px - 0.9 * bs, py + 5 * bs, 0.9 * bs, 1.5 * bs, 0, 0, TAU);
        fx.fillStyle = 'rgba(255,255,255,' + (0.4 + on * 0.5).toFixed(2) + ')'; fx.fill(); fx.globalAlpha = 1;
      }
    }
  }
  function drawFx(f, dt) {
    nextStar -= dt / 1000;
    if (nextStar <= 0) {
      nextStar = rand(9, 16);
      var fromLeft = Math.random() < 0.5, ph = photoBox();
      stars.push({ x: fromLeft ? ph.x0 + rand(0, ph.w * 0.25) : ph.x1 - rand(0, ph.w * 0.25), y: ph.y0 + rand(ph.h * 0.2, ph.h * 0.42), x0: ph.x0, x1: ph.x1,
        vx: (fromLeft ? 1 : -1) * rand(9, 13) * (small ? 0.7 : 1), vy: rand(2, 3.5), life: 1, trail: [] });
    }
    for (var s = stars.length - 1; s >= 0; s--) {
      var st = stars[s];
      st.x += st.vx * f; st.y += st.vy * f; st.life -= 0.012 * f;
      st.trail.push([st.x, st.y]); if (st.trail.length > 26) st.trail.shift();
      if (Math.random() < 0.6) sparks.push({ kind: 'dust', x: st.x, y: st.y, vx: rand(-.6, .6), vy: rand(.2, 1.2), life: 0.9, decay: 0.02, s: rand(4, 9), rot: 0 });
      fx.lineCap = 'round';
      for (var k = 1; k < st.trail.length; k++) {
        var a = k / st.trail.length;
        fx.strokeStyle = 'rgba(255,226,150,' + (a * 0.85 * Math.max(0, st.life)).toFixed(3) + ')';
        fx.lineWidth = a * 3.4;
        fx.beginPath(); fx.moveTo(st.trail[k - 1][0], st.trail[k - 1][1]); fx.lineTo(st.trail[k][0], st.trail[k][1]); fx.stroke();
      }
      fx.globalAlpha = Math.max(0, st.life); fx.drawImage(STAR, st.x - 15, st.y - 15, 30, 30); fx.globalAlpha = 1;
      if (st.life <= 0 || st.x < st.x0 - 20 || st.x > st.x1 + 20) stars.splice(s, 1);
    }
    for (var i = sparks.length - 1; i >= 0; i--) {
      var p = sparks[i];
      p.vy += (p.kind === 'chip' ? 0.22 : p.kind === 'confetti' ? 0.12 : 0.06) * f; p.vx *= Math.pow(p.kind === 'confetti' ? 0.96 : 0.985, f);
      if (p.kind === 'confetti') { p.vy = Math.min(p.vy, 2.2); p.vx += Math.sin(p.flip * 0.5) * 0.08 * f; }
      p.x += p.vx * f; p.y += p.vy * f; p.life -= p.decay * f; p.rot += 0.08 * f;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      fx.globalAlpha = Math.min(1, p.life * 1.4);
      fx.save(); fx.translate(p.x, p.y); fx.rotate(p.rot);
      if (p.kind === 'chip') {
        p.flip += 0.25 * f; fx.scale(Math.cos(p.flip), 1);
        fx.beginPath(); fx.arc(0, 0, p.s, 0, TAU); fx.fillStyle = p.col; fx.fill();
        fx.setLineDash([p.s * 0.5, p.s * 0.55]); fx.lineWidth = p.s * 0.28; fx.strokeStyle = '#fff';
        fx.beginPath(); fx.arc(0, 0, p.s * 0.82, 0, TAU); fx.stroke(); fx.setLineDash([]);
        fx.beginPath(); fx.arc(0, 0, p.s * 0.45, 0, TAU); fx.lineWidth = 1.2; fx.strokeStyle = 'rgba(255,255,255,.85)'; fx.stroke();
      } else if (p.kind === 'confetti') {
        p.flip += 0.22 * f; fx.scale(1, Math.cos(p.flip));
        fx.fillStyle = p.col; fx.fillRect(-p.s / 2, -p.s * 0.8, p.s, p.s * 1.6);
      } else if (p.kind === 'gold') {
        fx.drawImage(GOLD, -p.s / 2, -p.s / 2, p.s, p.s);
      } else {
        fx.drawImage(STAR, -p.s / 2, -p.s / 2, p.s, p.s);
      }
      fx.restore();
    }
    fx.globalAlpha = 1;
  }

  /* ================= Closing section 「今日、遊びに来ませんか？」 =================
     Same snow and fairy lights over the night storefront photo, a drift along the bottom edge, and the shop's own
     signs come alive: the green POKER neon hums and flickers, the OPEN board glows warm. No tap effects down here. */
  (function closing() {
    var sec = document.querySelector('.cta');
    var photo = sec && sec.querySelector(':scope > img');
    var inner = sec && sec.querySelector('.cta-inner');
    if (!sec || !photo || !inner) return;
    var cv = document.createElement('canvas'); cv.className = 'xmas-cta-fx'; cv.setAttribute('aria-hidden', 'true');
    sec.insertBefore(cv, inner);
    var cx = cv.getContext('2d'), cw = 0, ch = 0, sm = false, flakes2 = [], drift2 = null, bulbs2 = [];
    // Sign positions in the storefront photo (fractions of the image), mapped through object-fit: cover.
    var NEON = { x: 0.70, y: 0.375, w: 0.2 }, BOARD = { x: 0.625, y: 0.70 };
    function mapImg(pt) {
      // The photo fills the whole section on desktop but only a band at the top on phones: use its real box.
      var iw = photo.naturalWidth || 1448, ih = photo.naturalHeight || 1086;
      var r = photo.getBoundingClientRect(), sr = sec.getBoundingClientRect();
      var bw = r.width || cw, bh = r.height || ch, bl = r.left - sr.left, bt = r.top - sr.top;
      var sc = Math.max(bw / iw, bh / ih), ox = bl + (bw - iw * sc) / 2, oy = bt + (bh - ih * sc) / 2;
      return { x: ox + pt.x * iw * sc, y: oy + pt.y * ih * sc, s: sc * iw };
    }
    function mk(initial) {
      var near = Math.random() < 0.14;
      return { x: rand(-20, cw + 20), y: initial ? rand(0, ch) : rand(-60, -10), s: near ? rand(14, 24) : rand(3, 8), near: near,
        vy: near ? rand(0.8, 1.2) : rand(0.35, 0.9), ph: rand(0, TAU), sway: rand(0.3, 1), rot: rand(0, TAU), vr: rand(-0.01, 0.01),
        img: near ? CRYSTALS[(Math.random() * 3) | 0] : SOFT, a: near ? 0.95 : rand(0.6, 0.95) };
    }
    function lay() {
      cw = sec.clientWidth; ch = sec.clientHeight; sm = cw < 700;
      cv.width = Math.round(cw * DPR); cv.height = Math.round(ch * DPR); cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
      cx.setTransform(DPR, 0, 0, DPR, 0, 0);
      var want = Math.round(Math.min(110, Math.max(40, cw / 12)));
      while (flakes2.length < want) flakes2.push(mk(true));
      flakes2.length = want;
      var cols = Math.ceil(cw / DRIFT_STEP) + 1, old = drift2;
      drift2 = new Float32Array(cols);
      for (var i = 0; i < cols; i++) drift2[i] = old && i < old.length ? old[i] : 10 + Math.sin(i * 0.17) * 3 + Math.sin(i * 0.05 + 1) * 4;
      var n = Math.max(14, Math.round(cw / (sm ? 22 : 28)));
      bulbs2 = [];
      for (var b = 0; b < n; b++) bulbs2.push({ u: (b + 0.5) / n, c: (b * 2) % BULB_COLORS.length, tw: rand(0, TAU), sp: rand(1.4, 3.2) });
    }
    function wy(u, t) { var loops = sm ? 3 : 6, f2 = (u * loops) % 1; return 4 + Math.sin(f2 * Math.PI) * (sm ? 26 : 38) + Math.sin(t * 1.2 + u * 6) * wind * 1.2; }
    function frame(t, f, still) {
      cx.clearRect(0, 0, cw, ch);
      // Signs
      var nb = mapImg(NEON), bd = mapImg(BOARD);
      var flick = still ? 1 : (Math.random() < 0.012 ? 0.25 : 0.82 + 0.18 * Math.sin(t * 9) * Math.sin(t * 2.3));
      cx.globalCompositeOperation = 'lighter';
      var ng = cx.createRadialGradient(nb.x, nb.y, 0, nb.x, nb.y, nb.s * NEON.w * 0.75);
      ng.addColorStop(0, 'rgba(120,255,170,' + (0.32 * flick).toFixed(3) + ')'); ng.addColorStop(1, 'rgba(120,255,170,0)');
      cx.fillStyle = ng; cx.fillRect(nb.x - nb.s * 0.2, nb.y - nb.s * 0.2, nb.s * 0.4, nb.s * 0.4);
      var warm = still ? 0.8 : 0.65 + 0.35 * (Math.sin(t * 1.6) + 1) / 2, br = Math.max(40, bd.s * 0.07);
      var bg2 = cx.createRadialGradient(bd.x, bd.y, 0, bd.x, bd.y, br);
      bg2.addColorStop(0, 'rgba(255,205,130,' + (0.42 * warm).toFixed(3) + ')'); bg2.addColorStop(1, 'rgba(255,205,130,0)');
      cx.fillStyle = bg2; cx.fillRect(bd.x - br, bd.y - br, br * 2, br * 2);
      cx.globalCompositeOperation = 'source-over';
      // Snow + drift
      var base = ch;
      if (!still) {
        for (var j = 0; j < flakes2.length; j++) {
          var p = flakes2[j];
          p.ph += 0.013 * f;
          p.x += (Math.sin(p.ph) * p.sway * 0.4 + wind * (p.near ? 1.2 : 0.7)) * f;
          p.y += p.vy * f; p.rot += (p.vr + wind * 0.004) * f;
          if (p.x < -40) p.x += cw + 80; else if (p.x > cw + 40) p.x -= cw + 80;
          var ci = Math.max(0, Math.min(drift2.length - 1, Math.round(p.x / DRIFT_STEP)));
          if (p.y >= base - drift2[ci]) {
            for (var k = -4; k <= 4; k++) { var c2 = ci + k; if (c2 >= 0 && c2 < drift2.length) drift2[c2] = Math.min(sm ? 22 : 30, drift2[c2] + (p.near ? 1 : 0.4) * Math.exp(-(k * k) / 6)); }
            flakes2[j] = mk(false); continue;
          }
          cx.globalAlpha = p.a;
          if (p.near) { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.drawImage(p.img, -p.s / 2, -p.s / 2, p.s, p.s); cx.restore(); }
          else { var s2 = p.s * 2; cx.drawImage(SOFT, p.x - s2 / 2, p.y - s2 / 2, s2, s2); }
        }
        cx.globalAlpha = 1;
        for (var i = 1; i < drift2.length - 1; i++) drift2[i] = drift2[i] * 0.96 + (drift2[i - 1] + drift2[i + 1]) * 0.02;
      }
      cx.beginPath(); cx.moveTo(0, base + 2);
      for (var c = 0; c < drift2.length; c++) cx.lineTo(c * DRIFT_STEP, base - drift2[c]);
      cx.lineTo(cw, base + 2); cx.closePath();
      var dg = cx.createLinearGradient(0, base - 34, 0, base);
      dg.addColorStop(0, '#ffffff'); dg.addColorStop(1, '#dfe7f1');
      cx.fillStyle = dg; cx.fill();
      // Fairy lights draped along the top edge
      cx.beginPath();
      for (var q = 0; q <= 120; q++) { var u = q / 120, x = u * cw, y = wy(u, t); if (q) cx.lineTo(x, y); else cx.moveTo(x, y); }
      cx.strokeStyle = 'rgba(10,14,12,.8)'; cx.lineWidth = 1.2; cx.stroke();
      cx.globalCompositeOperation = 'lighter';
      for (var bi = 0; bi < bulbs2.length; bi++) {
        var bb = bulbs2[bi], lv = still ? 0.9 : bulbLevel(bb, bi, t + 3.5), gs = (sm ? 30 : 42) * (0.5 + lv * 0.7);
        cx.globalAlpha = 0.2 + lv * 0.8;
        cx.drawImage(GLOWS[bb.c], bb.u * cw - gs / 2, wy(bb.u, t) + 6 - gs / 2, gs, gs);
      }
      cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
      for (var bj = 0; bj < bulbs2.length; bj++) {
        var b2 = bulbs2[bj], px = b2.u * cw, py = wy(b2.u, t);
        cx.fillStyle = '#1b231e'; cx.fillRect(px - 1.6, py, 3.2, 3);
        cx.beginPath(); cx.ellipse(px, py + 7, 3, 4.6, 0, 0, TAU); cx.fillStyle = BULB_COLORS[b2.c]; cx.fill();
      }
    }
    lay();
    window.addEventListener('resize', lay);
    photo.complete ? lay() : photo.addEventListener('load', lay);
    if (reduce) { frame(0, 1, true); window.addEventListener('resize', function () { frame(0, 1, true); }); return; }
    var on = false, run = false, lt = 0, t1 = performance.now();
    function tick(now) {
      if (!on || document.hidden) { run = false; return; }
      var dt = Math.min(50, now - (lt || now)); lt = now;
      // The hero loop owns the wind; when the hero is off screen, keep a gentle breeze going here.
      if (!visible) wind = Math.sin((now - t1) / 1000 * 0.23) * 0.5;
      frame((now - t1) / 1000, dt / 16.7, false);
      requestAnimationFrame(tick);
    }
    function go() { if (!run && on) { run = true; lt = 0; requestAnimationFrame(tick); } }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { on = en[0].isIntersecting; go(); }).observe(sec);
    else { on = true; go(); }
    document.addEventListener('visibilitychange', go);
  })();

  /* ================= Reduced motion: garland and steady lights, nothing moves ================= */
  if (reduce) {
    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    layout();
    return;
  }

  /* ================= Loop ================= */
  var running = false, last = 0;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); }).observe(hero);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
  window.addEventListener('resize', layout);
  function start() { if (!running) { running = true; last = 0; requestAnimationFrame(step); } }

  function step(now) {
    if (!visible || document.hidden) { running = false; return; }
    var dt = Math.min(50, now - (last || now)); last = now;
    var f = dt / 16.7, t = (now - t0) / 1000;

    // Opening: the garland unrolls from both outer ends to the middle in 1.6s; ornaments drop as it passes them.
    if (prog < 1) {
      prog = Math.min(1, t / 1.6);
      var cut = ((1 - easeOut(prog)) * 100).toFixed(2);
      garlands.forEach(function (gEl) { gEl.style.clipPath = prog < 1 ? 'inset(-20% ' + cut + '% -80% 0)' : ''; });
    }
    var shown = easeOut(prog);

    // Wind: slow breathing plus a gust every 6–12s.
    nextGust -= dt / 1000;
    if (nextGust <= 0) { gustTarget = rand(1.6, 3.2) * (Math.random() < 0.5 ? -1 : 1); nextGust = rand(6, 12); }
    gust += (gustTarget - gust) * 0.03 * f; gustTarget *= Math.pow(0.985, f);
    wind = Math.sin(t * 0.23) * 0.45 + Math.sin(t * 0.07 + 1) * 0.3 + gust;

    for (var i = 0; i < bobs.length; i++) {
      var b = bobs[i];
      if (!b.dropped && b.u <= shown + 0.02) { b.dropped = true; b.v = rand(-5, 5); }
      if (b.dropped) {
        b.vy += (0 - b.y) * 0.09 * f; b.vy *= Math.pow(0.82, f); b.y += b.vy * f;
        b.opacity = Math.min(1, b.opacity + 0.12 * f);
      }
      var target = Math.sin(t * 0.9 + b.phase) * b.sway + wind * 2.2 * (b.half ? -1 : 1);
      b.v += (target - b.a) * b.k * 16 * f;
      b.v *= Math.pow(0.968, f);
      b.a += b.v * f;
      b.el.style.opacity = b.opacity.toFixed(3);
      b.el.style.transform = 'translateY(' + b.y.toFixed(1) + 'px) rotate(' + b.a.toFixed(2) + 'deg)';
    }

    drawSnow(f, t);
    drawLights(t, false);
    drawFx(f, dt);
    requestAnimationFrame(step);
  }

  layout();
  window.addEventListener('load', layout);
  setTimeout(layout, 1200);
  start();
})();
