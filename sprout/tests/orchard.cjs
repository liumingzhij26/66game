// node sprout/tests/orchard.cjs sprout/index.html
// 只预置第一关已通关的独立档。真实走完第二关的五道题，再换本地日历验证来信。
'use strict';
const {chromium,webkit}=require('./browser.cjs');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const engine=process.env.SPROUT_WEBKIT;
async function check(browser) {
  const p=await browser.newPage({viewport:{width:874,height:358},isMobile:true,hasTouch:true,
    reducedMotion:'reduce',offline:!engine});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(18000);
  const btn=a=>p.locator('[data-do="'+a+'"]').first();
  const tap=a=>btn(a).tap();
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const day=n=>p.clock.setFixedTime(new Date('2026-12-'+n+'T12:00:00'));
  const reload=async n=>{await day(n);await p.reload();if(await btn('skipIntro').count())await tap('skipIntro');};
  const fit=async (selector='.sheet')=>{
    for(const [width,height] of [[480,233],[568,240],[320,568],[390,844],[1280,720],[874,358]]) {
      await p.setViewportSize({width,height});
      await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&document.querySelector('#app').clientHeight===h,[width,height]);
      const issues=await p.locator(selector).first().evaluate(async root=>{
        await document.fonts.ready;
        await new Promise(r=>requestAnimationFrame(r));
        return [root,...root.querySelectorAll('button')].filter(b=>{
          const r=b.getBoundingClientRect();
          return r.top<0 || r.left<0 || r.right>innerWidth+1 || r.bottom>innerHeight+1 ||
            b===root && (b.scrollHeight>b.clientHeight+1 || b.scrollWidth>b.clientWidth+1) ||
            b.matches('.picnic-num,.picnic-add,.picnic-return,.num-key,.post-invite,.post-wish,[data-do=nextWish]') &&
              [568,874].includes(innerWidth) && r.height<43.9 ||
            !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }).map(b=>b.dataset.do || b.className);
      });
      assert.deepEqual(issues,[],selector+' '+width+'×'+height+' 热区或滚动异常');
    }
  };
  await day(19);
  await p.addInitScript(()=>{
    if (!localStorage.getItem('starseed.v1')) localStorage.setItem('starseed.v1',JSON.stringify({
      v:1,levels:{1:3},facts:{},auto:true,rainbow:false,autoFull:false,spirit:'rex',muted:true,reduced:true,
    }));
  });
  await p.goto(pathToFileURL(resolve(process.argv[2]||'sprout/index.html')).href);
  await tap('skipIntro');await tap('start');
  for(let i=0;i<4;i++) {
    await p.locator('.problem').waitFor();
    const cp=(await state()).checkpoint,q=cp.qs[i];
    assert.equal(cp.n,2);assert.equal(cp.idx,i);
    if(q.kind==='memory') await tap('flip');
    await tap('answer:'+q.options.indexOf(q.answer));
    await tap('continue');
  }
  await p.locator('.windy-orchard').waitFor();
  const before=await state(),q=before.checkpoint.qs[4];
  assert.equal(before.post.orchard,null);
  assert.equal(await p.locator('.plate-dish use[href="#plate-peach"]').count(),12);
  await p.locator('.plate-op').filter({hasText:'+'}).tap();
  assert.equal((await state()).post.orchard,null);
  await p.locator('.plate-op').filter({hasText:'×'}).tap();
  assert.equal(await p.locator('.picnic-basket use').count(),12);
  const picked=await state();
  assert.deepEqual(picked.post.orchard,{day:'2026-12-19',pet:'rex',pick:0,done:''});
  for(const k of ['stars','facts','recalls','trail','gold'])assert.deepEqual(picked[k],before[k],k);
  await tap('plateNext');
  assert.equal(await p.locator('.orchard-trees use[href="#orchard-tree"]').count(),9);
  assert.equal(q.key,'1x9');
  await tap('answer:'+q.options.indexOf(q.answer));
  assert.equal((await state()).post.picked['1x9'],'2026-12-19');
  await reload(19);await tap('mail');
  assert.equal(await btn('peachMail').count(),0);
  await reload(21);await tap('mail');await fit();
  assert.match(await btn('wishMath').innerText(),/帮我找回/);
  assert.match(await p.locator('.post-tip').innerText(),/选|手输/);
  await tap('wishMath');
  await tap('close');await tap('leavePractice');await tap('mail');
  const paused=await state();
  await tap('peachMail');await fit();
  await tap('peachShare:3');
  assert.equal(await p.locator('.picnic-basket use').count(),3);
  assert.equal(await p.locator('.picnic-table use[href="#plate-peach"]').count(),9);
  await reload(22);await tap('mail');await tap('peachMail');
  assert.equal(await p.locator('.picnic-basket use').count(),3);
  await p.keyboard.press('5');
  assert.equal(await p.locator('.missing-peach').count(),3);
  await fit();await tap('peachStep');
  assert.match(await p.locator('.picnic').innerText(),/12 ÷ 3 = 4/);
  assert.match(await p.locator('.picnic').innerText(),/熔岩龙王/);
  assert.equal(await p.locator('.picnic-table use[href="#plate-peach"]').count(),12);
  await fit();await tap('picnicReturn');
  const split=await state();
  assert.equal(split.post.orchard.done,'2026-12-22');
  assert.equal(split.post.math,false);
  for(const k of ['stars','facts','recalls','trail','gold','warmup','checkpoint'])assert.deepEqual(split[k],paused[k],k);
  assert.equal(await btn('peachMail').count(),0);
  await tap('wishMath');
  for(let i=0;i<paused.warmup.qs.length;i++) {
    const q=paused.warmup.qs[i];
    await tap('answer:'+q.options.indexOf(q.answer));await tap('continue');
  }
  await fit('.recall-result');
  await tap('nextWish');
  await p.locator('.forge-test,[data-use="form"]').first().waitFor();
  await tap('close');
  assert.equal(await p.locator('.post-letter').count(),1);
  // 另一份同样装过篮的临时档，当天没有到期练习。换了伙伴也应记得原来是谁摘的。
  await p.addInitScript(orchard=>localStorage.setItem('starseed.v1',JSON.stringify({
    v:1,levels:{1:3},facts:{},stars:10,autoFull:false,spirit:'prince',muted:true,reduced:true,post:{orchard},
  })),picked.post.orchard);
  await reload(23);await tap('mail');
  assert.match(await btn('wishMath').innerText(),/分一分/);
  await tap('wishMath');
  for(let i=0;i<4;i++) await tap('peachStep');
  assert.match(await p.locator('.picnic').innerText(),/熔岩龙王/);
  await tap('picnicReturn');
  const noDue=await state();
  assert.ok(noDue.post.math);
  assert.deepEqual(noDue.facts,{});
  assert.equal(noDue.stars,10);
  assert.ok(await btn('wishMath').isDisabled());
  assert.deepEqual(errors,[]);
  console.log('1-2 果园、错题、装篮、九棵树、来信跨日重载、保留练习、分桃与另一个心愿通过。');
}
(async()=>{
  const browser=engine?await webkit.launch(engine==='1'?{}:{executablePath:engine}):await chromium.launch({channel:'chrome'});
  try {await check(browser);} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
