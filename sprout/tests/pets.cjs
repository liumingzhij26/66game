// node sprout/tests/pets.cjs index.html。每次使用隔离存档，只有旧存档条件由测试预设。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const engine = process.env.SPROUT_WEBKIT;
async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 874, height: 358 }, isMobile:true,hasTouch:true,
    offline: !engine, reducedMotion:'reduce' });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => { errors.push(e.stack); console.error(e.stack); });
  await page.route(/^https?:/i, r => { errors.push(r.request().url()); return r.abort(); });
  const status = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const tap = sel => page.locator(sel).first().tap();
  const action = id => tap('[data-do="' + id + '"]');
  const sub = id => tap('.spiritlab [data-spirit="' + id + '"]');
  const read = s => page.locator(s).innerText();
  const shape = (width,height) => page.setViewportSize({width,height});
  const snap = async name => {
    if (!process.env.SPROUT_SHOTS) return;
    await page.waitForTimeout(170);
    await page.screenshot({path:resolve(process.env.SPROUT_SHOTS, name+'.jpg'),quality:94});
  };
  const help = () => tap('.pet-call');
  const ask = async () => { await help(); await action('yes'); await page.locator('.spiritlab').waitFor(); };
  const finish = async () => { await sub('skip'); await sub('continue'); };
  // 等旧页面的 pagehide 存档完成，再替换测试场景。
  await page.addInitScript(() => {
    const fixture = sessionStorage.getItem('fixture');
    if (!fixture) return;
    sessionStorage.removeItem('fixture');
    localStorage.setItem('starseed.v1',fixture);
  });
  const seed = async patch => {
    await page.evaluate(patch => sessionStorage.setItem('fixture',JSON.stringify({
      v:1, levels:{}, facts:{}, muted:true, reduced:true, autoFull:false, ...patch,
    })),patch);
    await page.reload();
  };
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'sprout/index.html')).href);
  await action('skipIntro');
  await seed({stars:2});
  await action('book');
  await action('practice:facts');
  await help();
  assert.ok(await page.locator('[data-do=yes]').isDisabled());
  await action('no');
  assert.equal((await status()).stars,2);
  assert.deepEqual((await status()).drill.assists,[]);
  await action('close'); await action('leavePractice'); await action('home');
  await seed({stars:15,fx:1,levels:{1:3,2:2,3:1}});
  await action('more');
  await action('pack');
  await action('spirits');
  await page.locator('.spirit-tile').first().waitFor();
  assert.equal(await page.locator('.spirit-tile[aria-pressed]').count(),4);
  await tap('.spirit-tile[data-spirit=drake]');
  await action('close');
  await action('close');
  assert.equal((await status()).spirit,'drake');
  await action('book'); await action('tab:1'); await action('practice:memory');
  const q = (await status()).drill.qs[0];
  await snap('memory');
  await help(); await action('no');
  assert.equal((await status()).stars,15);
  await help(); await tap('[data-guest=prince]'); await snap('ask'); await action('yes');
  assert.deepEqual((await status()).drill.assists,[0]);
  assert.equal((await status()).stars,12);
  await sub('next'); await sub('prev'); await sub('skip');
  assert.equal(await read('.sp-title mark'),String(q.answer));
  await sub('replay'); await page.keyboard.press('Escape');
  await page.reload(); await action('keepPractice');
  await ask(); await sub('skip'); await snap('explain');
  assert.equal((await status()).stars,12);
  await sub('continue');
  const solved = await status();
  assert.equal(solved.drill.first,0);
  assert.equal(solved.drill.result,true);
  assert.equal(solved.stars,13);
  assert.equal(solved.spirit,'drake','临时讲解不更换随行灵宠');
  assert.equal(solved.facts[q.key].first,0);
  assert.equal(solved.facts[q.key].total,1);
  await ask(); await finish();
  for (const key of ['facts','stars','gold','petLessons','drill']) assert.deepEqual((await status())[key], solved[key]);
  await page.reload(); await action('more'); await action('pack');
  assert.match(await read('[data-do="fx:1"]'),/樱花/);
  await action('fx:0'); await action('fx:1');
  assert.equal((await status()).fx,1);
  console.log('余额不足、取消、切灵宠、记忆题讲解、刷新重看、代答记录与拖尾保留通过');
  const levels = Object.fromEntries(Array.from({length:27},(_,i)=>[i+1,3]));
  await seed({ levels, stars:100, kingdom:{cleared:10}, owned:[0,5,6,7,8,39,40],gear:40 });
  await action('petHome');
  assert.equal(await page.locator('.spirit-tile[aria-pressed]').count(),6);
  await tap('[data-spirit=king]'); await snap('spirits');
  await action('close');
  await action('map'); await action('kingdom'); await action('screening'); await action('reel:19'); await action('watch:199');
  await tap('[data-lab=skip]');
  for (const [w,h] of [[320,568],[568,320],[874,358]]) {
    await shape(w,h); await snap('adv'+w); await help(); await snap('confirm'+w); await action('no');
    assert.equal(await page.locator('.starlab').getAttribute('data-phase'),'result');
  }
  // 选做时暂停自动演示。答错后可直接回到免费讲解，也可请灵宠接手。
  const tryIt = () => tap('[data-lab="try"]');
  const answer = n => tap('[data-lab="pick"][value="' + n + '"]');
  await tryIt();
  await tap('[data-lab="watch"]');
  await tryIt();
  await answer(171);
  assert.match(await read('.lab-coach span'),/答对/);
  await tryIt(); await answer(162); await snap('guess');
  assert.match(await read('.lab-coach span'),/少了 1 列/);
  assert.equal((await status()).stars,100);
  await help(); await action('no');
  assert.equal(await page.locator('.starlab').getAttribute('data-phase'),'try');
  assert.ok(await page.locator('[data-lab="pick"][value="162"]').isDisabled());
  await ask(); await sub('next'); await sub('next');
  await shape(1200,730); await snap('spwork'); await sub('skip'); await snap('spresult');
  assert.equal(await read('.sp-title mark'),'171');
  await sub('continue');
  await page.locator('.film-room').waitFor();
  assert.equal((await status()).stars,97);
  assert.deepEqual((await status()).kingdom.seen,[199]);
  assert.deepEqual((await status()).facts,{});
  await action('watch:199'); await ask(); await finish();
  assert.equal((await status()).stars,97);
  console.log('进阶换解法、取消回到原步骤、9×19 最终答案、免费重看和星阵记录通过');
  await page.reload(); await action('settings'); await action('backup');
  const backup = await status();
  const [picker] = await Promise.all([page.waitForEvent('filechooser'),action('import')]);
  await picker.setFiles({name:'starseed.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await tap('#confirm');
  const restored = await status();
  for (const key of ['stars','petLessons','spirit','owned','gear']) assert.deepEqual(restored[key],backup[key],key);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('新版存档导入通过');
}
(async () => {
  const browser = await (engine ? webkit.launch({executablePath:engine}) : chromium.launch({channel:'chrome'}));
  try { await check(browser); } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
