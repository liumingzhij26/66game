// node sprout/tests/padsettings.cjs index.html
// 对比进入训练场前后的完整存档，验证两种入口、断点、按键外观和手动跳攻。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const engine = process.env.SPROUT_WEBKIT;

async function test(browser) {
  const p = await browser.newPage({
    viewport: {width:874,height:358}, hasTouch:true, isMobile:true, offline:!engine, reducedMotion:'reduce',
  });
  const errors = [];
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/i,r=>{errors.push(r.request().url());return r.abort()});
  const tap = name=>p.locator('[data-do="'+name+'"]').first().tap();
  const pick = (key,i)=>p.locator('[data-pad="'+key+'"]'+(i===undefined?'':'[data-index="'+i+'"]')).tap();
  const read = ()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const yard = p.locator('.practice-yard');
  const practice = action=>yard.locator('[data-yard="'+action+'"]').tap();
  const startTraining = async()=>{
    await tap('yard');
    await p.waitForSelector('.practice-yard[data-phase="play"]');
    assert.equal(await yard.locator('.assist-pad').count(),0);
  };
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await tap('skipIntro');await tap('settings');await tap('pad');
  assert.equal(await p.locator('[data-pad=large][aria-pressed=true]').innerText(),'儿童大按键');
  assert.equal(await p.locator('[data-pad=autoAttack]').getAttribute('aria-checked'),'false');
  await pick('large',0);await pick('autoAttack');
  const changed = {large:false,autoAttack:true,size:2,inset:2,lift:2,opacity:0};
  for(const k of ['size','inset','lift','opacity']) await pick(k,changed[k]);
  const before = await read();
  assert.deepEqual(before.controls,changed);
  await startTraining();
  assert.equal(await yard.locator('.large-pad').count(),0);
  await yard.locator('[data-do=jump]').tap();
  await yard.locator('[data-task="jump"].done').waitFor();
  await p.keyboard.press('Escape');
  assert.deepEqual(await read(),before);
  await p.reload();await tap('start');
  await p.waitForSelector('.field [data-do=auto][aria-pressed=false]');
  const shot = ()=>p.locator('.field .hold[data-do="attack"]').evaluate(el=>{
    const {x,y,width} = el.getBoundingClientRect();
    return {x,y,width,opacity:getComputedStyle(el).opacity};
  });
  assert.equal((await shot()).opacity,'0.6');
  assert.equal(await p.locator('.field .control-bar.assist-pad:not(.large-pad)').count(),1);
  await tap('pause');await tap('pad');await pick('large',1);
  const big = await shot();
  await pick('size',0);
  assert.ok((await shot()).width<big.width);
  await pick('size',2);await pick('inset',0);await pick('lift',0);
  const low = await shot();
  assert.ok(low.x>big.x && low.y>big.y);
  await pick('reset');
  assert.deepEqual((await read()).controls,{large:true,autoAttack:false,size:1,inset:1,lift:1,opacity:2});
  const paused = await read();
  await startTraining();
  await p.keyboard.down('ArrowRight');
  await p.keyboard.down('KeyJ');
  await p.keyboard.down('Space');
  await yard.locator('[data-task=combo].done').waitFor();
  await p.keyboard.up('Space');await p.keyboard.up('KeyJ');await p.keyboard.up('ArrowRight');
  assert.equal(await yard.locator('.yard-task.done').count(),4);
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await p.waitForSelector('.practice-yard[data-phase=paused]');
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await practice('resume');await practice('restart');
  assert.equal(await yard.locator('.yard-task.done').count(),0);
  await practice('exit');
  await p.locator('.pad-sheet').waitFor();
  assert.deepEqual(await read(),paused,'训练场应与正式战斗和计时隔离');
  await tap('close');await tap('resume');
  assert.equal(await p.locator('.field .large-pad:not(.assist-pad)').count(),1);
  assert.equal(await p.locator('.hold.pressed').count(),0);
  assert.equal(await p.locator('.field [data-do=auto]').getAttribute('aria-pressed'),'false');
  assert.deepEqual((await read()).checkpoint.qs,paused.checkpoint.qs);
  assert.deepEqual(errors,[]);
  console.log('按键自定义与复位、刷新续用、首页和暂停进入训练、四项练习、失焦恢复、重来与存档隔离通过。');
}
(async()=>{
  const b = engine ? await webkit.launch({executablePath:engine}) : await chromium.launch({channel:'chrome'});
  try {await test(b)} finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
