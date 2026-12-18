// 一根手指可以同时负责两个动作。同一动作的最后一个触点松开时才停下。
window.SproutPad = (() => {
  'use strict';
  const rows = [
    ['size', '按键大小', ['小', '中', '大']],
    ['inset', '左右位置', ['靠边', '适中', '靠内']],
    ['lift', '上下位置', ['低', '中', '高']],
    ['opacity', '不透明度', ['60%', '80%', '100%']],
  ];
  function clean(raw) {
    const result = { large: raw?.large !== false, autoAttack: raw?.autoAttack === true };
    for (const [key] of rows)
      result[key] = [0, 1, 2].includes(raw?.[key]) ? raw[key] : key === 'opacity' ? 2 : 1;
    return result;
  }
  function apply(bar, controls) {
    bar.classList.toggle('large-pad', controls.large);
    bar.classList.toggle('assist-pad', controls.autoAttack && !!bar.closest('.field:not(.arena)'));
    bar.style.setProperty('--pad-scale', [0.86, 1, 1.15][controls.size]);
    bar.style.setProperty('--pad-inset', [0.025, 0.05, 0.085][controls.inset]);
    bar.style.setProperty('--pad-lift', [0.036, 0.058, 0.098][controls.lift]);
    bar.style.setProperty('--pad-opacity', [0.6, 0.8, 1][controls.opacity]);
  }

  function mount(root, onKey, onWalk, controls) {
    const bar = root.querySelector('.control-bar');
    const move = bar.querySelector('.move');
    const actions = bar.querySelector('.actions');
    const keys = [...bar.querySelectorAll('.hold')];
    const touches = new Map();
    const active = new Set();
    const controller = new AbortController();
    const listen = (target, type, fn) => target.addEventListener(type, fn, { signal: controller.signal });
    apply(bar, controls);

    function sync(fromKeyboard = false) {
      for (const el of keys) {
        const code = el.dataset.do;
        let down = false;
        for (const t of touches.values()) {
          if (t.key === code || t.extra === code) { down = true; break; }
        }
        if (active.has(code) === down) continue;
        if (down) active.add(code);
        else active.delete(code);
        el.classList.toggle('pressed', down);
        onKey(code, down, fromKeyboard);
      }
    }
    function reset() {
      touches.clear();
      sync();
    }
    function keyboard(id, key, down) {
      if (down) touches.set(id, { key });
      else touches.delete(id);
      sync(true);
    }
    // 按下时取一次尺寸，避免缩放反馈改变判定范围或每帧重新排版。
    function hitTest(t, x, y, first) {
      if (t.center != null) {
        const offset = x - t.center;
        if (Math.abs(offset) <= 5) t.key = null;
        else if (first || Math.abs(offset) >= 9) t.key = offset < 0 ? 'left' : 'right';
      } else {
        const distance = r => Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) / (r.width / 2);
        const a = distance(t.attack), j = distance(t.jump);
        if (first) t.key = a < j ? 'attack' : 'jump';
        // 红键滑到黄键时不断连发，退回红键后可以再滑一次接着跳。
        else if (t.key === 'attack') {
          if (j < 1.08 && j + .24 < a) t.extra = 'jump';
          else if (a < 1.08 && a + .24 < j) t.extra = null;
        } else if (a < 1.08 && a + .24 < j) t.extra = 'attack';
      }
      sync();
    }

    listen(root, 'pointerdown', e => {
      if (e.button !== 0) return;
      if (e.target.matches('canvas')) {
        // 留出整条底部安全带，方向键间隙和按键旁的空地不触发点地行走。
        if (e.clientY >= bar.getBoundingClientRect().top - 14) return;
        const bounds = e.target.getBoundingClientRect();
        onWalk((e.clientX - bounds.left) / bounds.width);
        return;
      }
      const group = e.target.closest('.move, .actions');
      if (!group || !bar.contains(group)) return;
      const button = e.target.closest('.hold');
      if (!controls.large && !button) return;
      e.preventDefault();
      group.setPointerCapture(e.pointerId);
      const t = { key: button?.dataset.do };
      touches.set(e.pointerId, t);
      if (!controls.large) return sync();
      if (group === move) {
        const box = move.getBoundingClientRect();
        t.center = box.left + box.width / 2;
      } else {
        t.attack = actions.querySelector('[data-do="attack"]').getBoundingClientRect();
        t.jump = actions.querySelector('[data-do="jump"]').getBoundingClientRect();
      }
      hitTest(t, e.clientX, e.clientY, true);
    });
    listen(root, 'pointermove', e => {
      const t = touches.get(e.pointerId);
      if (t && controls.large) hitTest(t, e.clientX, e.clientY, false);
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
      listen(root, event, e => { if (touches.delete(e.pointerId)) sync(); });
    // 键盘或辅助设备触发的单击没有 pointerdown。
    listen(bar, 'click', e => {
      const key = e.target.closest('.hold')?.dataset.do;
      if (!key || e.detail !== 0) return;
      keyboard('click', key, true);
      keyboard('click', key, false);
    });
    for (const event of ['blur', 'resize', 'pagehide']) listen(window, event, reset);
    listen(document, 'visibilitychange', reset);
    return { reset, keyboard, destroy() { controller.abort(); reset(); } };
  }

  function settings({modal, art, btn, svg, controls, back, change, sound}) {
    const options = (key, title, labels) =>
      '<div class="pad-choices" role="group" aria-label="' + title + '">' +
      labels.map((label, index) => '<button data-pad="' + key + '" data-index="' + index + '">' + label + '</button>').join('') +
      '</div>';
    modal('手机操作',
      '<div class="pad-layout"><div class="pad-options">' +
        options('large', '按键样式', ['经典按键', '儿童大按键']) +
        '<div class="pad-land" aria-hidden="true">' + art('field', 'pad-sky') + art('kidjump', 'pad-kid') +
        '<div class="pad-ghost"><b>' + svg('left') + '</b><b>' + svg('right') + '</b></div><i></i><i>↑</i></div>' +
        '<button class="toggle" data-pad="autoAttack" role="switch"><span>自动攻击小怪</span><i></i></button>' +
        '<small>只帮忙打附近的小怪，首领要自己打。</small></div>' +
      '<div class="pad-tuning">' + rows.map(([key,title,labels]) =>
        '<div><b>' + title + '</b>' + options(key,title,labels) + '</div>').join('') +
      '</div></div><p class="pad-instructions"></p>' +
      '<div class="row pad-footer"><button class="btn small" data-pad="reset">恢复默认</button>' +
        btn('yard', art('jump') + '操作训练场', 'btn small blue') +
        btn('close', '完成', 'btn gold small') + '</div>', back, 'pad-sheet', 'pad');
    const sheet = document.querySelector('.pad-sheet');
    const preview = sheet.querySelector('.pad-land');
    function refresh() {
      apply(preview, controls);
      for (const button of sheet.querySelectorAll('[data-index]')) {
        button.setAttribute('aria-pressed', Number(controls[button.dataset.pad]) === Number(button.dataset.index));
      }
      sheet.querySelector('[role=switch]').setAttribute('aria-checked', controls.autoAttack);
      sheet.querySelector('.pad-instructions').textContent = controls.large
        ? '左手滑动换方向。右手按住红键，滑到黄键，边打边跳！'
        : '左右键分开按。按住攻击能连发，按住跳跃能滑翔。';
    }
    refresh();
    sheet.addEventListener('click', event => {
      const target = event.target.closest('[data-pad]');
      if (!target) return;
      const {pad, index} = target.dataset;
      if (pad === 'reset') Object.assign(controls, clean());
      else if (pad === 'autoAttack') controls.autoAttack = !controls.autoAttack;
      else controls[pad] = pad === 'large' ? index === '1' : Number(index);
      sound.play('click');
      refresh();
      change();
    });
  }
  return { clean, apply, mount, settings };
})();
