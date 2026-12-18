// node sprout/tests/rainbow.cjs [index.html]
// 只预置已通关的关数。通过触摸和键盘选门，快进画面帧，不调用内部答题或结算接口。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;

async function play(browser) {
  const page = await browser.newPage({
    viewport: { width: 874, height: 358 }, hasTouch: true, isMobile: true, offline: !engine,
  });
  const errors = [];
  page.setDefaultTimeout(6500);
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
  await page.route(/^https?:/i, r => { errors.push(r.request().url()); return r.abort(); });
  await page.addInitScript(() => {
    const level = Number(sessionStorage.getItem('completed'));
    if (level) {
      sessionStorage.removeItem('completed');
      const cleared = Number(sessionStorage.getItem('advanced'));
      sessionStorage.removeItem('advanced');
      localStorage.setItem('starseed.v1', JSON.stringify({
        v: 1, levels: Object.fromEntries(Array.from({ length: level }, (_, i) => [i + 1, 3])),
        kingdom: { cleared },
        facts: {}, auto: true, autoFull: false, muted: true, reduced: level === 27,
      }));
    }
    const frames = new Map();
    let n = 0, now = 0;
    window.requestAnimationFrame = fn => { frames.set(++n, fn); return n; };
    window.cancelAnimationFrame = key => frames.delete(key);
    window.advance = ({ selector, index, count = 240 }) => {
      for (let i = 0; i < count; i++) {
        if (selector && document.querySelector(selector)?.getClientRects().length) return;
        if (index != null) {
          const data = JSON.parse(localStorage.getItem('starseed.v1'));
          if ((data.voyage || data.checkpoint).idx > index) return;
        }
        now += 100;
        for (const [key, fn] of [...frames]) if (frames.delete(key)) fn(now);
      }
      if (selector || index != null) throw Error('未抵达 ' + (selector || '门后') + ' ' + document.body.innerText.slice(0, 160));
    };
  });
  const tick = options => page.evaluate(opts => window.advance(opts), options);
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const tap = selector => page.locator(selector).first().tap();
  const act = name => tap('[data-do="' + name + '"]');
  const gate = name => tap('[data-gate="' + name + '"]');
  const lane = side => '.rainbow-run [data-lane="' + side + '"]';
  const ready = () => page.waitForFunction(() => !!document.querySelector('[data-do="auto"][aria-pressed=true]'),
    null, { polling: 20 });
  const snap = async name => {
    if (process.env.SPROUT_SHOTS) {
      await page.waitForTimeout(320);
      await page.screenshot({path: resolve(process.env.SPROUT_SHOTS, 'rain-' + name + '.jpg'), quality: 95});
    }
  };
  const seed = async level => {
    await page.evaluate(n => sessionStorage.setItem('completed', n), level);
    await page.reload();
    await act('start');
  };
  const chest = async index => {
    await tick({ selector: '.problem, .plates-sheet' });
    const before = await read(), cp = before.checkpoint;
    assert.equal(cp.idx, index);
    const q = cp.qs[index];
    if (await page.locator('.plates-sheet').count()) {
      assert.equal(q.kind,'story');
      const dishes = await page.locator('.plate-dish').evaluateAll(list =>
        list.map(el => el.querySelectorAll('use[href="#plate-peach"]').length));
      assert.ok(dishes.length >= 2);
      const sign = new Set(dishes).size === 1 ? '×' : '+';
      const options = await page.locator('.plate-op').allTextContents();
      const correct = options.findIndex(text => text.includes(sign));
      assert.ok(correct >= 0);
      await act('platePick:' + correct);
      await act('plateNext');
      const after = await read();
      assert.deepEqual(after.checkpoint,{...cp,plateSeen:index},'小故事不替宝箱计分，也不改彩虹门和修桥记录');
      assert.deepEqual(after.facts,before.facts);
      assert.equal(after.stars,before.stars);
    }
    if (q.kind === 'memory') await act('flip');
    await act('answer:' + q.options.indexOf(q.answer));
    await act('continue');
  };
  const begin = async () => {
    await seed(1);
    await ready();
    await chest(0);
  };
  const enter = async index => {
    await tick({ selector: lane(0) });
    await tick({ count: 4 });
    const data = await read(), cp = data.voyage || data.checkpoint;
    assert.equal(cp.idx, index);
    assert.equal(cp.atGate, false);
    assert.equal(await page.locator('#layer [role=dialog]').count(), 0, '选门不应打开大弹窗');
    const slots = cp.rain.slots[index];
    const choices = (await page.locator('.rainbow-run [data-lane]').allTextContents()).map(Number);
    assert.equal(new Set(choices).size, 2);
    assert.ok(choices.every(Number.isInteger));
    const product = cp.chapter ? cp.factor * cp.chapter : cp.qs[index].answer;
    assert.equal(choices[slots.correct], product, '门上数字与本题答案不符');
    const math = await page.locator('.rainbow-math').innerText();
    const expected = slots.equation.includes('□') ? slots.equation.replace('□', '?') : slots.equation + ' = ?';
    assert.equal(math.replace(/\s/g, ''), expected.replace(/\s/g, ''), '题牌要完整显示本题和问号');
    return { data, cp, index, correct: slots.correct };
  };
  // 快进到旧版已经自动放行的时间，检查游戏、存档和两个数字门仍在等待选择。
  const waiting = async ({ data, cp, index }) => {
    await tick({ count: 200 });
    const after = await read(), run = after.voyage || after.checkpoint;
    assert.equal(run.idx, index, '未选门不能进入下一段');
    assert.equal(run.rain.results[index], cp.rain.results[index], '等待期间不能改变答题记录');
    assert.deepEqual(run.rain.slots[index], cp.rain.slots[index]);
    assert.equal(run.battle.hp, cp.battle.hp);
    assert.equal(after.stars, data.stars);
    assert.equal(after.gateChain, data.gateChain);
    assert.deepEqual(after.facts, data.facts);
    assert.deepEqual(after.recalls, data.recalls);
    assert.ok(await page.locator('.rainbow-math').isVisible());
    assert.equal(await page.locator('.rainbow-run [data-lane][aria-pressed=false]').count(), 2);
  };
  const cross = async ({ data, cp, index }, result) => {
    await tick({ index });
    const after = await read(), run = after.voyage || after.checkpoint;
    assert.equal(run.rain.results[index], result);
    assert.equal(run.idx, index + 1);
    assert.equal(run.battle.hp, cp.battle.hp, '穿门没有掉血');
    assert.equal(await page.locator('.problem,.reward,.retry').count(), 0, '穿门后直接跑下一段');
    const bonus = result === 'hit' ? 5 : 0;
    const pickup = run.coins.length - cp.coins.length;
    assert.equal(after.stars - data.stars, bonus + pickup, '星星只发放一次');
    assert.equal(after.gateChain, result === 'hit' ? (data.gateChain + 1) % 5 : 0);
    if (cp.chapter) {
      assert.deepEqual(after.facts, data.facts);
      assert.deepEqual(after.recalls, data.recalls);
    } else {
      const key = cp.qs[index].key;
      const solo = Number(result === 'hit');
      assert.equal(run.first, cp.first + solo);
      assert.equal(after.facts[key].first, (data.facts[key]?.first || 0) + solo);
      assert.equal(after.facts[key].total, (data.facts[key]?.total || 0) + 1);
    }
    return after;
  };

  await page.goto(pathToFileURL(resolve(process.argv[2] || 'sprout/index.html')).href);
  await act('skipIntro');
  await begin();
  const first = await enter(1);
  for (const [width, height] of [[320, 568], [568, 320], [1280, 720], [874, 358]]) {
    await page.setViewportSize({ width, height });
    // WebKit 会先调整 DOM 尺寸，稍后才重绘画布并更新上下门的热区。
    await page.waitForFunction(([w, h]) => {
      const canvas = document.getElementById('world');
      return innerWidth === w && innerHeight === h && canvas.clientWidth === w && canvas.clientHeight === h &&
        Math.abs(canvas.width / canvas.height - w / h) < .001;
    }, [width, height], { polling: 20 });
    await tick({ count: 2 });
    await snap(width);
    const visible = await page.locator('.rainbow-math').evaluate(el => {
      const r = el.getBoundingClientRect();
      return parseFloat(getComputedStyle(el).fontSize) >= 24 && r.left >= 0 && r.right <= innerWidth &&
        r.top >= 0 && r.bottom <= innerHeight && el.scrollWidth <= el.clientWidth + 1 &&
        [...document.querySelectorAll('[data-lane]')].every(b => {
          const t = b.getBoundingClientRect();
          return r.right <= t.left || r.left >= t.right || r.bottom <= t.top || r.top >= t.bottom;
        });
    });
    assert.ok(visible, width + '×' + height + ' 题目应清楚完整，与门牌分开');
    for (const target of [lane(0), lane(1), '[data-gate=pet]', '[data-gate=hint]']) {
      const usable = await page.locator(target).evaluate(el => {
        const r = el.getBoundingClientRect();
        return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 &&
          el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
      assert.ok(usable, width + '×' + height + ' 选门按钮被挡住 ' + target);
    }
  }
  await act('pause');
  const paused = await read();
  await tick({ count: 90 });
  assert.deepEqual((await read()).checkpoint, paused.checkpoint);
  await act('resume');
  await tap(lane(first.correct));
  await cross(first, 'hit');
  await chest(2);
  const wrong = await enter(3);
  await page.keyboard.press(String(2 - wrong.correct));
  const miss = await cross(wrong, 'miss');
  assert.equal(miss.facts[wrong.cp.qs[3].key].miss, 1);
  assert.ok(miss.checkpoint.crossing);
  await tick({ count: 120 });
  assert.deepEqual((await read()).checkpoint.crossing, miss.checkpoint.crossing, '星桥不能超时代修');
  await tap('[data-rescue=jump]');
  await chest(4);
  await ready();
  await tick({ selector: '.victory', count: 400 });
  assert.equal((await read()).levels[2], 3);
  console.log('横竖屏触摸、暂停、键盘、选错不受伤、手动修桥和首领战通过');

  await begin();
  await page.keyboard.down('Space');
  const held = await enter(1);
  assert.equal(held.cp.rain.results[1], null);
  await waiting(held);
  await page.keyboard.up('Space');
  for (const code of ['Space', 'ArrowUp', 'ArrowRight', 'Space', 'ArrowRight']) {
    await page.keyboard.press(code);
    await tick({ count: 2 });
  }
  await waiting(held);
  await page.reload();
  await act('start');
  await ready();
  const retry = await enter(1);
  assert.equal(retry.cp.rain.results[1], null);
  assert.deepEqual(retry.cp.rain.slots[1], held.cp.rain.slots[1], '重载后题目和门牌不能变化');
  await waiting(retry);
  await tap(lane(retry.correct));
  await cross(retry, 'hit');
  await chest(2);
  const hint = await enter(3);
  await gate('hint');
  await waiting(hint);
  await snap('hint');
  await tap(lane(hint.correct));
  await cross(hint, 'help');
  console.log('自动跑、长按、连跳、向右和刷新都不能跳题，重新选择与免费提示通过');

  await begin();
  const guide = await enter(1);
  await gate('pet');
  await tick({ count: 100 });
  await snap('ask');
  await gate('no');
  assert.equal((await read()).stars, guide.data.stars);
  await gate('pet');
  await gate('yes');
  const paid = await read();
  assert.equal(paid.stars, guide.data.stars - 3);
  assert.equal(paid.petLessons.length, 1);
  await page.reload();
  await act('start');
  await ready();
  const restored = await cross({ ...guide, data: paid }, 'help');
  assert.deepEqual(restored.petLessons, paid.petLessons);
  await act('pause');
  await act('rainReview');
  await tap('.spiritlab [data-spirit=skip]');
  assert.equal(Number(await page.locator('.sp-title mark').innerText()), guide.cp.qs[1].answer);
  await tap('.spiritlab [data-spirit=continue]');
  assert.equal((await read()).stars, restored.stars);
  await page.reload();
  await act('settings');
  await act('backup');
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), act('import')]);
  await picker.setFiles({ name: 'rain.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(restored)) });
  await tap('#confirm');
  const imported = await read();
  assert.equal(imported.stars, restored.stars);
  assert.deepEqual(imported.checkpoint.rain, restored.checkpoint.rain);
  assert.deepEqual(imported.petLessons, restored.petLessons);
  console.log('取消不扣星、确认后刷新自动引路、免费回看和存档导入通过');

  // 模拟本关重来，已经结算过的带路记录仍在，但当前回到这道题之前。
  const replay = { ...restored, checkpoint: { ...paid.checkpoint, rain: restored.checkpoint.rain, scarred: true } };
  await page.evaluate(d => localStorage.setItem('starseed.v1', JSON.stringify(d)), replay);
  await page.reload();
  await act('start');
  await ready();
  const old = await enter(1);
  assert.equal(old.cp.rain.results[1], 'help');
  await waiting(old);
  await gate('pet');
  await gate('yes');
  await tick({ index: 1 });
  const repeated = await read();
  assert.equal(repeated.checkpoint.idx, 2);
  assert.equal(repeated.stars, old.data.stars, '再次请灵宠带路免费');
  assert.deepEqual(repeated.facts, old.data.facts, '已经结算的门不重复计入学习记录');
  assert.deepEqual(repeated.petLessons, restored.petLessons);
  console.log('已结算的带路门重玩仍须点选，确认带路后不重复扣星或记题');

  await seed(27);
  await act('voyage:10');
  await ready();
  await tick({ selector: '.starlab' });
  await tap('[data-lab=skip]');
  await tap('[data-lab=continue]');
  const advanced = await enter(3);
  assert.equal(advanced.cp.rain.results[3], null);
  await snap('advanced');
  await waiting(advanced);
  await tap(lane(advanced.correct));
  await cross(advanced, 'hit');
  await tick({ selector: '.boss-meter' });
  assert.equal((await read()).voyage.coins.length, 25);
  assert.deepEqual(errors, []);
  console.log('进阶篇保留第三个宝箱动画，之后必须选门才可通过，不影响九九篇口诀记录');

  await begin();
  const firstMiss = await enter(1);
  await tap(lane(1-firstMiss.correct));
  const fixing = await cross(firstMiss,'miss');
  await tick({count:3});
  await snap('repair');
  assert.equal(await page.locator('.rg-leave').count(),1);
  assert.equal((await read()).checkpoint.battle.hp,fixing.checkpoint.battle.hp);
  await tap('.rg-leave');
  await tick({count:2});
  assert.equal(await page.locator('.rg-leave').count(),0);
  assert.deepEqual((await read()).facts,fixing.facts);
  await chest(2);
  console.log('普通门选错，门旁补组动画可提前走，安全衔接且不重复记题');

  await page.evaluate(() => sessionStorage.setItem('advanced',9));
  await seed(27);
  assert.match(await page.locator('.orbit-trip').innerText(),/可以看演示过桥/);
  await act('voyage:19');
  await ready();
  await tick({ selector: '.starlab' });
  await tap('[data-lab=skip]');
  await tap('[data-lab=continue]');
  const last = await enter(3);
  for(const [width,height] of [[568,240],[320,568],[874,358]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h]) => {
      const canvas = document.getElementById('world');
      return innerWidth===w && innerHeight===h && Math.abs(canvas.width/canvas.height - w/h)<.001;
    },[width,height],{polling:20});
    await tick({count:3});
    const bad = await page.locator('.rg-tools button,.rg-target').evaluateAll(list=>list.filter(el=>{
      const r=el.getBoundingClientRect();
      return r.height < 43.9 || r.left < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1 ||
        !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }).map(el=>el.innerText));
    await snap('tools'+width);
    assert.deepEqual(bad,[],width+' 过桥操作不遮挡');
    await gate('demo');
    await tick({count:4});
    await snap('demo'+width);
    assert.equal(await page.locator('.rg-stars i').count(),171);
    assert.equal(await page.locator('.rg-sum').textContent(),'90 + 81 = 171');
    await page.keyboard.press(String(2-last.correct));
    await tick({count:5});
    assert.equal((await read()).voyage.rain.results[3],null);
    if (width===568) {
      await act('pause');
      await act('resume');
    } else if (width===320) await gate('cancelDemo');
  }
  await gate('follow');
  await snap('guided');
  const free = await cross(last,'help');
  assert.deepEqual(free.petLessons,last.data.petLessons);
  assert.deepEqual(free.voyage.rain.guides,[]);
  assert.deepEqual(free.voyage.rain.hints,[3]);
  assert.equal(free.voyage.rain.strike,false);
  assert.ok(free.trail.log['9x19'].help);
  assert.ok(!free.trail.log['9x19'].solo);
  assert.deepEqual(errors,[]);
  console.log('免费双色演示、暂停、取消、横竖屏、带路过桥和非独立记录通过');
}

(async () => {
  const browser = await (engine ? webkit.launch({executablePath: engine}) : chromium.launch({channel: 'chrome'}));
  try { await play(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
