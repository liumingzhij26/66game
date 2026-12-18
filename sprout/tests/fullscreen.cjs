// 原生 Chrome 用真实手势，其他用隔离页面检查内置浏览器、WebKit 旧接口和主屏幕启动。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const file = resolve(process.argv[2] || 'index.html');
const engine = process.env.SPROUT_WEBKIT;
const shots = process.env.SPROUT_SHOTS;
const errors = [];
const url = 'https://game.test/66/index.html';

async function sample(browser, mode) {
  const native = mode === 'native';
  const touch = mode === 'touch';
  const page = await browser.newPage({
    viewport: {width:874, height:358}, isMobile:!native, hasTouch:!native, reducedMotion:'reduce',
    ...(!native && !touch ? {userAgent: mode === 'android' ? 'Mozilla/5.0 (Linux; Android 15) Mobile MicroMessenger/8' :
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 MicroMessenger/8'} : {}),
  });
  page.setDefaultTimeout(4800);
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/i, r => r.request().url() === url
    ? r.fulfill({path:file, contentType:'text/html'})
    : r.abort());
  await page.addInitScript(mode => {
    window.requests = 0;
    if (mode === 'native' || mode === 'touch') return;
    const root = Element.prototype;
    const set = (o, k, value) => Object.defineProperty(o, k, { configurable:true, value });
    set(root,'requestFullscreen', undefined);
    set(root,'webkitRequestFullscreen', undefined);
    if (mode === 'installed') set(navigator,'standalone', true);
    if (mode === 'blocked' || mode === 'installed') {
      set(document, 'fullscreenEnabled',true);
      set(root,'requestFullscreen', () => { window.requests++;return Promise.reject(Error('denied')); });
    }
    if (mode === 'legacy') {
      const changed = el => {
        set(document,'webkitFullscreenElement',el);
        document.dispatchEvent(new Event('webkitfullscreenchange'));
      };
      set(document,'webkitFullscreenEnabled',true);
      set(root, 'webkitRequestFullscreen', function() { window.requests++; setTimeout(()=>changed(this),60); });
      set(document, 'webkitExitFullscreen', () => changed(null));
    }
  }, mode);
  const button = id => page.locator('[data-do="'+id+'"]').first();
  const act = id => native ? button(id).click() : button(id).tap();
  const snap = async name => {
    if (shots) await page.screenshot({path:resolve(shots,name+'.jpg'), quality:90,mask:[page.locator('.real-photo,.portrait')]});
  };
  const fullscreen = yes => page.waitForFunction(yes => window.SproutScreen.active() === yes, yes);
  const pause = async () => {
    await page.locator('[data-do="auto"][aria-pressed]').waitFor();
    await act('pause');
    await page.locator('.pause-atlas').waitFor();
  };
  await page.goto(mode === 'legacy' || touch ? pathToFileURL(file).href : url);
  await act('skipIntro');
  assert.equal(await page.evaluate(()=>!!document.fullscreenElement),false);
  if (native) {
    const dev = await page.context().newCDPSession(page);
    await dev.send('Page.enable');
    const manifest = await dev.send('Page.getAppManifest');
    assert.deepEqual(manifest.errors,[]);
    const m = JSON.parse(manifest.data);
    assert.equal(m.start_url,url);
    assert.equal(m.display,'fullscreen');
    assert.equal(m.orientation,'landscape');
    assert.deepEqual(m.icons.map(icon => icon.sizes),['192x192','512x512']);
    assert.ok(m.icons.every(icon => icon.src.startsWith('data:image/png;base64,')));
    await act('start');
    await fullscreen(true);
    await pause();
    assert.equal(await button('full').getAttribute('aria-label'),'退出全屏');
    await snap('fullscreen');
    await act('full');
    await fullscreen(false);
    await act('resume');await pause();await act('home');await act('start');await pause();
    assert.equal(await page.evaluate(()=>!!document.fullscreenElement),false,'退出后不要重复请求');
    await act('home');await act('settings');
    await snap('settings3');
    await act('toggle:autoFull');await act('close');
    await page.reload();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')).autoFull),false);
    await act('start');await pause();
    assert.equal(await page.evaluate(()=>!!document.fullscreenElement),false);
    await act('full');await fullscreen(true);
    await page.evaluate(()=>document.exitFullscreen());
    await page.waitForSelector('.pause-atlas [aria-label="进入全屏"]');
    await act('home');await act('settings');await act('toggle:autoFull');await act('close');
    await page.reload();await page.keyboard.press('Enter');await fullscreen(true);await pause();
    assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),true);
  } else if (touch) {
    await act('start');
    await fullscreen(true);
    await page.locator('[data-do="auto"][aria-pressed]').waitFor();
    for (const [width,height] of [[402,874],[874,402],[320,568],[568,320],[390,844]]) {
      await page.setViewportSize({width,height});
      await page.waitForFunction(([w,h]) => {
        const box=document.querySelector('#app').getBoundingClientRect();
        return box.width===w && box.height===h;
      },[width,height]);
      const reminder=page.locator('.field .play-rotate');
      assert.equal(await reminder.isVisible(),width<height);
      if (width<height) {
        assert.ok(await reminder.evaluate(el=>{
          const rect=el.getBoundingClientRect();
          return [...document.querySelectorAll('.hold,.guide')].every(b=>{
            const r=b.getBoundingClientRect();
            return r.right<=rect.left || r.left>=rect.right || r.top>=rect.bottom || r.bottom<=rect.top;
          });
        }),'横屏提醒不遮挡操作');
      }
    }
    await act('dismissRotate');
    assert.equal(await page.locator('.play-rotate').isVisible(),false);
    await pause();await act('full');await fullscreen(false);await act('resume');
  } else if (mode === 'legacy') {
    assert.equal(await page.locator('link[rel=manifest]').count(),0);
    await act('start');await fullscreen(true);await pause();await act('full');await fullscreen(false);
    assert.equal(await page.evaluate(()=>window.requests),1);
  } else if (mode === 'installed') {
    await act('start');await pause();
    assert.equal(await button('full').count(),0);
    assert.equal(await page.evaluate(()=>window.requests),0);
  } else {
    await act('start');await pause();
    assert.equal(await page.locator('.full-help').count(),0);
    assert.equal(await page.evaluate(()=>window.requests),mode === 'blocked'?1:0);
    await act('full');await page.locator('.full-help').waitFor();
    assert.match(await page.locator('.full-help').innerText(),mode === 'android' ? /Chrome.*安装应用/ : /Safari.*添加到主屏幕/);
    await snap('guide3');
    await act('close');await page.locator('.pause-atlas').waitFor();
    await act('resume');await pause();await act('home');
    for (const [width,height] of [[320,568],[390,844],[568,320],[874,358]]) {
      await page.setViewportSize({width,height});
      await act('full');
      await page.locator('.full-help').waitFor();
      assert.ok(await page.locator('.full-help').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await act('close');
      await act('settings');await snap('settings'+width);await act('close');
    }
  }
  await page.close();
  console.log(mode,'OK');
}
(async () => {
  const browser = engine ? await webkit.launch({executablePath:engine}) : await chromium.launch({channel:process.env.SPROUT_CHANNEL || 'chrome'});
  try {
    if (!engine) {
      await sample(browser,'native');
      await sample(browser,'touch');
    }
    for (const mode of ['android','unsupported','blocked','legacy','installed']) await sample(browser,mode);
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
