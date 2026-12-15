// node sprout/tests/music.cjs index.html
// 在隔离存档中断网运行。通过真实音频节点核对播放，无需录制扬声器。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;
const entry = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;

async function test(browser) {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true,
    reducedMotion: 'reduce', offline: !engine,
  });
  const errors = [];
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/i, route => {
    errors.push(route.request().url());
    return route.abort();
  });
  await page.addInitScript(() => {
    const sources = new Map();
    const graph = new WeakMap();
    const audio = AudioNode.prototype;
    const connect = audio.connect, disconnect = audio.disconnect;
    audio.connect = function (dest, ...args) {
      const result = connect.call(this, dest, ...args);
      if (!graph.has(this)) graph.set(this, new Set());
      graph.get(this).add(dest);
      return result;
    };
    audio.disconnect = function (...args) {
      const result = disconnect.apply(this, args);
      if (args[0] instanceof AudioNode) graph.get(this)?.delete(args[0]);
      else graph.delete(this);
      return result;
    };
    // 切场景时可能先淡出、再断开或定时停止。只统计仍有输出路径的循环音源。
    function connected(node) {
      if (node === node.context.destination) return true;
      if (node.gain && Math.abs(node.gain.value) < .0001) return false;
      return [...(graph.get(node) || [])].some(connected);
    }
    const proto = AudioBufferSourceNode.prototype;
    const start = proto.start, stop = proto.stop;
    proto.start = function (...args) {
      const result = start.apply(this, args);
      if (this.buffer?.duration > 45) {
        sources.set(this, { until: Infinity, offset: args[1] });
        this.addEventListener('ended', () => { sources.get(this).until = 0; });
      }
      return result;
    };
    proto.stop = function (...args) {
      const result = stop.apply(this, args);
      if (sources.has(this)) sources.get(this).until = args[0] || 0;
      return result;
    };
    const tone = OscillatorNode.prototype.start;
    let notes = 0;
    OscillatorNode.prototype.start = function (...args) {
      notes++;
      return tone.apply(this, args);
    };
    window.musicProbe = () => {
      const active = [...sources].filter(([node, data]) => node.context.state === 'running' &&
        node.context.currentTime < data.until && connected(node));
      const [node, data] = active[0] || [];
      const gain = node && [...graph.get(node)][0].gain.value;
      return { starts: sources.size, notes, gain, offset: data?.offset, active: active.length };
    };
    window.checkTheme = () => {
      const buffers = new Set([...sources.keys()].map(s => s.buffer));
      for (const buffer of buffers) {
        const channel = buffer.getChannelData(0);
        for (const part of [0, .5, .9]) {
          const at = Math.floor(channel.length * part);
          if (!channel.subarray(at, at + buffer.sampleRate * 3).some(v => Math.abs(v) > .01)) return false;
        }
      }
      return buffers.size === 1 && [...sources.keys()].every(s =>
        s.loop && s.loopStart >= 0 && s.loopEnd <= s.buffer.duration && s.loopEnd - s.loopStart === 90);
    };
  });
  const tap = id => page.locator('[data-do="' + id + '"]').first().tap();
  const savedTheme = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')).cheerful);
  const probe = () => page.evaluate(() => musicProbe());
  const expectActive = async n => {
    await page.waitForFunction(expected => musicProbe().active === expected, n, { polling: 50 });
  };
  await page.goto(entry);
  await tap('skipIntro');
  await expectActive(1);
  await tap('settings');
  await tap('toggle:sfx'); // 之后的合成音应只来自答题或结算配乐。
  await tap('theme:classic');
  await expectActive(0);
  assert.equal(await savedTheme(), false);
  await page.reload();
  await tap('settings');
  assert.equal(await page.locator('[data-do="theme:classic"]').getAttribute('aria-pressed'), 'true');
  await page.waitForFunction(() => musicProbe().notes > 0);
  assert.equal((await probe()).starts, 0, '选好经典后刷新不应启动新曲');
  await tap('theme:new');
  await expectActive(1);
  assert.equal(await savedTheme(), true);
  await page.reload();
  await tap('settings');
  await expectActive(1);
  assert.equal(await page.locator('[data-do="theme:new"]').getAttribute('aria-pressed'), 'true');
  await page.waitForFunction(() => musicProbe().gain > .2);
  await page.evaluate(() => SproutSound.duck(true));
  await page.waitForFunction(() => musicProbe().gain < .12);
  await page.evaluate(() => SproutSound.duck(false));
  await page.waitForFunction(() => musicProbe().gain > .2);
  await tap('toggle:music');
  await expectActive(0);
  await tap('toggle:music');
  await expectActive(1);
  await tap('close');
  await tap('sound');
  await expectActive(0);
  await tap('sound');
  await expectActive(1);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expectActive(0);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expectActive(1);
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await expectActive(0);
  // WebKit 的 suspend 异步完成。等页面真正进入后台再模拟回到前台。
  await page.waitForFunction(() => SproutSound.context().state === 'suspended');
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
  await expectActive(1);
  // 极快切回时，WebKit 可能在 pageshow 之后才完成之前的 suspend。
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'));
    window.dispatchEvent(new Event('pageshow'));
  });
  await page.waitForTimeout(350);
  assert.equal((await probe()).active, 1, '快速切回后应自动恢复音乐，不需要再点击游戏');

  const home = await probe();
  await tap('start');
  await page.locator('[data-do="auto"][aria-pressed="false"]').waitFor();
  await expectActive(1);
  assert.equal((await probe()).starts, home.starts, '进入冒险要接着首页音乐继续播放');
  await tap('auto');
  await page.locator('.problem').waitFor();
  await expectActive(0);
  const during = await probe();
  await page.waitForFunction(n => musicProbe().notes > n, during.notes);
  await page.locator('.choice[aria-label="选择 1"]').tap();
  await tap('continue');
  await tap('auto');
  await expectActive(1);
  assert.ok((await probe()).offset > home.offset, '离开宝箱题应从之前的位置接着播放');
  await tap('pause');
  await expectActive(0);
  await tap('resume');
  await expectActive(1);
  await page.evaluate(() => SproutSound.music('end'));
  await expectActive(0);
  await page.evaluate(() => {
    for (let i = 0; i < 4; i++) {
      for (const name of ['field','off','puzzle','home','field']) SproutSound.music(name);
      SproutSound.enable(false, false);
      SproutSound.enable(true, false);
    }
  });
  await page.waitForTimeout(800); // 允许上一个场景的淡出结束，再检查是否有多条音轨留下。
  const stable = await probe();
  assert.equal(stable.active, 1, '快速切换后只能听到一条主题曲');
  await page.evaluate(() => { for (let i = 0; i < 8; i++) SproutSound.music('field'); });
  assert.equal((await probe()).starts, stable.starts, '同一场景不应重启主题曲');
  assert.ok(await page.evaluate(() => checkTheme()), '应复用同一首非静音的循环主题曲');
  assert.deepEqual(errors, []);
  console.log('离线主题曲、经典切换和续存、朗读降音、全局静音、后台恢复、闯关答题、暂停和多次切换通过');
}

(async () => {
  const browser = engine ? await webkit.launch({ executablePath: engine }) : await chromium.launch({ channel: 'chrome' });
  try { await test(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
