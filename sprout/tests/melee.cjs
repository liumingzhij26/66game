// node sprout/tests/melee.cjs [index.html]。SPROUT_SHOTS 指定保存攻击画面的目录。
// 只在隔离浏览器里预置装备。角色从第一关起点跑到沟边，挥空后自己跳过去再攻击。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;
const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;

async function play(browser, gear, kind, touch) {
  const page = await browser.newPage({
    viewport: touch ? { width:874, height:402 } : { width:1280, height:720 },
    hasTouch:touch, isMobile:touch, offline:!engine,
  });
  const errors = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/i, r => { errors.push(r.request().url()); return r.abort(); });
  await page.addInitScript(id => {
    localStorage.setItem('starseed.v1', JSON.stringify({
      v:1, levels:{}, facts:{}, muted:true, autoFull:false, reduced:false, gear:id,
      owned:Array.from({length:id+1}, (_,i)=>i),
    }));
    const queue = new Map();
    let next=0, now=0;
    window.requestAnimationFrame = f => { queue.set(++next,f); return next; };
    window.cancelAnimationFrame = i => queue.delete(i);
    window.step = ms => {
      while (ms > 0) {
        const dt = Math.min(ms, 50);
        now += dt;
        ms -= dt;
        for (const [i,fn] of [...queue]) if (queue.delete(i)) fn(now);
      }
    };
  }, gear);
  await page.goto(url);
  await page.evaluate(() => {
    // 旁听真实战斗，保留 createBattle 的防御判定等静态属性。
    const create = window.createBattle;
    window.createBattle = Object.assign(options => {
      const contacts = [];
      const game = create({...options, emit(type,e) {
        if (type === 'contact') contacts.push([e.gear,e.style]);
        options.emit(type,e);
      }});
      const s = game.state(), hero = options.hero, first = s.monsters[0];
      window.statusOfFight = () => ({
        gear:s.gear, hp:first.hp, gap:first.x-hero.x, landed:hero.on===first.tile, contacts,
        shots:s.shots.filter(b=>!b.enemy).map(b=>b.gear),
        swing:s.melee && {kind:s.melee.kind, gear:s.melee.gear, first:s.melee.beats[0], age:s.melee.age},
      });
      return game;
    },create);
  });
  const tick = ms => page.evaluate(ms => { window.step(ms); return window.statusOfFight(); }, ms);
  const shot = async label => {
    if (process.env.SPROUT_SHOTS) await page.screenshot({
      path:resolve(process.env.SPROUT_SHOTS, 'melee-' + gear + '-' + label + '.jpg'), quality:93,
    });
  };
  const button = id => page.locator('[data-do="' + id + '"]').first();
  await button('skipIntro').click();
  await button('start').click();
  await page.waitForFunction(() => document.querySelector('[data-do=auto][aria-pressed=false]'), null, {polling:25});
  await tick(1);
  await page.keyboard.down('ArrowRight');
  await tick(750);
  await page.keyboard.up('ArrowRight');
  const far = await tick(100);
  assert.equal(far.gear,gear);
  assert.equal((await button('attack').getAttribute('aria-label')).includes('近战'),!!kind);
  if (kind==='sword' || kind==='hammer')
    assert.equal(await button('attack').innerText(), kind==='sword' ? '挥剑' : '重砸');
  assert.ok(far.gap > 480 && !far.landed);
  await page.keyboard.press('j');
  const cast = await tick(100);
  if (!kind) await shot('shot');
  const finish = await tick(650);
  assert.deepEqual(finish.contacts,[], '远处不能触发近战打击');
  if (!kind) {
    assert.deepEqual(cast.shots,[gear]);
    assert.ok(!cast.swing && finish.hp < far.hp,'枪能隔沟打中第一只小怪');
  } else {
    assert.deepEqual(cast.shots,[], '近战不能发射飞行物');
    assert.ok(cast.swing.age>.085, '挥空不应产生命中停顿');
    assert.equal(finish.hp,far.hp, '挥空不能远程伤害小怪');
    await page.keyboard.down('ArrowRight');
    await page.keyboard.press('Space');
    await tick(1225);
    await page.keyboard.up('ArrowRight');
    const near = await tick(150);
    assert.equal(near.gear,gear, '拾取试用武器应保留主动装备');
    assert.ok(near.landed && near.gap>0 && near.gap<100, '六六要在小怪旁边站稳');
    if (touch) await button('attack').tap();
    else await page.keyboard.press('j');
    const start = await tick(20);
    assert.equal(start.swing?.kind,kind);
    assert.equal(start.swing.gear,gear);
    await tick(Math.max(0,start.swing.first*1000-45));
    await shot('swing');
    const contact = await tick(35);
    await shot('hit');
    // 以第一拍命中时的动作位置为基准，计算恢复挥动前的停顿帧数。
    if (kind==='sword' || kind==='hammer') {
      const pause = await page.evaluate(age => {
        let n = 0;
        while (n<15 && window.statusOfFight().swing?.age===age) {
          window.step(1000/120);
          n++;
        }
        return n;
      }, contact.swing.age);
      assert.ok(pause>1 && pause<15, '近战命中后停顿再恢复');
      assert.equal(pause>=7,kind==='hammer','剑轻快，锤停顿更久');
    }
    const end = await tick(600);
    assert.deepEqual(contact.shots,[]);
    assert.deepEqual(end.contacts,[[gear,kind]], '首关一击击倒刺猬，后续连段不再重复触发打击');
    assert.ok(end.hp<near.hp, '近身攻击应扣除小怪体力');
  }
  assert.deepEqual(errors,[]);
  console.log(gear,kind || '枪',touch ? '触摸' : '键盘','通过');
  await page.close();
}
(async () => {
  const browser = engine ? await webkit.launch(engine === '1' ? {} : {executablePath:engine}) :
    await chromium.launch({channel:'chrome'});
  try {
    const routes = [[null,[13]], ['sword',[5,6,7,8]], ['hammer',[9,10,11,12]],
      ['crescent',[1,22,23,24]], ['vortex',[28,29,30]], ['drill',[31,32,33]], ['spike',[34,35,36]]];
    for (const [kind,gears] of routes) for (const gear of gears) {
      try { await play(browser,gear,kind,gear%2===0); }
      catch (err) { console.error('装备',gear,kind); throw err; }
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode=1; });
