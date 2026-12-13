// fx.js — presentation juice only: floating damage numbers, screen shake,
// hit flashes and the drifting ember particle backdrop. Reads combat events,
// never touches game state. Honours prefers-reduced-motion.

const reduced = typeof window !== 'undefined' &&
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function floatText(x, y, text, cls = '') {
  const el = document.createElement('div');
  el.className = 'float-text ' + cls;
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  document.getElementById('fx-layer').appendChild(el);
  setTimeout(() => el.remove(), reduced ? 500 : 1150);
}

export function floatOver(el, text, cls = '') {
  if (!el) return;
  const r = el.getBoundingClientRect();
  floatText(r.left + r.width / 2 + (Math.random() * 36 - 18), r.top + r.height * 0.25, text, cls);
}

export function shake(el, big = false) {
  if (!el || reduced) return;
  el.classList.remove('shake', 'shake-big');
  void el.offsetWidth; // restart the animation
  el.classList.add(big ? 'shake-big' : 'shake');
  setTimeout(() => el.classList.remove('shake', 'shake-big'), 450);
}

export function flash(el) {
  if (!el || reduced) return;
  el.classList.remove('hit-flash');
  void el.offsetWidth;
  el.classList.add('hit-flash');
  setTimeout(() => el.classList.remove('hit-flash'), 350);
}

// Ember particles rising behind everything (canvas, procedural, no assets).
export function startEmbers() {
  const canvas = document.getElementById('embers');
  if (!canvas || reduced) return;
  const ctx = canvas.getContext('2d');
  let w, h, parts = [];
  const resize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);
  const spawn = () => ({
    x: Math.random() * w, y: h + 10,
    r: 0.8 + Math.random() * 2.4,
    vy: 0.25 + Math.random() * 0.8,
    vx: (Math.random() - 0.5) * 0.35,
    life: 0, maxLife: 240 + Math.random() * 320,
    hue: 18 + Math.random() * 26,
  });
  for (let i = 0; i < 70; i++) { const p = spawn(); p.y = Math.random() * h; parts.push(p); }
  (function tick() {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.x += p.vx + Math.sin((p.life + i * 40) / 28) * 0.25;
      p.y -= p.vy;
      p.life++;
      const fade = Math.min(1, p.life / 40) * Math.max(0, 1 - p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 95%, 62%, ${0.55 * fade})`;
      ctx.fill();
      if (p.life > p.maxLife || p.y < -12) parts[i] = spawn();
    }
    requestAnimationFrame(tick);
  })();
}
