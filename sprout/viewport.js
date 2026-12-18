// 内置浏览器可能忽略 viewport 的缩放限制。保留游戏自己的多点按键和长面板滚动。
(() => {
  const app = document.getElementById('app');
  const prevent = event => { if (event.cancelable) event.preventDefault(); };
  const options = { passive: false };
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, prevent, options);
  }
  app.addEventListener('wheel', event => {
    if (event.ctrlKey) prevent(event);
  }, options);
  app.addEventListener('touchmove', event => {
    if (event.touches.length === 1) {
      const panel = event.target.closest('.sheet, .handbook, .weak-list, .result');
      if (panel && panel.scrollHeight > panel.clientHeight && getComputedStyle(panel).overflowY === 'auto') return;
    }
    prevent(event);
  }, options);
})();
