// node sprout/tests/boss-mobile.cjs [index.html]
// 临时离线手机横屏。首个触点始终按住攻击，第二个触点按画面提示跳跃。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('./browser.cjs');

async function test(page, scenario) {
  const level = scenario === 'bridge' ? 7 : 27;
  const assisted = scenario === 'slow';
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(16000);
  await page.addInitScript(({ level, assisted, scenario }) => {
    // 先让游戏生成真实题目和装备，再从五题已答完的断点开始。
    const key = 'starseed.v1';
    const save = JSON.parse(localStorage.getItem(key)) || {
      v: 1,
      levels: Object.fromEntries(Array.from({ length: level - 1 }, (_, i) => [i + 1, 3])),
      facts: {},
      muted: true,
    };
    if (level === 7) save.controls = { large: true, autoAttack: true, opacity: 0 };
    if (save.checkpoint && !save.checkpoint.boss) {
      // 固定标准蓄力时间，排除两次落败后自动延长蓄力的影响。
      if (assisted) save.expedition.mode = 2;
      Object.assign(save.checkpoint, {
        idx: 4,
        first: 5,
        streak: 5,
        earned: 10,
        paid: [2, 2, 2, 2, 2],
        boss: true,
        wave: 0,
        remaining: level === 7 ? 3 : 5,
      });
      if (level === 7) save.checkpoint.bridgeLight = true;
      if (scenario === 'counter') {
        save.owned = [0, 5, 9];
        save.gear = save.checkpoint.battle.gear = 5;
        save.gold = 30;
        Object.assign(save.checkpoint, { wave: 1, goldWon: 30, remaining: 1 });
      }
      delete save.checkpoint.position;
      save.stars = 10;
    }
    localStorage.setItem(key, JSON.stringify(save));

    const frames = new Map();
    let id = 0,
      now = 0;
    window.requestAnimationFrame = (fn) => {
      frames.set(++id, fn);
      return id;
    };
    window.cancelAnimationFrame = (key) => frames.delete(key);
    let last;
    window.stepBattle = (limit) => {
      // 以 60 Hz 走时。每次提示改变、扣血、金币结算、触摸即将发生时才回到 Node。
      for (let i = 1; i <= limit; i++) {
        now += 1000 / 60;
        for (const [key, fn] of [...frames]) if (frames.delete(key)) fn(now);
        const meter = document.querySelector('.boss-meter');
        const status = {
          wave: Number(meter?.dataset.wave),
          state: meter?.dataset.state,
          combo: Number(meter?.dataset.combo),
          slow: meter?.dataset.slow,
          hp: meter?.querySelectorAll('.boss-health .full').length,
          lost: !!document.querySelector('[data-do="retryFlag"]'),
          won: !!document.querySelector('.victory'),
        };
        const id = JSON.stringify(status);
        if (last !== id || i === limit) {
          last = id;
          return { ...status, frames: i };
        }
      }
    };
  }, { level, assisted, scenario });
  const button = (name) => page.locator('[data-do="' + name + '"]');
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const start = async (action) => {
    await button(action).evaluate((el) => el.click());
    await page.waitForFunction(() => document.querySelector('[data-do="auto"][aria-pressed="false"]'), null, {
      polling: 20,
    });
  };
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'sprout/index.html')).href);
  await button('skipIntro').evaluate((el) => el.click());
  await start('start');
  assert.equal((await read()).checkpoint.n, level);
  await page.reload();
  await start('start');
  assert.equal((await read()).checkpoint.boss, true);

  if (scenario === 'counter') {
    // 末关第二波最后一次连招，利剑接锤子，全程不跳。反弹和击碎都不自动扣血。
    const until = async selector => {
      const found = await page.evaluate(query => {
        for (let n = 0; n < 300; n++) {
          if (document.querySelector(query)) return true;
          window.stepBattle(1);
        }
        return false;
      }, selector);
      assert.ok(found, '没等到 ' + selector + ' ' + errors.join(' '));
    };
    const call = page.locator('.battle-call');
    for (const result of [/弹回/, /击碎/]) {
      await until('.battle-call[data-defense="now"]');
      assert.match(await call.innerText(), /攻击/);
      await button('attack').tap();
      await until('.battle-call[data-defense="done"]');
      assert.match(await call.innerText(), result);
      const cp = (await read()).checkpoint;
      assert.equal(cp.battle.hp,3);
      assert.equal(cp.remaining,1);
      if (cp.battle.gear === 5) await button('cycle').tap();
    }
    await until('.boss-meter[data-state="open"]');
    await button('attack').tap();
    await until('.boss-meter[data-wave="3"]');
    assert.equal((await read()).gold,60);
    assert.deepEqual(errors, []);
    console.log('横屏触摸利剑弹开三颗飞弹，切锤击碎震波，最后反击只结算一次。');
    return page.close();
  }

  if (scenario === 'bridge') {
    const meter = page.locator('.boss-meter');
    assert.equal(await page.locator('.control-bar.assist-pad').count(), 0);
    async function checkGlow(key) {
      const shown = await button(key).evaluate(el => {
        const ring = getComputedStyle(el,'::before');
        return getComputedStyle(el).opacity === '1' && ring.content !== 'none' && ring.borderStyle === 'solid';
      });
      assert.ok(shown, '当前招式需要点亮 ' + key);
    }
    async function reach(cue) {
      for (let i = 0; i < 15; i++) {
        const { state } = await page.evaluate(() => window.stepBattle(60));
        if (state === cue) return;
      }
      assert.fail('星桥首领未发出应有的提示 ' + cue);
    }
    await reach('jump');
    await checkGlow('jump');
    assert.equal(await meter.getAttribute('data-light'), 'on');
    assert.equal((await read()).checkpoint.bridgeLight, true);
    await reach('open');
    await checkGlow('attack');
    const after = await read();
    assert.equal(after.checkpoint.bridgeLight, undefined);
    assert.equal(after.checkpoint.remaining, 3);
    assert.equal(after.gold, 0);
    await page.reload();
    await start('start');
    await reach('jump');
    assert.equal(await meter.getAttribute('data-light'), null);
    assert.deepEqual(errors, []);
    console.log('3-1 星桥奖励仅照亮第一招，未代扣首领血量，刷新不会重领。');
    return page.close();
  }

  // 原生触点会走浏览器的命中测试和指针捕获，能发现按钮被遮挡或松开跳跃中止连发。
  const session = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  async function finger(name, id) {
    const { x, y, width, height } = await button(name).boundingBox();
    return { x: x + width / 2, y: y + height / 2, id };
  }
  async function fight(delay, helps, passes) {
    const attack = await finger('attack', 1);
    const jump = await finger('jump', 2);
    await touch('touchStart', [attack]);
    assert.equal(await page.locator('[data-do="attack"].pressed').count(), 1);
    const hearts = [[], [], []];
    let jumping = false,
      frame = 0,
      pending = Infinity,
      second = 0,
      jumps = 0;
    while (frame < 6000) {
      const { wave, state, combo, slow, hp, lost, won, frames } = await page.evaluate(
        (limit) => window.stepBattle(limit),
        Math.min(120, pending - frame),
      );
      frame += frames;
      if (lost || won) {
        await touch('touchEnd', []);
        assert.equal(
          won,
          passes,
          '起跳延迟 ' + delay + ' 帧，慢动作 ' + helps + '，当前第 ' + wave + ' 波，已跳 ' + jumps + ' 次',
        );
        return { hearts, jumps, second, seconds: Math.round(frame / 60) };
      }
      const bars = hearts[wave - 1];
      if (bars.at(-1) !== hp) bars.push(hp);
      if (state === 'jump' && !jumping) {
        if (combo === 2) second++;
        assert.equal(slow, helps ? 'active' : undefined);
        pending = frame + delay;
      }
      if (state === 'open') assert.equal(slow, helps ? 'ready' : undefined);
      if (frame === pending) {
        await touch('touchStart', [attack, jump]);
        await touch('touchEnd', [jump]);
        assert.equal(await page.locator('[data-do="attack"].pressed').count(), 1, '松开跳跃应保持攻击');
        jumps++;
        pending = Infinity;
      }
      jumping = state === 'jump';
    }
    throw Error('首领战超过 100 秒，血量变化 ' + JSON.stringify(hearts));
  }
  await fight(assisted ? 30 : Infinity, false, false);
  const loss = await read();
  assert.equal(loss.checkpoint.lost, 'hurt');
  assert.equal(loss.gold, 0);
  if (assisted) {
    await start('retrySlow');
    await button('pause').tap();
    await button('slow').tap();
    assert.equal((await read()).checkpoint.slow, undefined);
    await button('slow').tap();
    assert.equal((await read()).checkpoint.slow, true);
    await page.reload();
    await start('start');
    assert.equal(await page.locator('.boss-meter').getAttribute('data-slow'), 'ready');
    await button('auto').tap();
    assert.equal(await page.locator('.boss-meter').getAttribute('data-slow'), null);
    await button('auto').tap();
    await fight(Infinity, true, false);
    assert.equal((await read()).gold, 0);
    await start('retrySlow');
  } else await start('retryFlag');
  assert.equal((await read()).checkpoint.battle.hp, 3);
  const { hearts, jumps, second, seconds } = await fight(assisted ? 30 : 24, assisted, true);
  for (const bars of hearts) assert.deepEqual(bars, [5, 4, 3, 2, 1, 0]);
  assert.equal(jumps, 22);
  assert.equal(second, 7);
  const win = await read();
  assert.equal(win.gold, 90);
  assert.equal(win.checkpoint, null);
  assert.ok(win.levels[27]);
  assert.deepEqual(errors, []);
  console.log('横屏第 27 关，' + (assisted ? '延迟 500 毫秒配合慢动作' : '延迟 400 毫秒原速') +
    '，' + seconds + ' 秒，双指跳跃 ' + jumps + ' 次，三只首领各命中五次，获得 90 金币。');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const scenario of ['normal', 'slow', 'bridge', 'counter']) {
      await test(
        await browser.newPage({
          viewport: { width: 844, height: 390 },
          offline: true,
          hasTouch: true,
          isMobile: true,
        }),
        scenario,
      );
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
