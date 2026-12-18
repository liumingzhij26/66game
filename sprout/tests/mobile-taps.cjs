// node sprout/tests/mobile-taps.cjs index.html
// CDP 逐指发送真实触摸。只读按钮位置，不用会自动等到可操作的 locator.tap() 重试。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('./browser.cjs');

async function test(browser) {
  const page = await browser.newPage({
    viewport:{width:874, height:358}, deviceScaleFactor:2, hasTouch:true, isMobile:true, offline:true,
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem('starseed.v1', JSON.stringify({
      v:1, facts:{}, levels:{1:3}, gear:0, owned:[0,9], gold:40,
      muted:true, auto:false, autoFull:false, music:false, sfx:false, petVoice:true,
    }));
  });
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  const button = name => page.locator('[data-do="' + name + '"]').first();
  await button('skipIntro').tap();
  await page.evaluate(() => {
    window.taps = [];
    document.addEventListener('click', e => {
      const id = e.composedPath().find(el => el.dataset?.do)?.dataset.do;
      if (id && !['left','right','attack','jump'].includes(id)) window.taps.push(id);
    });
  });
  const expected = [];
  const cdp = await page.context().newCDPSession(page);
  const touch = (type,...touchPoints) => cdp.send('Input.dispatchTouchEvent',{type:'touch' + type, touchPoints});
  const muted = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')).muted);
  const center = async (name,id=1) => {
    const r = await button(name).boundingBox();
    assert.ok(r, '找不到可见按钮 ' + name);
    return {x:r.x + r.width/2, y:r.y + r.height/2, id};
  };
  async function tap(name, dx=0, cancel=false) {
    const p = await center(name);
    await touch('Start',p);
    if (dx) {
      await touch('Move',{...p,x:p.x+dx});
      if (Math.abs(dx) > 40) await touch('Move',p);
    }
    await touch(cancel ? 'Cancel' : 'End');
    if (!cancel && Math.abs(dx) <= 17) expected.push(name);
  }
  async function check(message) {
    await page.waitForTimeout(90);
    assert.deepEqual(await page.evaluate(() => window.taps), expected, message);
  }
  await tap('sound',16);
  await check('首页声音键轻移 16px 应只切换一次');
  assert.equal(await muted(), false);
  await tap('sound',-70);
  await tap('sound',0,true);
  await check('拖出再滑回、系统取消都不应执行动作');
  assert.equal(await muted(), false);
  await tap('sound');
  await tap('sound');
  await tap('sound');
  await check('连续三次独立点按不能吞掉，也不能补发');
  assert.equal(await muted(), true);

  // 只有动作键可以跟普通按钮组合。双指同时按普通按钮，不能花钱或连续切换面板。
  await tap('shop');
  await tap('forge:5');
  await check('进入商店、选中晨光剑');
  const wallet = () => page.evaluate(() => {
    const {gold, owned, gear} = JSON.parse(localStorage.getItem('starseed.v1'));
    return {gold, owned, gear};
  });
  const beforeShop = await wallet();
  assert.ok(await button('buy:5').isEnabled());
  for (const first of ['buy:5','forge:try']) {
    const a = await center(first), b = await center(first === 'buy:5' ? 'forge:try' : 'buy:5', 2);
    await touch('Start',a);
    await touch('Start',a,b);
    await touch('End',b);
    await touch('End');
    await check('双指点购买和试招不能触发任一操作');
    assert.deepEqual(await wallet(),beforeShop);
    assert.equal(await page.locator('.forge-stage.demonstrating').count(),0);
  }
  await tap('buy:5',16);
  await check('双指松开后下一次正常点按只买一次');
  const bought = await wallet();
  assert.equal(bought.gold,beforeShop.gold - 10);
  assert.equal(bought.gear,5);
  await tap('close',17);
  await check('横屏关闭键外沿抬手仍能关闭，不能穿透到主页');
  assert.equal(await page.locator('.sheet.forge').count(),0);
  await tap('settings');
  await tap('toggle:auto',16);
  await check('设置开关轻移后只切换一次');
  assert.equal(await button('toggle:auto').getAttribute('aria-checked'),'true');
  await tap('toggle:auto');
  await tap('close');
  await tap('start',-17);
  await page.waitForSelector('.field [data-do="auto"][aria-pressed=false]');
  await check('首页开始按钮轻移后只进入一次游戏');

  // 按住攻击时，第二个触点在许多浏览器里只有触摸事件，没有原生 click。
  async function whileAttacking(name, releaseAttackFirst) {
    const attack = await center('attack'), target = await center(name,2);
    await touch('Start',attack);
    assert.ok(await button('attack').evaluate(el => el.classList.contains('pressed')));
    await touch('Start',attack,target);
    await touch('End',releaseAttackFirst ? attack : target);
    await touch('End');
    expected.push(name);
    await check('按住攻击再点 ' + name + '，先松' + (releaseAttackFirst ? '攻击键' : '第二指'));
  }
  for (const first of [true,false]) {
    const before = await muted();
    await whileAttacking('sound',first);
    assert.equal(await muted(), !before);
    await whileAttacking('pause',first);
    assert.equal(await page.locator('.sheet.pause').count(),1);
    await tap('resume',65);
    await tap('resume',0,true);
    await check('取消继续冒险时保留暂停页');
    assert.equal(await page.locator('.sheet.pause').count(),1);
    await tap('resume',-16);
    await check('轻移后应继续冒险');
    assert.equal(await page.locator('.sheet.pause').count(),0);
    assert.equal(await page.locator('.field .hold.pressed').count(),0, '松手后不能卡住攻击');
  }
  await tap('pause',15);
  await page.waitForTimeout(330);
  await check('单次暂停不能迟发第二次点击或穿透到弹窗');
  assert.equal(await page.locator('.sheet.pause').count(),1);
  assert.deepEqual(errors,[]);
  console.log('横屏首页和暂停页轻移、拖出返回、取消、连续点按、双指操作和两种松手顺序通过');
}

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try { await test(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
