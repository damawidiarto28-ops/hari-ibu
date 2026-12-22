(function () {
  var cv = document.getElementById('c');
  var ctx = cv.getContext('2d', { alpha: false });
  var msgEl = document.getElementById('msg');
  var hintEl = document.getElementById('hint');
  var W, H, dpr, cx, cy, S, parts = [], stars = [], sprites = [];
  var mouse = { x: -9999, y: -9999 };
  var WORDS = ['I LOVE YOU', 'I LOVE YOU', 'I love you'];
  var SIZES = [7, 9, 11, 13];
  var SPAWN = 5; // detik sampai semua tulisan keluar (kecilkan = lebih cepat)
  var COLORS = [[4, 55, .8], [10, 52, .95], [14, 48, .7], [18, 58, 1], [22, 62, .85]];

  // State siklus animasi: 'forming' -> 'ready' -> 'exploded' -> 'reforming' -> 'ready'
  var state = 'forming';
  var stateStart = 0;
  var HOLD_EXPLODED = 3.5; // detik tulisan "I Love you" tampil sebelum hati kembali
  var REFORM_DUR = 2.0;    // detik kembali ke bentuk hati semula
  var flashAlpha = 0;
  var shockR = 0, shockMax = 0;

  function inHeart(x, y) { var a = x * x + y * y - 1; return a * a * a - x * x * y * y * y <= 0; }

  function isInHeart(x, y) {
    var hx = (x - cx) / (S * 1.15);
    var hy = (cy - y) / (S * 1.15) - 0.05;
    return inHeart(hx, hy);
  }

  // Teks digambar SEKALI ke sprite kecil, lalu tiap frame cukup drawImage (jauh lebih ringan dari fillText)
  function buildSprites() {
    sprites = [];
    var sd = Math.min(dpr, 2);
    for (var t = 0; t < WORDS.length; t++) {
      for (var s = 0; s < SIZES.length; s++) {
        for (var c = 0; c < COLORS.length; c++) {
          var size = SIZES[s], col = COLORS[c];
          var m = document.createElement('canvas').getContext('2d');
          m.font = size + 'px Georgia, serif';
          var w = Math.ceil(m.measureText(WORDS[t]).width) + 4, h = Math.ceil(size * 1.5);
          var cs = document.createElement('canvas');
          cs.width = w * sd; cs.height = h * sd;
          var g = cs.getContext('2d');
          g.scale(sd, sd);
          g.font = size + 'px Georgia, serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillStyle = 'hsla(' + col[0] + ',100%,' + col[1] + '%,' + col[2] + ')';
          g.fillText(WORDS[t], w / 2, h / 2);
          sprites.push({ img: cs, w: w, h: h });
        }
      }
    }
  }

  function setTarget(p) { p.tx = cx + p.hx * S; p.ty = cy - p.hy * S; }

  function setHint(text) {
    hintEl.textContent = text;
    hintEl.style.opacity = text ? '1' : '0';
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = W / 2; cy = H * 0.47; S = Math.min(W, H * 0.85) * 0.36;
    for (var i = 0; i < parts.length; i++) setTarget(parts[i]);
  }

  function init() {
    buildSprites();
    var N = W < 600 ? 800 : 1400;
    parts = [];
    while (parts.length < N) {
      var x = Math.random() * 2.6 - 1.3, y = Math.random() * 2.6 - 1.3;
      if (!inHeart(x, y)) continue;
      parts.push({
        hx: x, hy: y + 0.05,
        x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0,
        ex: 0, ey: 0,
        ph: Math.random() * 6.283,
        sp: sprites[Math.floor(Math.random() * sprites.length)],
        delay: 0,
        reformDelay: Math.random() * 0.22
      });
    }
    // Muncul satu per satu dari berbagai arah di luar layar lalu berkumpul membentuk hati
    var maxSpawnDist = Math.hypot(W, H) * 0.56;
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i];
      setTarget(q);
      var a = Math.random() * Math.PI * 2;
      var r = maxSpawnDist + Math.random() * 110;
      q.x = cx + Math.cos(a) * r;
      q.y = cy + Math.sin(a) * r;
      q.delay = 0.25 + (i / parts.length) * SPAWN;
    }
    stars = [];
    for (var j = 0; j < 60; j++) stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + .4, t: Math.random() * 6 });
    setHint('');
  }

  function triggerExplode(t) {
    state = 'exploded';
    stateStart = t;
    mouse.x = mouse.y = -9999;
    cv.style.cursor = 'default';
    setHint('');
    flashAlpha = 0.45;
    shockR = S * 0.2;
    shockMax = Math.max(W, H) * 0.6;

    // Area elips di tengah harus kosong supaya tulisan "I Love you" terbaca jelas
    var clearX = Math.min(W * 0.42, Math.max(135, S * 0.92));
    var clearY = Math.min(H * 0.22, Math.max(68, S * 0.48));
    var pad = 28;
    var maxX = Math.max(clearX + 50, W * 0.5 - pad);
    var maxY = Math.max(clearY + 50, H * 0.5 - pad);

    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var dx = p.x - cx, dy = p.y - cy;
      var ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.35;
      var ca = Math.cos(ang), sa = Math.sin(ang);

      // Jarak minimum (keluar dari tulisan tengah) dan maksimum (tetap terlihat di sekitar layar)
      var rMin = 1 / Math.hypot(ca / clearX, sa / clearY);
      var rMax = 1 / Math.max(Math.abs(ca) / maxX, Math.abs(sa) / maxY);
      if (rMax < rMin + 25) rMax = rMin + 45;

      var spread = Math.pow(Math.random(), 0.75);
      var er = rMin + spread * (rMax - rMin);
      p.ex = cx + ca * er;
      p.ey = cy + sa * er;

      // Dorongan ledakan awal keluar
      var speed = 10 + Math.random() * 16;
      p.vx = ca * speed;
      p.vy = sa * speed;
      p.reformDelay = Math.random() * 0.22;
    }

    msgEl.className = 'on';
  }

  var running = false;
  var rafId = null;
  var start = performance.now(), last = start;

  function frame(now) {
    if (!running) { rafId = null; return; }
    var dt = Math.min(now - last, 50) / 16.667; // tetap mulus walau frame sempat telat
    last = now;
    var t = (now - start) / 1000;

    // Transisi state
    if (state === 'forming' && t > SPAWN + 1.4) {
      state = 'ready';
      stateStart = t;
      setHint('Klik hati untuk membukanya ❤');
    } else if (state === 'exploded' && t - stateStart > HOLD_EXPLODED) {
      state = 'reforming';
      stateStart = t;
      msgEl.className = ''; // sembunyikan "I Love you" saat hati mulai kembali
    } else if (state === 'reforming' && t - stateStart > REFORM_DUR) {
      state = 'ready';
      stateStart = t;
      setHint('Klik hati untuk membukanya ❤');
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = '#05030a';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#ff8a5c';
    for (var s = 0; s < stars.length; s++) {
      var st = stars[s];
      ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * .8 + st.t));
      ctx.fillRect(st.x * W, st.y * H, st.r, st.r);
    }

    // Efek kilat dan gelombang tipis saat hati meledak
    if (flashAlpha > 0.005) {
      var grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 1.4);
      grd.addColorStop(0, 'rgba(255, 110, 70, ' + flashAlpha + ')');
      grd.addColorStop(1, 'rgba(255, 40, 20, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, W, H);

      ctx.beginPath();
      ctx.arc(cx, cy, shockR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 120, 80, ' + (flashAlpha * 0.8) + ')';
      ctx.lineWidth = 2;
      ctx.stroke();

      shockR += (shockMax - shockR) * 0.08 * dt;
      flashAlpha *= Math.pow(0.92, dt);
    }
    ctx.globalAlpha = 1;

    var beat = 1 + 0.035 * Math.pow(Math.max(0, Math.sin(t * 3.2)), 6) + 0.015 * Math.sin(t * 1.4);
    var mx = mouse.x, my = mouse.y, R = 90, R2 = R * R, active = state === 'ready' && mx > -9000;

    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (state === 'forming' && t < p.delay) continue;

      var tx, ty, k, damp;
      if (state === 'exploded') {
        tx = p.ex + Math.sin(t * 1.5 + p.ph) * 4;
        ty = p.ey + Math.cos(t * 1.3 + p.ph) * 4;
        k = 0.018 * dt;
        damp = Math.pow(0.84, dt);
      } else if (state === 'reforming') {
        // Kembali langsung dari posisi tepat di mana partikel meledak
        var elapsedRef = t - stateStart;
        if (elapsedRef < p.reformDelay) {
          tx = p.ex + Math.sin(t * 1.5 + p.ph) * 4;
          ty = p.ey + Math.cos(t * 1.3 + p.ph) * 4;
          k = 0.01 * dt;
          damp = Math.pow(0.86, dt);
        } else {
          tx = cx + (p.tx - cx) * beat + Math.sin(t * 2 + p.ph) * 1.2;
          ty = cy + (p.ty - cy) * beat + Math.cos(t * 1.7 + p.ph) * 1.2;
          k = 0.011 * dt;
          damp = Math.pow(0.87, dt);
        }
      } else if (state === 'forming') {
        tx = cx + (p.tx - cx) * beat + Math.sin(t * 2 + p.ph) * 1.2;
        ty = cy + (p.ty - cy) * beat + Math.cos(t * 1.7 + p.ph) * 1.2;
        k = 0.0085 * dt;
        damp = Math.pow(0.87, dt);
      } else {
        tx = cx + (p.tx - cx) * beat + Math.sin(t * 2 + p.ph) * 1.2;
        ty = cy + (p.ty - cy) * beat + Math.cos(t * 1.7 + p.ph) * 1.2;
        k = 0.022 * dt;
        damp = Math.pow(0.86, dt);
      }

      p.vx += (tx - p.x) * k;
      p.vy += (ty - p.y) * k;

      if (active) {
        var dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 1) {
          var d = Math.sqrt(d2), f = (R - d) / R * 2.2 * dt;
          p.vx += dx / d * f; p.vy += dy / d * f;
        }
      }
      p.vx *= damp; p.vy *= damp;
      p.x += p.vx * dt; p.y += p.vy * dt;

      var alpha = 1;
      if (state === 'forming') {
        var fa = (t - p.delay) / 0.35; // fade-in cepat saat mulai terbang dari berbagai arah
        alpha = fa >= 1 ? 1 : fa * fa * (3 - 2 * fa);
      }
      ctx.globalAlpha = alpha;
      var sp = p.sp;
      ctx.drawImage(sp.img, p.x - sp.w / 2, p.y - sp.h / 2, sp.w, sp.h);
    }

    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(frame);
  }

  function move(e) {
    if (!running) return;
    var pt = e.touches ? e.touches[0] : e;
    mouse.x = pt.clientX; mouse.y = pt.clientY;
    if (!e.touches) {
      cv.style.cursor = (state === 'ready' && isInHeart(pt.clientX, pt.clientY)) ? 'pointer' : 'default';
    }
  }
  function leave() { mouse.x = mouse.y = -9999; cv.style.cursor = 'default'; }
  function onClick(e) {
    if (!running || state !== 'ready') return;
    if (!isInHeart(e.clientX, e.clientY)) return;
    triggerExplode((performance.now() - start) / 1000);
  }

  cv.addEventListener('click', onClick);
  window.addEventListener('mousemove', move);
  window.addEventListener('touchstart', move, { passive: true });
  window.addEventListener('touchmove', move, { passive: true });
  window.addEventListener('touchend', leave);
  window.addEventListener('mouseout', leave);
  window.addEventListener('resize', resize);

  window.startHeartWeb = function () {
    resize();
    state = 'forming';
    stateStart = 0;
    flashAlpha = 0;
    shockR = 0;
    msgEl.className = '';
    mouse.x = mouse.y = -9999;
    init();
    start = performance.now();
    last = start;
    running = true;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  };

  window.stopHeartWeb = function () {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    msgEl.className = '';
    setHint('');
  };
})();