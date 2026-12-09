/* Christmas 2026 dressing for the home page only. Active through 2026-12-25 (JST); ?xmas=1 / ?xmas=0 or ?now= override.
   Everything is built here, so outside the season the page has no extra DOM, requests or animation.
   Garland and Santa hat art: generated with Gemini, cut into a branch layer + swinging ornaments (DESIGN.md). */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('is-xmas')) return;

  var hero = document.querySelector('.hero.hero-v2');
  if (!hero) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BASE = './images/xmas/';
  // Positions are % of the garland box (from scripts' cut of the Gemini image).
  var ORN = [
    { f: 'orn1', l: 5.6, t: 50, w: 4, p: 50 }, { f: 'orn2', l: 11.7, t: 55, w: 3.75, p: 48 },
    { f: 'orn3', l: 26.2, t: 53.6, w: 4, p: 51.2 }, { f: 'orn4', l: 34.2, t: 45, w: 4, p: 47.5 },
    { f: 'orn5', l: 43.3, t: 48, w: 4, p: 33.8 }, { f: 'orn6', l: 60.4, t: 43, w: 5.4, p: 43.5 },
    { f: 'orn7', l: 71.8, t: 48, w: 3.9, p: 50 }, { f: 'orn8', l: 84.3, t: 48, w: 3.8, p: 38.2 },
    { f: 'orn9', l: 90.3, t: 48, w: 3.9, p: 50 }
  ];

  /* ---------- Garland: two mirrored halves on wide screens, one on phones ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'xmas-garlands';
  wrap.setAttribute('aria-hidden', 'true');
  var bobs = [];
  for (var g = 0; g < 2; g++) {
    var gar = document.createElement('div');
    gar.className = 'xmas-garland' + (g ? ' xmas-garland--mirror' : '');
    var branch = document.createElement('img');
    branch.className = 'xmas-branch'; branch.src = BASE + 'garland-branch.webp'; branch.alt = '';
    branch.decoding = 'async';
    gar.appendChild(branch);
    ORN.forEach(function (o, i) {
      var im = document.createElement('img');
      im.className = 'xmas-orn'; im.src = BASE + o.f + '.webp'; im.alt = ''; im.decoding = 'async';
      im.style.left = o.l + '%'; im.style.top = o.t + '%'; im.style.width = o.w + '%';
      im.style.transformOrigin = o.p + '% 0';
      gar.appendChild(im);
      // Each ornament is a damped pendulum with its own length (period) and a little wind.
      bobs.push({ el: im, a: (Math.random() - .5) * 6, v: 0, k: 0.0016 + Math.random() * 0.0012,
        phase: Math.random() * 6.28, wind: 1.2 + Math.random() * 1.6, half: g });
    });
    // Twinkles over the berries
    for (var s = 0; s < 7; s++) {
      var tw = document.createElement('i');
      tw.className = 'xmas-twinkle';
      tw.style.left = (6 + Math.random() * 88) + '%';
      tw.style.top = (26 + Math.random() * 22) + '%';
      tw.style.animationDelay = (-Math.random() * 3).toFixed(2) + 's';
      tw.style.animationDuration = (1.8 + Math.random() * 1.8).toFixed(2) + 's';
      gar.appendChild(tw);
    }
    wrap.appendChild(gar);
  }
  hero.appendChild(wrap);
  requestAnimationFrame(function () { wrap.classList.add('is-in'); });

  /* ---------- Santa hats: on the beginner sticker and on the logo character ---------- */
  var sticker = hero.querySelector('.hero-sticker');
  var hat = null;
  if (sticker) {
    hat = document.createElement('img');
    hat.className = 'xmas-hat'; hat.src = BASE + 'santa-hat.webp'; hat.alt = ''; hat.setAttribute('aria-hidden', 'true');
    sticker.parentNode.appendChild(hat);
  }
  var logo = document.querySelector('.brand--logo');
  if (logo) {
    var lh = document.createElement('img');
    lh.className = 'xmas-logo-hat'; lh.src = BASE + 'santa-hat.webp'; lh.alt = ''; lh.setAttribute('aria-hidden', 'true');
    logo.appendChild(lh);
    var limg = logo.querySelector('img');
    var placeLogoHat = function () {
      if (!limg || !limg.offsetWidth) return;
      // The character's head sits at about 20-30% across the logo art.
      lh.style.width = (limg.offsetWidth * 0.13) + 'px';
      lh.style.left = (limg.offsetLeft + limg.offsetWidth * 0.205) + 'px';
      lh.style.top = (limg.offsetTop - limg.offsetHeight * 0.1) + 'px';
    };
    placeLogoHat(); limg && limg.addEventListener('load', placeLogoHat);
    window.addEventListener('resize', placeLogoHat);
  }
  function placeHat() {
    if (!hat || !sticker) return;
    // Follow the sticker wherever the responsive CSS puts it (it is absolutely positioned per breakpoint).
    var w = sticker.offsetWidth;
    if (!w) { hat.style.display = 'none'; return; }
    hat.style.display = '';
    hat.style.width = (w * 0.5) + 'px';
    hat.style.left = (sticker.offsetLeft + w * 0.25) + 'px';
    hat.style.top = (sticker.offsetTop - w * 0.08) + 'px';
  }
  placeHat();
  sticker && sticker.addEventListener('load', placeHat);
  window.addEventListener('resize', placeHat);
  // The sticker pops in with an animation; re-measure when it settles.
  setTimeout(placeHat, 1100);

  if (reduce) return;

  /* ---------- Snow + falling card suits ---------- */
  var cv = document.createElement('canvas');
  cv.className = 'xmas-snow'; cv.setAttribute('aria-hidden', 'true');
  hero.appendChild(cv);
  var ctx = cv.getContext('2d');
  var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), flakes = [];
  var SUITS = ['♠', '♥', '♦', '♣'];
  function mkFlake(initial) {
    var suit = Math.random() < 0.28;
    var s = suit ? 9 + Math.random() * 9 : 1.6 + Math.random() * 3.2;
    var ch = SUITS[(Math.random() * 4) | 0];
    return {
      x: Math.random() * W, y: initial ? Math.random() * H : -20 - Math.random() * 60,
      r: s, suit: suit, ch: ch,
      color: suit ? ((ch === '♥' || ch === '♦') ? 'rgba(216,30,30,' : 'rgba(23,24,22,') : null,
      alpha: suit ? 0.22 + Math.random() * 0.25 : 0.75 + Math.random() * 0.25,
      vy: suit ? 0.35 + Math.random() * 0.45 : 0.45 + Math.random() * 0.9,
      sway: 0.6 + Math.random() * 1.4, ph: Math.random() * 6.28, rot: Math.random() * 6.28,
      vr: (Math.random() - .5) * 0.02, vx: 0
    };
  }
  function resize() {
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var want = Math.round(Math.min(90, Math.max(30, W / 16)));
    while (flakes.length < want) flakes.push(mkFlake(true));
    flakes.length = want;
  }
  resize();
  window.addEventListener('resize', function () { resize(); });

  /* ---------- Pointer: brush the ornaments, push the snow ---------- */
  var mx = -999, my = -999, pmx = -999;
  hero.addEventListener('pointermove', function (e) {
    var r = hero.getBoundingClientRect();
    pmx = mx; mx = e.clientX - r.left; my = e.clientY - r.top;
    var dx = pmx > -900 ? mx - pmx : 0;
    if (!dx) return;
    for (var i = 0; i < bobs.length; i++) {
      var b = bobs[i], br = b.el.getBoundingClientRect();
      if (e.clientX > br.left - 18 && e.clientX < br.right + 18 && e.clientY > br.top - 10 && e.clientY < br.bottom + 10) {
        b.v += Math.max(-1.6, Math.min(1.6, dx * 0.08)) * (b.half ? -1 : 1);
      }
    }
  }, { passive: true });
  hero.addEventListener('pointerleave', function () { mx = my = pmx = -999; });
  // A tap on a phone gives the nearest ornaments a little shake.
  hero.addEventListener('pointerdown', function (e) {
    bobs.forEach(function (b) {
      var br = b.el.getBoundingClientRect();
      var d = Math.abs(e.clientX - (br.left + br.width / 2));
      if (d < 140 && e.clientY < br.bottom + 120) b.v += (Math.random() < .5 ? -1 : 1) * (1.4 - d / 140);
    });
  }, { passive: true });

  /* ---------- One animation loop, paused when the hero is off screen or the tab is hidden ---------- */
  var visible = true, last = 0, t0 = performance.now();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) loop(performance.now()); })
      .observe(hero);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) loop(performance.now()); });
  var running = false;
  function loop(now) {
    if (running) return; running = true;
    requestAnimationFrame(step);
  }
  function step(now) {
    if (!visible || document.hidden) { running = false; return; }
    var dt = Math.min(48, now - (last || now)); last = now;
    var t = (now - t0) / 1000, f = dt / 16.7;
    // Ornaments: spring toward a gentle wind angle, damped.
    for (var i = 0; i < bobs.length; i++) {
      var b = bobs[i];
      var target = Math.sin(t * 0.9 + b.phase) * b.wind;
      b.v += (target - b.a) * b.k * 16 * f;
      b.v *= Math.pow(0.965, f);
      b.a += b.v * f;
      b.el.style.transform = 'rotate(' + b.a.toFixed(2) + 'deg)';
    }
    // Snow
    ctx.clearRect(0, 0, W, H);
    for (var j = 0; j < flakes.length; j++) {
      var p = flakes[j];
      p.ph += 0.012 * f;
      var dxm = p.x - mx, dym = p.y - my, d2 = dxm * dxm + dym * dym;
      if (d2 < 9000) { var push = (1 - d2 / 9000) * 0.6; p.vx += (dxm > 0 ? push : -push); }
      p.vx *= 0.94;
      p.x += (Math.sin(p.ph) * p.sway * 0.35 + p.vx) * f;
      p.y += p.vy * f;
      p.rot += p.vr * f;
      if (p.y > H + 20 || p.x < -30 || p.x > W + 30) { flakes[j] = mkFlake(false); continue; }
      if (p.suit) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color + p.alpha + ')';
        ctx.font = '700 ' + p.r + 'px "Noto Sans JP", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(p.ch, 0, 0); ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = 'rgba(255,255,255,' + p.alpha + ')'; ctx.fill();
        ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(23,24,22,.13)'; ctx.stroke();
      }
    }
    requestAnimationFrame(step);
  }
  loop(performance.now());
})();
