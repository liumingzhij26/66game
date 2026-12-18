// node sprout/tests/peaches.cjs index.html
// 练习场先对比同一对数字的两个故事，再从混合挑战回到原题。全程使用独立浏览器存档。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const engine = process.env.SPROUT_WEBKIT;
const sizes = [[480,233],[568,320],[874,358],[320,568],[390,844],[1280,720]];
async function check(browser) {
  const p = await browser.newPage({
    viewport:{width:480,height:233}, isMobile:true, hasTouch:true, offline:!engine,
  });
  p.setDefaultTimeout(5500);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.route(/^https?:/i, route => { errors.push(route.request().url()); return route.abort(); });
  await p.addInitScript(() => {
    if (!localStorage.getItem('starseed.v1')) localStorage.setItem('starseed.v1',
      JSON.stringify({v:1,levels:{},facts:{},muted:true,autoFull:false,reduced:true}));
  });
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const button = action => p.locator('[data-do="'+action+'"]').first();
  const tap = action => button(action).tap();
  const panel = p.locator('.sheet.plates-sheet');
  const checkEntry = async () => {
    for (const [width,height] of sizes) {
      await p.setViewportSize({width,height});
      await p.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h,[width,height]);
      const blocked = await p.locator('.handbook').evaluate(async book => {
        await document.fonts.ready;
        const bounds = book.getBoundingClientRect();
        const buttons = [...book.querySelectorAll('.tabs button,.practice-menu button')];
        return buttons.filter(el => {
          const r = el.getBoundingClientRect();
          return r.top<bounds.top || r.left<bounds.left || r.bottom>bounds.bottom || r.right>bounds.right ||
            !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) ||
            buttons.some(other => {
              if (other===el) return false;
              const o = other.getBoundingClientRect();
              return r.left<o.right && o.left<r.right && r.top<o.bottom && o.top<r.bottom;
            });
        }).map(el=>el.dataset.do);
      });
      assert.deepEqual(blocked,[],width+'×'+height+' 的练习场和标签页应完整可点，入口不重叠');
    }
    await p.setViewportSize({width:480,height:233});
  };
  const checkSizes = async () => {
    for (const [width,height] of sizes) {
      await p.setViewportSize({width,height});
      await p.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h,[width,height]);
      const clipped = await panel.evaluate(async sheet => {
        await document.fonts.ready;
        return [sheet,...sheet.querySelectorAll('.plate-dish,.plate-note,.plate-stem,button:enabled')].filter(el=>{
          const r = el.getBoundingClientRect();
          return r.width<=0 || r.height<=0 || r.top<0 || r.left<0 || r.right>innerWidth || r.bottom>innerHeight ||
            !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) ||
            (!el.classList.contains('round') && (el.scrollHeight>el.clientHeight+1 || el.scrollWidth>el.clientWidth+1));
        }).map(el => el.dataset.do || el.className);
      });
      assert.deepEqual(clipped,[],width+'×'+height+' 的题图、文字和按钮均应完整可见，无覆盖');
    }
    await p.setViewportSize({width:480,height:233});
  };
  const equation = async (op) => {
    const options = await panel.locator('.plate-op').allTextContents();
    const i = options.findIndex(text => text.includes(op));
    assert.ok(i>=0 && options.length===2, '应出现两个算式选项');
    return i;
  };

  await p.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await tap('skipIntro');
  await tap('book');
  await tap('tab:1');
  await checkEntry();
  const before = await state();
  await tap('peaches');
  await panel.waitFor();
  assert.deepEqual(await panel.locator('.plate-dish b').allTextContents(),['4 个','4 个','4 个']);
  await checkSizes();
  const mul = await equation('3 × 4'), add = await equation('3 + 4');
  await tap('platePick:'+add);
  assert.ok(await button('platePick:'+add).isDisabled(),'选错后不重复选择同一项');
  assert.ok(await button('platePick:'+mul).isEnabled());
  assert.match(await panel.innerText(),/再看看.*每盘一样多/);
  assert.equal((await state()).post.plate,0);
  await checkSizes();
  await tap('platePick:'+mul);
  assert.match(await panel.innerText(),/3 × 4 = 12 个/);
  assert.equal((await state()).post.plate,1);
  await checkSizes();
  await tap('plateNext');
  assert.deepEqual(await panel.locator('.plate-dish b').allTextContents(),['3 个','4 个']);
  await tap('plateHint');
  assert.match(await panel.innerText(),/两盘不一样多/);
  await checkSizes();
  await tap('platePick:'+await equation('3 + 4'));
  assert.match(await panel.innerText(),/3 \+ 4 = 7 个/);
  await tap('plateNext');
  await panel.waitFor({state:'hidden'});
  const after = await state();
  assert.equal(after.post.plate,2);
  for (const key of ['stars','facts','recalls','levels','drill','warmup','practice'])
    assert.deepEqual(after[key],before[key],key+' 不因对比小故事改变');

  // 混合挑战只穿插一道，选对算式不顶替下一道应用题，也不重复记分。
  await tap('practice:mixed');
  const q = (await state()).drill.qs[0];
  await tap('answer:'+q.options.indexOf(q.answer));
  await tap('continue');
  await panel.waitFor();
  const saved = await state();
  assert.equal(saved.drill.idx,1);
  assert.equal(saved.drill.qs[1].kind,'story');
  // 根据实际图案选算式。下一道应用题的答案随机，插题不能提前公布同一个结果。
  const amounts = (await panel.locator('.plate-dish b').allTextContents()).map(n=>parseInt(n,10));
  const a = amounts.length, b = amounts[0];
  assert.ok(a>=2 && amounts.every(n=>n===b));
  const op = a+' × '+b;
  await p.keyboard.press(String(1+await equation(op)));
  assert.equal(await panel.locator('.plate-result').innerText(),op+' = '+(a*b)+' 个');
  assert.notEqual(a*b,saved.drill.qs[1].answer);
  await p.keyboard.press('Enter');
  await p.locator('.sheet.quiz .problem').waitFor();
  const story = await state();
  assert.ok(story.post.plate>2 && story.post.plate%2===1);
  assert.equal(story.drill.plateSeen,1);
  assert.equal(story.drill.idx,1);
  assert.deepEqual(story.drill.qs[1],saved.drill.qs[1]);
  assert.deepEqual(story.facts,saved.facts);
  assert.equal(story.stars,saved.stars);
  await p.reload();
  await tap('book');
  await tap('tab:1');
  await checkEntry();
  await tap('keepPractice');
  await p.locator('.sheet.quiz .problem').waitFor();
  assert.equal(await panel.count(),0,'刷新后回到应用题，不重复展示插题');
  assert.deepEqual(errors,[]);
  await p.close();
}
(async () => {
  const browser = engine ? await webkit.launch(engine==='1'?{}:{executablePath:engine}) :
    await chromium.launch({channel:'chrome'});
  try {
    await check(browser);
    console.log('看图选算式两种摆盘、答错重试、提示、六种屏幕、键盘、混合挑战续题和记录隔离通过。');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
