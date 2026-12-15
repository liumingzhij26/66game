// 学习时长只在本机累计。日期使用设备的本地午夜，存档单位为毫秒。
(() => {
  'use strict';
  const IDLE = 60_000;
  const MAX_DAY = 86_400_000;

  function day(timestamp = Date.now()) {
    const date = new Date(timestamp);
    const two = (n) => String(n).padStart(2, '0');
    return (
      String(date.getFullYear()).padStart(4, '0') + '-' + two(date.getMonth() + 1) + '-' + two(date.getDate())
    );
  }

  function clean(input) {
    const days = {};
    if (!input || typeof input !== 'object' || Array.isArray(input)) return days;
    for (const [key, ms] of Object.entries(input)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !Number.isInteger(ms) || ms < 0 || ms > MAX_DAY) continue;
      if (day(key + 'T12:00:00') === key) days[key] = ms;
    }
    return days;
  }

  // 旧版每天只有活动总时长。不要把旧数据推算成解题时长。
  function cleanSolving(input, days) {
    return Object.fromEntries(Object.entries(clean(input)).filter(([key, ms]) => ms <= days[key]));
  }

  function create({ days, active, solveDays, solving = () => false, changed = () => {}, now = Date.now }) {
    const doc = globalThis.document;
    const win = globalThis.window;
    const listeners = [];
    let focused = doc?.hasFocus?.() ?? true;
    let away = false;
    let paused = false;
    let stopped = false;
    const foreground = () => focused && !away && !doc?.hidden;
    let last = Math.trunc(now());
    let until = foreground() ? last + IDLE : last;
    let running = foreground() && active();
    let wasSolving = running && !!solveDays && solving();

    // 先结算刚过去的时间，再刷新活动期限。这样空闲后的首次点击不会补记空闲时间。
    function sample(input, suspend = false) {
      if (stopped) return;
      const end = Math.trunc(now());
      const start = last;
      last = end;
      const enabled = active();
      const visible = foreground() && !suspend;
      const through = Math.min(end, until);
      const elapsed = end - start;
      // 长时间休眠、系统校时或回拨时，不把整段间隙算作学习。
      const gap = !Number.isFinite(elapsed) || elapsed < 0 || elapsed > 2 * IDLE;
      const count = running && enabled && !gap && through > start;
      if (input && visible) {
        paused = false;
        until = end + IDLE;
      } else if (gap || !visible) {
        until = end;
      }
      running = visible && enabled && !paused && end < until;
      // 共用同一时间片和空闲截止点。打开题面的一刻不能把上一段赶路算进来。
      const solve = enabled && !!solveDays && solving();
      const countSolve = wasSolving && solve;
      wasSolving = running && solve;
      if (!count) return;

      let cursor = start;
      let dirty = false;
      while (cursor < through) {
        const key = day(cursor);
        const next = Math.min(through, new Date(cursor).setHours(24, 0, 0, 0));
        const value = days[key] || 0;
        const total = Math.min(MAX_DAY, value + (next - cursor));
        if (value !== total) {
          days[key] = total;
          if (solveDays) solveDays[key] = (solveDays[key] || 0) + (countSolve ? total - value : 0);
          dirty = true;
        }
        cursor = next;
      }
      if (dirty) changed();
    }

    const tick = () => sample(false);
    const touch = () => sample(true);
    function pause() {
      paused = true;
      sample(false, true);
    }
    function syncPresence() {
      // 切回页面可以恢复计时，但不能自动取消游戏显式发出的暂停。
      sample(!paused && foreground(), !foreground());
    }
    function listen(target, name, handler) {
      if (!target) return;
      target.addEventListener(name, handler, { capture: true, passive: true });
      listeners.push(() => target.removeEventListener(name, handler, true));
    }
    for (const event of ['pointerdown', 'keydown', 'click', 'wheel']) listen(doc, event, touch);
    if (!win?.PointerEvent) {
      listen(doc, 'touchstart', touch);
      listen(doc, 'mousedown', touch);
    }
    // 监听器在捕获阶段执行，忽略页面内部按钮之间的焦点转移。
    listen(win, 'blur', (e) => {
      if (e.target !== win) return;
      focused = false;
      syncPresence();
    });
    listen(win, 'focus', (e) => {
      if (e.target !== win) return;
      focused = true;
      syncPresence();
    });
    listen(win, 'pagehide', () => {
      away = true;
      syncPresence();
    });
    listen(win, 'pageshow', () => {
      away = false;
      focused = doc?.hasFocus?.() ?? true;
      syncPresence();
    });
    listen(doc, 'visibilitychange', () => {
      if (!doc.hidden) focused = doc.hasFocus?.() ?? focused;
      syncPresence();
    });
    const timer = setInterval(tick, 1000);
    timer?.unref?.();
    function destroy() {
      if (stopped) return;
      pause();
      stopped = true;
      clearInterval(timer);
      listeners.forEach((off) => off());
    }
    return { touch, tick, pause, destroy };
  }
  globalThis.StudyTime = Object.freeze({ create, day, clean, cleanSolving });
})();
