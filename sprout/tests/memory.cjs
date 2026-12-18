// node sprout/tests/memory.cjs [index.html]
'use strict';
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('./browser.cjs');

async function test(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(6000);
  const tap = (id) => page.locator('[data-do="' + id + '"]').tap();
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const numbers = () => page.locator('.choice b').allTextContents();
  const file = process.argv[2] ? resolve(process.argv[2]) : resolve(__dirname, '../index.html');
  await page.goto(pathToFileURL(file).href);
  await tap('skipIntro');
  await tap('book');
  await tap('tab:1');
  await tap('practice:memory');
  const { qs } = (await state()).drill;
  const right = (q) => 'answer:' + q.options.indexOf(q.answer);
  const wrong = (q) => 'answer:' + q.options.findIndex((v) => v !== q.answer);
  const flip = async (q) => {
    assert.deepEqual(await numbers(), q.options.map(String));
    assert.equal(await page.locator('.choice:disabled').count(), 3);
    await tap('flip');
    assert.deepEqual(await numbers(), ['?', '?', '?']);
  };
  const faceUp = async (q) => {
    assert.deepEqual(await numbers(), q.options.map(String));
    assert.equal(await page.locator('.choice:enabled').count(), 3);
    assert.equal(await page.locator('[data-do="peek"]').count(), 0);
    assert.match(await page.locator('.ask').innerText(), /再算一次/);
  };
  const answer = async (q, first, stars) => {
    await tap(right(q));
    const saved = await state();
    assert.equal(saved.stars, stars);
    assert.deepEqual(saved.facts[q.key], { total: 1, first, streak: first, miss: 1 - first });
    await tap('continue');
  };

  // 忘了位置后，明牌仍有完整的三个选择，刷新或从备份恢复都保持明牌。
  await flip(qs[0]);
  await tap(wrong(qs[0]));
  await faceUp(qs[0]);
  const opened = await state();
  assert.deepEqual(opened.facts, {});
  assert.equal(opened.stars, 0);
  assert.deepEqual(opened.drill.wrong, []);
  assert.deepEqual(opened.drill.assists, []);
  await page.reload();
  await tap('keepPractice');
  await faceUp(qs[0]);
  await tap('close');
  await tap('leavePractice');
  await tap('home');
  await tap('settings');
  await tap('backup');
  const [download] = await Promise.all([page.waitForEvent('download'), tap('export')]);
  const buffer = await readFile(await download.path());
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), tap('import')]);
  await picker.setFiles({ name: 'memory.json', mimeType: 'application/json', buffer });
  await page.locator('#confirm').tap();
  await tap('keepPractice');
  await faceUp(qs[0]);
  await answer(qs[0], 1, 2);

  // 再看一次只重播记忆阶段，下一题仍从背面猜牌。
  await flip(qs[1]);
  await tap('peek');
  await flip(qs[1]);
  await answer(qs[1], 1, 4);

  // 同一个选项，明牌选错才算错题。单看提示记为求助，不新增错题。
  await flip(qs[2]);
  await tap(wrong(qs[2]));
  await faceUp(qs[2]);
  await tap(wrong(qs[2]));
  assert.equal(await page.locator('.choice.tried:disabled').count(), 1);
  assert.deepEqual((await state()).drill.wrong, [2]);
  await answer(qs[2], 0, 5);
  await flip(qs[3]);
  await tap('hint');
  await tap(wrong(qs[3]));
  await faceUp(qs[3]);
  assert.deepEqual((await state()).drill.assists, [3]);
  await answer(qs[3], 0, 6);
  await flip(qs[4]);
  await answer(qs[4], 1, 8);
  const notes = (await state()).recalls;
  assert.equal(notes[qs[0].key].turned,true);
  assert.equal(notes[qs[0].key].missed,undefined);
  assert.equal(notes[qs[1].key].turned,undefined);
  assert.equal(notes[qs[2].key].missed,true);
  assert.equal(notes[qs[2].key].turned,true);
  assert.equal(notes[qs[3].key].assisted,true);
  assert.equal(notes[qs[3].key].missed,undefined);
  await page.locator('.victory').waitFor();
  assert.equal((await state()).drill, null);
  await tap('leavePractice');
  await tap('tab:2');
  const reviews = await page.locator('[data-do^="review:"]').evaluateAll((els) => els.map((el) => el.dataset.do));
  assert.deepEqual(reviews, ['review:' + qs[2].key]);
  const { helpOnly } = (await state()).trail;
  assert.equal(helpOnly[qs[3].key], 1);
  assert.equal(helpOnly[qs[2].key], undefined);
  assert.deepEqual(errors, []);
  console.log('通过翻错后明牌、单看牌不计错、明牌选错与单看提示分开记录、刷新和备份恢复、星星去重');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await test(await browser.newPage({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
      offline: true,
      reducedMotion: 'reduce',
    }));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
