// 灵宠乐园和关卡共用的表情。原画坐标系内分开处理上颚、舌、牙齿与眼睑。
// 传入图像需为原始站姿，调用方负责镜像和屏幕位置。
(() => {
  'use strict';
  const clamp = x => Math.min(1, Math.max(0, x || 0));
  const tau = 2 * Math.PI;
  const ink = '#571d2c';
  function paint(c, shape, color, edge, width) {
    if (color) {
      c.fillStyle = color;
      c.fill(shape);
    }
    if (edge) {
      c.lineWidth = width;
      c.strokeStyle = edge;
      c.stroke(shape);
    }
  }
  function gradient(c, y, end, a, b) {
    const g = c.createLinearGradient(0, y, 0, end);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  function tongue(c, jaw, x, y, r, edge) {
    paint(c, jaw, gradient(c, y - r, y, '#421024', '#a42b46'), edge, 2.7);
    c.save();
    c.clip(jaw);
    c.beginPath();
    c.ellipse(x, y + 2, r, .46 * r, 0, 0, tau);
    c.fillStyle = gradient(c, y - .46 * r, y, '#ffac8d', '#f04560');
    c.fill();
    c.restore();
  }
  function blush(c, x, y, radius) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, '#ff6e77e0');
    g.addColorStop(1, '#ff6e7700');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, radius, radius * .78, -.12, 0, tau);
    c.fill();
    c.strokeStyle = '#fff5ce';
    c.lineWidth = 2;
    c.beginPath();
    for (let i = -1; i <= 1; i++) {
      c.moveTo(x + 6 * i + 1, y - 2);
      c.lineTo(x + 6 * i - 1, y + 2);
    }
    c.stroke();
  }

  // 小龙王子有独立的抬爪、眼睑和正常站姿层，第一次画到时各解码一次。
  const layers = new Map();
  function layer(key) {
    if (!layers.has(key)) {
      const image = new Image();
      image.src = window.SpiritArt.prince(key);
      layers.set(key, image);
    }
    const image = layers.get(key);
    return image.complete && image.naturalWidth ? image : null;
  }
  function closeEye(c, lids, x, y, r, h, blink) {
    // 从上下两侧同时合拢。以原画无眼睛的图层作为眼皮，鼻尖和腮红不被涂掉。
    const gap = (1 - blink) * h;
    const top = y - gap, bottom = y + gap;
    const mask = new Path2D();
    mask.rect(x - r, y - h, 2 * r, 2 * h);
    mask.moveTo(x - r, top);
    mask.quadraticCurveTo(x, top - 20 * blink, x + r, top);
    mask.lineTo(x + r, bottom);
    mask.quadraticCurveTo(x, bottom - 20 * blink, x - r, bottom);
    mask.closePath();
    c.save();
    c.clip(mask, 'evenodd');
    c.drawImage(lids, 0, 0, 320, 320);
    c.restore();
    const w = r * .65;
    c.save();
    c.globalAlpha *= clamp(blink * 2);
    c.beginPath();
    c.moveTo(x - w, top - 6 * blink);
    c.quadraticCurveTo(x, top - 16 * blink, x + w, top - 6 * blink);
    c.lineWidth = 4 + 2 * blink;
    c.strokeStyle = ink;
    c.stroke();
    c.restore();
  }
  function prince(c, image, open, blink, mood) {
    const face = layer(mood === 'high' ? 'wave' : 'talk');
    const lids = layer('lids');
    c.drawImage(face || image, 0, 0, 320, 320);
    if (!face) return;
    if (blink && lids) {
      closeEye(c, lids, 150, 128, 36, 48, blink);
      closeEye(c, lids, 247, 118, 28, 42, blink);
    }
    const y = 160 + 22 * open;
    if (open > .04) {
      const jaw = new Path2D(`M175 157 Q208 166 260 150 Q239 ${y} 213 ${y} Q187 ${y} 175 157Z`);
      tongue(c, jaw, 215, y, 24, ink);
      c.save();
      c.clip(jaw);
      paint(c, new Path2D('M183 159L191 170Q195 171 197 161ZM236 157L244 165 250 154Z'), '#ffefc8', ink, 2.2);
      c.restore();
    }
    paint(c, new Path2D('M170 156Q204 169 264 149'), null, ink, 3.7);
  }

  // 龙王与狮鹫只有侧脸。每张图的眼窝和眼尾角度各不相同，裁剪范围不能碰到眉骨。
  const eyes = {
    rex: {
      width: 413, rim: 'M98 102Q119 96 146 86C154 118 117 141 98 102Z',
      lash: 'M103 112Q121 94 141 107', ink: '#441322', colors:['#fb7444','#b41d20'],
      top: 86, cheek: [149,126,18],
    },
    griffin: {
      width: 420, rim: 'M75 137Q94 130 117 124C117 149 86 165 75 137Z',
      lash: 'M79 143Q93 129 111 137', ink: '#4e1722', colors:['#fff9d5','#eba56b'],
      top: 123, cheek: [122,153,16],
    },
  };
  function eyelid(c, spec, blink) {
    if (!blink) return;
    const bottom = spec.top + 40;
    c.save();
    c.beginPath();
    c.rect(60, spec.top - 4, 104, 4 + 42 * blink);
    c.clip();
    paint(c, new Path2D(spec.rim), gradient(c, spec.top, bottom, ...spec.colors), null);
    c.restore();
    if (blink > .55) {
      c.save();
      c.globalAlpha *= clamp((blink - .55) / .37);
      paint(c, new Path2D(spec.lash), null, spec.ink, 4);
      c.restore();
    }
  }
  // 击掌前，在它伸出的爪子或翅尖上唤起对应的元素光。
  function element(c, id, time) {
    const ice = id === 'drake', fire = id === 'rex';
    c.save();
    if (fire) c.translate(147, 241);
    else if (ice) c.translate(57, 147 + 3 * Math.sin(4 * time));
    else c.translate(306, 112);
    const s = 1 + .09 * Math.sin(8 * time);
    c.scale(s, s);
    const g = c.createRadialGradient(0, 0, 5, 0, 0, 66);
    g.addColorStop(0, '#ffffec');
    g.addColorStop(1, ice ? '#09cdff00' : '#ff952300');
    c.fillStyle = g;
    c.fillRect(-66, -66, 132, 132);
    if (ice) {
      c.rotate(.2 * time);
      const flake = new Path2D('M0 0V30 M-9 17 L0 24 L9 17');
      for (let i = 0; i < 6; i++) {
        paint(c, flake, null, '#1876c9', 7);
        paint(c, flake, null, '#e7ffff', 4);
        c.rotate(tau / 6);
      }
    } else if (fire) {
      paint(c, new Path2D('M0 25 Q-31 20 -17 -9 L-11 2 Q0 -16 -4 -31 Q9 -26 11 -6 L17 -14 Q32 14 0 25'),
        gradient(c, -23, 18, '#ff6145', '#ffcb26'), '#ffed93', 2.5);
      paint(c, new Path2D('M0 24 Q-17 19 1 -8 Q17 18 0 24'), '#fff9b5');
    } else {
      c.rotate(.22 * time);
      paint(c, new Path2D('M0 -42 Q6 -5 29 0 Q6 5 0 42 Q-6 5 -29 0 Q-6 -5 0 -42Z'),
        '#ffffec', '#ffd459', 3);
    }
    c.restore();
  }
  // 天凤的脸呈四分之三侧面。两只眼睛分别沿发际和脸颊合拢，保留眉毛与耳坠。
  const phoenixEyes = [
    ['M119 121L123 122L122 117L125 119L126 115Q142 116 142 132Q142 145 128 142Q124 140 124 131Z',
      'M123 130Q131 121 140 131M125 128L122 126', 131, 115, 142],
    ['M159 141Q158 123 169 123Q177 122 182 125L187 124L185 128L190 128L188 132L192 132L190 136L192 140L187 142Q177 154 161 148Z',
      'M161 138Q171 126 185 137L189 135M183 135L187 132', 175, 122, 150],
  ];
  function phoenix(c, image, open, blink, mood, time, reduced) {
    const swing = mood === 'cheer' ? .09 : .045;
    if (!reduced && window.SproutActors) {
      c.save();
      c.translate(210, 210);
      window.SproutActors.draw(c, image, 'drake', {
        wing: swing * Math.sin(time * 4.6), tail: .056 * Math.sin(time * 3.3 - .8),
      }, 420, 420);
      c.restore();
    } else c.drawImage(image, 0, 0, 420, 420);
    if (blink > 0) {
      for (const [rim, lash, x, top, bottom] of phoenixEyes) {
        c.save();
        c.beginPath();
        const lid = top + (bottom - top + 1) * blink;
        c.moveTo(x - 20, top - 2);
        c.lineTo(x - 20, lid + 3);
        c.quadraticCurveTo(x, lid - 7 * (1 - blink), x + 20, lid + 3);
        c.lineTo(x + 20, top - 2);
        c.closePath();
        c.clip();
        paint(c, new Path2D(rim), gradient(c, top, bottom, '#ffcebd', '#ffe1cb'));
        c.restore();
        if (blink > .5) {
          c.save();
          c.globalAlpha *= clamp((blink - .5) * 2);
          paint(c, new Path2D(lash), null, '#542334', 2.1);
          c.restore();
        }
      }
    }
    if (mood === 'pat' || mood === 'cheer') {
      blush(c, 131, 144, 7);
      blush(c, 171, 152, 10);
    }
    if (mood === 'high') element(c, 'drake', time);
    if (open <= .04) return;
    // 上唇沿原画的微笑弧线，张口幅度限制在下巴以内。
    const y = 154 + 8 * open;
    const jaw = new Path2D(`M142 150.5Q147 154.6 154 152Q152 ${y} 147 ${y - .8}Q144 ${y - 1} 142 150.5Z`);
    paint(c, jaw, gradient(c, 151, y, '#701936', '#ba3452'), '#92263a', 1.15);
    c.save();
    c.clip(jaw);
    c.beginPath();
    c.ellipse(148, y + .4, 5.1, 4.2 * open, 0, 0, tau);
    c.fillStyle = '#ff8c91';
    c.fill();
    c.restore();
  }
  function guardian(c, image, id, open, blink, mood, time) {
    const spec = eyes[id];
    c.drawImage(image, 0, 0);
    eyelid(c, spec, blink);
    if (mood === 'pat' || mood === 'cheer') blush(c, ...spec.cheek);
    if (mood === 'high') element(c, id, time);
    if (open <= .04) return;
    if (id === 'rex') {
      const y = 164 + 34 * open;
      const jaw = new Path2D(`M40 152 Q60 160 69 164 L80 159 L104 158 Q115 146 126 150 L139 151 L150 141
        Q125 ${y - 4} 84 ${y} Q54 ${y + 1} 40 152Z`);
      tongue(c, jaw, 76, y, 30, spec.ink);
      // 两颗牙始终挂在上颚，用原画对应的区域压住口腔。
      c.save();
      c.clip(new Path2D('M77 158Q83 145 90 141Q101 143 108 157L99 187Q94 191 83 175ZM110 155Q116 146 128 148L122 164Q117 168 110 155Z'));
      c.drawImage(image, 0, 0);
      c.restore();
    } else {
      const y = 175 + 18 * open;
      // 狮鹫的上喙不动，下喙绕着嘴角张开。
      const jaw = new Path2D(`M41 169Q55 154 96 166 Q66 ${y} 52 ${y - 4}Z`);
      tongue(c, jaw, 56, y - 4, 16, spec.ink);
      paint(c, new Path2D(`M41 169 Q58 ${y + 3} 96 166 Q74 ${y + 12} 53 ${y} L41 169Z`),
        gradient(c, 166, y, '#ffd230', '#c95710'), '#7f320b', 2.4);
    }
  }
  function draw(c, image, id, size, {mouth = 0, blink, mood = 'idle', time = 0, reduced = false} = {}) {
    if (!image?.width || !image.height || !(size > 0)) return;
    const t = reduced ? 0 : time;
    const smile = mood === 'pat' || mood === 'cheer';
    const closed = smile ? 1 : reduced ? 0 : clamp(blink ?? (1 - Math.abs(t % 3.74 - 3.3) * 10));
    const open = reduced ? 0 : clamp(mouth);
    const height = size * image.height / image.width;
    c.save();
    c.lineCap = c.lineJoin = 'round';
    if (id === 'king' || id === 'cub') {
      const k = 2.47 * size / 525;
      c.scale(k, k);
      c.imageSmoothingQuality = 'high';
      window.SproutRoyals.draw(c, id, t, 'friend', 0, {
        wind:0, hit:0, mouth:open, blink:closed,
        wave:mood === 'high',
      });
    } else {
      c.translate(-size / 2, -height / 2);
      if (id === 'prince') {
        c.scale(size / 320, size / 320);
        prince(c, image, open, closed, mood);
      } else if (id === 'drake') {
        c.imageSmoothingQuality = 'high';
        c.scale(size / 420, size / 420);
        phoenix(c, image, open, closed, mood, t, reduced);
      } else if (Object.prototype.hasOwnProperty.call(eyes, id)) {
        const k = size / eyes[id].width;
        c.scale(k, k);
        guardian(c, image, id, open, closed, mood, t);
      } else c.drawImage(image, 0, 0, size, height);
    }
    c.restore();
  }
  window.SproutPetFace = { draw };
})();
