// node sprout/tests/gatemouse.cjs index.html
// 鼠标实点画布上的门牌、门框与键帽。故意不调用 locator.click，防止自动等待掩盖热区偏移。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;

async function test(browser) {
  const page = await browser.newPage({ viewport:{width:1366,height:768}, offline:!engine });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/i, route => { errors.push(route.request().url());return route.abort(); });
  await page.addInitScript(() => {
    localStorage.setItem('starseed.v1', JSON.stringify({
      v:1, auto:true, autoFull:false, muted:true, facts:{}, gateSides:'00',
      levels:Object.fromEntries(Array.from({length:10}, (_,i) => [i+1,3])),
    }));
    const queue = new Map();
    let key = 0, time = 0;
    window.requestAnimationFrame = f => { queue.set(++key,f);return key };
    window.cancelAnimationFrame = k => queue.delete(k);
    window.runGate = n => {
      for (let i=0; i<n; ++i) {
        time += 100;
        for (const [k, f] of [...queue]) if (queue.delete(k)) f(time);
        if (n === 120 && document.querySelector('[data-lane]')) break;
      }
    };
  });
  page.setDefaultTimeout(8000);
  const tick = n => page.evaluate(n => window.runGate(n), n);
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await page.locator('[data-do=start]').first().click();
  await page.waitForFunction(() => document.querySelector('[data-do=auto][aria-pressed=true]'),null,{polling:25});
  await tick(120);
  await tick(240);
  const lanes = page.locator('.rg-mouse [data-lane]');
  assert.equal(await lanes.count(), 2, '长时间未选时必须留在门前');
  assert.equal(await page.locator('.rg-mouse [data-lane][aria-pressed=false]').count(), 2);
  const options = (await lanes.allTextContents()).map(Number);
  assert.equal(options[1], 24);
  assert.ok([20,28].includes(options[0]));
  for (const [w,h] of [[1366,768],[1024,768],[1920,1080]]) {
    await page.setViewportSize({width:w, height:h});
    // 等内部画布也完成重排，避免把上一个视口的热区当成基准。
    await page.waitForFunction(([w,h]) => {
      const canvas = document.querySelector('#world');
      return innerWidth === w && innerHeight === h && canvas.clientWidth === w &&
        Math.abs(canvas.width / canvas.height - w/h) < .001;
    },[w,h],{polling:25});
    await tick(1);
    for (const [lane, dx, dy] of [[0,-80,-53],[1,80,58],[0,-138,0],[1,0,0]]) {
      const el = lanes.nth(lane);
      const rect = await el.boundingBox();
      const x = .68*w + dx*h/720, y = ((lane ? 420 : 240)+dy)*h/720;
      await page.mouse.move(x,y);
      // 全局按钮的悬停动画需 200 毫秒才完全结束。
      await page.waitForTimeout(225);
      assert.deepEqual(await el.boundingBox(),rect,'悬停不能改变热区');
      assert.ok(await el.evaluate(b => b.matches(':hover') && getComputedStyle(b,'::after').content !== 'none'));
      await page.mouse.down();
      assert.equal(await el.getAttribute('aria-pressed'),'true','按下时就选中');
      await page.mouse.move(w*.25,h*.45);
      await page.mouse.up();
      assert.equal(await el.getAttribute('aria-pressed'),'true','滑出热区才松手也不会漏选');
    }
  }
  for (const code of ['1','2']) {
    await page.keyboard.press(code);
    assert.equal(await lanes.nth(+code-1).getAttribute('aria-pressed'),'true');
  }
  // 选门后要从桥头跑完最后一段，改选沿用最后一次决定，只结算一次。
  await tick(20);
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  assert.equal(state.checkpoint.idx,1);
  assert.equal(state.checkpoint.rain.results[0],'hit');
  assert.equal(state.facts['4x6'].first,1);
  assert.equal(state.gateChain,1);
  assert.deepEqual(errors,[]);
  console.log('电脑鼠标试跑时长、悬停、两扇门的边缘和键帽、按下后滑出、键盘换门、一次结算通过');
}

(async () => {
  const browser = await (engine ? webkit.launch(engine === '1' ? {} : {executablePath:engine}) :
    chromium.launch({channel:'chrome'}));
  try { await test(browser); } finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
