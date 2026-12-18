// node sprout/tests/rangedplay.cjs [index.html]。SPROUT_SHOTS 可保存飞行和命中画面。
// 隔离存档中逐件装备，从第一关的沟边攻击对岸小怪。只通过按键或触屏操作。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;
const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;
const ranged = [0, 2, 3, 4, 13, 14, 15, 16, 17, 18, 19, 20, 21, 25, 26, 27, 37, 38, 39, 40];

async function play(browser, gear, touch, swap = false) {
  const page = await browser.newPage({
    viewport: touch ? { width:874, height:402 } : { width:1280, height:720 },
    hasTouch:touch, isMobile:touch, offline:!engine,
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route(/^https?:/i, route => { errors.push(route.request().url()); return route.abort(); });
  await page.addInitScript(({ gear, reduced }) => {
    localStorage.setItem('starseed.v1', JSON.stringify({
      v:1, levels:{}, facts:{}, music:false, autoFull:false, reduced, gear,
      owned:Array.from({length:41}, (_, i) => i),
    }));
    // 让真实的音效合成器只向离线音轨写入，不占用系统扬声器。
    window.AudioContext = class extends OfflineAudioContext {
      constructor() { super(1, 24000, 48000); this.nodes = 0; }
      createOscillator() { this.nodes++; return super.createOscillator(); }
      createBufferSource() { this.nodes++; return super.createBufferSource(); }
      resume() { return Promise.resolve(); }
    };
    const frames = new Map();
    let next=0, now=0;
    window.requestAnimationFrame = f => { frames.set(++next, f); return next; };
    window.cancelAnimationFrame = id => frames.delete(id);
    window.step = ms => {
      while (ms > 0) {
        const dt = Math.min(40, ms);
        now += dt;
        ms -= dt;
        for (const [i,fn] of [...frames]) if (frames.delete(i)) fn(now);
      }
    };
  }, { gear, reduced:swap });
  await page.goto(url);
  await page.evaluate(() => {
    const casts = [], hits = [], sounds = [], heard = [], drawn = {};
    // 记录真正调用过的绘制和发声路径。切换装备后仍应沿用原来弹体的音画。
    const play = window.SproutSound.play;
    window.SproutSound.play = (name, event) => {
      const audio = window.SproutSound.context(), before = audio?.nodes;
      sounds.push(name);
      play(name, event);
      if (audio?.nodes > before) heard.push(name);
    };
    const render = window.SproutRangeFX;
    window.SproutRangeFX = options => {
      const fx = render(options);
      for (const key of ['projectile', 'hit']) {
        const paint = fx[key];
        fx[key] = (...args) => {
          paint(...args);
          drawn[key] ??= args[0].gear;
        };
      }
      return fx;
    };
    const create = window.createBattle;
    window.createBattle = Object.assign(options => {
      const battle = create({...options, emit(type,e) {
        if (type === 'cast') casts.push(e.gear);
        if (type === 'rangedHit') hits.push({ gear:e.gear, style:e.style, angle:e.angle, id:e.id });
        options.emit(type, e);
      }});
      const s = battle.state(), hero = options.hero, first = s.monsters[0];
      window.fight = () => ({
        gear:s.gear, gap:first.x-hero.x, hp:first.hp, x:hero.x, kick:s.kick?.gear,
        shots:s.shots.filter(b => !b.enemy).map(b => b.gear),
        casts, hits, sounds, heard, drawn,
      });
      return battle;
    }, create);
  });
  const tick = ms => page.evaluate(ms => { window.step(ms); return window.fight(); }, ms);
  const button = action => page.locator('[data-do="' + action + '"]').first();
  const snap = async label => {
    if (process.env.SPROUT_SHOTS) await page.screenshot({
      path:resolve(process.env.SPROUT_SHOTS, 'range-' + gear + (swap ? '-switch-' : '-') + label + '.jpg'),
      quality:92, mask:[page.locator('.star-photo,.real-photo')],
    });
  };
  await button('skipIntro').click();
  await button('start').click();
  await page.waitForFunction(() => document.querySelector('[data-do=auto][aria-pressed=false]'), null, {polling:25});
  await tick(1);
  await page.keyboard.down('ArrowRight');
  await tick(750);
  await page.keyboard.up('ArrowRight');
  const far = await tick(130);
  assert.equal(far.gear, gear);
  assert.ok(far.gap > 480 && far.hp > 0, '开火前与小怪隔着沟');
  const name = await page.locator('#gearName').innerText();
  const action = await button('attack').locator('span').innerText();
  assert.ok(name && (await button('attack').getAttribute('aria-label')).includes(name));
  assert.ok(action.trim(), '攻击按钮应标明招式');
  if (touch) await button('attack').tap();
  else await page.keyboard.press('j');
  const first = await tick(35);
  assert.equal(first.kick, gear, '触发出手动作');
  const count = gear === 14 ? 2 : gear === 18 ? 3 : 1;
  assert.deepEqual(first.shots, Array(count).fill(gear));
  if (swap) {
    if (touch) await button('cycle').tap();
    else await page.keyboard.press('k');
  }
  await tick(55);
  if (!swap) await snap('cast');
  const flight = await tick(70);
  assert.equal(flight.gear !== gear, swap);
  if (swap) assert.equal(flight.kick, undefined, '换装后收好旧武器');
  assert.deepEqual(flight.hits, [], '弹体飞抵前不能提前命中');
  assert.equal(flight.drawn.projectile, gear);
  await snap('shot');
  const contact = await page.evaluate(() => {
    for (let i=0; i<60 && !window.fight().hits.length; i++) window.step(20);
    window.step(50);
    return window.fight();
  });
  assert.ok(contact.hp < far.hp, '第一发应能隔沟命中');
  assert.equal(contact.drawn.hit, gear, '命中画面与弹体对应');
  await snap('hit');
  const end = await tick(800);
  assert.deepEqual(end.casts, [gear], '一次按键只发一轮');
  assert.equal(end.x, far.x, '后坐力不改变角色落脚点');
  assert.ok(end.hits.length && end.hits.every(h => h.gear === gear && h.style && Number.isFinite(h.angle)));
  // 穿透和连环弹还可能碰到第二只小怪，按目标检查是否有重复打击。
  for (const id of new Set(end.hits.map(h => h.id))) {
    assert.ok(end.hits.filter(h => h.id === id).length <= (gear === 2 ? 2 : count),
      '同一发对同一只小怪不得重复播放命中反馈');
  }
  assert.deepEqual(end.sounds.filter(s => /^cast\d+$|^rangedHit\d+$|^hit$/.test(s)),
    ['cast' + gear, ...end.hits.map(() => 'rangedHit' + gear)], '发射与真实命中一一对应');
  assert.ok(end.heard.includes('cast' + gear) && end.heard.includes('rangedHit' + gear),
    '发射、命中都实际合成音效');
  assert.deepEqual(errors, []);
  console.log(gear, name, touch ? '触屏' : '键盘', swap ? '减少动效、空中换装' : '隔沟命中', '通过');
  await page.close();
  return { style:end.hits[0].style, action };
}

(async () => {
  const browser = engine ? await webkit.launch(engine === '1' ? {} : {executablePath:engine}) :
    await chromium.launch({channel:'chrome'});
  try {
    const styles = new Set(), actions = new Set();
    for (const gear of ranged) {
      try {
        const {style, action} = await play(browser, gear, gear % 2 === 0);
        styles.add(style);
        actions.add(action);
      } catch (error) { console.error('装备', gear); throw error; }
    }
    assert.equal(styles.size, ranged.length, '每把远程武器都有自己的招式');
    assert.equal(actions.size, ranged.length, '攻击按钮显示各自的招式名称');
    await play(browser, 14, false, true);
    await play(browser, 25, true, true);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
