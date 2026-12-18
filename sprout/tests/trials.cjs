// node sprout/tests/trials.cjs index.html
'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require('./browser.cjs');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const engine = process.env.SPROUT_WEBKIT;
const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;
async function test(browser) {
  const p = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:!engine});
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.route(/^https?:/i,route=>{errors.push(route.request().url());return route.abort()});
  await p.addInitScript(() => {
    const fixture = sessionStorage.getItem('trial-fixture');
    if (fixture) {
      sessionStorage.removeItem('trial-fixture');
      localStorage.setItem('starseed.v1',fixture);
    }
    if (localStorage.getItem('starseed.v1')) return;
    const t = new Date();
    const day = [t.getFullYear(), t.getMonth()+1, t.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
    localStorage.setItem('starseed.v1',JSON.stringify({
      v:1,levels:{1:3,2:3,3:1},facts:{},gold:48,owned:[0],muted:true,reduced:false,autoFull:false,trialDay:day
    }));
  });
  const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const click = id => p.locator('[data-do="' + id + '"]').tap();
  const press = id => p.locator('[data-trial="' + id + '"]').tap();
  const phase = name => p.locator('.sheet.trial[data-phase="' + name + '"]').waitFor();
  const count = selector => p.locator(selector).count();
  const text = selector => p.locator(selector).innerText();
  const snap = async name => {
    if (!process.env.SPROUT_SHOTS) return;
    await p.waitForTimeout(230);
    await p.screenshot({path:resolve(process.env.SPROUT_SHOTS,'trial-'+name+'.png')});
  };
  async function layout(w,h) {
    await p.setViewportSize({width:w,height:h});
    await p.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h && document.querySelector('#app').clientHeight===h,[w,h]);
    const problems = await p.locator('.sheet').evaluate(async sheet=>{
      await document.fonts.ready;
      const issues = [];
      for (const el of [sheet,...sheet.querySelectorAll('.forge-choices button,.forge-choices,.trial-task,.trial-message,.trial-equation,.trial-options,[data-trial]')]) {
        const r = el.getBoundingClientRect();
        if (r.top < -1 || r.left < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1 ||
            el.scrollWidth > el.clientWidth+2 || el.scrollHeight > el.clientHeight+2)
          issues.push(el.className + ' 溢出 ' + [el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight]);
        if (el.matches('button:enabled') && document.elementFromPoint(r.x + r.width/2,r.y + r.height/2)?.closest('button') !== el)
          issues.push(el.className + ' 遮挡');
        if ([568,874].includes(innerWidth) && el.matches('.forge-trial,[data-trial]:enabled')) {
          for (const dy of [-21,21])
            if (r.height<43.9 || document.elementFromPoint(r.x+r.width/2,r.y+r.height/2+dy)?.closest('button')!==el)
              issues.push((el.className || el.dataset.trial)+' 热区偏小');
        }
      }
      return issues;
    });
    await snap((await count('.trial') ? await p.locator('.trial').getAttribute('data-phase') : 'forge') + w);
    assert.deepEqual(problems,[],w+'×'+h+' '+problems);
  }
  async function solve(correct,keyboard = false) {
    await phase('ask');
    const q = (await text('.trial-equation')).replace(/\s/g,'');
    const [a,b,c] = q.split(/[×=]/);
    const answer = b === '?' ? Number(c) / Number(a) : Number(a)*Number(b);
    const index = await p.locator('.trial-options button').evaluateAll((buttons,[n,ok])=>
      buttons.findIndex(el=>(el.getAttribute('aria-label')==='选择 '+n)===ok), [answer,correct]);
    assert.ok(index >= 0);
    if (keyboard) await p.keyboard.press(String(index+1));
    else await press(index);
    await phase(correct?'hit':'miss');
    return q;
  }
  await p.goto(url);
  await click('skipIntro');
  await click('shop');
  await p.locator('.forge-step[data-do="forge:7"]').tap();
  assert.equal(await count('.forge-trial'),0);
  await p.locator('.forge-buy').tap();
  await click('buy:5');
  await p.locator('.forge-buy').tap();
  assert.equal(await text('.forge-trial'),'剑术试炼');
  assert.equal(await p.locator('.forge-buy').getAttribute('data-do'),'buy:6');
  const sizes = [[320,568],[568,240],[568,320],[812,270],[874,358],[844,390],[1024,768],[1280,720],[390,844]];
  for (const [w,h] of sizes) await layout(w,h);
  await click('forge:trial');
  for (const [w,h] of sizes) await layout(w,h);
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('.forge-step[aria-pressed=true]').getAttribute('data-do'),'forge:6');
  await click('forge:trial');
  await solve(true);
  await p.keyboard.press('1');
  await phase('ask');
  assert.match(await text('.trial-tip'),/1 \/ 3/);
  const missed = await solve(false,true);
  await snap('miss');
  assert.equal(await count('.trial-options'),0);
  assert.deepEqual((await save()).owned,[0,5]);
  const attempt = await save();
  assert.equal(await count('.trial-meter .footprint'),1);
  await layout(568,240);
  await press('practice');
  await phase('practice');
  await layout(320,568);
  await layout(568,240);
  const b = Number(missed.split(/[×=]/)[1]);
  await p.locator('.trial-options button:not([aria-label="选择 '+b+'"])').first().tap();
  await phase('practice');
  await p.locator('.trial-options button[aria-label="选择 '+b+'"]').tap();
  await phase('review');
  assert.deepEqual((await save()).facts,attempt.facts);
  assert.deepEqual((await save()).owned,[0,5]);
  await press('retry');
  assert.match(await text('.trial-tip'),/0 \/ 3/);
  const questions = new Set();
  for (let n = 0; n < 3; n++) questions.add(await solve(true,n===1));
  assert.equal(questions.size,3);
  assert.equal(questions.has(missed),false);
  const done = await save();
  assert.equal(done.gear,6);
  assert.equal(done.gold,48);
  assert.deepEqual(done.owned,[0,5,6]);
  assert.equal(done.trialUsed,'');
  assert.equal(Object.values(done.facts).reduce((s,f)=>s+f.total,0),5);
  await phase('won');
  await snap('won');
  await press('demo');
  await p.locator('.forge-stage.demonstrating canvas').waitFor();
  await click('forge:try');
  assert.deepEqual((await save()).facts,done.facts);
  assert.equal((await save()).gold,done.gold);
  assert.match(await text('.forge-stage b'),/进化成功/);
  await p.locator('.forge-step[data-do="forge:7"]').tap();
  await click('forge:trial');
  await press('medal');
  await phase('confirm');
  await snap('medal');
  await press('cancel');
  assert.deepEqual((await save()).owned,done.owned);
  await press('medal');
  await press('redeem');
  await phase('won');
  await p.reload();
  const morning = await save();
  assert.equal(morning.gold,48);
  assert.equal(morning.gear,7);
  assert.equal(morning.trialUsed,morning.trialDay);
  assert.deepEqual(morning.owned,[0,5,6,7]);
  assert.deepEqual(morning.facts,done.facts);
  await click('shop');
  await p.locator('.forge-step[data-do="forge:8"]').tap();
  await click('forge:trial');
  assert.equal(await count('.trial-medal'),0);
  await click('close');
  assert.equal(await p.locator('.forge-step[aria-pressed=true]').getAttribute('data-do'),'forge:8');
  for (const gold of [8,11]) {
    await p.evaluate(({today,gold}) => {
      sessionStorage.setItem('trial-fixture',JSON.stringify({
        v:1, levels:{}, facts:{}, owned:[0,13],gear:13,gold,trialHalf:today,trialUsed:'',muted:true,reduced:true,autoFull:false
      }));
    }, {today:morning.trialDay,gold});
    await p.reload();
    await click('shop');
    await p.locator('.forge-step[data-do="forge:14"]').tap();
    assert.equal(await p.locator('.forge-buy').isDisabled(),true);
    await click('forge:trial');
    assert.match(await text('.trial-medal'), /半价勋章.*10/);
    await press('medal');
    await phase('confirm');
    assert.match(await text('.trial-price'),/原价\s*20\s*实付\s*10\s*余额\s*\d+/);
    for (const [w,h] of [[320,568],[568,240],[568,320],[812,270],[390,844]]) await layout(w,h);
    await snap('half'+gold);
    await press('cancel');
    assert.equal((await save()).trialUsed,'');
    assert.equal((await save()).gold,gold);
    await press('medal');
    if (gold < 10) {
      assert.match(await text('.trial-task p'), /还差 2 金币/);
      assert.equal(await p.locator('[data-trial=redeem]').isDisabled(),true);
      await click('close');
      const short = await save();
      assert.equal(short.trialUsed,'');
      assert.equal(short.gold,gold);
      assert.deepEqual(short.owned,[0,13]);
    } else {
      await press('redeem');
      await phase('won');
      const half = await save();
      assert.equal(half.trialUsed,morning.trialDay);
      assert.equal(half.gold,1);
      assert.equal(half.gear,14);
      assert.equal(await text('.home-nav .wallet'),'1');
      await press('back');
      assert.equal((await text('.forge-wallet')).trim(),'1');
      await p.reload();
      assert.deepEqual((await save()).owned,[0,13,14]);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('武器试炼前置、九种尺寸、触摸和键盘、错句练习、三连中、直达试招、完美和半价勋章、余额不足与刷新保存通过');
}
(async()=>{
  const browser = engine ? await webkit.launch(engine==='1'?{}:{executablePath:engine}) : await chromium.launch({channel:'chrome'});
  try {await test(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
