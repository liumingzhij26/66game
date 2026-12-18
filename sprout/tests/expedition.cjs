// node sprout/tests/expedition.cjs [index.html]
// Only the 27 completed levels and the 12 recorded sightings are simulated in a temporary profile.
// All changes to outfits, companions, secret rooms, rewards and backups are made with game controls.
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const { resolve } = require('node:path');
const { readFile } = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

const forms = ['fire', 'ice', 'thunder', 'angel', 'knight', 'rainbow', 'super'];
const monsters = [
  'hedgehog',
  'squirrel',
  'owl',
  'turtle',
  'frog',
  'bee',
  'ghost',
  'mushroom',
  'crab',
  'snowman',
  'dragon',
  'robot',
];
const prizes = [
  ['pet', 'bee'],
  ['form', 'angel'],
  ['form', 'knight'],
  ['pet', 'ghost'],
  ['form', 'rainbow'],
  ['hat', 'cap'],
  ['pet', 'dragon'],
  ['hat', 'ring'],
  ['hat', 'crown'],
];
async function check(browser) {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
    offline: !process.env.SPROUT_WEBKIT,
    acceptDownloads: true,
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^https?:/i, (route) => {
    errors.push(route.request().url());
    return route.abort();
  });
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const click = (selector) =>
    page.evaluate((sel) => {
      const b = document.querySelector(sel);
      if (!b || b.disabled || b.closest('[inert]')) throw Error('操作不可用 ' + sel);
      b.click();
    }, selector);
  const act = (id) => click('[data-do="' + id + '"]');
  const openAtlas = async () => {
    await page.locator('.home-nav [data-do="more"]').tap();
    await page.locator('.more-grid [data-do="atlas"]').tap();
  };
  const openTab = (id) => click('[data-page="' + id + '"]');
  const pick = (i) => click('[data-tile="' + i + '"]');
  const use = (name) => click('[data-use="' + name + '"]');
  const counter = () => page.locator('.atlas-counter b').innerText();
  const count = (selector) => page.locator(selector).count();

  await page.goto(pathToFileURL(resolve(process.argv[2] || 'sprout/index.html')).href);
  await act('skipIntro');
  await openAtlas();
  assert.equal(await counter(), '1 / 7');
  await pick(6);
  assert.equal(await count('[data-use="form"]'), 0);
  await openTab(1);
  assert.equal(await count('.atlas-tiles .mystery'), 12);
  await openTab(2);
  assert.equal(await count('.atlas-tiles .mystery'), 9);
  assert.equal(await count('[data-use="travel"]'), 0);
  await act('close');
  const seen = Object.fromEntries(monsters.map((id, i) => [id, { island: 1 + (i % 9), count: 2 + i }]));
  const levels = Object.fromEntries(Array.from({ length: 27 }, (_, i) => [i + 1, 3]));
  await page.evaluate((initial) => localStorage.setItem('starseed.v1', JSON.stringify(initial)), {
    v: 1,
    levels,
    muted: true,
    reduced: true,
    facts: {},
    expedition: { seen },
  });
  await page.reload();
  await openAtlas();
  assert.equal(await counter(), '7 / 7');
  assert.equal(await count('.atlas-tiles .found'), 7);
  for (const [i, f] of forms.entries()) {
    await pick(i);
    assert.equal(await page.locator('.atlas-portrait canvas').getAttribute('data-form'), f);
    await use('form');
    assert.equal((await read()).expedition.form, f);
    assert.equal(await page.locator('[data-use="form"]').innerText(), '换回原装');
  }
  await use('form');
  assert.equal((await read()).expedition.form, '');
  await openTab(1);
  assert.equal(await counter(), '12 / 12');
  assert.match(await page.locator('.atlas-counter').innerText(), /浮岛探险家/);
  const names = new Set();
  for (let i = 0; i < 12; i++) {
    await pick(i);
    names.add(await page.locator('.atlas-cap h3').innerText());
    const countText = await page.locator('.atlas-cap small').innerText();
    assert.ok(countText.includes('遇见 ' + (i + 2) + ' 次'));
    const eq = await page.locator('.atlas-rhyme').innerText();
    const [a, b, v] = eq.match(/\d+/g).map(Number);
    assert.ok(a > 0 && a <= 9 && b > 0 && b <= 9 && v === a * b);
    await page.locator('.atlas-portrait img').evaluate((img) => img.decode());
  }
  assert.equal(names.size, 12);
  await openTab(2);
  assert.equal(await counter(), '0 / 9');
  assert.equal(await count('.atlas-tiles .found'), 9);

  async function trip() {
    await act('close');
    await act('settings');
    await act('backup');
    const before = await read();
    const [download] = await Promise.all([page.waitForEvent('download'), act('export')]);
    const buffer = await readFile(await download.path());
    assert.deepEqual(JSON.parse(buffer).expedition, before.expedition);
    await act('reset');
    await click('#confirm');
    assert.deepEqual((await read()).expedition.gates, {});
    await act('settings');
    await act('backup');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), act('import')]);
    await chooser.setFiles({ name: 'expedition.json', mimeType: 'application/json', buffer });
    await page.locator('#confirm').waitFor({ state: 'attached' });
    await click('#confirm');
    await page.reload();
    const after = await read();
    for (const key of ['levels', 'facts', 'stars', 'gold', 'expedition'])
      assert.deepEqual(after[key], before[key], key);
    await openAtlas();
    await openTab(2);
  }

  async function solve(id, step, replay) {
    assert.match(await page.locator('.vault-path span').innerText(), new RegExp('^' + (step + 1) + ' / 3'));
    const b = 2 + (id % 2 ? 3 : 0) + step;
    const answer = step === 1 ? b : id * b;
    const values = await page
      .locator('[data-solve]')
      .evaluateAll((buttons) => buttons.map((b) => Number(b.lastChild.textContent)));
    assert.equal(new Set(values).size, 3);
    assert.ok(values.includes(answer), [id, step, answer, values].join('-'));
    if (!step) assert.equal(await count('.vault-grid i'), answer);
    if (!step && !replay) {
      const wrong = values.findIndex((n) => n !== answer);
      await click('[data-solve="' + wrong + '"]');
      assert.equal(await count('.v-help [data-solve]:disabled'), 1);
      assert.equal((await read()).expedition.gates[id], 0);
    }
    await click('[data-solve="' + values.indexOf(answer) + '"]');
    assert.equal(await count('.v-solved [data-next]'), 1);
    assert.equal((await read()).expedition.gates[id], replay ? 3 : step + 1);
  }

  let gold = 0;
  for (const [index, [slot, prize]] of prizes.entries()) {
    const id = index + 1;
    await pick(index);
    await use('travel');
    for (let step = 0; step < 3; step++) {
      await solve(id, step, false);
      if (step === 2) gold += 10 + index * 5;
      assert.equal((await read()).gold, gold);
      if (id === 1 && step === 0) {
        await page.reload();
        await openAtlas();
        await openTab(2);
        await pick(index);
        await use('travel');
      } else if (id === 6 && step === 1) {
        await act('close');
        await trip();
        await pick(index);
        await use('travel');
      } else if (step < 2) await click('[data-next]');
    }
    await click(id === 1 ? '[data-next]' : '[data-prize]');
    assert.equal(await counter(), id + ' / 9');
    assert.equal(
      await page.locator('.atlas-tiles [aria-pressed="true"]').getAttribute('data-tile'),
      String(index),
    );
    await use('prize');
    assert.equal((await read()).expedition[slot], prize);
    await use('prize');
    assert.equal((await read()).expedition[slot], '');
    await use('prize');
    assert.equal((await read()).expedition[slot], prize);

    const before = await read();
    await use('travel');
    for (let step = 0; step < 3; step++) {
      await solve(id, step, true);
      if (step < 2) await click('[data-next]');
    }
    assert.match(await page.locator('.vault-path p').innerText(), /已收藏/);
    await click('[data-next]');
    const replayed = await read();
    for (const key of ['expedition', 'stars', 'gold']) assert.deepEqual(replayed[key], before[key]);
  }
  assert.equal(await counter(), '9 / 9');
  await trip();
  const end = await read();
  assert.equal(end.gold, 270);
  assert.deepEqual(end.levels, levels);
  assert.deepEqual(end.expedition.seen, seen);
  assert.deepEqual(Object.values(end.expedition.gates), Array(9).fill(3));
  assert.deepEqual([end.expedition.form, end.expedition.hat, end.expedition.pet], ['rainbow', 'crown', 'dragon']);
  assert.deepEqual(errors, []);
  console.log(
    '通过 7 种变身、12 种小怪图鉴、9 座秘境共 27 题、续玩、伙伴和头饰、270 金币奖励、重玩去重及两轮存档恢复。',
  );
}
(async () => {
  const browser = process.env.SPROUT_WEBKIT
    ? await webkit.launch({ executablePath: process.env.SPROUT_WEBKIT })
    : await chromium.launch({ channel: 'chrome' });
  try {
    await check(browser);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
