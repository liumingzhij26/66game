// node sprout/tests/actiongame.cjs [index.html]
// 临时离线浏览器，只推进画面帧。测试通过按钮、移动和答题推进，不预写存档。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('./browser.cjs');

async function test(page) {
  const file = process.argv[2] ? resolve(process.argv[2]) : resolve(__dirname, '../index.html');
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (req) => {
    if (/^https?:/i.test(req.url())) errors.push('出现外部请求 ' + req.url());
  });
  page.setDefaultTimeout(5000);
  await page.addInitScript(() => {
    const queue = new Map();
    let seq = 0;
    let now = performance.now();
    window.requestAnimationFrame = (fn) => {
      queue.set(++seq, fn);
      return seq;
    };
    window.cancelAnimationFrame = (id) => queue.delete(id);
    window.runFrames = (ms) => {
      while (ms > 0 && queue.size) {
        const step = Math.min(ms, 100);
        now += step;
        ms -= step;
        for (const id of [...queue.keys()]) {
          const fn = queue.get(id);
          queue.delete(id);
          if (fn) fn(now);
        }
      }
    };
  });
  const advance = (ms) => page.evaluate((ms) => window.runFrames(ms), ms);
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const checkpoint = async () => (await read()).checkpoint;
  const click = (name) =>
    page.evaluate((name) => {
      const button = document.querySelector('[data-do="' + name + '"]');
      if (!button || button.disabled || button.closest('[inert]')) throw Error('找不到可用按钮 ' + name);
      button.click();
    }, name);
  const wait = (selector) =>
    page.waitForFunction((s) => !!document.querySelector(s), selector, { polling: 20 });
  async function start(action = 'start') {
    await click(action);
    await wait('[data-do="auto"][aria-pressed]');
    await advance(1);
    assert.equal(await page.locator('.life-tray').count(), 1);
    assert.ok((await page.locator('#gearName').textContent()).trim());
    assert.equal(await page.locator('[data-do="attack"]').count(), 1);
  }
  async function hold(key, ms) {
    await page.keyboard.down(key);
    await advance(ms);
    await page.keyboard.up(key);
  }
  async function retry(reason) {
    await wait('[data-do="retryLevel"]');
    const lost = await read();
    assert.equal(lost.checkpoint.lost, reason);
    assert.ok(lost.checkpoint.coins.length > 0);
    await start('retryLevel');
    const revived = await read();
    assert.ok(!revived.checkpoint.lost);
    assert.equal(revived.checkpoint.battle.hp, 3);
    assert.equal(revived.checkpoint.idx, 0);
    assert.deepEqual(revived.checkpoint.coins, lost.checkpoint.coins, '重来后不能重复捡已收集的星星');
    assert.equal(revived.stars, lost.stars);
  }
  await page.goto(pathToFileURL(file).href);
  await click('skipIntro');
  await start();
  const starter = await page.locator('#gearName').textContent();
  await advance(100);
  await wait('.field[data-coach="right"]');
  await hold('ArrowRight', 750);
  await wait('.field[data-coach="jump"]');
  assert.equal((await checkpoint()).battle.gear, 0, '过沟前先学跳跃，不会在悬崖边换装');
  await hold('ArrowRight', 2000);
  await wait('.field[data-coach="rescue"]');
  assert.equal((await checkpoint()).battle.hp, 3);
  await click('pause');
  const safeGround = (await checkpoint()).position;
  assert.equal(safeGround.tile, 0, '存档只记录真实平台，不记录救援云');
  await click('resume');
  await page.keyboard.press('Space');
  await advance(1400);
  await wait('.field[data-coach="attack"]');
  const picked = (await checkpoint()).battle;
  assert.ok(picked.gear > 0 && picked.gear < 5);
  assert.equal(picked.picked[0], picked.gear);
  const upgrade = await page.locator('#gearName').textContent();
  assert.notEqual(upgrade, starter, '走到发光道具上应立即更换装备');
  await page.keyboard.press('k');
  assert.equal((await checkpoint()).battle.gear, 0);
  assert.equal(await page.locator('#gearName').textContent(), starter);
  await click('cycle');
  assert.equal((await checkpoint()).battle.gear, picked.gear);
  assert.equal(await page.locator('#gearName').textContent(), upgrade);
  // 落稳后有短暂保护；继续不反击会消耗爱心并阵亡。
  await advance(3200);
  const hp = (await checkpoint()).battle.hp;
  assert.ok(hp > 0 && hp < 3, '受击后应减少生命，不能瞬间清空');
  await advance(8000);
  await retry('hurt');
  console.log('通过新手引导、救援云、单键过沟、落地拾取与耗尽爱心重来');
  // 第二次尝试自行跳过第一道沟。
  await page.keyboard.down('ArrowRight');
  await advance(650);
  await page.keyboard.press('Space');
  await advance(1000);
  await page.keyboard.up('ArrowRight');
  await advance(200);
  await wait('.field[data-coach="attack"]');
  assert.equal((await checkpoint()).battle.gear, picked.gear);
  await hold('j', 1800);
  const won = (await checkpoint()).battle;
  assert.ok(won.defeated.includes(0), '手动长按攻击后第一只小怪应退场');
  await page.reload();
  await start();
  assert.deepEqual((await checkpoint()).battle, won, '刷新应保留拾取、生命和已击败的小怪');
  console.log('通过拾取武器、键盘和屏幕换装、手动攻击与刷新续玩');

  async function reachBoss(retryFirstChest = false) {
    if ((await page.locator('[data-do="auto"]').getAttribute('aria-pressed')) !== 'true') await click('auto');
    for (let i = 0; i < 5; ++i) {
      await advance(9500);
      const cp = await checkpoint();
      assert.deepEqual([cp.n, cp.idx, cp.atGate], [1, i, true], '自动战斗应停在下一道题');
      assert.equal(cp.coins.length, (i + 1) * 5);
      assert.equal(new Set(cp.coins).size, cp.coins.length);
      const q = cp.qs[i];
      const familiar = i === 0 && (await read()).facts[q.key]?.first > 0;
      await click('answer:' + q.options.indexOf(q.answer));
      if (familiar) assert.equal((await checkpoint()).idx,1,'重玩首箱答对直接续跑');
      else await click('continue');
      if (retryFirstChest && i === 0) {
        const first = await read();
        assert.equal(first.facts[q.key].total, 1);
        await click('auto');
        await hold('ArrowRight', 3200);
        await retry('fall');
        assert.equal(await page.locator('.field[data-coach]').count(), 0, '已开过首箱的玩家重来时不重复教学');
        await click('auto');
        await advance(9500);
        const before = await read();
        assert.equal(before.checkpoint.idx, 0);
        assert.deepEqual(before.checkpoint.qs[0], q);
        await click('answer:' + q.options.indexOf(q.answer));
        const again = await read();
        assert.equal(again.stars, before.stars, '重答同一宝箱不能重复获得星星');
        assert.deepEqual(again.facts, first.facts, '重答同一宝箱不能重复计算口诀熟练度');
        assert.equal(again.checkpoint.idx,1,'已领奖的熟题也应直接回到跑道');
        console.log('通过本关重来后的宝箱奖励和口诀熟练度去重');
      }
    }
    await wait('[data-do="auto"][aria-pressed]');
    const cp = await checkpoint();
    assert.deepEqual(
      [cp.idx, cp.boss, cp.remaining, cp.battle.hp],
      [4, true, 3, 3],
      '答完五题应满血进入首领战',
    );
    assert.equal(await page.locator('.victory').count(), 0);
  }
  await reachBoss(true);
  if ((await page.locator('[data-do="auto"]').getAttribute('aria-pressed')) === 'true') await click('auto');
  const preBoss = await read();
  await advance(18000);
  await wait('[data-do="retryFlag"]');
  const fell = await read();
  assert.equal(fell.checkpoint.lost, 'hurt');
  assert.equal(fell.gold, 0);
  await start('retryFlag');
  const back = await read();
  assert.equal(back.checkpoint.boss, true);
  assert.equal(back.checkpoint.battle.hp, 3);
  assert.equal(back.checkpoint.remaining, 3);
  assert.deepEqual(back.facts, preBoss.facts, '首领战复活不应重答已完成的题');
  assert.equal(back.stars, preBoss.stars);
  // 每次只推进一小段时间，看到首领少一格血就松手，防止一次攻击直接结算整场。
  for (const remaining of [2, 1, 0]) {
    await page.keyboard.down('j');
    let hp = remaining + 1;
    for (let tick = 0; tick < 80 && hp > remaining; tick++) {
      await advance(100);
      const cp = await checkpoint();
      assert.ok(!cp?.lost, '持续反击时六六应能打赢第一关首领');
      hp = cp ? cp.remaining : 0;
    }
    await page.keyboard.up('j');
    assert.equal(hp, remaining, '首领每次受击只应少一格血');
    if (hp === 2) {
      const before = await read();
      await page.reload();
      await start();
      const after = await read();
      assert.equal(after.checkpoint.boss, true);
      assert.equal(after.checkpoint.remaining, 2, '首领战刷新后要保留战斗进度');
      assert.equal(after.checkpoint.battle.hp, before.checkpoint.battle.hp);
      assert.equal(after.gold, before.gold);
      assert.equal(after.stars, before.stars);
      assert.deepEqual(after.facts, before.facts);
      assert.equal(await page.locator('[data-do="auto"]').getAttribute('aria-pressed'), 'false');
    }
  }
  await advance(2000);
  await wait('.victory');
  const result = await read();
  assert.equal(result.checkpoint, null);
  assert.equal(result.stars, 35);
  assert.equal(result.levels[1], 3);
  assert.ok(result.gold >= 20, '首关奖励要足够买第一把武器');
  assert.equal(result.gear, 0);
  assert.ok(
    [1, 2, 3, 4].every((id) => !result.owned.includes(id)),
    '路上试用的武器不能直接变成永久装备',
  );
  assert.equal(await page.locator('.victory .level-reward').count(), 1);
  console.log('通过五个宝箱、手动首领战、逐次扣血、首领战续玩与通关奖励');

  await click('journal');
  await click('shop');
  await click('forge:classic');
  await click('buy:1');
  const purchased = await read();
  assert.ok(purchased.gold >= 0 && purchased.gold < result.gold);
  assert.ok(purchased.owned.includes(1));
  assert.equal(purchased.gear, 1);
  assert.equal(purchased.stars, result.stars, '购买武器只能扣除金币');
  assert.equal(await page.locator('[data-do="buy:1"]:enabled').count(), 0, '已购买的武器不能重复扣款');
  await click('close');
  await wait('.victory:not([inert] *)');
  await click('journal');
  await start('level:1');
  assert.equal((await checkpoint()).battle.gear, 1, '已购买的武器应能带到下一轮冒险');
  await reachBoss();
  await advance(30000);
  await wait('.victory');
  const replay = await read();
  assert.equal(replay.checkpoint, null);
  assert.ok(replay.gold > purchased.gold && replay.gold - purchased.gold < result.gold, '重玩应获得较少的金币');
  assert.equal(await page.locator('.victory .level-reward').count(), 0, '重复闯关不应再次升级');
  assert.equal(Object.keys(replay.levels).length, 1);
  await click('home');
  await page.reload();
  assert.equal((await read()).gold, replay.gold);
  await click('shop');
  await click('forge:classic');
  assert.ok((await read()).owned.includes(1));
  assert.equal(await page.locator('[data-do="equip:1"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('[data-do="buy:2"]').isDisabled(), true);
  await click('close');
  await click('map');
  await click('island:1');
  assert.match(await page.locator('.advanced-lock').innerText(), /9 × 19.*27/);
  assert.deepEqual(errors, []);
  console.log('通过金币购买、装备继承、自动击败首领及重复通关奖励');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await test(await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true }));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
