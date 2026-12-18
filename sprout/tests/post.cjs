// node sprout/tests/post.cjs index.html
'use strict';
const {chromium,webkit} = require('./browser.cjs');
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {readFile} = require('node:fs/promises');
const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;
const engine = process.env.SPROUT_WEBKIT;
async function check(browser) {
  const p = await browser.newPage({viewport:{width:874,height:358},hasTouch:true,isMobile:true,
    reducedMotion:'reduce',offline:!engine});
  const errors = [];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/i,r=>{errors.push(r.request().url());return r.abort();});
  p.setDefaultTimeout(5500);
  const state = () => p.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const button = key=>p.locator('[data-do="'+key+'"]').first();
  const tap = key=>button(key).tap();
  const day = n=>p.clock.setFixedTime(new Date('2026-12-'+n+'T12:00:00'));
  const q = async () => {const w=(await state()).warmup;return w.qs[w.idx];};
  const answer = async () => {const a=await q();await tap('answer:'+a.options.indexOf(a.answer));};
  const home = async () => {await tap('continue');await tap('leavePractice');};
  const type = async n=>{for(const k of String(n)) await tap('digit:'+k);};
  const reload = async dayNo=>{await day(dayNo);await p.reload();await tap('skipIntro');};
  const fit = async selector=>{
    for(const [width,height] of [[480,233],[320,568],[390,844],[844,390],[1280,720],[874,358]]) {
      await p.setViewportSize({width,height});
      await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&document.querySelector('#app').clientHeight===h,[width,height]);
      const issues=await p.locator(selector).evaluate(async root=>{
        await document.fonts.ready;
        await new Promise(r=>requestAnimationFrame(r));
        return [root,...root.querySelectorAll('button')].filter(b=>{
          const r=b.getBoundingClientRect();
          return r.top<0 || r.left<0 || r.right>innerWidth+1 || r.bottom>innerHeight+1 ||
            b===root && (b.scrollHeight>b.clientHeight+1 || b.scrollWidth>b.clientWidth+1) ||
            !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }).map(b=>b.dataset.do || b.className);
      });
      assert.deepEqual(issues,[],selector+' '+width+'×'+height+' 热区或滚动异常');
    }
  };
  await day(15);
  await p.addInitScript(()=>{
    if (!localStorage.getItem('starseed.v1')) localStorage.setItem('starseed.v1',JSON.stringify({
      v:1,levels:{1:3,2:3,3:3},facts:{},stars:10,muted:true,autoFull:false,
    }));
  });
  await p.goto(url);
  await tap('skipIntro');
  assert.equal(await p.locator('.mail-new').count(),1);
  await tap('mail');
  await fit('.post-letter');
  assert.ok(await button('handMail').isDisabled());
  await tap('wishMath');
  assert.equal((await q()).key,'2x3');
  await answer();
  await home();
  let d = await state();
  assert.deepEqual(d.post.ready,['2x3']);
  assert.equal(d.post.picked['2x3'],'2026-12-15');
  assert.deepEqual(d.post.typed,{});
  assert.ok(d.post.math);
  assert.deepEqual(d.post.stamps,[]);
  let forms=0,previews=0;
  for(let n=15;n<=21;n++) {
    if (n!==15) {
      await reload(n);
      assert.equal(await p.locator('.mail-new').count(),1);
      await tap('mail');
      assert.ok(!(await state()).post.math);
      if (n===16) {
        await tap('handMail');
        await fit('.number-pad');
        assert.equal(await p.locator('[data-do^="answer:"]').count(),0);
        assert.equal((await state()).warmup.mode,'recall');
        await type(9);
        await tap('digit:back');
        await type((await q()).answer);
        const before = await state();
        await p.reload();
        await tap('warmup');
        assert.equal(await p.locator('.pad-value').innerText(),before.warmup.digits);
        await tap('digit:ok');
        assert.deepEqual((await state()).post.shiny,['2x3']);
        assert.equal((await state()).post.typed['2x3'],'2026-12-16');
        assert.equal((await state()).stars,before.stars+3);
        await p.reload();
        await tap('warmup');
        assert.match(await p.locator('.sheet').innerText(),/闪亮金星/);
        await home();
        assert.equal((await state()).stars,before.stars+3);
        assert.equal((await state()).trialDay,'2026-12-16');
        await tap('report');
        await tap('recall');
        const example = await p.locator('.post-example').innerText();
        assert.match(example,/2 × 3/);
        assert.match(example,/独立选对\s*2026-12-15/);
        assert.match(example,/隔天自己输对\s*2026-12-16/);
        await tap('close');
        await tap('close');
        await tap('mail');
        await tap('handMail');
        await p.keyboard.press(String((await q()).answer));
        await p.keyboard.press('Enter');
        await home();
        assert.equal((await state()).stars,before.stars+5,'已点亮的口诀只给普通星星');
      } else {
        await tap('wishMath');
        await answer();
        await home();
      }
    }
    await tap('mail');
    const before=await state();
    assert.ok(before.post.math);
    assert.equal(before.post.adventure,false);
    await tap('wishAdventure');
    if (before.post.form) {
      forms++;
      await p.locator('[data-use="form"]').tap();
      assert.equal((await state()).expedition.form,before.post.form);
    } else {
      previews++;
      if (previews===1) {
        const other=p.locator('.forge-tile[aria-pressed=false]').first();
        await other.tap();
        await tap('forge:try');
        await p.locator('.demonstrating').waitFor();
        assert.equal((await state()).post.adventure,false,'试另一把武器不盖章');
        await tap('close');
        await tap('wishAdventure');
      }
      assert.equal((await state()).post.adventure,false,'只打开工坊不算试招');
      await tap('forge:try');
      await p.locator('.demonstrating').waitFor();
    }
    await tap('close');
    await p.locator('.post-letter').waitFor();
    d=await state();
    assert.ok(d.post.adventure);
    assert.equal(d.gold,before.gold);
    assert.equal(d.post.stamps.length,n-14);
    assert.ok(await button('wishAdventure').isDisabled());
    await tap('stamps');
    assert.equal(await p.locator('.post-calendar .is-stamped').count(),n-14);
    if (n===15) {
      await fit('.post-book');
      await tap('month:-1');
      assert.equal(await p.locator('.post-calendar .is-stamped').count(),0);
      await tap('month:1');
    }
    assert.equal(await p.locator('.post-badges .got').count(),(n>=17)+(n>=21));
    await tap('backMail');
    await tap('close');
    assert.equal(await p.locator('.mail-new').count(),0);
  }
  assert.ok(forms>0 && previews>0);
  // 旧档里只有一道独立做对的题。测试看提示、切回选项、退出后再答和备份恢复。
  await p.evaluate(()=>localStorage.setItem('starseed.v1',JSON.stringify({
    v:1,levels:{},facts:{'9x9':{first:1,total:1,streak:1,miss:0}},stars:10,muted:true,autoFull:false,
  })));
  await p.reload();
  await tap('mail');
  await tap('handMail');
  await type(8);
  await tap('close');
  await tap('leavePractice');
  await tap('settings');
  await tap('backup');
  const [dl]=await Promise.all([p.waitForEvent('download'),tap('export')]);
  const buffer=await readFile(await dl.path());
  const [picker]=await Promise.all([p.waitForEvent('filechooser'),tap('import')]);
  await picker.setFiles({name:'post.json',mimeType:'application/json',buffer});
  await p.locator('#confirm').tap();
  await tap('warmup');
  assert.equal(await p.locator('.pad-value').innerText(),'8');
  await type(2);
  await tap('digit:ok');
  await p.reload();
  await tap('warmup');
  assert.deepEqual((await state()).warmup.wrong,[0]);
  await type(81);
  await tap('digit:ok');
  await home();
  await tap('mail');
  await tap('handMail');
  await tap('hint');
  await tap('choices');
  await p.reload();
  await tap('warmup');
  await answer();
  await home();
  d=await state();
  assert.deepEqual(d.post.shiny,[]);
  assert.equal(d.stars,12);
  // 九排各九颗星，答错后的长提示、换回选项与键盘要同时可见。
  await tap('mail');
  await tap('handMail');
  await p.addInitScript(()=>{
    const key='starseed.v1', s=JSON.parse(localStorage.getItem(key));
    s.warmup.qs[0].kind='array';
    s.warmup.wrong=[0];
    localStorage.setItem(key,JSON.stringify(s));
  });
  await p.reload();
  await tap('warmup');
  assert.equal(await p.locator('.pad-array .dot').count(),81);
  await fit('.number-pad');
  assert.deepEqual(errors,[]);
  console.log('来信 7 天，试招 '+previews+' 次，换装 '+forms+' 次。手账、键盘、勋章、重试、续答与备份通过。');
  await p.close();
}
(async()=>{
  const browser=engine?await webkit.launch(engine==='1'?{}:{executablePath:engine}):await chromium.launch({channel:'chrome'});
  try {await check(browser);} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
