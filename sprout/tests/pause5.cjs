// node sprout/tests/pause5.cjs [index.html]。设置 SPROUT_WEBKIT=1 或指定 pw_run.sh 可测 WebKit。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;
const sizes = [
  [320,568], [568,320], [375,667], [667,375], [390,844], [844,390], [402,874], [874,358],
  [430,932], [932,430], [812,270], [640,360], [768,1024], [1024,768], [820,1180], [1180,820],
  [1024,1366], [1366,1024], [480,320], [499,320], [535,276], [568,262], [812,248], [874,402],
];

// 逐个文本节点测有效行框。直接检查按钮外框看不出文字换行，也无法发现挤出边框的图标。
function inspect() {
  const sheet = document.querySelector('.sheet.pause');
  const rect = sheet.getBoundingClientRect();
  const buttons = [...sheet.querySelectorAll('button')].filter(b => b.getClientRects().length);
  const issues = [];
  const seen = [];
  const inside = (a,b) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.right <= b.right + 1 && a.bottom <= b.bottom + 1;
  if (sheet.scrollWidth > sheet.clientWidth + 1) issues.push('面板横向溢出');
  if (sheet.scrollHeight > sheet.clientHeight + 1) issues.push('面板纵向溢出 ' + (sheet.scrollHeight-sheet.clientHeight));
  for (const button of buttons) {
    const box = button.getBoundingClientRect();
    const label = button.textContent.trim() || button.dataset.do;
    const tree = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const ys = [];
    const font = parseFloat(getComputedStyle(button).fontSize);
    while (tree.nextNode()) {
      if (!tree.currentNode.textContent.trim()) continue;
      range.selectNodeContents(tree.currentNode);
      for (const r of range.getClientRects()) {
        if (!r.width || !r.height) continue;
        ys.push(r.top + r.height / 2);
        if (!inside(r,box)) issues.push(label + '文字超出按钮');
      }
    }
    if (ys.length && Math.max(...ys) - Math.min(...ys) > font * .65) issues.push(label + '折行');
    if (label !== button.dataset.do && !ys.length) issues.push(label + '未显示');
    for (const img of button.querySelectorAll('img,svg')) {
      if (img.getClientRects().length && !inside(img.getBoundingClientRect(), box)) issues.push(label + '图标超出按钮');
    }
    for (const [name,b] of seen) {
      if (Math.min(box.right,b.right) - Math.max(box.left,b.left) > 1 &&
          Math.min(box.bottom,b.bottom) - Math.max(box.top,b.top) > 1) issues.push(name + '重叠' + label);
    }
    seen.push([label,box]);
    if (!inside(box,rect)) issues.push(label + '超出面板');
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    if (hit?.closest('button') !== button) issues.push(label + '无法点中');
  }
  return issues;
}

async function run(browser, advanced, failures) {
  const page = await browser.newPage({
    viewport:{width:844,height:390}, hasTouch:true, isMobile:true, reducedMotion:'reduce', offline:!engine,
  });
  page.setDefaultTimeout(6500);
  page.on('pageerror', e => failures.push(e.message));
  await page.route(/^https?:/i, route => { failures.push(route.request().url()); return route.abort(); });
  await page.addInitScript(plus => {
    const key = 'starseed.v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      v:1, muted:true, reduced:true, auto:true, autoFull:false, rainbow:true, facts:{},
      levels:Object.fromEntries(Array.from({length:plus ? 27 : 26},(_,i) => [i+1,3])),
      expedition:{mode:0,pace:2,losses:4},
    }));
  }, advanced);
  const tap = action => page.locator('[data-do="' + action + '"]').first().tap();
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await tap('skipIntro');
  for (const boss of [false, true]) {
    if (boss) {
      // 用这一局游戏实际生成的题目和装备进入首领战，并保留彩虹门复盘入口。
      await page.evaluate(plus => {
        const key = 'starseed.v1', save = JSON.parse(localStorage.getItem(key));
        const cp = plus ? save.voyage : save.checkpoint;
        Object.assign(cp, {
          idx:4, first:5, streak:5, earned:10, paid:[2,2,2,2,2],
          boss:true, wave:0, remaining:plus ? 3 : 5, slow:true,
        });
        if (cp.rain) cp.rain.slots.forEach((slot,i) => { if (slot) cp.rain.results[i] = 'pass'; });
        delete cp.position;
        localStorage.setItem(key,JSON.stringify(save));
      },advanced);
      await page.reload();
    }
    await tap('start');
    if (advanced && !boss) await tap('voyage:10');
    await page.locator('[data-do="auto"][aria-pressed="true"]').waitFor();
    await tap('pause');
    const panel = page.locator('.sheet.pause');
    await panel.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const buttons = await panel.locator('button').allTextContents();
    for (const name of ['武器库','灵宠', advanced ? '星狮王国' : '冒险地图', '保存并回家','动作 · 小芽帮忙','继续冒险']) {
      assert.ok(buttons.includes(name), '暂停菜单缺少' + name + ' ' + buttons.join(' '));
    }
    if (boss) {
      assert.ok(buttons.includes('回看彩虹门'), '测试应覆盖带彩虹门复盘的暂停页');
      assert.ok(buttons.some(name => name.includes('手动战斗时生效')), '测试应覆盖最长的慢动作提示');
    }
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height});
      await page.waitForFunction(([w,h]) => innerWidth === w && innerHeight === h &&
        document.querySelector('#app').clientHeight === h, [width,height]);
      const tag = (advanced ? '进阶' : '主线') + (boss ? '首领' : '跑酷') + width + '×' + height;
      const problems = await page.evaluate(inspect);
      if (problems.length) failures.push(tag + ' ' + problems.join('、'));
      if (process.env.SPROUT_SHOTS && (problems.length || width === 844 || width === 390)) {
        await page.screenshot({path:resolve(process.env.SPROUT_SHOTS,tag + '.png')});
      }
    }
    await panel.locator('[data-do="home"]').tap();
    await page.locator('[data-do="start"]').waitFor();
  }
  await page.close();
}
(async () => {
  const browser = engine ? await webkit.launch(engine === '1' ? {} : {executablePath:engine}) :
    await chromium.launch({channel:'chrome'});
  try {
    const failures = [];
    for (const advanced of [false,true]) await run(browser,advanced,failures);
    assert.equal(failures.length,0,failures.join('\n'));
    console.log((engine ? 'WebKit' : 'Chrome') + ' 通过 ' + sizes.length * 4 + ' 组暂停菜单测试，含主线和进阶、首领、横竖屏及最长动作提示。');
  } finally { await browser.close(); }
})().catch(error => { console.error(error);process.exitCode=1; });
