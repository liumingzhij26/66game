// node sprout/tests/extras.cjs [index.html]
'use strict';
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('./browser.cjs');

async function test(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(5000);
  const file = process.argv[2] ? resolve(process.argv[2]) : resolve(__dirname, '../index.html');
  await page.goto(pathToFileURL(file).href);
  const click = (id) => page.locator(`[data-do="${id}"]`).click();
  const openPack = async () => {
    if (await page.locator('.home-nav [data-do="more"]').isVisible()) await click('more');
    await click('pack');
  };
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const chooseFile = async (button, file) => {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), click(button)]);
    await picker.setFiles(file);
  };
  assert.equal(await state(), null);
  await click('skipIntro');

  await openPack();
  await chooseFile('upload', resolve(__dirname, '../assets/star.webp'));
  const photo = await page.locator('.pack-top img[alt="我的角色"]').getAttribute('src');
  assert.match(photo, /^data:image\/webp;base64,/);
  await page.reload();
  assert.equal(await page.locator('.custom-cover').getAttribute('src'), photo);
  // 旁观实际绘制，确认主角图片也出现在关卡画布中。
  await page.evaluate(() => {
    const avatar = localStorage.getItem('starseed.v1.avatar');
    const proto = CanvasRenderingContext2D.prototype,
      draw = proto.drawImage;
    proto.drawImage = function (...args) {
      draw.apply(this, args);
      if (this.canvas.id === 'world' && args[0].src === avatar) {
        window.sawCustomPlayer = true;
        proto.drawImage = draw;
      }
    };
  });
  await click('start');
  await page.waitForFunction(() => window.sawCustomPlayer);
  await click('pause');
  await click('home');
  await openPack();
  await click('original');
  assert.equal(await page.locator('.pack-top img[alt="小芽"]').count(), 1);
  await page.reload();
  assert.equal(await page.locator('.custom-cover').count(), 0);
  console.log('通过角色上传、刷新、关卡绘制、换回小芽');

  await click('book');
  await click('number:6');
  await click('practice:facts');
  const [a, b] = (await page.locator('.problem .equation').innerText()).match(/\d+/g).map(Number);
  const key = Math.min(a, b) + 'x' + Math.max(a, b);
  const answer = (n) => page.locator(`.choice[aria-label="选择 ${n}"]`).click();
  const wrong = (await page.locator('.choice b').allTextContents()).map(Number).find((v) => v !== a * b);
  await answer(wrong);
  assert.equal(await page.locator('.choice.tried:disabled').count(), 1);
  await answer(a * b);
  assert.deepEqual((await state()).facts[key], { total: 1, first: 0, streak: 0, miss: 1 });
  await click('close');
  await click('leavePractice');
  await click('tab:2');
  assert.equal(await page.locator(`[data-do="review:${key}"]`).count(), 1);
  await click('practice:weak');
  const review = (await state()).drill.qs;
  assert.deepEqual(review.map(q => q.key === key), [true, false, false, true, false], '单道错题穿插在第1和第4题');
  assert.equal(new Set(review.map(q => q.key)).size, 4);
  for (let i = 0; i < 5; i++) {
    await answer(review[i].answer);
    assert.equal((await state()).facts[key].streak, i >= 3 ? 2 : 1);
    await click('continue');
  }
  await click('leavePractice');
  assert.match(await page.locator('.review h2').innerText(), /空/);
  await click('home');
  console.log('通过答错、纠正、进入错题本与复习移除');

  await click('book');
  await click('number:7');
  await click('practice:facts');
  const problem = (await state()).drill.qs[0];
  await answer(problem.answer);
  await click('continue');
  await click('close');
  await click('leavePractice');
  await click('home');
  await click('settings');
  await click('pad');
  await page.locator('[data-pad="size"][data-index="2"]').click();
  await page.locator('[data-pad="autoAttack"]').click();
  await page.getByRole('button',{name:'完成',exact:true}).click();
  await click('backup');
  const before = await state();
  assert.equal(before.controls.size, 2);
  assert.equal(before.controls.autoAttack, true);
  const [download] = await Promise.all([page.waitForEvent('download'), click('export')]);
  const buffer = await readFile(await download.path());
  assert.deepEqual(JSON.parse(buffer), before);
  await click('reset');
  await page.locator('#confirm').click();
  assert.equal((await state()).stars, 0);
  assert.equal((await state()).controls.autoAttack, false);
  await click('settings');
  await click('backup');
  await chooseFile('import', { name: 'test.json', mimeType: 'application/json', buffer });
  await page.locator('#confirm').click();
  await page.reload();
  const after = await state();
  for (const name of [
    'stars',
    'facts',
    'practice',
    'levels',
    'best',
    'days',
    'bookState',
    'kid',
    'gold',
    'gear',
    'owned',
    'controls',
  ])
    assert.deepEqual(after[name], before[name]);
  const route = (s) => [
    s.checkpoint.n,
    s.checkpoint.idx,
    s.checkpoint.qs,
    s.checkpoint.position,
    s.drill.idx,
    s.drill.qs,
  ];
  assert.deepEqual(route(after), route(before));
  await click('keepPractice');
  assert.equal((await state()).drill.idx, 1);
  assert.ok((await page.locator('.problem').innerText()).includes(before.drill.qs[1].prompt));
  assert.deepEqual(errors, []);
  console.log('通过临时存档导出、清空、导入与刷新恢复');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await test(await browser.newPage({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' }));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
