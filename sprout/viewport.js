// 内置浏览器可能忽略 viewport 的缩放限制。保留游戏自己的多点按键和长面板滚动。
(() => {
  'use strict';
  const app = document.getElementById('app');
  const prevent = event => { if (event.cancelable) event.preventDefault(); };
  const options = { passive: false };
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, prevent, options);
  }
  app.addEventListener('wheel', event => {
    if (event.ctrlKey) prevent(event);
  }, options);

  function scrollPanel(target) {
    // 矮横屏有些题卡由外层遮罩负责滚动，优先使用实际可滚动的最近一层。
    const panels = '.sheet, .handbook, .weak-list, .result, .shade';
    for (let el = target.closest(panels); el; el = el.parentElement?.closest(panels)) {
      if (el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === 'auto') return el;
    }
    return null;
  }

  // 手机轻点时手指可能滑动几毫米，或另一只手还按着方向键。此时浏览器常常不发 click。
  // 只跟踪一个普通按钮。按住连发、拖动灵宠、选门等已有独立的指针处理。
  const pad = '.control-bar .move, .control-bar .actions';
  const dedicated = '.hold, .dojo-jump, .spirit-star, [data-lane]';
  const drift = 20;
  let press;
  function reset() {
    press?.button.classList.remove('touched');
    press = null;
  }
  function within(touch) {
    return Math.hypot(touch.clientX - press.x, touch.clientY - press.y) <= drift;
  }
  app.addEventListener('touchstart', event => {
    const fingers = Array.from(event.touches).filter(t => !t.target.closest(pad));
    if (fingers.length !== 1) return reset();
    const t = fingers[0];
    // 第二根手指落在操作区时，不能让之前已拖出取消的按钮重新生效。
    if (!Array.from(event.changedTouches).some(change => change.identifier === t.identifier)) {
      if (press?.id === t.identifier) press.multi = true;
      return;
    }
    reset();
    // 整座星桥都是同一个修桥操作，滑过相邻的星柱也算点在桥上。
    const button = t.target.closest('.star-rescue:not([data-result]) .sr-span') || t.target.closest('button:enabled');
    if (!button || button.matches(dedicated) || event.defaultPrevented) return;
    const panel = scrollPanel(button);
    press = { button, id:t.identifier, x:t.clientX, y:t.clientY, panel,
      top:panel?.scrollTop, multi:event.touches.length > 1, moved:false };
    button.classList.add('touched');
  }, { passive:true });

  app.addEventListener('touchmove', event => {
    if (press) {
      const t = Array.from(event.changedTouches).find(t => t.identifier === press.id);
      if (t) {
        if (!within(t)) reset();
        else press.moved = true;
      }
    }
    if (event.touches.length === 1 && scrollPanel(event.target)) return;
    prevent(event);
  }, options);

  app.addEventListener('touchend', event => {
    if (!press) return;
    const t = Array.from(event.changedTouches).find(t => t.identifier === press.id);
    if (!t) return;
    const {button, panel, top, moved, multi} = press;
    const hit = within(t) && button.isConnected && !button.disabled && panel?.scrollTop === top &&
      button.contains(document.elementFromPoint(t.clientX, t.clientY));
    reset();
    // 原地轻点保留浏览器原生点击（含文件选择和全屏）。只在需要补偿时接管松手，
    // 同步取消兼容点击，避免一次点按打开两层弹窗或重复购买。
    if (!event.cancelable || event.defaultPrevented || (!moved && !multi)) return;
    event.preventDefault();
    if (hit) button.click();
  }, options);
  app.addEventListener('touchcancel', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('resize', reset);
  document.addEventListener('visibilitychange', reset);
})();
