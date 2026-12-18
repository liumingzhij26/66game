// node sprout/tests/bridge.cjs [index.html] [星桥救援试玩.html]
// Run in an isolated, offline browser. Exercise the sample and the embedded mode.
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const url = path => pathToFileURL(resolve(path)).href;
async function desktop(browser) {
  const p=await browser.newPage({viewport:{width:1366,height:768},offline:!process.env.SPROUT_WEBKIT});
  p.setDefaultTimeout(8000);
  await p.goto(url(process.argv[3] || '星桥救援试玩.html'));
  await p.evaluate(() => document.fonts.ready);
  const planks=p.locator('.br-plank');
  const lit=()=>p.locator('.br-plank .lit').count();
  const a=await planks.nth(1).boundingBox(), b=await planks.nth(2).boundingBox();
  // 点在两块桥板中间的空隙内，靠近右侧那一块。
  await p.mouse.click(b.x-(b.x-a.x-a.width)*.2,b.y+b.height/2);
  assert.equal(await lit(),9);
  const digit=await planks.nth(0).locator('b').boundingBox();
  await p.mouse.click(digit.x+2,digit.y+digit.height*.8);
  assert.equal(await lit(),3);
  const choice=p.locator('.br-choice').filter({hasText:/^12$/});
  const rect=await choice.boundingBox();
  await p.mouse.move(rect.x+6,rect.y+rect.height/2);
  await p.waitForTimeout(230);
  assert.deepEqual(await choice.boundingBox(),rect);
  await p.keyboard.press(await choice.getAttribute('data-key'));
  assert.equal(await lit(),12);
  assert.equal(await p.locator('.br-crossed').count(),1);
  await p.close();
  console.log('电脑桥板缝隙、桥下数字、悬停和数字快捷键通过');
}
async function play(browser) {
  const page = await browser.newPage({
    viewport: { width: 568, height: 320 }, hasTouch: true, isMobile: true, offline: !process.env.SPROUT_WEBKIT,
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/i, route => { errors.push(route.request().url()); return route.abort(); });
  page.setDefaultTimeout(9000);
  const tap = id => page.locator('[data-bridge="' + id + '"]').tap();
  const maker = id => page.locator('[data-mk="' + id + '"]').tap();
  const pick = n => page.getByRole('button', {name:String(n), exact:true}).tap();
  const count = () => page.locator('.br-plank .lit').count();
  const game = id => page.locator('[data-do="' + id + '"]').tap();
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  await page.goto(url(process.argv[3] || '星桥救援试玩.html'));
  await page.evaluate(() => document.fonts.ready);
  const art = await page.evaluate(() => Object.keys(window.sproutArt || {}));
  if (art.length) {
    for (const key of ['cloud', 'chest']) assert.ok(art.includes(key));
    for (const key of ['photo', 'liuliu']) assert.ok(!art.includes(key));
  }
  assert.equal(await save(), null);
  await tap('mute');
  await tap('tile1');
  assert.equal(await count(), 6);
  await pick(7);
  assert.equal(await count(), 7);
  await tap('count');
  assert.equal(await count(), 9);
  await pick(9);
  assert.equal(await page.locator('.br-plank.ready').count(), 3);
  await pick(12);
  assert.equal(await count(), 12);
  await page.setViewportSize({width:320, height:568});
  await tap('next');
  assert.equal(await count(), 12);
  await pick(13);
  assert.equal(await count(), 13);
  // Only the active activity should listen to taps, and the partially built bridge should survive the visit.
  await tap('maker');
  assert.equal(await page.locator('.star-bridge').count(), 0);
  assert.equal(await page.locator('[data-mk="mute"]').innerText(), '已静音');
  await maker('count+');
  await maker('send');
  await page.locator('.mk-handoff img').evaluate(img => img.decode());
  await maker('ready');
  await page.locator('.mk-mystery img').evaluate(img => img.decode());
  for (const id of ['n1', 'n5', 'submit']) await maker(id);
  assert.equal(await page.locator('.maker').getAttribute('data-phase'), 'won');
  await maker('mute');
  await maker('exit');
  assert.equal(await page.locator('.maker').count(), 0);
  assert.equal(await page.locator('[data-bridge="mute"]').innerText(), '声音开');
  assert.equal(await count(), 13);
  assert.equal(await page.getByRole('button', {name:'13', exact:true}).isDisabled(), true);
  await tap('maker');
  assert.equal(await page.locator('.mk-plank').count(), 5);
  await maker('exit');
  await pick(18);
  assert.match(await page.locator('.br-feedback').innerText(), /多带/);
  await pick(15);
  await tap('next');
  await tap('tile0');
  await tap('more');
  await tap('less');
  await tap('check');
  assert.equal(await count(), 3);
  await page.setViewportSize({width:844, height:390});
  for (let i=0;i<4;i++) await tap('more');
  assert.equal(await count(), 15);
  await tap('check');
  assert.equal(await page.locator('.br-feedback').textContent(),'5 × 3 = 15');
  await page.locator('.br-go[data-bridge=reset]').tap();
  assert.equal(await count(), 0);
  assert.equal(await save(), null);
  await page.reload();
  await tap('maker');
  assert.equal(await page.locator('.mk-plank').count(), 4, '试玩刷新后不保存亲子造桥草稿');
  await page.goto(url(process.argv[2] || 'index.html'));
  await game('skipIntro');
  await game('book');
  await game('practice:facts');
  await game('close');
  await game('leavePractice');
  await game('tab:1');
  const before = await save();
  assert.ok(before.drill);
  await game('bridge');
  assert.equal(await page.locator('[data-bridge="maker"]').count(), 0);
  await pick(12);
  assert.equal((await save()).bridgeStage,1);
  await tap('next');
  await tap('back');
  await page.reload();
  await game('book');
  await game('tab:1');
  await game('bridge');
  assert.equal(await count(),12);
  await pick(15);
  await tap('next');
  for(let i=0;i<5;i++) await tap('more');
  await tap('check');
  await page.locator('.br-controls [data-bridge=back]').tap();
  const after = await save();
  assert.equal(after.bridgeStage,0);
  for (const k of ['drill','checkpoint','facts','stars','gold','levels']) assert.deepEqual(after[k],before[k],k);
  assert.deepEqual(errors,[]);
  console.log('星桥三关、试玩版亲子造桥与静音切换、横竖屏、星星分组、撤销、重玩、续玩、练习与冒险存档隔离通过');
}
(async()=>{
  const browser=process.env.SPROUT_WEBKIT
    ? await webkit.launch({executablePath:process.env.SPROUT_WEBKIT})
    : await chromium.launch({channel:'chrome'});
  try { await desktop(browser); await play(browser); } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
