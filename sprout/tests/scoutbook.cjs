// node sprout/tests/scoutbook.cjs index.html
// 空白、部分发现和全部发现新增小怪时，翻页和查看详情都不能自行解锁。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const engine = process.env.SPROUT_WEBKIT;

async function check(browser) {
  const page = await browser.newPage({
    viewport: { width: 874, height: 358 }, hasTouch: true, isMobile: true,
    offline: !engine, reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(6000);
  const tap = selector => page.locator(selector).tap();
  const read = () => page.evaluate(() => {
    const { owned, gear, expedition, checkpoint, voyage } = JSON.parse(localStorage.getItem('starseed.v1') || '{}');
    return { owned, gear, expedition, checkpoint, voyage };
  });
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await tap('[data-do="skipIntro"]');
  await tap('.home-nav [data-do="more"]');
  await tap('.more-grid [data-do="atlas"]');
  const before = await read();
  await tap('.atlas-tabs [data-page="1"]');
  assert.equal(await page.locator('.atlas-tabs button').count(),3);
  assert.equal(await page.locator('.atlas-counter b').innerText(),'0 / 24');
  await tap('[data-flip-monsters]');
  assert.equal(await page.locator('.set1 button').count(), 12);
  const list = await page.evaluate(() => SproutScouts.list.map(({ id, gear, name, level, part, tip }) => {
    const w = SproutForge.get(gear);
    return { id, gear, name, level, part, tip, weapon: w.name };
  }));
  async function checkHidden(count) {
    const locked = page.locator('.set1 .mystery');
    assert.equal(await locked.count(), count);
    assert.equal(await locked.locator('i svg').count(), count);
    assert.deepEqual(await locked.allTextContents(), Array(count).fill('？'));
    const shadows = locked.locator('img.silhouette');
    assert.equal(await shadows.count(), count);
    assert.ok(await shadows.evaluateAll(images => images.every(img => {
      const style = getComputedStyle(img);
      return style.filter.includes('brightness(0') && Number(style.opacity) < 1;
    })));
  }
  async function checkSecret() {
    assert.equal(await page.locator('.atlas-cap h3').textContent(), '神秘小怪');
    assert.equal(await page.locator('.atlas-cap small').textContent(), '尚未遇见');
    assert.equal(await page.locator('.atlas-portrait img.silhouette').count(), 1);
    assert.equal(await page.locator('[data-scout], .scout-loot').count(), 0);
  }
  async function openWithSightings(found) {
    const seen = Object.fromEntries(found.map(m => [m.id, { island: Math.ceil(m.level / 3), count: 1 }]));
    await page.evaluate(seen => localStorage.setItem('starseed.v1', JSON.stringify({
      v: 1, muted: true, autoFull: false, facts: {}, expedition: { seen },
      levels: Object.fromEntries(Array.from({length: 27}, (_, i) => [i + 1, 3])),
    })), seen);
    await page.reload();
    await tap('.home-nav [data-do="more"]');
    await tap('.more-grid [data-do="atlas"]');
    await tap('.atlas-tabs [data-page="1"]');
    assert.equal(await page.locator('.atlas-counter b').innerText(), found.length + ' / 24');
    return read();
  }
  await checkHidden(12);
  for (const i of list.keys()) {
    await tap('.set1 [data-tile="' + (12+i) + '"]');
    await checkSecret();
  }
  await tap('.atlas [data-do="close"]');
  assert.deepEqual(await read(), before);

  const partial = await openWithSightings(list.slice(0,1));
  assert.equal(await page.locator('.atlas-cap h3').textContent(), list[0].name);
  await checkHidden(11);
  await tap('.set1 [data-tile="13"]');
  await checkSecret();
  assert.equal(await page.locator('.set1 .found').textContent(), list[0].name);
  await checkHidden(11);
  await tap('[data-flip-monsters]');
  await checkHidden(12);
  await tap('[data-flip-monsters]');
  await checkHidden(11);
  await tap('.atlas [data-do="close"]');
  assert.deepEqual(await read(), partial);

  const all = await openWithSightings(list);
  for (const [i, scout] of list.entries()) {
    const selector = '.set1 [data-tile="' + (12+i) + '"]';
    assert.equal(await page.locator(selector).textContent(), scout.name);
    await tap(selector);
    assert.equal(await page.locator(selector).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.atlas-cap h3').textContent(), scout.name);
    assert.equal(await page.locator('.atlas-cap p').textContent(), scout.tip);
    assert.ok((await page.locator('.scout-loot').textContent()).includes(scout.weapon));
    const island = Math.ceil(scout.level / 3);
    const lane = island + '-' + ((scout.level - 1) % 3 + 1) + ' · 第 ' + scout.part + ' 段';
    assert.ok((await page.locator('.atlas-cap small').textContent()).includes(lane));
    await page.waitForFunction(id => {
      const el = document.querySelector('canvas[data-scout="' + id + '"]');
      return el && el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(v => v);
    }, scout.gear);
  }
  for (const [width, height] of [[320,568], [390,844], [568,320], [480,233], [1280,720], [874,358]]) {
    await page.setViewportSize({width,height});
    await tap('[data-flip-monsters]');
    assert.equal(await page.locator('.atlas-tiles .mystery').count(), 12);
    await tap('[data-flip-monsters]');
    assert.equal(await page.locator('.atlas-cap h3').textContent(), list[0].name);
    const fits = await page.locator('.sheet.atlas').evaluate(sheet =>
      sheet.scrollWidth <= sheet.clientWidth + 1 && sheet.scrollHeight <= sheet.clientHeight + 1 &&
      [...sheet.querySelectorAll('button')].every(button => {
        const r = button.getBoundingClientRect();
        return button.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
      }),
    );
    assert.ok(fits, '所有小怪和页签应当直接可点 ' + width + '×' + height);
  }
  await tap('.atlas [data-do="close"]');
  assert.deepEqual(await read(), all);
  assert.deepEqual(errors, []);
  console.log('通过十二种新增小怪的逐只解锁、关段提示、横竖屏点按和存档保护。');
}
(async () => {
  const browser = engine ? await webkit.launch({ executablePath: engine }) : await chromium.launch({ channel: 'chrome' });
  try {
    await check(browser);
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
