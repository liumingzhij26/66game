// 星桥小队。把“恰好多 / 少一组”直接画成桥柱。题目、成绩、断点都由关卡持有。
(() => {
  'use strict';
  const active = new WeakMap();
  function plan(size, count, choice) {
    if (![size, count, choice].every(Number.isInteger) || size < 1 || size > 9 ||
        count < 1 || count > 19 || choice < 1 || Math.abs(size * count - choice) !== size) return null;
    return { size, count, choice };
  }

  function mount(root, spec, {
    art = n => window.sproutArt?.[n] || 'assets/' + n + '.webp',
    mode, kid = true, reduced, touch, sound, speak, ready, onResolve, done, resolved,
  } = {}) {
    if (!root || !plan(spec?.size, spec?.count, spec?.choice)) return null;
    active.get(root)?.destroy();
    const { size, count, choice } = spec;
    const total = size * count, before = choice / size, more = choice > total;
    const cols = Math.max(before, count);
    const action = more ? '收回一列' : '补上一列';
    const change = choice + (more ? ' − ' : ' + ') + size + ' = ' + total;
    const sum = size + ' × ' + count;
    const lab = mode === 'lab';
    const desktop = matchMedia('(any-pointer:fine)').matches;
    const scene = document.createElement('div');
    scene.className = 'star-rescue' + (reduced ? ' sr-still' : '') + (lab ? ' sr-lab' : '');
    scene.classList.toggle('sr-desktop', desktop);
    scene.setAttribute('role', 'group');
    scene.setAttribute('aria-label', '星桥救援');
    scene.style.setProperty('--sr-star', 'url("' + art('star') + '")');
    scene.style.setProperty('--sr-bank', 'url("' + art('meadow') + '")');
    scene.style.setProperty('--sr-cols', cols);
    scene.style.setProperty('--sr-rows', size);

    function pillar(i) {
      const target = i === cols - 1;
      const cell = '<i></i>'.repeat(size);
      const cls = 'sr-col' + (i >= 10 ? ' sr-mint' : '');
      if (!target) return '<span class="' + cls + '" aria-hidden="true">' + cell + '</span>';
      return '<button type="button" data-rescue="column" class="' + cls + (more ? ' sr-extra' : ' sr-empty') +
        '" aria-label="' + action + '，' + size + ' 颗星">' + cell + '</button>';
    }
    const hint = (more ? '多' : '少') + '了一列，每列 ' + size + ' 颗';
    scene.innerHTML = `
      <div class="sr-sky" aria-hidden="true"></div>
      <div class="sr-status" role="status" aria-atomic="true">
        <b>${sum} = <em>?</em></b><span>${choice} 颗，${hint}</span>
        <small>点星桥${action}${desktop ? '，或按空格' : ''}</small>
      </div>
      <div class="sr-crossing">
        <div class="sr-bank sr-left"></div><div class="sr-bank sr-right"></div>
        <div class="sr-runner"><img alt=""></div>
        <div class="sr-dragon"><img alt=""></div>
        <div class="sr-span">
          <div class="sr-columns">
            ${Array.from({ length: cols }, (_, i) => pillar(i)).join('')}
          </div>
        </div>
      </div>
      <div class="sr-bottom">
        <div class="sr-actions">
          <button type="button" data-rescue="pet"><img alt="">小龙接力</button>
          <button type="button" data-rescue="jump">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="${more ? 'M12 4V20M5 13l7 7 7-7' : 'M12 20V4M5 11l7-7 7 7'}"/>
            </svg>${action}
          </button>
        </div>
        <div class="sr-thanks"></div>
      </div>`;
    const el = selector => scene.querySelector(selector);
    const col = el('[data-rescue="column"]');
    el('.sr-runner img').src = art(kid ? 'kidjump' : 'jump');
    el('.sr-dragon img').src = el('[data-rescue="pet"] img').src = art('dragon');
    const oldFocus = document.activeElement;
    root.classList.add('in-rescue');
    root.append(scene);

    // 等待只触发引导。玩家自己动手或明确请求小龙接力后，才开始过桥动画。
    let result, reminded = false, paused = false, closed = false, frame, last, elapsed = 0;
    const waiting = () => !closed && !paused && !document.hidden && (!ready || ready());
    function finish(manual, restoring = false) {
      if (closed || result !== undefined || (!restoring && !waiting())) return false;
      result = manual;
      elapsed = 0;
      last = null;
      scene.classList.remove('sr-guide');
      scene.dataset.result = manual ? 'manual' : 'pet';
      col.disabled = true;
      el('.sr-status b').textContent = change;
      el('.sr-status span').textContent = sum + ' = ' + total;
      el('.sr-thanks').textContent = manual ? '桥通啦！谢谢六六！' : '小龙带你过桥啦！';
      if (more) {
        // 收回整列后留下的星阵要恰好等于目标数。让剩余桥柱同时撑满原桥面。
        col.remove();
        scene.style.setProperty('--sr-cols', count);
      }
      if (!restoring) {
        onResolve?.(manual);
        sound?.(manual ? 'starlight' : 'star');
        speak?.(choice + (more ? '减' : '加') + size + '等于' + total);
      }
      return true;
    }
    function jump() {
      if (!finish(true)) return false;
      touch?.();
      return true;
    }
    function click(e) {
      const button = e.target.closest('[data-rescue]');
      // 手机和电脑都能点整座桥，19 列时也不必瞄准最后一列。
      if (!button && e.target.closest('.sr-span')) {
        e.stopPropagation();
        jump();
        return;
      }
      if (!button || button.disabled) return;
      e.stopPropagation();
      if (button.dataset.rescue === 'pet') {
        if (finish(false)) touch?.();
      } else jump();
    }
    function key(e) {
      // 场地的跳跃键由游戏手柄转发。进阶演示只在本层处理空格和向上键。
      if (!lab || !waiting() || e.repeat || e.altKey || e.ctrlKey || e.metaKey ||
          (e.code !== 'ArrowUp' && e.code !== 'KeyW' && e.code !== 'Space')) return;
      if (e.code === 'Space' && e.target.closest('button')) return;
      e.preventDefault();
      jump();
    }
    function tick(now) {
      if (closed) return;
      if (!scene.isConnected) return destroy();
      const running = waiting();
      scene.classList.toggle('sr-paused', !running);
      if (running && last != null) elapsed += Math.max(0, Math.min(150, now - last));
      last = running ? now : null;
      if (running && result === undefined && !reminded && elapsed >= (desktop ? 10000 : 5500)) {
        reminded = true;
        scene.classList.add('sr-guide');
        el('.sr-status small').textContent = '点金色按钮，' + (more ? '收回 ' : '补上 ') + size + ' 颗星';
      }
      if (running && result !== undefined && elapsed >= 1650) {
        destroy();
        done?.(result);
        return;
      }
      if (!closed && !paused) frame = requestAnimationFrame(tick);
    }
    function pause(value) {
      if (closed || !!value === paused) return;
      paused = !!value;
      last = null;
      scene.classList.toggle('sr-paused', paused);
      if (paused) cancelAnimationFrame(frame);
      else frame = requestAnimationFrame(tick);
    }
    function destroy() {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(frame);
      scene.removeEventListener('click', click);
      if (lab) document.removeEventListener('keydown', key);
      scene.remove();
      root.classList.remove('in-rescue');
      active.delete(root);
      if (lab && oldFocus?.isConnected) oldFocus.focus({ preventScroll: true });
    }
    const controller = { jump, pause, destroy };
    active.set(root, controller);
    scene.addEventListener('click', click);
    if (lab) {
      document.addEventListener('keydown', key);
      el('[data-rescue="jump"]').focus({ preventScroll: true });
    }
    if (typeof resolved === 'boolean') finish(resolved, true);
    else {
      sound?.('discover');
      speak?.(hint);
    }
    frame = requestAnimationFrame(tick);
    return controller;
  }
  window.StarRescue = { plan, mount };
})();
