// 5.5 场景动作。时间取自当前关卡，暂停、慢动作和命中停顿都不另开时钟。
(() => {
  'use strict';
  const { min, max, abs, sin } = Math;
  const clamp = (v, a, b) => max(a, min(b, v));

  // 伙伴跟随六六的走向。回头开一枪不换边，真的转身才从头顶飞过去。
  // 各自持有一条轨迹，换关时随场景释放，不登记在全局补间队列里。
  function follower(reduced) {
    const orbit = { side: 0 };
    let end = 0, since, flight, last, altitude;
    return (t, p, camera, width, top, bottom, gap, height, fixedLeft) => {
      const left = p.x - camera, right = width - left;
      const behind = fixedLeft ? -1 : -p.dir;
      const room = side => side < 0 ? left : right;
      const wanted = room(behind) < 125 ? -behind : behind;
      const dt = last == null ? 0 : max(0, t - last);
      last = t;
      const y0 = p.y - height;
      if (!end || reduced) {
        orbit.side = end = wanted;
        altitude = y0;
      } else {
        // 贴边时优先让出视线。临界距离留一点余量，避免在两侧来回摆动。
        if (wanted === end || (room(wanted) < 150 && room(end) > 120)) since = undefined;
        else {
          since ??= t;
          if (room(end) < 120 || fixedLeft || t - since >= .12) {
            end = wanted;
            since = undefined;
            flight = new TWEEN.Tween(orbit).to({ side:end }, 420)
              .easing(TWEEN.Easing.Sinusoidal.InOut).start(1000 * t);
          }
        }
        if (flight && !flight.update(1000 * t)) flight = null;
        altitude += (y0 - altitude) * (1 - Math.exp(-dt * 13));
        altitude = clamp(altitude, y0 - 32, y0 + 20);
      }
      const side = orbit.side;
      const arc = 1 - side * side;
      const x = clamp(p.x + side * gap, camera + 46, camera + width - 46);
      const y = altitude + (reduced ? 0 : sin(t * 3 + height) * 6);
      return {
        x, y:clamp(y - arc * (height < 100 ? 171 : 124), top + 60, bottom - 46),
        side:side < 0 ? -1 : 1, tilt:reduced ? 0 : -.09 * end * arc + .03 * sin(t * 3),
      };
    };
  }

  // 脚下的草叶以地块为锚点，经过时顺着脚步弯下，再弹回来。
  function grass(c, tile, hero, island, t) {
    if (tile.kind === 'cloud' || island > 6 || island === 3 || island === 4) return;
    const autumn = island === 5;
    const flow = max(-1, min(1, hero.dx / 300));
    for (let i = 0, x = tile.x + 47; x < tile.end - 22; i++, x += 93) {
      const d = abs(x - hero.x);
      const brush = d < 68 && abs(hero.y - tile.y) < 8 ? (1 - d / 68) * flow * 10 : 0;
      const breeze = 2.2 * sin(t * 2.6 + x * .13);
      for (let j = -1; j < 2; ++j) {
        const y = tile.y + 5, h = 9 + (i * 4 + j + 1) % 7 - abs(brush) * .45;
        const tip = x + j * 8 + breeze + brush;
        c.fillStyle = autumn ? (j ? '#db813d' : '#f9c448') : (j ? '#66ac32' : '#b4d742');
        c.beginPath();
        c.moveTo(x - 3 + j * 3, y);
        c.quadraticCurveTo(x + j * 4, y - h * .58, tip, y - h);
        c.quadraticCurveTo(x + j * 5 + 3, y - h * .56, x + 2 + j * 3, y);
        c.fill();
      }
    }
  }

  // 宝箱接近时弹起盖子。只在到达宝箱前播放，不阻塞出题或抢先领取。
  function chest(c, img, x, y, distance, reduced) {
    const u = reduced ? 0 : clamp((192 - distance) / 133, 0, 1);
    const open = TWEEN.Easing.Back.Out(u);
    const left = x - 70.5, top = y - 63;
    if (!open) {
      c.drawImage(img, left, top, 141, 126);
      return;
    }
    // 按原画 255 × 229 的金边分层，盖子绕右侧铰链转，宝石和垂下的珍珠不动。
    c.save();
    c.translate(left, top);
    c.scale(141 / 255, 126 / 229);
    function seam() {
      c.beginPath();
      c.moveTo(0, 44);
      c.lineTo(43, 44);
      c.lineTo(60, 85);
      c.lineTo(71, 83);
      c.lineTo(61, 49);
      c.lineTo(207, 65);
      c.lineTo(229, 115);
      c.lineTo(255, 115);
    }
    c.beginPath();
    c.moveTo(49 + 12 * open, 44 - open * 24);
    c.lineTo(207, 58 - open * 7);
    c.lineTo(229, 115);
    c.lineTo(62, 87);
    c.closePath();
    c.fillStyle = '#773005';
    c.fill();
    c.beginPath();
    c.moveTo(63, 86);
    c.lineTo(49 + 12 * open, 44 - open * 24);
    c.strokeStyle = '#833800';
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = '#ffb421';
    c.lineWidth = 2;
    c.stroke();
    c.save();
    c.translate(229, 115);
    c.rotate(.14 * open);
    c.translate(-229, -115);
    seam();
    c.lineTo(255, 0);
    c.lineTo(0, 0);
    c.clip();
    c.drawImage(img, 0, 0, 255, 229);
    c.restore();
    c.save();
    seam();
    c.lineTo(255, 229);
    c.lineTo(0, 229);
    c.clip();
    c.drawImage(img, 0, 0, 255, 229);
    c.restore();
    c.globalAlpha *= min(1, open);
    const light = c.createRadialGradient(127, 57, 0, 127, 57, 82);
    light.addColorStop(0, '#fffde4');
    light.addColorStop(.45, '#ffdf4499');
    light.addColorStop(1, '#ffbd2100');
    c.fillStyle = light;
    c.fillRect(45, -25, 164, 164);
    c.restore();
  }
  // 交换因数时沿顺时针方向把旧行排成新列。先批量读取位置，再启动动画。
  // 不复制星星，也不等动画结束才改题目，连按交换仍从当前画面接着排。
  function transpose(grid) {
    if (!grid?.animate) return;
    const before = Array.from(grid.children, row =>
      Array.from(row.children, star => star.getBoundingClientRect()));
    return next => {
      if (!next) return;
      next.classList.add('regroup');
      const moves = [];
      Array.from(next.children).forEach((row, r) => {
        Array.from(row.children).forEach((star, col) => {
          const a = before[before.length - 1 - col][r], b = star.getBoundingClientRect();
          const x = a.left + a.width / 2 - b.left - b.width / 2;
          const y = a.top + a.height / 2 - b.top - b.height / 2;
          moves.push({star, x, y});
        });
      });
      for (const {star, x, y} of moves) {
        star.animate([
          {transform:'translate(' + x + 'px,' + y + 'px)'},
          {transform:'translate(' + x / 2 + 'px,' + y / 2 + 'px) scale(.76)'},
          {transform:'none'},
        ], {duration:490, easing:'cubic-bezier(.32,.05,.28,1)'});
      }
    };
  }

  // 这些短动画附着在本次弹窗内。关闭、切题或直接继续时，画面随弹窗一起移除。
  function solve(from, answer) {
    if (!answer?.animate || !from.width) return;
    const to = answer.getBoundingClientRect();
    const dx = from.left + from.width / 2 - to.left - to.width / 2;
    const dy = from.top + from.height / 2 - to.top - to.height / 2;
    // 单独使用数字副本，避免变换后的选项把小屏弹窗撑出滚动条。
    const host = answer.closest('.shade');
    const box = host.getBoundingClientRect();
    const token = document.createElement('span');
    token.className = 'number-flight';
    token.setAttribute('aria-hidden', 'true');
    token.textContent = answer.textContent;
    token.style.cssText = 'left:' + (to.left - box.left) + 'px;top:' + (to.top - box.top) +
      'px;width:' + to.width + 'px;height:' + to.height + 'px;font-size:' + getComputedStyle(answer).fontSize;
    host.append(token);
    const animation = token.animate([
      { transform:'translate(' + dx + 'px,' + dy + 'px) scale(.87)' },
      { transform:'translate(' + dx * .32 + 'px,' + (dy * .32 - 13) + 'px) scale(.99)', offset:.55 },
      { transform:'translate(0,0) scale(1.04)', opacity:0 },
    ], { duration:260, easing:'cubic-bezier(.18,.64,.38,1)' });
    animation.onfinish = animation.oncancel = () => token.remove();
    answer.animate([{transform:'scale(.92)'},{transform:'scale(1.1)'},{transform:'scale(1)'}],
      {duration:225, delay:130, easing:'ease-out'});
  }

  function spend(coin, item) {
    if (!coin?.animate || !item) return;
    const host = coin.closest('.shade');
    const box = host.getBoundingClientRect(), from = coin.getBoundingClientRect(), to = item.getBoundingClientRect();
    const dx = to.left + to.width / 2 - from.left - from.width / 2;
    const dy = to.top + to.height / 2 - from.top - from.height / 2;
    for (let n = 0; n < 3; n++) {
      const token = coin.cloneNode();
      token.className = 'coin-flight';
      token.setAttribute('aria-hidden','true');
      token.style.cssText = 'width:' + from.width + 'px;left:' + (from.left - box.left) +
        'px;top:' + (from.top - box.top) + 'px';
      host.append(token);
      const animation = token.animate([
        {transform:'scale(.72)', opacity:0},
        {transform:'translate(' + (dx * .45 - 24) + 'px,' + dy * .35 + 'px) scale(1.1)', opacity:1, offset:.43},
        {transform:'translate(' + dx + 'px,' + dy + 'px) scale(.38)', opacity:0},
      ], {duration:325, delay:n * 55, fill:'backwards', easing:'ease-in-out'});
      animation.onfinish = animation.oncancel = () => token.remove();
    }
  }
  window.SproutFeel = { follower, grass, chest, transpose, solve, spend };
})();
