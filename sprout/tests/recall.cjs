// node sprout/tests/recall.cjs [index.html]
// 修改的只有测试页时钟，全部存档由游戏自己的按钮生成。
'use strict';
const {chromium,webkit} = require('./browser.cjs');
const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
async function run(p) {
  const url = pathToFileURL(process.argv[2] ? resolve(process.argv[2]) : resolve(__dirname,'../index.html')).href;
  const errors = [];
  p.on('pageerror', e=>errors.push(e.message));
  await p.route(/^https?:/i,route=>{errors.push(route.request().url());return route.abort()});
  p.setDefaultTimeout(5000);
  const day = n => p.clock.setFixedTime(new Date('2026-12-' + n + 'T03:00:00Z'));
  const state = () => p.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const tap = id => p.locator('[data-do="'+id+'"]').first().tap();
  const gift = p.locator('.recall-result [data-do="shop"]');
  const trial = id => p.locator('[data-trial="'+id+'"]');
  const openTrial = async () => {
    await p.locator('.forge-step[data-do="forge:6"]').tap();
    await tap('forge:trial');
    await p.locator('.sheet.trial[data-phase="ask"]').waitFor();
  };
  const cancelTrial = async () => {
    await trial('cancel').tap();
    await tap('close');
    await tap('close');
    assert.equal((await state()).trialUsed,'','取消兑换保留勋章');
  };
  const checkGift = async (width,height) => {
    await p.setViewportSize({width,height});
    await p.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h &&
      document.querySelector('#app').clientHeight===h,[width,height]);
    const layout = await gift.evaluate(async button => {
      await document.fonts.ready;
      const r = button.getBoundingClientRect();
      return {
        visible:r.top>=0 && r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight,
        clickable:button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
        clipped:button.scrollWidth>button.clientWidth+1 || button.scrollHeight>button.clientHeight+1,
      };
    });
    assert.deepEqual(layout,{visible:true,clickable:true,clipped:false},width+'×'+height+' 勋章入口');
  };
  const answer = async q => {
    await tap('answer:'+q.options.indexOf(q.answer));
    await tap('continue');
  };
  await day(15);
  await p.goto(url);
  await tap('skipIntro');
  await tap('book');
  await tap('number:6');
  await tap('practice:facts');
  const original = (await state()).drill.qs;
  await tap('hint');
  for (const q of original) await answer(q);
  await tap('leavePractice');
  await tap('home');
  await tap('report');
  const summary = () => p.locator('.recall-link').innerText();
  assert.match(await summary(), /独立算对 4 句.*隔天再练 0 句/);
  await day(16);
  await p.reload();
  await tap('skipIntro');
  assert.equal(await p.locator('[data-do="warmup"]').count(),1);
  await tap('report');
  assert.match(await summary(), /独立算对 0 句.*隔天再练 5 句/);
  await tap('recall');
  await tap('practice:recall');
  const review = (await state()).warmup.qs;
  assert.equal((await state()).drill,null);
  assert.equal(review[0].key, original[0].key);
  for (const q of review) assert.notEqual(q.kind, original.find(prev=>prev.key===q.key).kind);
  await answer(review[0]);
  await tap('hint');
  await answer(review[1]);
  await p.reload();
  await tap('warmup');
  assert.equal((await state()).warmup.idx, 2);
  for (const q of review.slice(2)) await answer(q);
  assert.equal((await state()).trialDay,'','看过提示，不能领取免费进化勋章');
  assert.equal((await state()).trialHalf,'2026-12-16','借助提示完成隔天挑战可领半价勋章');
  assert.match(await gift.innerText(),/勋章.*半价/);
  // 第一次进工坊先领免费基础武器，余额不足时不误扣勋章。
  await gift.tap();
  await tap('buy:5');
  await openTrial();
  await trial('medal').tap();
  assert.match(await p.locator('.trial-tip').innerText(),/半价/);
  assert.ok(await trial('redeem').isDisabled());
  await cancelTrial();
  await tap('report');
  assert.match(await summary(), /独立算对 4 句.*隔天再练 0 句/);
  assert.match(await p.locator('.stats').innerText(), /4\/45/);
  await tap('close');
  await tap('leavePractice');
  await tap('settings');
  await tap('backup');
  const [dl] = await Promise.all([p.waitForEvent('download'), tap('export')]);
  const buffer=await readFile(await dl.path());
  const [picker]=await Promise.all([p.waitForEvent('filechooser'), tap('import')]);
  await picker.setFiles({ name:'recall.json', mimeType:'application/json', buffer });
  await p.locator('#confirm').tap();
  assert.deepEqual((await state()).recalls,JSON.parse(buffer).recalls);
  assert.equal((await state()).trialHalf,'2026-12-16','同日存档往返后保留半价勋章');
  await day(17);
  await p.reload();
  await tap('skipIntro');
  await tap('report');
  assert.match(await summary(), /独立算对 0 句.*隔天再练 1 句/);
  await tap('close');
  await tap('warmup');
  const last = (await state()).warmup.qs;
  assert.deepEqual(last.map(q=>q.key),[review[1].key], '不为隔天单句练习补位');
  assert.match(await p.locator('.q-progress').innerText(),/1 \/ 1/);
  await answer(last[0]);
  assert.equal((await state()).warmup,null);
  assert.equal((await state()).recalls[last[0].key].retained,'2026-12-17');
  assert.match(await p.locator('.recall-message').innerText(),/昨天的.*自己想起来/);
  const prize = await state();
  assert.equal(prize.trialDay,'2026-12-17','隔天挑战只有一题也能独立答对获勋章');
  assert.equal(prize.trialHalf,'','上一天的半价勋章已过期');
  assert.equal(prize.trialUsed,'');
  assert.match(await gift.innerText(),/勋章.*免费/);
  for (const [w,h] of [[320,568],[390,844],[812,270],[874,358],[568,320]]) await checkGift(w,h);
  await gift.tap();
  await openTrial();
  await trial('medal').tap();
  assert.match(await p.locator('.trial-price').innerText(),/实付 0/);
  assert.ok(await trial('redeem').isEnabled());
  await cancelTrial();
  await tap('practice:bonus');
  const extra = (await state()).warmup;
  assert.equal(extra.qs.length,1);
  assert.ok(original.some(q=>q.key===extra.qs[0].key));
  await answer(extra.qs[0]);
  assert.equal(await gift.count(),0,'加练不重复发放勋章');
  assert.equal((await state()).trialDay,prize.trialDay);
  assert.equal((await state()).trialUsed,'');
  await tap('leavePractice');
  await tap('shop');
  await openTrial();
  await trial('medal').tap();
  // 停在确认页跨过午夜，即使不刷新也不能使用昨天的勋章。
  await day(18);
  await trial('redeem').tap();
  await p.locator('.sheet.trial[data-phase="ask"]').waitFor();
  assert.equal(await trial('medal').count(),0);
  assert.deepEqual((await state()).owned,[0,5]);
  assert.equal((await state()).gold,prize.gold);
  await p.reload();
  await tap('skipIntro');
  assert.equal(await p.locator('[data-do="warmup"]').count(),0);
  await tap('shop');
  await openTrial();
  assert.equal(await trial('medal').count(),0,'重新进入工坊时，昨天的勋章已失效');
  assert.equal(Object.keys((await state()).facts).length,5);
  assert.deepEqual(errors,[]);
  console.log('隔天复习、提示后半价、全独立免费、勋章入口五种手机尺寸、工坊取消、加练不重复发奖、跨日失效和存档往返通过。');
}
(async()=>{
  const engine = process.env.SPROUT_WEBKIT;
  const browser = engine ? await webkit.launch(engine==='1'?{}:{executablePath:engine}) : await chromium.launch({channel:'chrome'});
  try {
    await run(await browser.newPage({viewport:{width:568,height:320},timezoneId:'Asia/Shanghai',
      isMobile:true,hasTouch:true,offline:!engine,reducedMotion:'reduce'}));
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
