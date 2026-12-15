// node sprout/tests/study3.cjs [index.html]
// 新存档，用实际操作生成冒险、练习及隔天挑战断点。仅通过游戏的导出、导入按钮测备份。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const file = pathToFileURL(resolve(process.argv[2] || 'sprout/index.html')).href;

async function check(browser) {
  const page = await browser.newPage({
    viewport: {width:844,height:390}, timezoneId:'Asia/Shanghai',
    isMobile:true,hasTouch:true,offline:!process.env.SPROUT_WEBKIT,reducedMotion:'reduce',
  });
  await page.route(/^https?:/i,r=>r.abort());
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  const state = () => page.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const tap = id => page.locator('[data-do="' + id + '"]').first().tap();
  const day = (n,s=0) => page.clock.setFixedTime(new Date('2026-12-' + n + 'T03:00:'+String(s).padStart(2,'0')+'Z'));
  const answer = q => tap('answer:' + q.options.indexOf(q.answer));
  const enter = async n => {
    await day(n);
    await page.reload();
    await tap('skipIntro');
  };
  const restore = async buffer => {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'),tap('import')]);
    await picker.setFiles({name:'snapshot.json',mimeType:'application/json',buffer});
    await page.locator('#confirm').tap();
  };
  const backup = async () => {
    await tap('settings');
    await tap('backup');
    const [dl] = await Promise.all([page.waitForEvent('download'),tap('export')]);
    return readFile(await dl.path());
  };
  await day(15);
  await page.goto(file);
  await tap('skipIntro');
  await tap('start');
  await page.locator('[data-do="auto"][aria-pressed="false"]').waitFor();
  await day(15,4);
  await tap('pause');
  await tap('home');
  await tap('book');
  await day(15,7);
  await tap('number:6');
  await tap('practice:facts');
  const fresh = await state();
  const first = fresh.drill.qs[0];
  await day(15,12);
  await answer(first);
  await day(15,18);
  await tap('continue');
  const after = await state();
  assert.equal(after.drill.idx,1);
  assert.equal(after.solveDays['2026-12-15'],5000,'赶路、翻图鉴和奖励页不属于解题');
  assert.equal(after.days['2026-12-15'],12000,'冒险、看图鉴、解题合计');
  await enter(16);
  await page.locator('.two-drills').waitFor();
  await tap('report');
  await tap('recall');
  await tap('practice:recall');
  const test = await state();
  assert.equal(test.warmup.qs.length,1);
  assert.deepEqual(test.drill,after.drill);
  assert.deepEqual(test.checkpoint,after.checkpoint);
  const q = test.warmup.qs[0];
  assert.equal(q.key,first.key);
  await day(16,3);
  await answer(q);
  const paid = await state();
  assert.equal(paid.warmup.result,true);
  assert.equal(paid.solveDays['2026-12-16'],3000);
  await page.reload();
  const future = await backup();
  await restore(future);
  const loaded = await state();
  for (const slot of ['drill','checkpoint','warmup']) {
    assert.deepEqual(loaded[slot].qs,paid[slot].qs,slot+' 备份应保留题目和选项');
    assert.equal(loaded[slot].idx,paid[slot].idx);
  }
  for (const k of ['solveDays','days','stars','facts','recalls']) assert.deepEqual(loaded[k],paid[k]);
  await tap('warmup');
  await page.locator('.reward').waitFor();
  await tap('continue');
  assert.match(await page.locator('.recall-message').innerText(),/自己想起来/);
  await tap('keepPractice');
  const resumed = await state();
  assert.equal(resumed.warmup,null);
  assert.deepEqual(resumed.drill.qs,after.drill.qs);
  assert.equal(resumed.drill.idx,1);
  assert.deepEqual(resumed.facts,paid.facts,'恢复已答题奖励页不重复结算');
  assert.equal(resumed.stars,paid.stars);
  await enter(17);
  assert.equal(await page.locator('[data-do="warmup"]').count(),0,'只有一句到期时，完成不会添加补位题');
  assert.equal(Object.keys((await state()).facts).length,1);
  // 工坊、亲子造桥、星桥和自由机关都能解题。交接、奖励和选关时停下解题计时。
  await tap('book');
  await tap('tab:3');
  await day(17,5);
  await tap('tab:1');
  await tap('maker');
  const maker = id => page.locator('[data-mk="'+id+'"]').tap();
  await day(17,7);
  await maker('send');
  await day(17,11);
  await maker('ready');
  await day(17,16);
  await maker('exit');
  await tap('bridge');
  await day(17,20);
  await page.locator('.br-choice').filter({hasText:/^12$/}).tap();
  await day(17,24);
  await page.locator('[data-bridge="back"]').tap();
  await tap('machines');
  await day(17,25);
  await tap('machine:3');
  const machine = id => page.locator('[data-mx="'+id+'"]').tap();
  await day(17,27);
  await machine('move:1');
  await page.locator('.mx-number[aria-label="选择 15"]').tap();
  await day(17,32);
  await machine('next');
  await day(17,36);
  await machine('back');
  await tap('close');
  await tap('home');
  const optional = await state();
  assert.equal(optional.solveDays['2026-12-17'],22000,'5秒工坊、7秒亲子、4秒星桥、6秒机关');
  assert.deepEqual(optional.facts,resumed.facts);
  assert.equal(optional.drill.idx,1);
  // 模拟 2.0 备份仍在旧的 drill 槽中储存一套五题的隔天练习。
  const old = JSON.parse(future);
  delete old.solveDays;
  delete old.warmup;
  old.drill.mode='recall';
  await tap('settings'); await tap('backup');
  await restore(Buffer.from(JSON.stringify(old)));
  const migrated = await state();
  assert.equal(migrated.drill,null);
  assert.equal(migrated.warmup.idx,1);
  assert.deepEqual(migrated.warmup.qs,old.drill.qs);
  assert.deepEqual(migrated.solveDays,{});
  await tap('days');
  assert.equal(await page.locator('[data-date="2026-12-15"] strong').innerText(),'—');
  await tap('close'); await tap('close'); await tap('warmup');
  assert.match(await page.locator('.q-progress').innerText(),/2 \/ 5/);
  assert.deepEqual(errors,[]);
  console.log('三类断点同时保存、单句回忆、跨天续答、按时段拆分计时、工坊/星桥/亲子/机关、奖励不重复、2.0 存档迁移均通过');
}
(async()=>{
  const b=process.env.SPROUT_WEBKIT ? await webkit.launch({executablePath:process.env.SPROUT_WEBKIT}) : await chromium.launch({channel:'chrome'});
  try {await check(b)} finally {await b.close()}
})().catch(e=>{ console.error(e); process.exitCode=1; });
