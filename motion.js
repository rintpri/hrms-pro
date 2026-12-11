/* ============================================================
   motion.js — halus, ringan, dan otomatis mati di layar sentuh
   - Parallax berlapang (background lambat, foreground cepat)
   - 3D tilt kartu + glare yang bergerak berlawanan arah kursor
   - Smooth damping (lerp) melalui satu requestAnimationFrame loop
   ============================================================ */
(() => {
  'use strict';

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;

  // Nonaktifkan seluruh efek pada mobile / sentuh / preferensi reduced motion.
  if (!finePointer || reducedMotion || isTouch) {
    document.documentElement.classList.add('motion-off');
    return;
  }

  const pointer = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };

  const layers = Array.from(document.querySelectorAll('[data-parallax]')).map(el => ({
    el,
    depth: parseFloat(el.dataset.parallax) || 0.02,
    x: 0, y: 0
  }));

  const cards = Array.from(document.querySelectorAll('[data-tilt]')).map(el => ({
    el,
    glare: el.querySelector('.glare'),
    max: parseFloat(el.dataset.tilt) || 9,
    tx: 0, ty: 0, rx: 0, ry: 0,
    gx: 50, gy: 50, tgx: 50, tgy: 50,
    glow: 0, tglow: 0
  }));

  let running = false;
  let frame = null;

  function start() {
    if (!running) {
      running = true;
      frame = requestAnimationFrame(tick);
    }
  }

  function tick() {
    // Lerp kursor global → gerakan mengikuti, tidak patah-patah.
    smooth.x += (pointer.x - smooth.x) * 0.075;
    smooth.y += (pointer.y - smooth.y) * 0.075;

    let active = Math.abs(pointer.x - smooth.x) > 0.0006 ||
                 Math.abs(pointer.y - smooth.y) > 0.0006;

    // Latar belakang bergerak pelan; lapisan dengan depth lebih besar lebih cepat.
    layers.forEach(layer => {
      const targetX = smooth.x * layer.depth * window.innerWidth;
      const targetY = smooth.y * layer.depth * window.innerHeight;
      const dx = targetX - layer.x;
      const dy = targetY - layer.y;
      layer.x += dx * 0.08;
      layer.y += dy * 0.08;
      if (Math.abs(dx) > 0.08 || Math.abs(dy) > 0.08) active = true;
      layer.el.style.transform = `translate3d(${layer.x.toFixed(2)}px, ${layer.y.toFixed(2)}px, 0)`;
    });

    // Kartu: rotasi 3D + glare berlawanan arah kursor.
    cards.forEach(card => {
      const drx = card.tx - card.rx;
      const dry = card.ty - card.ry;
      const dgx = card.tgx - card.gx;
      const dgy = card.tgy - card.gy;
      const dglow = card.tglow - card.glow;

      card.rx += drx * 0.11;
      card.ry += dry * 0.11;
      card.gx += dgx * 0.12;
      card.gy += dgy * 0.12;
      card.glow += dglow * 0.12;

      card.el.style.transform = `rotateX(${card.rx.toFixed(2)}deg) rotateY(${card.ry.toFixed(2)}deg)`;

      if (card.glare) {
        card.glare.style.setProperty('--gx', `${card.gx.toFixed(1)}%`);
        card.glare.style.setProperty('--gy', `${card.gy.toFixed(1)}%`);
        card.glare.style.setProperty('--glare-opacity', card.glow.toFixed(3));
      }

      if (Math.abs(drx) > 0.02 || Math.abs(dry) > 0.02 ||
          Math.abs(dgx) > 0.2 || Math.abs(dgy) > 0.2 ||
          Math.abs(dglow) > 0.005) active = true;
    });

    if (active) frame = requestAnimationFrame(tick);
    else running = false;
  }

  window.addEventListener('pointermove', event => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    start();
  }, { passive: true });

  cards.forEach(card => {
    card.el.addEventListener('pointermove', event => {
      const rect = card.el.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));

      card.tx = (0.5 - py) * 2 * card.max;   // miring mengikuti kursor
      card.ty = (px - 0.5) * 2 * card.max;
      card.tgx = (1 - px) * 100;              // glare berlawanan arah kursor
      card.tgy = (1 - py) * 100;
      card.tglow = 0.85;
      start();
    }, { passive: true });

    card.el.addEventListener('pointerleave', () => {
      card.tx = 0;
      card.ty = 0;
      card.tgx = 50;
      card.tgy = 50;
      card.tglow = 0;
      start();
    });
  });

  // Pastikan tidak ada transform yang tertinggal saat tab disembunyikan.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frame) {
      cancelAnimationFrame(frame);
      frame = null;
      running = false;
    }
  });
})();
