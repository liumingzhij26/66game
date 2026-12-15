// node sprout/tests/transform.cjs [index.html]
// Use only offscreen test canvases in a temporary browser profile.
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');
async function test(browser) {
  const page = await browser.newPage({ offline: !process.env.SPROUT_WEBKIT });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^https?:/i, (route) => {
    errors.push(route.request().url());
    return route.abort();
  });
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'sprout/index.html')).href);
  const result = await page.evaluate(async () => {
    const forms = ['', 'fire', 'ice', 'thunder', 'angel', 'knight', 'rainbow', 'super'];
    const art = {};
    await Promise.all(
      [...SproutMotion.assets, 'kididle', 'kidrun', 'kidjump', 'kidfly', 'idle', 'run', 'jump', 'fly', 'star'].map(
        async (name) => {
          const img = new Image();
          img.src = window.sproutArt?.[name] || 'assets/' + name + '.webp';
          await img.decode();
          art[name] = img;
        },
      ),
    );
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 300;
    const ctx = canvas.getContext('2d');
    const hero = { x: 150, y: 244, on: true, dx: 0, dy: 0, dir: 1, bounce: 0, idle: 0, stride: 0 };
    const kidArt = { ...art, idle: art.kididle, run: art.kidrun, jump: art.kidjump, fly: art.kidfly };
    const poses = [
      [{}, {}],
      [{ idle: 15 }, {}],
      [{ idle: 7 }, {}],
      [{ dx: 250, stride: 4.1 }, {}],
      [{ on: false, flying: true }, {}],
      [{ dir: -1 }, { attack: 1 }],
      [{ bounce: 1 }, {}],
      [{}, { hurt: 0.9 }],
      [{}, { cheering: true }],
      [{}, { fall: 0.4 }],
    ];
    let draws = 0;
    for (const form of forms)
      for (const [kid, custom] of [
        [true, null],
        [false, null],
        [false, art.star],
      ])
        for (const hat of ['', 'ring', 'cap', 'crown']) {
          for (const [state, actions] of poses) {
            ctx.clearRect(0, 0, 300, 300);
            SproutMotion.draw(ctx, kid ? kidArt : art, Object.freeze({ ...hero, ...state }), {
              kid,
              custom,
              form,
              hat,
              time: 1.1,
              ...actions,
            });
            if (!ctx.getTransform().isIdentity || ctx.globalAlpha !== 1) throw Error('角色绘制影响后续物件');
            draws++;
          }
        }
    // Local file policies may prohibit reading canvas pixels. Compare vector paths instead.
    const paths = [];
    for (const key of ['moveTo', 'ellipse', 'arc', 'lineTo', 'bezierCurveTo', 'translate', 'rotate']) {
      const method = ctx[key].bind(ctx);
      ctx[key] = (...args) => {
        paths.push(key, ...args);
        return method(...args);
      };
    }
    const once = (opts) => {
      paths.length = 0;
      SproutMotion.draw(ctx, kidArt, { ...hero, idle: 15 }, { kid: true, ...opts });
      return paths.join(',');
    };
    const still =
      once({ form: 'rainbow', reduced: true, time: 0 }) === once({ form: 'rainbow', reduced: true, time: 5 });
    const moving = once({ form: 'ice', time: 0 }) !== once({ form: 'ice', time: 5 });
    const cards = new Set();
    for (const form of forms) {
      paths.length = 0;
      await SproutTransform.preview(canvas, form);
      cards.add(paths.join(','));
    }
    return { cards: cards.size, draws, still, moving };
  });
  assert.deepEqual(result, { cards: 8, draws: 960, still: true, moving: true });
  assert.deepEqual(errors, []);
  console.log('通过八种形象、三类角色、秘境头饰、十种动作共 960 组绘制，以及变身缩略图和减少动效。');
}
(async () => {
  const browser = process.env.SPROUT_WEBKIT
    ? await webkit.launch({ executablePath: process.env.SPROUT_WEBKIT })
    : await chromium.launch({ channel: 'chrome' });
  try {
    await test(browser);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
