/* =========================================================
   ROHITH KUMAR PABBATHI — PORTFOLIO
   Vanilla JS · Three.js opening cosmos · dot-matrix portrait
   ========================================================= */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const lerp = (a, b, t) => a + (b - a) * t;

  const EMAIL = 'rohithpabbathi726@gmail.com';
  const CONTACT_ENDPOINT = `https://flowform.to/${EMAIL}`;
  const LINKEDIN = 'https://www.linkedin.com/in/rohith-kumar-pabbathi-9a13a9313/';
  const GITHUB_USER = 'rohithkumarpabbathi';
  const GITHUB_LINK = 'https://github.com/rohithkumarpabbathi/rohithkumarpabbathi';
  const GITHUB_PROFILE = 'https://github.com/rohithkumarpabbathi';

  /* ---------------------------------------------------------
     TOAST + CLIPBOARD
     --------------------------------------------------------- */
  const toast = $('#toast');
  let toastTimer = null;
  function showToast(message, duration = 2600) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), duration);
  }

  async function copyText(text, successMessage) {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch (err) { copied = false; }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        ta.remove();
      } catch (err) { copied = false; }
    }
    showToast(copied ? successMessage : `Couldn't copy automatically — it's ${text}`);
    return copied;
  }

  /* ---------------------------------------------------------
     WORD-BY-WORD OPENING SETUP
     --------------------------------------------------------- */
  $$('.ow').forEach((word, index) => word.style.setProperty('--wd', index));

  /* ---------------------------------------------------------
     SPLIT HEADINGS INTO WORD SPANS (keeps <em> markup intact)
     --------------------------------------------------------- */
  function splitHeading(el) {
    const tokens = [];
    Array.from(el.childNodes).forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        node.textContent.split(/\s+/).filter(Boolean).forEach((word) => tokens.push({ type: 'text', text: word }));
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        tokens.push({ type: 'element', node: node.cloneNode(true) });
      }
    });
    if (!tokens.length) return;
    el.textContent = '';
    tokens.forEach((token, i) => {
      const wrap = document.createElement('span');
      wrap.className = 'w';
      wrap.style.setProperty('--wi', i);
      const inner = document.createElement('i');
      if (token.type === 'text') inner.textContent = token.text;
      else inner.appendChild(token.node);
      wrap.appendChild(inner);
      el.appendChild(wrap);
      if (i < tokens.length - 1) el.appendChild(document.createTextNode(' '));
    });
  }
  $$('.split-words').forEach(splitHeading);

  /* ---------------------------------------------------------
     SCROLL REVEALS + COUNTERS
     --------------------------------------------------------- */
  const revealObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' })
    : null;

  // data-delay="120" -> --delay: 120ms (used by reveal transitions)
  $$('[data-delay]').forEach((el) => el.style.setProperty('--delay', `${Number(el.dataset.delay) || 0}ms`));

  const revealTargets = $$('[data-reveal], .split-words');
  if (revealObserver) {
    revealTargets.forEach((el) => revealObserver.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-inview'));
  }

  function formatCount(value, pad, suffix) {
    const num = String(Math.round(value));
    return (pad ? num.padStart(pad, '0') : num) + (suffix || '');
  }

  function animateCounter(el) {
    const target = Number(el.dataset.count) || 0;
    const pad = Number(el.dataset.pad) || 0;
    const suffix = el.dataset.suffix || '';
    el.classList.add('is-counted');
    if (reduceMotion) {
      el.textContent = formatCount(target, pad, suffix);
      return;
    }
    const duration = 1350;
    const start = performance.now();
    const from = el._current ?? 0;
    function frame(now) {
      const p = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      const value = Math.round(lerp(from, target, eased));
      el._current = value;
      el.textContent = formatCount(value, pad, suffix);
      if (p < 1) requestAnimationFrame(frame);
      else { el._current = target; el.textContent = formatCount(target, pad, suffix); }
    }
    requestAnimationFrame(frame);
  }

  const counterObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.45 })
    : null;

  if (counterObserver) $$('[data-count]').forEach((el) => counterObserver.observe(el));
  else $$('[data-count]').forEach(animateCounter);

  // Update a live counter (GitHub API) and re-animate if it is already on screen.
  function updateCounter(el, value, pad) {
    if (!el) return;
    const previous = Number(el.dataset.count) || 0;
    el.dataset.count = String(value);
    if (pad != null) el.dataset.pad = String(pad);
    if (el.classList.contains('is-counted')) {
      el.classList.add('is-counted');
      el.textContent = formatCount(value, Number(el.dataset.pad) || 0, el.dataset.suffix || '');
      el._current = value;
    }
    return previous;
  }

  /* ---------------------------------------------------------
     THREE.JS OPENING COSMOS — particle brain + orbit rings
     --------------------------------------------------------- */
  const cosmos = (() => {
    const canvas = $('#cosmos');
    const noop = { setProgress() {}, setActive() {}, start() {} };
    if (!canvas || !window.THREE || reduceMotion) return noop;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
      renderer.setClearColor(0x050606, 0);
    } catch (err) {
      return noop;
    }

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050606, 0.026);
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 120);
    camera.position.set(0, 0.1, 15.4);

    const coreGroup = new THREE.Group();
    const dustGroup = new THREE.Group();
    scene.add(coreGroup, dustGroup);

    const palette = [
      new THREE.Color(0xc8f25a),
      new THREE.Color(0xff4f2a),
      new THREE.Color(0x72e6ff),
      new THREE.Color(0xf2ede3),
      new THREE.Color(0xb69cff)
    ];

    // Soft round dot sprite — keeps particles circular and glowy instead of square.
    const sprite = (() => {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.3, 'rgba(255,255,255,0.94)');
      grad.addColorStop(0.62, 'rgba(255,255,255,0.32)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();

    // 1. Core — a Fibonacci sphere of points with organic jitter
    const CORE_COUNT = window.innerWidth < 700 ? 1150 : 1900;
    const coreGeo = new THREE.BufferGeometry();
    const corePos = new Float32Array(CORE_COUNT * 3);
    const coreCol = new Float32Array(CORE_COUNT * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < CORE_COUNT; i++) {
      const y = 1 - (i / (CORE_COUNT - 1)) * 2;
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const shell = 2.9 + Math.random() * 1.35;
      const jitter = 0.24;
      corePos[i * 3] = Math.cos(theta) * radiusAtY * shell + (Math.random() - 0.5) * jitter;
      corePos[i * 3 + 1] = y * shell + (Math.random() - 0.5) * jitter;
      corePos[i * 3 + 2] = Math.sin(theta) * radiusAtY * shell + (Math.random() - 0.5) * jitter;
      const r = Math.random();
      const c = r < 0.42 ? palette[0] : r < 0.64 ? palette[2] : r < 0.82 ? palette[3] : r < 0.92 ? palette[1] : palette[4];
      const dim = 0.72 + Math.random() * 0.28;
      coreCol[i * 3] = c.r * dim;
      coreCol[i * 3 + 1] = c.g * dim;
      coreCol[i * 3 + 2] = c.b * dim;
    }
    coreGeo.setAttribute('position', new THREE.BufferAttribute(corePos, 3));
    coreGeo.setAttribute('color', new THREE.BufferAttribute(coreCol, 3));
    const coreMat = new THREE.PointsMaterial({
      size: window.innerWidth < 700 ? 0.11 : 0.085,
      map: sprite,
      alphaTest: 0.02,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });
    const corePoints = new THREE.Points(coreGeo, coreMat);
    coreGroup.add(corePoints);

    // 2. Wireframe heart
    const heartGeo = new THREE.IcosahedronGeometry(2.25, 1);
    const heartMat = new THREE.MeshBasicMaterial({ color: 0xc8f25a, wireframe: true, transparent: true, opacity: 0.085 });
    const heart = new THREE.Mesh(heartGeo, heartMat);
    coreGroup.add(heart);
    const heartInner = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 0),
      new THREE.MeshBasicMaterial({ color: 0xff4f2a, wireframe: true, transparent: true, opacity: 0.16 })
    );
    coreGroup.add(heartInner);

    // 3. Orbital rings
    const rings = [];
    const ringSpecs = [
      { r: 4.75, color: 0xff4f2a, opacity: 0.28, rx: 1.08, ry: 0.2, rz: 0.45 },
      { r: 5.5, color: 0x72e6ff, opacity: 0.18, rx: 1.32, ry: 0.56, rz: -0.34 },
      { r: 6.25, color: 0xc8f25a, opacity: 0.14, rx: 0.72, ry: -0.46, rz: 0.85 }
    ];
    ringSpecs.forEach((spec) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(spec.r, 0.008, 6, 220),
        new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: spec.opacity })
      );
      ring.rotation.set(spec.rx, spec.ry, spec.rz);
      ring.userData.spin = (Math.random() - 0.5) * 0.08;
      rings.push(ring);
      coreGroup.add(ring);
    });

    // Orbiting motes along rings
    const moteGroup = new THREE.Group();
    const moteGeo = new THREE.SphereGeometry(0.05, 8, 8);
    const moteMats = [
      new THREE.MeshBasicMaterial({ color: 0xc8f25a }),
      new THREE.MeshBasicMaterial({ color: 0xff4f2a }),
      new THREE.MeshBasicMaterial({ color: 0x72e6ff })
    ];
    const motes = [];
    for (let i = 0; i < 3; i++) {
      const mote = new THREE.Mesh(moteGeo, moteMats[i]);
      mote.userData = { radius: 4.75 + i * 0.75, speed: 0.18 + i * 0.07, offset: i * 2.1, tilt: [0.9, 0.45, 0.6][i] };
      motes.push(mote);
      moteGroup.add(mote);
    }
    coreGroup.add(moteGroup);

    // 4. Dust field
    const DUST_COUNT = window.innerWidth < 700 ? 420 : 760;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(DUST_COUNT * 3);
    const dustCol = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      const r = 5.5 + Math.random() * 18;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dustPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      dustPos[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * r * 0.72;
      dustPos[i * 3 + 2] = Math.cos(phi) * r;
      const c = Math.random() < 0.55 ? palette[3] : Math.random() < 0.5 ? palette[2] : palette[1];
      const dim = 0.28 + Math.random() * 0.5;
      dustCol[i * 3] = c.r * dim;
      dustCol[i * 3 + 1] = c.g * dim;
      dustCol[i * 3 + 2] = c.b * dim;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      size: 0.095, map: sprite, alphaTest: 0.02, vertexColors: true, transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
    }));
    dustGroup.add(dust);

    // State
    let active = true;
    let started = false;
    let progress = 0;
    let width = 1, height = 1;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let rafId = 0;

    function resize() {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    }

    window.addEventListener('pointermove', (e) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
    window.addEventListener('resize', resize, { passive: true });

    function tick(now) {
      rafId = requestAnimationFrame(tick);
      if (!active) return;
      const t = now * 0.001;
      mouse.x = lerp(mouse.x, mouse.tx, 0.035);
      mouse.y = lerp(mouse.y, mouse.ty, 0.035);

      const p = progress;
      const breathe = 1 + Math.sin(t * 1.1) * 0.018;
      coreGroup.rotation.y = t * 0.1 + mouse.x * 0.5 + p * 0.9;
      coreGroup.rotation.x = Math.sin(t * 0.23) * 0.08 + mouse.y * 0.22 + p * 0.24;
      coreGroup.position.y = Math.sin(t * 0.52) * 0.16;
      coreGroup.scale.setScalar((1 + p * 0.42) * breathe);
      heart.rotation.y = -t * 0.18;
      heart.rotation.z = t * 0.08;
      heart.rotation.x = t * 0.12;
      heartInner.rotation.y = t * 0.4;
      heartInner.rotation.x = -t * 0.28;
      coreMat.opacity = 0.95 - p * 0.25;

      rings.forEach((ring, i) => {
        ring.rotation.z += ring.userData.spin * 0.016;
        ring.rotation.y += Math.sin(t * 0.3 + i) * 0.0009;
        ring.scale.setScalar(1 + p * 0.25 + Math.sin(t * 0.8 + i * 1.4) * 0.012);
      });

      motes.forEach((mote, i) => {
        const a = t * mote.userData.speed + mote.userData.offset;
        const rr = mote.userData.radius * (1 + p * 0.3);
        mote.position.set(Math.cos(a) * rr, Math.sin(a * 1.3) * rr * 0.2 * mote.userData.tilt, Math.sin(a) * rr);
      });

      dustGroup.rotation.y = -t * 0.022 + mouse.x * 0.16;
      dustGroup.rotation.x = Math.sin(t * 0.15) * 0.05 - mouse.y * 0.1;
      dustGroup.scale.setScalar(1 + p * 0.2);

      camera.position.x = mouse.x * 0.75;
      camera.position.y = 0.1 - mouse.y * 0.5 + Math.sin(t * 0.35) * 0.12;
      camera.position.z = 15.4 - p * 3.6;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    }

    function start() {
      if (started) return;
      started = true;
      resize();
      rafId = requestAnimationFrame(tick);
    }

    // Resize once immediately so the canvas is ready before boot finishes.
    resize();
    // Render an initial frame even before `start()` is called, so no blank flash.
    renderer.render(scene, camera);

    return {
      setProgress(value) { progress = clamp(value, 0, 1); },
      setActive(value) {
        active = !!value;
        if (active && started) resize();
      },
      start() { start(); }
    };
  })();

  /* ---------------------------------------------------------
     SCROLL ORCHESTRATION — opening parallax, header, rail
     --------------------------------------------------------- */
  const opening = $('#opening');
  const pageShell = $('#pageShell');
  const siteHeader = $('#siteHeader');
  const sideRail = $('#sideRail');
  const scrollProgress = $('#scrollProgress');
  const sectionIds = ['home', 'about', 'skills', 'work', 'github', 'journey', 'contact'];
  const navIds = ['about', 'skills', 'work', 'github', 'journey'];
  let activeSection = '';
  let viewportH = window.innerHeight;

  function updateActiveSection(y) {
    const probe = y + viewportH * 0.42;
    let current = 'home';
    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top + y <= probe) current = id;
    });
    if (current === activeSection) return;
    activeSection = current;
    $$('[data-nav]').forEach((link) => link.classList.toggle('is-active', link.dataset.nav === current));
    $$('[data-rail]').forEach((dot) => dot.classList.toggle('is-active', dot.dataset.rail === current));
  }

  function onScrollFrame() {
    const y = window.scrollY || window.pageYOffset || 0;
    viewportH = window.innerHeight;
    const coverP = clamp(y / Math.max(viewportH * 0.86, 1), 0, 1);
    if (opening) opening.style.setProperty('--p', coverP.toFixed(3));

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - viewportH);
    if (scrollProgress) scrollProgress.style.transform = `scaleX(${clamp(y / maxScroll, 0, 1).toFixed(4)})`;

    const covered = y > viewportH * 0.5;
    if (siteHeader) siteHeader.classList.toggle('is-visible', covered);
    if (sideRail) sideRail.classList.toggle('is-visible', y > viewportH * 0.95);
    cosmos.setProgress(clamp(y / Math.max(viewportH, 1), 0, 1));
    cosmos.setActive(y < viewportH * 1.18 && !document.hidden);
    if (covered) updateActiveSection(y);
  }

  let scrollTicking = false;
  function requestScrollFrame() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      onScrollFrame();
    });
  }
  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', requestScrollFrame, { passive: true });
  window.addEventListener('load', requestScrollFrame, { passive: true });

  /* ---------------------------------------------------------
     HERO ENTRANCE + DOT-MATRIX PORTRAIT REVEAL
     --------------------------------------------------------- */
  const hero = $('#home');
  const photoCard = $('.photo-card');
  let photoStarted = false;

  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }

  function startPhotoReveal() {
    if (photoStarted || !photoCard) return;
    photoStarted = true;
    const img = $('#portrait');
    const canvas = $('#photoDots');
    photoCard.classList.add('is-scanning');

    if (reduceMotion) {
      photoCard.classList.add('is-revealed');
      if (canvas) canvas.style.display = 'none';
      return;
    }

    const W = canvas.width; // 920
    const H = canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) { photoCard.classList.add('is-revealed'); return; }

    const buildAndRun = () => {
      let dots = [];
      try {
        const off = document.createElement('canvas');
        off.width = W; off.height = H;
        const octx = off.getContext('2d', { willReadFrequently: true });
        octx.drawImage(img, 0, 0, W, H);
        const pixels = octx.getImageData(0, 0, W, H).data;
        const step = 16; // 16px grid on 920px canvas → ~57 × 57 small dots
        for (let y = step / 2; y < H; y += step) {
          for (let x = step / 2; x < W; x += step) {
            const idx = ((Math.floor(y) * W) + Math.floor(x)) * 4;
            const nx = x / W, ny = y / H;
            const centerDist = Math.min(1, Math.hypot(nx - 0.5, ny - 0.5) / 0.707);
            // Dots peel away in a soft diagonal wave from top → centre → edges.
            const delay = (ny * 0.62 + centerDist * 0.28 + Math.random() * 0.34) * 1.55;
            dots.push({
              x, y,
              r: pixels[idx], g: pixels[idx + 1], b: pixels[idx + 2],
              delay,
              size: step * 0.285 + Math.random() * 1.15,
              phase: Math.random() * Math.PI * 2
            });
          }
        }
      } catch (err) {
        photoCard.classList.add('is-revealed');
        return;
      }

      // Start photo colour/blur transition as dots begin to dissolve.
      photoCard.classList.add('is-revealed');
      const startTime = performance.now();
      let finished = false;

      function frame(now) {
        if (finished) return;
        const t = (now - startTime) / 1000;
        ctx.clearRect(0, 0, W, H);
        let remaining = false;

        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          const local = (t - d.delay) / 0.78;
          if (local >= 1) continue;
          remaining = true;
          const k = local <= 0 ? 1 : 1 - easeOutCubic(local);
          const radius = d.size * k;
          if (radius < 0.12) continue;
          const drift = local > 0 ? Math.sin(Math.max(0, local) * Math.PI) * 7 : 0;
          const sway = Math.sin(d.phase + t * 2.4) * drift * 0.45;
          ctx.globalAlpha = 0.92;
          ctx.fillStyle = `rgb(${Math.min(255, d.r + 26)},${Math.min(255, d.g + 24)},${Math.min(255, d.b + 20)})`;
          ctx.beginPath();
          ctx.arc(d.x + sway, d.y - drift, radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // A few sparkling "pixel dust" motes float up while the image resolves.
        if (t < 2.4) {
          const sparkCount = 26;
          ctx.fillStyle = '#c8f25a';
          for (let s = 0; s < sparkCount; s++) {
            const seed = s * 137.5;
            const sx = ((Math.sin(seed) * 0.5 + 0.5) * W + Math.sin(t * 0.7 + s) * 14) % W;
            const sy = (H - ((t * (34 + (s % 5) * 22) + (seed * 7) % H) % H));
            const life = clamp(1 - (t / 2.4), 0, 1);
            ctx.globalAlpha = 0.55 * life * (0.4 + 0.6 * Math.abs(Math.sin(t * 5 + s)));
            ctx.beginPath();
            ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (remaining || t < 2.5) requestAnimationFrame(frame);
        else { finished = true; ctx.clearRect(0, 0, W, H); }
      }
      requestAnimationFrame(frame);
    };

    if (img.complete && img.naturalWidth > 0) buildAndRun();
    else if (img) img.addEventListener('load', buildAndRun, { once: true });
    else photoCard.classList.add('is-revealed');
  }

  function initHeroObservers() {
    if (!hero) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      hero.classList.add('is-live');
      startPhotoReveal();
      return;
    }
    const heroObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          hero.classList.add('is-live');
          heroObs.unobserve(hero);
        }
      });
    }, { threshold: 0.1 });
    heroObs.observe(hero);

    if (photoCard) {
      const photoObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            startPhotoReveal();
            photoObs.unobserve(photoCard);
          }
        });
      }, { threshold: 0.28 });
      photoObs.observe(photoCard);
    }
  }

  /* ---------------------------------------------------------
     SKILLS FILTER
     --------------------------------------------------------- */
  const skillFilterButtons = $$('[data-skill-filter]');
  const skillsGrid = $('#skillsGrid');

  function replayCardIn(card, index) {
    if (reduceMotion || typeof card.animate !== 'function') return;
    card.animate(
      [
        { opacity: 0, transform: 'translateY(18px) scale(0.97)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' }
      ],
      { duration: 520, delay: index * 38, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  }

  skillFilterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      skillFilterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      const filter = btn.dataset.skillFilter;
      let visibleIndex = 0;
      $$('.skill', skillsGrid).forEach((card) => {
        const show = filter === 'all' || card.dataset.cat === filter;
        const wasHidden = card.classList.contains('is-filtered-out');
        card.classList.toggle('is-filtered-out', !show);
        if (show) {
          card.classList.add('is-inview');
          if (wasHidden) replayCardIn(card, visibleIndex++);
        }
      });
    });
  });

  /* ---------------------------------------------------------
     WORK FILTER + LIVE GITHUB API
     --------------------------------------------------------- */
  const workGrid = $('#workGrid');
  const workFilterButtons = $$('[data-work-filter]');
  const workEmpty = $('#workEmpty');
  let currentWorkFilter = 'all';

  function starsFor(card) {
    if (typeof card._stars === 'number') return card._stars;
    return Number(card.dataset.starsFallback) || 0;
  }

  function applyWorkFilter(filter, animate = true) {
    currentWorkFilter = filter;
    workFilterButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.workFilter === filter));
    let visibleIndex = 0;
    $$('.project', workGrid).forEach((card) => {
      const cats = (card.dataset.cats || '').split(/\s+/);
      const isPopular = starsFor(card) > 0;
      const show = filter === 'all' || cats.includes(filter) || (filter === 'popular' && isPopular);
      const wasHidden = card.classList.contains('is-hidden');
      card.classList.toggle('is-hidden', !show);
      if (show && wasHidden && animate) replayCardIn(card, visibleIndex);
      if (show) visibleIndex++;
    });
    workGrid.classList.toggle('is-filtered', filter !== 'all');
    if (workEmpty) workEmpty.hidden = visibleIndex > 0;
  }

  workFilterButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyWorkFilter(btn.dataset.workFilter, true));
  });

  const LANG_COLORS = {
    Kotlin: '#ff4f2a',
    HTML: '#c8f25a',
    Python: '#72e6ff',
    JavaScript: '#b69cff',
    CSS: '#ff8fb8',
    TypeScript: '#3f7cff',
    Java: '#f7b84b'
  };
  const LANG_FALLBACK = ['#ff4f2a', '#c8f25a', '#72e6ff', '#b69cff', '#ff8fb8', '#f7b84b'];

  function renderLanguages(totals, repoCount) {
    const donut = $('#langDonut');
    const legend = $('#langLegend');
    const holeStrong = $('.lang-donut__hole strong', donut);
    const holeSpan = $('.lang-donut__hole span', donut);
    if (!donut || !legend) return;

    const entries = Object.entries(totals).filter(([, v]) => Number(v) > 0).sort((a, b) => b[1] - a[1]);
    if (!entries.length) return;

    // Keep the five largest languages, fold the rest into "Other".
    let top = entries.slice(0, 5);
    const restBytes = entries.slice(5).reduce((sum, [, v]) => sum + Number(v), 0);
    if (restBytes > 0) top.push(['Other', restBytes]);

    const total = top.reduce((sum, [, v]) => sum + Number(v), 0);
    const rows = top.map(([name, bytes], i) => ({
      name,
      pct: (Number(bytes) / total) * 100,
      color: LANG_COLORS[name] || LANG_FALLBACK[i % LANG_FALLBACK.length]
    }));

    const stops = [];
    let acc = 0;
    rows.forEach((row) => {
      const end = row === rows[rows.length - 1] ? 100 : Number((acc + row.pct).toFixed(2));
      stops.push(`${row.color} ${acc.toFixed(2)}% ${end}%`);
      acc = end;
    });
    donut.style.background = `conic-gradient(${stops.join(', ')})`;

    legend.textContent = '';
    rows.forEach((row) => {
      const li = document.createElement('li');
      li.dataset.lang = row.name;
      const dot = document.createElement('i');
      dot.style.setProperty('--c', row.color);
      const name = document.createElement('span');
      name.textContent = row.name;
      const pct = document.createElement('b');
      pct.textContent = `${row.pct.toFixed(1)}%`;
      li.append(dot, name, pct);
      legend.appendChild(li);
    });

    donut.setAttribute('aria-label', `Language distribution across public repositories: ${rows.map((r) => `${r.name} ${r.pct.toFixed(1)}%`).join(', ')}`);
    if (holeStrong) holeStrong.textContent = String(repoCount ?? 6);
    if (holeSpan) holeSpan.textContent = (repoCount ?? 6) === 1 ? 'repo' : 'repos';
  }

  async function fetchGitHubData() {
    const syncChip = $('#syncChip');
    const syncText = $('#syncText');
    const ghSync = $('#ghSync');
    const ghSignal = $('#ghSignal');
    const ghLive = $('.gh-live');
    const controller = new AbortController();
    const abortTimer = setTimeout(() => controller.abort(), 7000);
    const headers = { Accept: 'application/vnd.github+json' };

    try {
      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${GITHUB_USER}`, { headers, signal: controller.signal }),
        fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`, { headers, signal: controller.signal })
      ]);
      if (!userRes.ok || !reposRes.ok) throw new Error('GitHub API request failed');
      const user = await userRes.json();
      const repoPayload = await reposRes.json();
      const repos = Array.isArray(repoPayload) ? repoPayload : [];

      const count = user.public_repos ?? repos.length;
      updateCounter($('#ghRepos'), count, 2);
      updateCounter($('#ghFollowers'), user.followers ?? 0, 2);
      updateCounter($('#ghFollowing'), user.following ?? 0, 2);

      const byName = new Map(repos.map((r) => [String(r.name).toLowerCase(), r]));
      $$('.project[data-repo]').forEach((card) => {
        const repo = byName.get(card.dataset.repo.toLowerCase());
        if (!repo) return;
        card._stars = Number(repo.stargazers_count) || 0;
        const starsEl = $('[data-stars]', card);
        if (starsEl) starsEl.textContent = `★ ${card._stars}`;
        const updatedEl = $('[data-updated]', card);
        const stamp = repo.pushed_at || repo.updated_at;
        if (updatedEl && stamp) {
          const date = new Date(stamp);
          if (!isNaN(date.getTime())) {
            updatedEl.textContent = `Updated ${date.toLocaleString('en-US', { month: 'short' })} ${date.getFullYear()}`;
          }
        }
      });
      applyWorkFilter(currentWorkFilter, false);

      let languagesLoaded = false;
      try {
        const languageSets = await Promise.all(repos.map(async (repo) => {
          if (!repo.languages_url) return {};
          const res = await fetch(repo.languages_url, { headers, signal: controller.signal });
          return res.ok ? res.json() : {};
        }));
        const totals = {};
        languageSets.forEach((set) => {
          Object.entries(set || {}).forEach(([lang, bytes]) => { totals[lang] = (totals[lang] || 0) + Number(bytes || 0); });
        });
        if (Object.keys(totals).length) {
          renderLanguages(totals, count);
          languagesLoaded = true;
        }
      } catch (langErr) { languagesLoaded = false; }

      if (syncText) syncText.textContent = `Synced with GitHub · ${repos.length} repos`;
      if (syncChip) syncChip.classList.remove('is-offline');
      if (ghSync) ghSync.textContent = languagesLoaded ? 'Live · just synced' : 'Profile live · languages cached';
      if (ghSignal) ghSignal.textContent = `${count} public repos · ${user.followers ?? 0} followers · building in public`;
      if (ghLive) { ghLive.classList.remove('is-offline'); if (ghLive.lastChild) ghLive.lastChild.textContent = ' Live'; }
    } catch (err) {
      if (syncText) syncText.textContent = 'Curated snapshot · 6 repos';
      if (syncChip) syncChip.classList.add('is-offline');
      if (ghSync) ghSync.textContent = 'Cached snapshot';
      if (ghLive) { ghLive.classList.add('is-offline'); if (ghLive.lastChild) ghLive.lastChild.textContent = ' Snapshot'; }
      applyWorkFilter(currentWorkFilter, false);
    } finally {
      clearTimeout(abortTimer);
    }
  }

  /* ---------------------------------------------------------
     TILT CARDS · MAGNETIC BUTTONS
     --------------------------------------------------------- */
  function initTilt() {
    if (!finePointer || reduceMotion) return;
    $$('[data-tilt]').forEach((el) => {
      const max = parseFloat(el.dataset.tiltMax) || 6;
      let raf = 0;
      let rx = 0, ry = 0;
      let resetTimer = 0;

      function apply() {
        raf = 0;
        el.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }

      el.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(resetTimer);
        el.classList.remove('is-resetting');
        el.classList.add('is-tilting');
      });

      el.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = clamp((e.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
        const ny = clamp((e.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
        ry = nx * max * 2;
        rx = -ny * max * 2;
        el.style.setProperty('--mx', `${((nx + 0.5) * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${((ny + 0.5) * 100).toFixed(1)}%`);
        if (!raf) raf = requestAnimationFrame(apply);
      });

      function leave() {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        rx = 0; ry = 0;
        el.classList.remove('is-tilting');
        el.classList.add('is-resetting');
        el.style.transform = '';
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => el.classList.remove('is-resetting'), 560);
      }
      el.addEventListener('pointerleave', leave);
      el.addEventListener('pointercancel', leave);
    });
  }

  function initMagnetic() {
    if (!finePointer || reduceMotion) return;
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = el.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.28;
        el.style.transform = `translate(${clamp(dx, -9, 9).toFixed(2)}px, ${clamp(dy, -7, 7).toFixed(2)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
      el.addEventListener('blur', () => { el.style.transform = ''; });
    });
  }

  /* ---------------------------------------------------------
     TOAST ACTIONS — copy handle, direct contact form
     --------------------------------------------------------- */
  $$('[data-copy-handle]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ok = await copyText(`@${GITHUB_USER}`, `GitHub handle copied — @${GITHUB_USER}`);
      if (!ok) return;
      const original = btn.innerHTML;
      btn.textContent = 'Copied';
      clearTimeout(btn._handleTimer);
      btn._handleTimer = setTimeout(() => { btn.innerHTML = original; }, 1900);
    });
  });

  function initContactForm() {
    const form = $('#contactForm');
    if (!form) return;
    const inner = $('#contactFormInner');
    const sentPanel = $('#contactSent');
    const sentEmail = $('#contactSentEmail');
    const sentTitle = $('#contactSentTitle');
    const againBtn = $('#contactAgain');
    const nameEl = $('#cfName');
    const emailEl = $('#cfEmail');
    const messageEl = $('#cfMessage');
    const gotchaEl = $('#cfWebsite');
    const errorEl = $('#formError');
    const statusEl = $('#formStatus');
    const submitBtn = $('#contactSubmit');
    const submitLabel = $('#contactSubmitLabel');
    if (!inner || !sentPanel || !sentEmail || !sentTitle || !nameEl || !emailEl || !messageEl || !errorEl || !statusEl || !submitBtn || !submitLabel) return;

    const fields = [nameEl, emailEl, messageEl];
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const defaultLabel = submitLabel.textContent;
    let sending = false;

    const markInvalid = (el) => { el.classList.add('is-invalid'); el.setAttribute('aria-invalid', 'true'); };
    const markValid = (el) => { el.classList.remove('is-invalid'); el.removeAttribute('aria-invalid'); };

    function clearStatus() {
      statusEl.hidden = true;
      statusEl.textContent = '';
      statusEl.classList.remove('is-error');
    }

    function setStatus(message, tone) {
      clearStatus();
      statusEl.textContent = message;
      if (tone === 'error') statusEl.classList.add('is-error');
      statusEl.hidden = false;
    }

    function setSending(on) {
      sending = on;
      submitBtn.disabled = on;
      submitBtn.classList.toggle('is-loading', on);
      submitBtn.setAttribute('aria-busy', String(on));
      submitLabel.textContent = on ? 'Sending…' : defaultLabel;
    }

    function showSent(name, email) {
      sentEmail.textContent = email;
      sentTitle.textContent = `Thanks, ${name} — your message is in my inbox.`;
      inner.hidden = true;
      sentPanel.hidden = false;
      clearStatus();
      setTimeout(() => sentTitle.focus({ preventScroll: true }), reduceMotion ? 0 : 70);
    }

    function resetFormView() {
      sentPanel.hidden = true;
      inner.hidden = false;
      form.reset();
      clearStatus();
      errorEl.hidden = true;
      fields.forEach(markValid);
      setTimeout(() => nameEl.focus({ preventScroll: true }), reduceMotion ? 0 : 40);
    }

    if (againBtn) againBtn.addEventListener('click', resetFormView);

    fields.forEach((el) => {
      el.addEventListener('input', () => {
        markValid(el);
        if (!errorEl.hidden && !$$('.is-invalid', form).length) errorEl.hidden = true;
        if (!statusEl.hidden) clearStatus();
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;
      clearStatus();
      fields.forEach(markValid);

      const name = nameEl.value.trim();
      const email = emailEl.value.trim();
      const message = messageEl.value.trim();
      let firstBad = null;
      const missing = [];
      if (name.length < 2) { markInvalid(nameEl); firstBad = firstBad || nameEl; missing.push('your name'); }
      if (!EMAIL_RE.test(email) || email.length > 254) { markInvalid(emailEl); firstBad = firstBad || emailEl; missing.push('a valid email'); }
      if (message.length < 2) { markInvalid(messageEl); firstBad = firstBad || messageEl; missing.push('a message'); }

      if (firstBad) {
        const list = missing.length > 1
          ? `${missing.slice(0, -1).join(', ')} and ${missing[missing.length - 1]}`
          : missing[0];
        errorEl.textContent = `Please add ${list} so I can get back to you.`;
        errorEl.hidden = false;
        firstBad.focus({ preventScroll: false });
        return;
      }
      if (message.length > 4000) {
        markInvalid(messageEl);
        errorEl.textContent = 'Please keep your message under 4,000 characters.';
        errorEl.hidden = false;
        messageEl.focus({ preventScroll: false });
        return;
      }
      errorEl.hidden = true;

      // Honeypot tripped: let the bot believe it worked, exactly like the relay does.
      if (gotchaEl && gotchaEl.value.trim()) {
        form.reset();
        showSent(name, email);
        return;
      }

      setSending(true);
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 15000) : 0;
      let failure = '';

      try {
        const res = await fetch(CONTACT_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            name,
            email,
            message,
            _subject: `Portfolio inquiry from ${name}`,
            _gotcha: gotchaEl ? gotchaEl.value : ''
          }),
          signal: controller ? controller.signal : undefined
        });
        let data = null;
        try { data = await res.json(); } catch (err) { data = null; }
        const accepted = res.ok && data && (data.success === true || data.success === 'true');
        if (accepted) {
          setSending(false);
          form.reset();
          showSent(name, email);
          return;
        }
        failure = res.status === 429 ? 'rate' : 'server';
        console.warn('Contact form relay rejected the message', res.status, data);
      } catch (err) {
        failure = err && err.name === 'AbortError' ? 'timeout' : 'network';
        console.warn('Contact form relay unreachable', err);
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
        if (sending) setSending(false);
      }

      const messages = {
        rate: 'A few messages just arrived at once — please wait a minute and try again.',
        timeout: 'That took too long to send. Check your connection and try again.',
        network: 'Your message couldn\'t reach the server. Check your connection and try again.',
        server: 'Something went wrong on the way to my inbox. Please try again in a moment.'
      };
      setStatus(messages[failure] || messages.server, 'error');
      submitBtn.focus({ preventScroll: true });
      showToast('Message not sent — please try again.', 3200);
    });
  }

  /* ---------------------------------------------------------
     MOBILE MENU
     --------------------------------------------------------- */
  const mobileMenu = $('#mobileMenu');
  const menuToggle = $('#menuToggle');
  let menuOpen = false;

  function syncBodyLock() {
    const locked = menuOpen ||
      ($('#palette') && $('#palette').classList.contains('is-open')) ||
      ($('#resumeModal') && $('#resumeModal').classList.contains('is-open'));
    document.body.classList.toggle('is-locked', !!locked);
  }

  function setMenu(open) {
    if (!mobileMenu || !menuToggle) return;
    menuOpen = !!open;
    mobileMenu.classList.toggle('is-open', menuOpen);
    mobileMenu.setAttribute('aria-hidden', String(!menuOpen));
    menuToggle.setAttribute('aria-expanded', String(menuOpen));
    menuToggle.setAttribute('aria-label', menuOpen ? 'Close menu' : 'Open menu');
    const use = $('use', menuToggle);
    if (use) use.setAttribute('href', menuOpen ? '#i-close' : '#i-menu');
    syncBodyLock();
  }
  if (menuToggle) menuToggle.addEventListener('click', () => setMenu(!menuOpen));
  $$('[data-close-menu]').forEach((link) => link.addEventListener('click', () => setMenu(false)));

  /* ---------------------------------------------------------
     NAVIGATION HELPERS + COMMAND PALETTE + RÉSUMÉ MODAL
     --------------------------------------------------------- */
  function scrollToSelector(selector) {
    const behavior = reduceMotion ? 'auto' : 'smooth';
    if (selector === '#opening') {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    if (selector === '#home') {
      const top = pageShell ? pageShell.offsetTop : 0;
      window.scrollTo({ top, behavior });
      return;
    }
    const target = document.querySelector(selector);
    if (target) target.scrollIntoView({ behavior, block: 'start' });
  }

  // Sticky #opening can't be reached with native anchors (its sticky box sits at the top of
  // whatever viewport you're in), so all in-page anchors are routed through scrollToSelector.
  function setAddressHash(id) {
    try {
      const url = id ? `#${id}` : `${location.pathname}${location.search}`;
      history.pushState(null, '', url);
    } catch (err) { /* file:// origins may block History API writes — safe to ignore */ }
  }

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!href || href.length < 2) return;
    const id = href.slice(1);
    if (id !== 'opening' && !document.getElementById(id)) return;
    e.preventDefault();
    scrollToSelector(href);
    setAddressHash(id === 'opening' ? '' : id);
  });

  const palette = $('#palette');
  const paletteInput = $('#paletteInput');
  const paletteList = $('#paletteList');
  const resumeModal = $('#resumeModal');
  let lastFocusBeforePalette = null;
  let lastFocusBeforeResume = null;

  const commands = [
    { label: 'Go to Home', hint: 'Section · 01', icon: '#i-sparkle', keywords: 'hero top start', run: () => scrollToSelector('#home') },
    { label: 'Go to About', hint: 'Section · 02', icon: '#i-sparkle', keywords: 'human story bio', run: () => scrollToSelector('#about') },
    { label: 'See Skills & toolkit', hint: 'Section · 03', icon: '#i-bolt', keywords: 'python django mysql html css javascript git github vibe coding stack', run: () => scrollToSelector('#skills') },
    { label: 'Browse Selected Work', hint: 'Section · 04', icon: '#i-code', keywords: 'projects repos portfolio', run: () => scrollToSelector('#work') },
    { label: 'GitHub Activity', hint: 'Section · 05', icon: '#i-github', keywords: 'open source stats languages', run: () => scrollToSelector('#github') },
    { label: 'Journey & Timeline', hint: 'Section · 06', icon: '#i-clock', keywords: 'experience education path', run: () => scrollToSelector('#journey') },
    { label: 'Get in Touch', hint: 'Section · 07', icon: '#i-mail', keywords: 'contact hire message', run: () => scrollToSelector('#contact') },
    { label: 'Write Rohith a message', hint: 'Direct form', icon: '#i-mail', keywords: 'gmail mail email contact send write hire message', run: () => goToContactForm() },
    { label: 'Open LinkedIn', hint: 'in/rohith-kumar-pabbathi', icon: '#i-linkedin', keywords: 'connect social network', run: () => window.open(LINKEDIN, '_blank', 'noopener,noreferrer') },
    { label: 'Open GitHub', hint: '@rohithkumarpabbathi', icon: '#i-github', keywords: 'repos code open source', run: () => window.open(GITHUB_LINK, '_blank', 'noopener,noreferrer') },
    { label: 'View quick résumé', hint: 'Modal', icon: '#i-print', keywords: 'cv resume pdf print', run: () => openResume() },
    { label: 'Back to the opening', hint: 'Top', icon: '#i-arrow-down', keywords: 'start intro top', run: () => scrollToSelector('#opening') }
  ];

  const paletteState = { filtered: [], selected: 0 };

  function isPaletteOpen() { return !!palette && palette.classList.contains('is-open'); }
  function isResumeOpen() { return !!resumeModal && resumeModal.classList.contains('is-open'); }

  function syncPaletteSelection(scrollIntoView) {
    $$('.palette__item', paletteList).forEach((item, i) => {
      const on = i === paletteState.selected;
      item.classList.toggle('is-selected', on);
      item.setAttribute('aria-selected', String(on));
      if (on) {
        paletteInput.setAttribute('aria-activedescendant', item.id);
        if (scrollIntoView) item.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function renderPalette(query) {
    const q = String(query || '').trim().toLowerCase();
    paletteState.filtered = commands.filter((cmd) => {
      const haystack = `${cmd.label} ${cmd.hint} ${cmd.keywords || ''}`.toLowerCase();
      return !q || haystack.includes(q);
    });
    paletteState.selected = clamp(paletteState.selected, 0, Math.max(0, paletteState.filtered.length - 1));
    paletteList.textContent = '';

    if (!paletteState.filtered.length) {
      const li = document.createElement('li');
      li.className = 'palette__empty';
      li.textContent = 'No matches. Try “skills”, “email”, “GitHub” or “résumé”.';
      paletteList.appendChild(li);
      paletteInput.removeAttribute('aria-activedescendant');
      return;
    }

    paletteState.filtered.forEach((cmd, i) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'presentation');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette__item' + (i === paletteState.selected ? ' is-selected' : '');
      btn.id = `palette-opt-${i}`;
      btn.dataset.index = String(i);
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(i === paletteState.selected));

      const icon = document.createElement('span');
      icon.className = 'palette__icon';
      icon.innerHTML = `<svg class="icon" aria-hidden="true"><use href="${cmd.icon}"></use></svg>`;
      const lbl = document.createElement('span');
      lbl.className = 'palette__label';
      lbl.textContent = cmd.label;
      const hint = document.createElement('span');
      hint.className = 'palette__hint';
      hint.textContent = cmd.hint;
      btn.append(icon, lbl, hint);
      li.appendChild(btn);
      paletteList.appendChild(li);
    });
    syncPaletteSelection(true);
  }

  function openPalette() {
    if (!palette || isPaletteOpen()) return;
    setMenu(false);
    lastFocusBeforePalette = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    palette.classList.add('is-open');
    palette.setAttribute('aria-hidden', 'false');
    syncBodyLock();
    paletteState.selected = 0;
    paletteInput.value = '';
    renderPalette('');
    setTimeout(() => paletteInput.focus({ preventScroll: true }), reduceMotion ? 0 : 90);
  }

  function closePalette(restoreFocus = true) {
    if (!palette || !isPaletteOpen()) return;
    palette.classList.remove('is-open');
    palette.setAttribute('aria-hidden', 'true');
    syncBodyLock();
    if (restoreFocus && lastFocusBeforePalette && document.contains(lastFocusBeforePalette)) {
      lastFocusBeforePalette.focus({ preventScroll: true });
    }
  }

  function runCommand(index) {
    const cmd = paletteState.filtered[index];
    if (!cmd) return;
    closePalette(true);
    setTimeout(() => cmd.run(), reduceMotion ? 0 : 70);
  }

  function openResume() {
    if (!resumeModal || isResumeOpen()) return;
    setMenu(false);
    lastFocusBeforeResume = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    resumeModal.classList.add('is-open');
    resumeModal.setAttribute('aria-hidden', 'false');
    syncBodyLock();
    setTimeout(() => {
      const closeBtn = $('[data-close-resume]', resumeModal);
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }, reduceMotion ? 0 : 90);
  }

  function closeResume(restoreFocus = true) {
    if (!resumeModal || !isResumeOpen()) return;
    resumeModal.classList.remove('is-open');
    resumeModal.setAttribute('aria-hidden', 'true');
    syncBodyLock();
    if (restoreFocus && lastFocusBeforeResume && document.contains(lastFocusBeforeResume)) {
      lastFocusBeforeResume.focus({ preventScroll: true });
    }
  }

  function goToContactForm(options = {}) {
    setMenu(false);
    closePalette(false);
    closeResume(false);

    const form = $('#contactForm');
    const inner = $('#contactFormInner');
    const messageEl = $('#cfMessage');
    if (inner && inner.hidden) {
      const again = $('#contactAgain');
      if (again) again.click();
    }
    if (options.prefill && messageEl && !messageEl.value.trim()) {
      messageEl.value = options.prefill;
      messageEl.classList.remove('is-invalid');
      messageEl.removeAttribute('aria-invalid');
    }

    const targetSelector = form ? '#contactForm' : '#contact';
    if (!document.querySelector(targetSelector)) return;
    scrollToSelector(targetSelector);
    setAddressHash('contact');

    setTimeout(() => {
      if (!form || !inner || inner.hidden) return;
      const nameEl = $('#cfName');
      const emailEl = $('#cfEmail');
      const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      let target = nameEl;
      if (nameEl && nameEl.value.trim().length >= 2) {
        target = emailEl && !emailRe.test(emailEl.value.trim()) ? emailEl : (messageEl || emailEl || nameEl);
      }
      if (target) target.focus({ preventScroll: true });
    }, reduceMotion ? 60 : 650);
  }

  $$('[data-focus-contact]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      goToContactForm({ prefill: el.dataset.prefillMessage || '' });
    });
  });

  function trapFocus(e, container) {
    if (e.key !== 'Tab' || !container) return;
    const focusables = $$('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
      .filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
      e.preventDefault(); first.focus();
    }
  }

  if (palette) {
    $$('[data-open-palette]').forEach((btn) => btn.addEventListener('click', openPalette));
    paletteInput.addEventListener('input', () => { paletteState.selected = 0; renderPalette(paletteInput.value); });
    paletteList.addEventListener('click', (e) => {
      const item = e.target instanceof Element ? e.target.closest('.palette__item') : null;
      if (item) runCommand(Number(item.dataset.index));
    });
    paletteList.addEventListener('pointermove', (e) => {
      const item = e.target instanceof Element ? e.target.closest('.palette__item') : null;
      if (!item) return;
      const idx = Number(item.dataset.index);
      if (idx !== paletteState.selected) { paletteState.selected = idx; syncPaletteSelection(false); }
    });
    palette.addEventListener('click', (e) => { if (e.target === palette) closePalette(true); });
  }

  if (resumeModal) {
    $$('[data-open-resume]').forEach((btn) => btn.addEventListener('click', openResume));
    $$('[data-close-resume]').forEach((btn) => btn.addEventListener('click', () => closeResume(true)));
    resumeModal.addEventListener('click', (e) => { if (e.target === resumeModal) closeResume(true); });
    const printBtn = $('#printResume');
    if (printBtn) printBtn.addEventListener('click', () => window.print());
  }

  document.addEventListener('keydown', (e) => {
    const key = e.key;
    if ((e.metaKey || e.ctrlKey) && key.toLowerCase() === 'k') {
      e.preventDefault();
      if (isPaletteOpen()) closePalette(true); else openPalette();
      return;
    }
    if (key === 'Escape') {
      if (isPaletteOpen()) { e.preventDefault(); closePalette(true); }
      else if (isResumeOpen()) { e.preventDefault(); closeResume(true); }
      else if (menuOpen) { e.preventDefault(); setMenu(false); menuToggle.focus(); }
      return;
    }
    if (isPaletteOpen()) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        e.preventDefault();
        const len = paletteState.filtered.length;
        if (!len) return;
        paletteState.selected = (paletteState.selected + (key === 'ArrowDown' ? 1 : -1) + len) % len;
        syncPaletteSelection(true);
      } else if (key === 'Enter' && document.activeElement === paletteInput) {
        e.preventDefault();
        runCommand(paletteState.selected);
      } else if (key === 'Tab') {
        trapFocus(e, $('.palette', palette));
      }
    } else if (isResumeOpen()) {
      trapFocus(e, $('.resume', resumeModal));
    }
  });

  /* ---------------------------------------------------------
     LIVE IST CLOCK
     --------------------------------------------------------- */
  function updateISTClock() {
    const el = $('#istClock');
    if (!el) return;
    const now = new Date();
    const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
    const ist = new Date(utcMs + 5.5 * 3600000);
    const pad = (n) => String(n).padStart(2, '0');
    const hours24 = ist.getHours();
    const suffix = hours24 >= 12 ? 'PM' : 'AM';
    const hours12 = hours24 % 12 || 12;
    el.textContent = `IST ${pad(hours12)}:${pad(ist.getMinutes())}:${pad(ist.getSeconds())} ${suffix}`;
  }

  /* ---------------------------------------------------------
     PRELOADER / BOOT
     --------------------------------------------------------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) window.scrollTo(0, 0);

  let booted = false;
  function finishBoot() {
    const preloader = $('#preloader');
    if (preloader) {
      preloader.classList.add('is-done');
      setTimeout(() => { preloader.style.display = 'none'; }, reduceMotion ? 40 : 1100);
    }
    document.body.classList.remove('is-loading');
    document.body.classList.add('is-ready');
    cosmos.start();
    onScrollFrame();
    fetchGitHubData();
    if (location.hash) {
      const targetHash = location.hash;
      setTimeout(() => {
        try { scrollToSelector(targetHash); } catch (err) { /* ignore invalid hash */ }
      }, reduceMotion ? 60 : 950);
    }
  }

  function boot() {
    if (booted) return;
    booted = true;
    const preloader = $('#preloader');
    const pctEl = $('#loaderPct');
    const barEl = $('#loaderBar');
    if (reduceMotion || !pctEl || !barEl) { finishBoot(); return; }

    const duration = 1080;
    const start = performance.now();
    function tickLoader(now) {
      const p = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const pct = Math.round(eased * 100);
      barEl.style.width = `${pct}%`;
      pctEl.textContent = String(pct).padStart(2, '0');
      if (p < 1) requestAnimationFrame(tickLoader);
      else setTimeout(finishBoot, 220);
    }
    requestAnimationFrame(tickLoader);
  }

  /* ---------------------------------------------------------
     INIT
     --------------------------------------------------------- */
  initTilt();
  initMagnetic();
  initContactForm();
  initHeroObservers();
  updateISTClock();
  setInterval(updateISTClock, 1000);
  applyWorkFilter('all', false);
  onScrollFrame();

  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot, { once: true });
})();
