// node sprout/tests/forge.cjs [index.html]。用独立浏览器存档走一遍试招、进化、购买和关内换装。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const engine = process.env.SPROUT_WEBKIT;

async function play(browser) {
  const page = await browser.newPage({
    viewport: { width: 874, height: 358 }, hasTouch: true, isMobile: true, offline: !engine, reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route(/^https?:/i, r => { errors.push(r.request().url()); return r.abort(); });
  await page.addInitScript(() => {
    if (!localStorage.getItem('starseed.v1')) localStorage.setItem('starseed.v1', JSON.stringify({
      v: 1, levels: {}, facts: {}, owned: [0], gear: 0, gold: 150, autoFull: false, muted: true, reduced: true,
    }));
    const frames = new Map();
    let now = 0, next = 0;
    window.requestAnimationFrame = fn => { frames.set(++next, fn); return next; };
    window.cancelAnimationFrame = id => frames.delete(id);
    window.advance = count => {
      while (count-- > 0) {
        now += 50;
        for (const [key, fn] of [...frames]) if (frames.delete(key)) fn(now);
      }
    };
  });

  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const tap = (action, scope = '') => page.locator(scope + '[data-do="' + action + '"]').tap();
  const text = s => page.locator(s).innerText();
  const wait = selector => page.waitForFunction(s => !!document.querySelector(s), selector, { polling: 15 });
  const advance = count => page.evaluate(n => window.advance(n), count);
  async function snap(id) {
    if (!process.env.SPROUT_SHOTS || engine) return;
    await page.waitForTimeout(150);
    await page.screenshot({
      path: resolve(process.env.SPROUT_SHOTS, 'forge-' + id + '.png'),
      mask: [page.locator('.star-photo,.real-photo')],
    });
  }
  async function layout(width, height) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h &&
      document.querySelector('#app').clientHeight === h, [width, height], { polling: 20 });
    const blocked = await page.evaluate(async () => {
      const sheet = document.querySelector('.sheet.forge');
      await document.fonts.ready;
      await Promise.all([...sheet.querySelectorAll('img')].map(img => img.decode()));
      const failures = [];
      for (const node of sheet.querySelectorAll('button,.forge-stage,.forge-desc,.forge-count,.forge-wallet')) {
        const r = node.getBoundingClientRect();
        const target = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (!r.width || !r.height || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight ||
          (node.matches('button:enabled') && target?.closest('button') !== node)) {
          failures.push(node.dataset.do || node.className);
        }
      }
      for (const node of [sheet, sheet.querySelector('.forge-side'), sheet.querySelector('.forge-collection')]) {
        if (node.scrollHeight > node.clientHeight + 2 || node.scrollWidth > node.clientWidth + 2)
          failures.push('溢出 ' + node.className + ' ' + node.scrollWidth + '×' + node.scrollHeight +
            ' > ' + node.clientWidth + '×' + node.clientHeight);
      }
      return failures;
    });
    await snap(width + '-' + (await page.locator('.classics').count() ? 'classic' : 'new'));
    assert.deepEqual(blocked, [], '横竖屏按钮与内容均应完整显示 ' + width + '×' + height + ' ' + blocked);
  }

  await page.goto(pathToFileURL(resolve(process.argv[2] || 'sprout/index.html')).href);
  await tap('skipIntro');
  await tap('shop');
  assert.equal(await page.locator('.forge-tile').count(), 12);
  assert.equal(await text('.forge-buy'), '免费领取');
  for (const size of [[320, 568], [568, 320], [1280, 720], [874, 358]]) await layout(...size);

  // 只旁听训练场的战斗事件，试招和换装仍然从页面按钮触发。
  await page.evaluate(() => {
    const createBattle = window.createBattle;
    window.createBattle = options => {
      if (!options.training) return createBattle(options);
      const events = window.demoEvents = [];
      return createBattle({ ...options, emit(type, event) {
        events.push({ type, gear: event.gear, count: event.count, slow: event.slow, heal: event.heal, shield: event.shield, link:event.link });
        options.emit(type, event);
      } });
    };
  });
  const baseline = await read();
  const icons = new Set();
  async function demo(id) {
    const title = await text('.forge-desc strong');
    assert.ok(title.length > 0);
    assert.equal(await page.locator('.forge-stage .forge-feature').getAttribute('alt'), title);
    icons.add(await page.locator('.forge-stage .forge-feature').getAttribute('src'));
    await tap('forge:try');
    await wait('.forge-stage.demonstrating canvas');
    assert.equal(await page.locator('.forge-stage canvas').getAttribute('aria-label'), title + '试招');
    await advance(12);
    if (id === 18) await snap('demo');
    await advance(12);
    const events = await page.evaluate(() => window.demoEvents);
    const has = type => events.some(e => e.type === type && e.gear === id);
    assert.ok(has('cast') && (has('hit') || has('defeat')), title + ' 应实际出手并命中 ' + JSON.stringify(events));
    if ([0, 2, 3, 4, 13, 14, 15, 16, 17, 18, 19, 20, 21, 25, 26, 27, 37, 38, 39, 40].includes(id))
      assert.ok(has('rangedHit'), title + ' 应演示远程命中反馈');
    if (id >= 25 && id <= 27)
      assert.equal(events.some(e => e.type === 'rangedHit' && e.link), id !== 25, title + ' 接力爆炸');
    if (id >= 19 && id <= 21) assert.ok(has('freeze'), title);
    if ([8, 18, 36].includes(id)) assert.equal(events.find(e => e.type === 'cast').count, 3);
    if ([11, 12, 16, 17, 18, 20, 21, 25, 26, 27, 32].includes(id)) assert.ok(has('blast'), title);
    if (id === 12) assert.ok(has('chain'), title);
    if (id === 37 || id === 38) {
      const burst = events.filter(e => e.type === 'burst');
      assert.equal(burst.length, 1);
      assert.equal(burst[0].slow, id === 38 ? 3 : 0);
    }
    if (id === 39 || id === 40) {
      const sleep = events.find(e => e.type === 'sleep');
      assert.equal(events.filter(e => e.type === 'sleep').length, 1);
      assert.equal(sleep?.heal, 1);
      assert.equal(sleep.shield, id === 40);
    }
    if (id === 5) {
      const tabs = await page.locator('.forge-tabs').elementHandle();
      await advance(63);
      assert.equal(await page.locator('.forge-stage canvas').count(), 0);
      assert.ok(await tabs.evaluate(el => el.isConnected), '自动收起试招时保留按住的标签');
      assert.equal(await text('.forge-test'), '试招');
    } else if (id === 40 || id < 5) {
      await tap('forge:try');
      assert.equal(await page.locator('.forge-stage canvas').count(), 0);
    }
  }
  const starts = [5, 9, 13, 16, 19, 22, 25, 28, 31, 34, 37, 39];
  for (let id = 5; id <= 40; id++) {
    await tap('forge:' + id, starts.includes(id) ? '.forge-tile' : '.forge-step');
    assert.equal(await page.locator('.forge-stage canvas').count(), 0, '切换时应关闭上一场试招');
    assert.equal(await page.locator('.forge-step[aria-pressed=true]').getAttribute('data-do'), 'forge:' + id);
    await demo(id);
  }
  assert.equal(icons.size, 36);
  const after = await read();
  for (const key of ['owned', 'gear', 'gold', 'stars', 'levels', 'facts', 'checkpoint'])
    assert.deepEqual(after[key], baseline[key], '试招不应改变 ' + key);
  console.log('12 条路线的 36 个形态均有独立图标，逐一实际出手、命中、换招，不改存档');

  const owned = [0];
  async function buy(id, cost, scope = '.forge-buy') {
    const before = await read();
    await tap('buy:' + id, scope);
    owned.push(id);
    const saved = await read();
    assert.equal(saved.gold, before.gold - cost);
    assert.equal(saved.gear, id);
    assert.deepEqual(saved.owned, owned);
    assert.equal((await text('.forge-wallet')).trim(), String(saved.gold));
    assert.equal(await text('.home-nav .wallet'), String(saved.gold));
    assert.equal(await text('.forge-stage b'), starts.includes(id) || id < 5 ? '获得新武器' : '进化成功');
  }
  await tap('forge:9', '.forge-tile');
  await tap('forge:12', '.forge-step');
  assert.equal(await page.locator('.forge-buy').getAttribute('data-do'), 'forge:9', '禁止越级');
  await tap('forge:9', '.forge-buy');
  await buy(9, 0);
  await tap('forge:5', '.forge-tile');
  assert.match(await text('.forge-buy'), /购买\s*10/);
  await tap('forge:9', '.forge-tile');
  for (const [id, cost] of [[10, 20], [11, 40], [12, 60]]) {
    await tap('forge:' + id, '.forge-buy');
    await buy(id, cost);
  }
  assert.equal(await page.locator('.forge-step.known').count(), 4);
  await snap('evolved');
  await tap('forge:5', '.forge-tile');
  await buy(5, 10);
  await tap('forge:classic');
  assert.equal(await page.locator('.forge-old').count(), 5);
  for (const size of [[320, 568], [568, 320], [874, 358]]) await layout(...size);
  await tap('forge:4', '.forge-look');
  assert.equal(await page.locator('.forge-buy').isDisabled(), true);
  await demo(4);
  await buy(1, 20, '.forge-price');
  await tap('forge:new');
  await tap('forge:13', '.forge-tile');
  assert.equal(await page.locator('.forge-buy').isDisabled(), true);
  await tap('forge:12', '.forge-tile');
  await tap('equip:12');
  await tap('close');
  await page.reload();
  await tap('shop');
  const restored = await read();
  assert.deepEqual(restored.owned, owned);
  assert.equal(restored.gold, 0);
  assert.equal(restored.gear, 12);
  assert.equal(await text('.forge-desc strong'), '雷面神锤');
  assert.match(await text('.forge-count'), /5\s*\/\s*36/);
  assert.equal(await page.locator('.forge-step.known').count(), 4);
  console.log('首件任选免费，之后逐级扣币、经典购买、余额不足、刷新保留全部已获得形态');

  await tap('close');
  await tap('start');
  await wait('[data-do=auto][aria-pressed]');
  assert.equal(await text('#gearName'), '雷面神锤');
  await tap('pause');
  await tap('armory');
  await tap('forge:9', '.forge-step');
  await tap('equip:9');
  assert.equal(await text('.forge-equipped'), '已装备');
  await tap('forge:13', '.forge-tile');
  assert.match(await text('.forge-equipped'), /回家可购买/);
  assert.equal(await page.locator('.forge-buy').count(), 0);
  await tap('close');
  await tap('resume');
  await advance(3);
  assert.equal(await text('#gearName'), '栗子重锤');
  const resumed = await read();
  assert.equal(resumed.gear, 9);
  assert.equal(resumed.checkpoint.battle.gear, 9);
  assert.deepEqual(resumed.owned, owned);
  assert.deepEqual(errors, []);
  console.log('暂停中可切回同一路线的早期形态，继续冒险时界面与断点存档一致');
}

(async () => {
  const browser = engine
    ? await webkit.launch(engine === '1' ? {} : { executablePath: engine })
    : await chromium.launch({ channel: 'chrome' });
  try { await play(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
