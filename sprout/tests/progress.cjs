// node sprout/tests/progress.cjs [index.html]
// 独立、断网的 Chrome 上下文。只推进浏览器时钟，不写入、不预填游戏存档。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('./browser.cjs');

async function verify(page) {
  const file = pathToFileURL(process.argv[2] ? resolve(process.argv[2]) : resolve(__dirname, '../index.html'));
  const errors = [];
  page.setDefaultTimeout(6000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (req) => {
    if (/^https?:/i.test(req.url())) errors.push('出现联网请求 ' + req.url());
  });
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const button = (id) => page.locator('[data-do="' + id + '"]').first();
  const click = (id) => button(id).click();
  const advance = (ms) => page.clock.runFor(ms);
  const ready = () => page.waitForSelector('[data-do="auto"][aria-pressed="false"]');
  const intro = page.locator('#opening');
  const today = '2026-12-14';
  const elapsed = async () => (await read())?.days?.[today] ?? 0;

  // 当地时间 12 月 14 日 00:05，此刻 UTC 仍为 13 日，防止使用 UTC 日期存档。
  await page.clock.install({ time: new Date('2026-12-13T16:04:00Z') });
  await page.clock.pauseAt(new Date('2026-12-13T16:05:00Z'));
  await page.goto(file.href);

  async function skipIntro() {
    await advance(350);
    await intro.waitFor({ state: 'visible' });
    await click('skipIntro');
    await advance(700);
    await intro.waitFor({ state: 'hidden' });
    await button('start').waitFor();
  }
  async function sameDayReload() {
    await page.reload();
    await advance(450);
    await button('start').waitFor();
    assert.equal(await intro.isVisible(), false, '同一天刷新不应再次播放开场');
  }
  await skipIntro();
  await advance(5000);
  assert.equal(await elapsed(), 0, '开场和首页不计时');
  await click('book');
  await page.locator('.facts').waitFor();
  await advance(7500);
  await click('home');
  await advance(3000);
  const bookTime = await elapsed();
  assert.ok(bookTime >= 6500 && bookTime <= 7500, '图鉴时长异常 ' + bookTime);
  assert.deepEqual(Object.keys((await read()).days), [today]);
  assert.equal((await read()).kid, true, '新玩家默认使用六六形象');
  await advance(6000);
  assert.equal(await elapsed(), bookTime, '回家后不应继续计时');
  console.log('通过首次开场跳过、六六默认形象、本地日期、图鉴计时和首页停计');

  await click('start');
  await ready();
  await advance(1800);
  await page.keyboard.down('ArrowRight');
  await advance(350);
  await page.keyboard.up('ArrowRight');
  await advance(200);
  await click('pause');
  await page.locator('.pause').waitFor();
  const paused = await read();
  const position = paused.checkpoint.position;
  assert.ok(position?.x > 0, '暂停时未保存已向右移动的位置');
  const fieldTime = paused.days[today];
  assert.ok(fieldTime > bookTime, '闯关中没有累计学习时长');
  await advance(8500);
  assert.equal(await elapsed(), fieldTime, '暂停画面不计时');
  await sameDayReload();
  assert.equal(await elapsed(), fieldTime, '刷新后时长应保留');
  await click('start');
  await ready();
  await advance(1800);
  await click('pause');
  await page.locator('.pause').waitFor();
  const resumed = await read();
  assert.deepEqual(resumed.checkpoint.position, position, '恢复后在同一平台原位站立');
  assert.deepEqual(resumed.checkpoint.coins, paused.checkpoint.coins);
  assert.ok(resumed.days[today] > fieldTime, '刷新继续冒险时应当接着当天累计');
  await click('home');
  await click('report');
  await page.locator('.report [data-do="history"]').click();
  const calendar = page.locator('.study-week');
  await calendar.waitFor();
  assert.equal(await calendar.locator(':scope > *').count(), 7);
  const row = calendar.locator('[data-date="' + today + '"]');
  assert.match(await row.innerText(), /今天/);
  assert.equal(await row.locator('b').innerText(), Math.floor(resumed.days[today] / 1000) + '秒');
  await click('close');
  await click('close');
  console.log('通过暂停停计、关卡原地续玩、刷新续计和 7 天学习记录');

  async function solve(index) {
    await page.locator('.problem').waitFor();
    const { drill } = await read();
    assert.equal(drill?.idx, index, '练习题号未按顺序保存');
    const q = drill.qs[index];
    const option = q.options.indexOf(q.answer);
    assert.notEqual(option, -1);
    await click('answer:' + option);
    await page.locator('.reward').waitFor();
    await click('continue');
  }
  await click('book');
  await click('practice:facts');
  await solve(0);
  await advance(2500);
  const saved = await read();
  assert.equal(saved.drill.idx, 1);
  await sameDayReload();
  await click('keepPractice');
  await page.locator('.problem').waitFor();
  const kept = await read();
  assert.equal(kept.drill.idx, 1);
  assert.deepEqual(kept.drill.qs, saved.drill.qs, '重开后应保留同一轮题目与选项');
  assert.deepEqual(kept.facts, saved.facts, '恢复练习不能重复计分');
  for (let i = 1; i < 5; i++) await solve(i);
  const photo = page.locator('.victory .real-photo');
  await photo.waitFor({ state: 'visible' });
  await photo.evaluate((img) => img.decode());
  assert.ok(await photo.evaluate((img) => img.naturalWidth > 0 && img.naturalHeight > 0));
  const done = await read();
  assert.equal(done.drill, null);
  assert.equal(done.practice, 1);
  assert.deepEqual(done.checkpoint.position, position, '单独练习不能覆盖冒险位置');
  console.log('通过练习续答、不重复计分、练习通关照片展示和独立关卡存档');

  await page.clock.setSystemTime(new Date('2026-12-14T16:05:00Z'));
  await page.reload();
  await skipIntro();
  await click('book');
  await advance(6500);
  await click('home');
  await advance(3000);
  const next = await read();
  assert.equal(next.days[today], done.days[today], '隔日仍保留前一天的时长');
  assert.ok(next.days['2026-12-15'] >= 5500 && next.days['2026-12-15'] <= 6500, '新一天应单独累计');
  assert.deepEqual(errors, []);
  console.log('通过隔日欢迎、新一天单独计时、上一天时长保留');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 780 },
      offline: true,
      timezoneId: 'Asia/Shanghai',
      reducedMotion: 'no-preference',
    });
    await verify(page);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
