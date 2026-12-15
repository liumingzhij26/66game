// 整个文档进入全屏，答题、暂停、横竖屏变化都不需要换画布或重新加载存档。
window.SproutScreen = (() => {
  const doc = document;
  const root = doc.documentElement;
  const installed = !!navigator.standalone || matchMedia('(display-mode: standalone)').matches ||
    matchMedia('(display-mode: fullscreen)').matches;
  const active = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
  const web = ['http:', 'https:'].includes(location.protocol);
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let attempted = false;
  let pending = false;

  // 保持 HTML 单文件。清单用当前页面的绝对路径，子目录和开发入口也可单独安装。
  if (web) {
    const manifest = doc.createElement('link');
    manifest.rel = 'manifest';
    const url = location.origin + location.pathname;
    manifest.href = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify({
      id: url, start_url: url, scope: new URL('./', url).href,
      name: '星芽奇旅 · 九九乘法大冒险', short_name: '星芽奇旅', lang: 'zh-CN',
      display: 'fullscreen', orientation: 'landscape',
      theme_color: '#41c1e9', background_color: '#66cdf3',
      icons: [
        { src: doc.querySelector('link[rel="apple-touch-icon"]').href, sizes: '192x192', type: 'image/png' },
        { src: doc.querySelector('link[sizes="512x512"]').href, sizes: '512x512', type: 'image/png' },
      ],
    }));
    doc.head.append(manifest);
  }

  // 必须在点击/按键的同一个任务中调用。退出或被拒绝后，本页不再反复请求。
  async function toggle(failed) {
    if (pending) return;
    pending = attempted = true;
    const exiting = active();
    try {
      if (exiting) {
        if (doc.fullscreenElement && doc.exitFullscreen) await doc.exitFullscreen();
        else await doc.webkitExitFullscreen();
      } else if (root.requestFullscreen && doc.fullscreenEnabled !== false) {
        await root.requestFullscreen({ navigationUI: 'hide' });
      } else if (root.webkitRequestFullscreen && doc.webkitFullscreenEnabled !== false) {
        root.webkitRequestFullscreen();
        // 部分 WebKit 只派发事件，不返回 Promise。
        if (!active()) await new Promise(resolve => {
          const done = () => {
            clearTimeout(timer);
            doc.removeEventListener('webkitfullscreenchange', done);
            doc.removeEventListener('webkitfullscreenerror', done);
            resolve();
          };
          const timer = setTimeout(done, 1400);
          doc.addEventListener('webkitfullscreenchange', done);
          doc.addEventListener('webkitfullscreenerror', done);
        });
      }
    } catch {
      // 内置浏览器可暴露接口但拒绝请求。自动进入失败也不能打断冒险。
    } finally {
      pending = false;
    }
    if (exiting === active()) failed?.(exiting);
  }
  function enter() {
    if (!attempted && !installed && !active() && navigator.userActivation?.isActive !== false) toggle();
  }
  function instructions() {
    if (!web) return ['用浏览器直接打开游戏文件。', '在浏览器菜单里选择「全屏」，电脑上也可以试试 F11。'];
    const outside = '如果在应用内，点右上角「…」，选择在浏览器打开。';
    if (apple) return [outside, '在 Safari 点「共享」→「添加到主屏幕」。',
      '如有「作为网页 App 打开」，请开启。点「添加」，再从主屏幕打开「星芽奇旅」。'];
    if (/Android/i.test(navigator.userAgent)) return [outside, '在 Chrome 中点「⋮」，选择「添加到主屏幕」或「安装应用」。',
      '从主屏幕打开「星芽奇旅」，再把手机横过来。'];
    return ['在浏览器菜单里选择「全屏」。', '也可以用电脑的全屏快捷键，或在独立浏览器中打开游戏。'];
  }
  return { installed, active, toggle, enter, instructions, reset: () => { attempted = false; } };
})();
