// node sprout/tests/chiefmap.cjs index.html
// 用独立存档覆盖试炼关未开放、可挑战和已通关三种状态。在最拥挤的第九岛点按首领头像。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const engine = process.env.SPROUT_WEBKIT;
const sizes = [[320,568], [480,233], [568,320], [874,358], [390,844], [1280,720]];

async function check(browser, completed) {
  const page = await browser.newPage({
    viewport: { width: 874, height: 358 }, hasTouch: true, isMobile: true,
    offline: !engine, reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(last => localStorage.setItem('starseed.v1', JSON.stringify({
    v: 1, levels: Object.fromEntries(Array.from({ length:last }, (_, i) => [i + 1, 3])),
    facts: {}, autoFull: false, muted: true, reduced: true,
  })), completed);
  const file = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;
  const tap = action => page.locator('[data-do="' + action + '"]').tap();
  const sheet = page.locator('.sheet.stage-select');
  const trial = sheet.locator('[data-do="level:27"]');
  const faces = trial.locator('.chief-icon');
  for (const [width, height] of sizes) {
    const screen = '已过 ' + completed + ' 关，' + width + '×' + height;
    await page.setViewportSize({ width, height });
    await page.goto(file);
    if (await page.locator('[data-do="skipIntro"]').count()) await tap('skipIntro');
    await tap('map');
    await tap('island:9');
    await sheet.waitFor();
    assert.equal(await trial.isDisabled(), completed < 26, screen);
    assert.equal(await faces.count(), 3, screen);
    await faces.evaluateAll(images => Promise.all(images.map(img => img.decode())));
    const labels = await faces.evaluateAll(images => images.map(img => {
      const s = getComputedStyle(img);
      const hidden = s.filter.includes('brightness(0') && Number(s.opacity) < 1;
      return [img.alt, hidden];
    }));
    assert.deepEqual(labels, completed < 27 ? Array(3).fill(['神秘首领', true]) :
      [['金砂狮卫', false], ['幻雾星母', false], ['天穹星龙', false]], screen);

    const blocked = await sheet.evaluate(el => {
      const panel = el.getBoundingClientRect();
      const misses = [];
      if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) misses.push('选关页需滚动');
      for (const b of el.querySelectorAll('button')) {
        const r = b.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        // 关闭键的 ::after 额外延展了热区，只检查可见按钮的边界和真实命中。
        if (!b.contains(hit) || r.left < panel.left || r.right > panel.right ||
            r.top < panel.top || r.bottom > panel.bottom ||
            (b.dataset.do !== 'close' && b.scrollWidth > b.clientWidth + 1)) misses.push(b.dataset.do);
      }
      const line = el.querySelector('.chief-line');
      const left = line.previousElementSibling.getBoundingClientRect().right;
      const right = line.nextElementSibling.getBoundingClientRect().left;
      for (const img of line.children) {
        const r = img.getBoundingClientRect();
        if (r.width < 1 || r.left < left || r.right > right) misses.push('头像与关卡文字或星章重叠');
      }
      return misses;
    });
    assert.deepEqual(blocked, [], screen);
    const r = await faces.nth(1).boundingBox();
    await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
    if (completed < 26) {
      assert.ok(await sheet.isVisible(), screen);
      assert.equal(await page.locator('#world').count(), 0, screen);
    } else {
      await page.locator('.field #world').waitFor();
      assert.match(await page.locator('.level-info > b').textContent(), /9-3/, screen);
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = engine ? await webkit.launch({ executablePath: engine }) : await chromium.launch({ channel: 'chrome' });
  try {
    for (const completed of [25, 26, 27]) await check(browser, completed);
    console.log('通过第九岛试炼关 3 种解锁状态、6 种横竖屏尺寸的头像和点按检查。');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
