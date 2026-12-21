// A star circles the portrait, sheds a trail, then bursts into a small firework.
(() => {
  'use strict';
  window.playOpening = ({ art, btn, container, reduced, prompt, back, finish, rotate = '' }) => {
    const scene = document.createElement('section');
    scene.id = 'opening';
    scene.setAttribute('aria-label', '六六的欢迎动画');
    const greeting = back ? '欢迎回来，六六！' : '欢迎你，六六！';
    scene.innerHTML =
      art('night', 'opening-sky') +
      `
      <div class="opening-aurora"></div>
      <div class="opening-rays"></div>
      <div class="opening-cameo">
        <div class="opening-stars"></div>
        <div class="opening-face">${art('liuliu', 'adventurer', '六六的冒险家立绘')}</div>
        ${art('fly', 'little-friend', '小芽')}
        ${art('star', 'gold-star large')}
        ${art('star', 'gold-star little')}
      </div>
      <canvas aria-hidden="true"></canvas>
      <aside class="opening-notice">本版仅供学习，请勿商用<br>声音和形象须经各自权利人授权</aside>
      <div class="greeting">
       <h1 aria-label="${greeting}">${Array.from(greeting, (char, i) => `<span aria-hidden="true" class="${char === '六' ? 'golden-name' : ''}" style="--i:${i}">${char}</span>`).join('')}</h1>
       <p>${prompt}</p>
      </div>
      ${rotate}
      ${btn('skipIntro', '跳过 <span aria-hidden="true">››</span>', 'skip-intro', '跳过开场动画')}`;
    container.append(scene);
    const canvas = scene.querySelector('canvas'),
      ctx = canvas.getContext('2d');
    let frame,
      alive = true,
      width,
      height,
      r,
      cx,
      cy;
    function resize() {
      const box = scene.querySelector('.opening-cameo').getBoundingClientRect();
      width = scene.clientWidth;
      height = scene.clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 2, 3000 / Math.max(1, width, height));
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      cx = width / 2;
      cy = box.top + box.height / 2;
      r = box.width / 2;
    }
    const colors = ['#fffdea', '#ffdf61', '#68f6ff', '#fff4b6', '#ffbe58'];
    const start = performance.now(),
      particles = [];
    let last = 0,
      detonated = false;
    const glints = Array.from({ length: 68 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() * 0.024 + 0.004,
      phase: Math.random() * 6.28,
    }));
    function star(x, y, size, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        let d = i % 2 ? size * 0.53 : size,
          a = i * 0.2 * Math.PI - Math.PI / 2;
        ctx.lineTo(d * Math.cos(a), d * Math.sin(a));
      }
      ctx.closePath();
      ctx.fillStyle = '#ffe553';
      ctx.shadowColor = '#fff19e';
      ctx.shadowBlur = 20;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#fff9cc';
      ctx.lineWidth = size * 0.16;
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
    function point(x, y, d) {
      ctx.beginPath();
      ctx.moveTo(x - d, y);
      ctx.lineTo(x - 0.19 * d, y - 0.19 * d);
      ctx.lineTo(x, y - 1.25 * d);
      ctx.lineTo(x + 0.19 * d, y - 0.19 * d);
      ctx.lineTo(x + d, y);
      ctx.lineTo(x + 0.19 * d, y + 0.19 * d);
      ctx.lineTo(x, y + 1.25 * d);
      ctx.lineTo(x - 0.19 * d, y + 0.19 * d);
      ctx.fill();
    }
    function path(t) {
      const s = Math.max(0, Math.min(1, (t - 0.08) / 1.78));
      const a = 3.5 + (1 - Math.pow(1 - s, 1.4)) * 8.54;
      const rad = 1.14 + 2.7 * (1 - s) ** 6;
      return [cx + r * rad * Math.cos(a), cy + r * 0.91 * rad * Math.sin(a)];
    }
    function burst(x, y, count, speed) {
      for (let k = 0; k < count; k++) {
        const a = Math.random() * Math.PI * 2,
          v = speed * (0.3 + Math.random());
        particles.push({
          x,
          y,
          vx: v * Math.cos(a),
          vy: v * Math.sin(a),
          age: 0,
          life: 0.45 + Math.random() * 0.92,
          size: r * (0.012 + 0.05 * Math.random()),
          color: colors[k % colors.length],
        });
      }
    }
    function draw(now) {
      if (!alive) return;
      const t = Math.max(0, (now - start) / 1000),
        dt = Math.min(0.07, Math.max(0, t - last));
      last = t;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#fff4c8';
      for (const g of glints) {
        const lum = 0.54 + Math.sin(g.phase + 3 * t) * 0.44;
        ctx.globalAlpha = lum;
        point(g.x * width, (g.y * height - 0.055 * r * t + height) % height, r * g.size * (lum + 0.35));
      }
      if (t < 1.9) {
        const [x, y] = path(t);
        for (let a = 1; a <= 38; a++) {
          const [u, v] = path(t - 0.011 * a);
          ctx.globalAlpha = 0.76 * (1 - a / 39);
          ctx.fillStyle = '#ffdc68';
          ctx.beginPath();
          ctx.arc(u, v, r * 0.045 * (1 - a / 41), 0, Math.PI * 2);
          ctx.fill();
        }
        if (Math.random() < 0.68) burst(x, y, 2, 0.18 * r);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        star(x, y, 0.127 * r, t * 4);
      } else if (!detonated) {
        detonated = true;
        burst(...path(1.87), 58, 1.5 * r);
        burst(cx - 0.92 * r, cy + 0.23 * r, 27, r);
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += r * 1.15 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 1 - p.age / p.life;
        point(p.x, p.y, p.size * (1 - (p.age / p.life) * 0.6));
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      frame = requestAnimationFrame(draw);
    }
    function end() {
      if (!alive) return;
      alive = false;
      clearTimeout(timer);
      clearTimeout(cleanup);
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      scene.remove();
      finish();
    }
    let cleanup;
    const timer = setTimeout(
      () => {
        scene.classList.add('leaving');
        cleanup = setTimeout(end, reduced ? 0 : 440);
      },
      reduced ? 2200 : 4600,
    );
    scene.addEventListener('click', (e) => {
      if (!e.target.closest('button')) end();
    });
    if (!reduced && ctx) {
      resize();
      window.addEventListener('resize', resize);
      frame = requestAnimationFrame(draw);
    }
    return end;
  };
})();
