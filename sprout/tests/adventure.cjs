// node sprout/tests/adventure.cjs [index.html]
// SPROUT_RAINBOW=1 验证默认的彩虹门和宝箱混合路线。
// 使用临时浏览器上下文，只快进动画帧，不写入存档或调用游戏内部接口。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, firefox } = require('./browser.cjs');
const rainbow = process.env.SPROUT_RAINBOW === '1';

async function play(page) {
  const file = process.argv[2] ? resolve(process.argv[2]) : resolve(__dirname, '../index.html');
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.addInitScript(() => {
    const frames = new Map();
    let id = 0,
      now = 0;
    window.requestAnimationFrame = (fn) => {
      frames.set(++id, fn);
      return id;
    };
    window.cancelAnimationFrame = (key) => frames.delete(key);
    window.playTo = (selector, limit) => {
      const phases = [];
      for (let i = 0; i < limit && !document.querySelector(selector); i++) {
        if (selector !== '.problem') {
          const { checkpoint: cp } = JSON.parse(localStorage.getItem('starseed.v1'));
          if (cp?.lost) throw Error('自动战斗不应败给首领');
          if (cp?.boss && cp.remaining > 0) phases[cp.wave] = Math.max(phases[cp.wave] || 0, cp.remaining);
        }
        const queue = [...frames.keys()];
        now += 120;
        for (const key of queue) {
          const fn = frames.get(key);
          frames.delete(key);
          if (fn) fn(now);
        }
      }
      if (!document.querySelector(selector)) throw Error('自动前进未抵达 ' + selector);
      return phases;
    };
  });

  const click = (action) =>
    page.evaluate((action) => {
      const btn = document.querySelector(`[data-do="${action}"]`);
      if (!btn || btn.disabled || btn.closest('[inert]')) throw Error('找不到可用按钮 ' + action);
      btn.click();
    }, action);
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  async function choosePlate(before) {
    const dishes = await page.locator('.plates-sheet .plate-dish').evaluateAll(plates =>
      plates.map(p => p.querySelectorAll('use[href="#plate-peach"]').length));
    assert.ok(dishes.length >= 2);
    const same = new Set(dishes).size === 1;
    const [a,b] = same ? [dishes.length,dishes[0]] : dishes;
    const stem = await page.locator('.plate-stem').textContent();
    assert.equal(stem, same ? `${a} 盘桃子，每盘 ${b} 个` : `一盘有 ${a} 个桃子，另一盘有 ${b} 个`);
    const expression = a + (same ? ' × ' : ' + ') + b;
    const choices = await page.locator('.plate-op').allTextContents();
    const index = choices.findIndex(text => text.endsWith(expression));
    assert.notEqual(index,-1);
    await click('platePick:' + index);
    assert.equal(await page.locator('.plate-result').textContent(),
      expression + ' = ' + dishes.reduce((sum,n) => sum+n,0) + ' 个');
    await click('plateNext');
    assert.equal(await page.locator('.quiz .problem').count(),1);
    const after = await save();
    assert.equal(after.post.plate,before.post.plate+1);
    assert.deepEqual(after.checkpoint,{...before.checkpoint,plateSeen:before.checkpoint.idx},
      '辨析题不能推进宝箱、改变奖励或题目');
    for (const key of ['facts','recalls','trail','stars','gold','best'])
      assert.deepEqual(after[key],before[key],'辨析题不能计入口算或奖励 ' + key);
  }
  const ready = () =>
    page.waitForFunction(() => !!document.querySelector('[data-do="auto"][aria-pressed="true"], .quiz, .machine-host, .bridge-quest'), null, {
      polling: 10,
      timeout: 5000,
    });
  async function resume(selector) {
    const before = await save();
    await page.reload();
    await click('start');
    await ready();
    assert.equal(await page.locator(selector).count(), 1);
    const reloaded = await save();
    assert.deepEqual({ ...reloaded, days: null, solveDays: null }, { ...before, days: null, solveDays: null }, '刷新后不应重复计分或重抽题目');
  }

  await page.goto(pathToFileURL(file).href);
  await click('skipIntro');
  assert.equal(await save(), null);
  await click('settings');
  await click('toggle:auto');
  if (!rainbow) await click('toggle:rainbow');
  assert.equal((await save()).rainbow, rainbow);
  await click('close');
  const expected = {};
  let flips = 0,
    bosses = 0,
    gates = 0,
    gold = 0;
  for (let n = 1; n <= 27; n++) {
    await click(n === 1 ? 'start' : 'level:' + n);
    await ready();
    const slots = (await save()).checkpoint.rain.slots;
    const gateCount = !rainbow || n === 1 ? 0 : n === 4 || n === 7 ? 1 : 2;
    assert.equal(slots.filter(Boolean).length, gateCount, '教学、机关和星桥要保留');
    const previous = gates;
    for (let i = 0; i < 5; i++) {
      const bridge = n === 7 && i === 3;
      const slot = slots[i];
      const treasure = n % 3 === 2 && i === 4;
      await page.evaluate(sel => window.playTo(sel, 120), slot ? '.rainbow-run [data-lane]' : bridge ? '.bridge-quest' :
        treasure ? '.plates-sheet, .problem' : '.problem');
      const state = await save();
      const cp = state.checkpoint;
      assert.deepEqual([cp.n, cp.idx, cp.atGate, cp.first], [n, i, !slot, i], '第 ' + n + ' 关题目顺序有误');
      if (i && slots[i-1]) assert.equal(cp.rain.results[i-1], 'hit', '上一道彩虹门应记录独立答对');
      const sightings = cp.discoveries.filter(id => Math.floor(id / 8) === i);
      const extra = n === 1 && i < 2 ? 0 : n >= 19 && (i === 2 || i === 4) ? 2 : 1;
      assert.equal(sightings.length, (n % 3 ? 2 : 3) + extra,
        `第 ${n} 关第 ${i+1} 段遇见的小怪有遗漏，已记录 ${sightings}`);
      assert.deepEqual(
        cp.coins,
        Array.from({ length: (i + 1) * 5 }, (_, j) => j),
      );
      assert.equal(state.stars, (n - 1) * 35 + 7 * i + 5 + gates * 3);
      const q = cp.qs[i];
      assert.equal(q.answer, q.kind === 'missing' ? q.b : q.a * q.b);
      expected[q.key] = (expected[q.key] || 0) + 1;
      if (slot) {
        assert.equal(cp.rain.results[i], null, '未点选不能结算彩虹门');
        const math = (await page.locator('.rainbow-math').innerText()).replace(/\s/g, '');
        assert.equal(math, q.equation.replace('□', '?').replace(/\s/g, ''), '题牌须正确区分求积和找因数');
        const choices = (await page.locator('.rainbow-run [data-lane]').allTextContents()).map(Number);
        assert.equal(choices.length, 2);
        assert.equal(choices.indexOf(q.answer), slot.correct);
        await page.keyboard.press(String(slot.correct + 1));
        gates++;
        continue;
      }
      if (q.kind === 'memory') {
        if (!flips) await resume('[data-do="flip"]');
        assert.equal(await page.locator('.choice:disabled').count(), 3);
        await click('flip');
        assert.deepEqual(await page.locator('.choice b').allTextContents(), ['?', '?', '?']);
        flips++;
      }
      const machine = page.locator('.machine-host');
      if (treasure && q.kind === 'story' && !await machine.count()) {
        assert.equal(await page.locator('.plates-sheet').count(),1);
        await choosePlate(state);
      }
      if (await machine.count()) {
        const id = Number(await machine.getAttribute('data-island'));
        assert.equal(id, Math.ceil(n/3));
        const move = {3:1,4:2,5:3,6:6,9:2}[id];
        if (move) {
          await page.locator('[data-mx="move:' + move + '"]').evaluate(el=>el.click());
          assert.equal((await save()).checkpoint.machine.move, move);
          await resume('.machine-host[data-step="solve"]');
        }
      }
      if (bridge) {
        await page.locator('.bridge-quest .br-choice').filter({hasText:/^12$/}).evaluate(el=>el.click());
        assert.equal(await page.locator('.br-crossed .lit').count(),12);
        await resume('.br-crossed [data-do="continue"]');
        assert.equal(await page.locator('.br-crossed .lit').count(),12);
      } else await click('answer:' + q.options.indexOf(q.answer));
      const scored = await save();
      assert.equal(scored.stars, state.stars + 2);
      assert.equal(scored.checkpoint.earned, 7 * (i + 1) + (gates - previous) * 3);
      if (scored.checkpoint.idx === i + 1) {
        assert.ok([0,1,3].includes(i) && ['calc','array'].includes(q.kind) && state.facts[q.key]?.first>0,
          '只允许已独立答对过的普通题直接回到跑道');
        assert.equal(scored.checkpoint.atGate,false);
        assert.equal(await page.locator('#layer .sheet, #view[inert]').count(),0);
        continue;
      }
      assert.equal(await page.locator(bridge ? '.br-crossed' : '.reward').count(), 1);
      if (n === 3 && i === 4) await resume('.reward');
      const fly = i === 2 && n % 2 === 0;
      await click(fly ? 'cloudPath' : 'continue');
      if (i === 2) {
        const route = (await save()).checkpoint;
        assert.equal(route.power, fly ? 'wing' : 'magnet');
        assert.equal(route.route, route.power);
      }
    }
    // 第五个宝箱答对后必须继续击败 1～3 波首领，各波各有 3～5 格生命。
    const waves = Math.ceil(n / 9);
    const life = waves + 2;
    const battle = (await save()).checkpoint;
    assert.deepEqual(
      [battle.n, battle.idx, battle.boss, battle.wave, battle.remaining, battle.battle.hp],
      [n, 4, true, 0, life, 3],
      '第 ' + n + ' 关首领初始状态有误',
    );
    await ready();
    let phases = [];
    if (n === 19) {
      phases = await page.evaluate(() => window.playTo('.boss-meter[data-wave="2"]', 250));
      const between = await save();
      assert.equal(between.gold, gold + 30);
      assert.equal(between.checkpoint.wave, 1);
      await resume('.boss-meter[data-wave="2"]');
    }
    // 每波最多推进 250 帧（30 秒），给连招和护盾后的反击留出时间。
    const rest = await page.evaluate((count) => window.playTo('.victory', 250 * count), waves - phases.length);
    for (let w = phases.length; w < rest.length; w++) phases[w] = rest[w];
    assert.deepEqual(phases, Array(waves).fill(life), '第 ' + n + ' 关每波首领都应有完整血量');
    bosses += phases.length;
    const cleared = await save();
    assert.equal(cleared.checkpoint, null);
    assert.equal(cleared.stars, n * 35 + gates * 3);
    assert.equal(cleared.gateChain, gates % 5, '彩虹门的连对进度应能跨关继续');
    assert.equal(Object.keys(cleared.levels).length, n);
    assert.equal(cleared.levels[n], 3);
    assert.ok(Number.isInteger(cleared.gold) && cleared.gold > gold, '第 ' + n + ' 关应获得金币');
    assert.equal(cleared.gold - gold, waves * (15 + 5 * waves), '金币应逐个首领结算，不多发也不漏发');
    gold = cleared.gold;
    assert.equal(await page.locator('.victory .level-reward').count(), 1);
    assert.equal(await page.locator('.victory .medals .icon:not(.unlit)').count(), 3);
    assert.equal(await page.locator('.victory .real-photo').count(), 1);
    if (n % 3 === 0)
      console.log('第 ' + n / 3 + ' 座岛通关，累计 ' + cleared.stars + ' 颗星星、' + gold + ' 金币');
  }
  assert.match(await page.locator('.victory h2').innerText(), /九座浮岛/);
  await click('map');
  assert.equal(await page.locator('.island:not(.locked)').count(), 9);
  await page.reload();
  const final = await save();
  assert.equal(final.best, 5);
  assert.deepEqual(final.machines, [1,2,3,4,5,6,7,8,9]);
  assert.equal(final.buddyFacts.length, 9);
  assert.equal(new Set(final.buddyFacts).size, 9);
  assert.equal(Object.keys(final.expedition.seen).length,24);
  assert.equal(Object.values(final.expedition.seen).reduce((sum,c)=>sum+c.count,0),466);
  assert.equal(gates, rainbow ? 50 : 0);
  assert.equal(final.stars, 945 + gates * 3);
  assert.equal(final.gold, gold);
  assert.equal(bosses, 54);
  assert.equal(Object.keys(final.facts).length, 45);
  assert.equal(flips, 18);
  for (const [key, total] of Object.entries(expected)) {
    assert.deepEqual(final.facts[key], { total, first: total, streak: total, miss: 0 });
  }
  await click('report');
  assert.match(await page.locator('.trophy').innerText(), /81\s*\/\s*81/);
  assert.deepEqual((await page.locator('.stats b').allTextContents()).slice(0, 2), ['135', '100%']);
  await click('award');
  assert.equal(await page.locator('.diploma .real-photo').count(), 1);
  assert.equal(await page.locator('.diploma h4 b').innerText(), '六六');
  assert.equal(await page.locator('.postmarks img').count(), 9);
  await page.evaluate(
    () =>
      (window.print = () => {
        window.printed = true;
      }),
  );
  await click('print');
  assert.equal(await page.evaluate(() => window.printed), true);
  assert.deepEqual(errors, []);
  console.log(`通过 27 关、54 波首领、${gates} 道彩虹门、${135-gates} 个宝箱、18 次翻牌、星桥、分路、伙伴成长、断点恢复、45 句口诀、金币和 81 枚星章核对。`);
}

(async () => {
  const browser = process.env.SPROUT_FIREFOX
    ? await firefox.launch()
    : await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await play(await browser.newPage({ viewport: { width: 960, height: 540 }, offline: true }));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
