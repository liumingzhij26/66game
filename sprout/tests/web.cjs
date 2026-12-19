// node sprout/build-web.mjs && node sprout/tests/web.cjs
// 隔离浏览器和存档，只允许从发布目录返回文件。子路径可检查是否错误依赖域名根目录。
'use strict';
const assert = require('node:assert/strict');
const { readFileSync, statSync } = require('node:fs');
const { resolve } = require('node:path');
const { chromium, webkit } = require('./browser.cjs');
const root = resolve(__dirname,'../../dist/web');
const base = 'https://game.test/play/';
const engine = process.env.SPROUT_WEBKIT;

async function test(browser) {
  const page = await browser.newPage({
    viewport:{width:844,height:390}, isMobile:true, hasTouch:true, reducedMotion:'reduce',
  });
  page.setDefaultTimeout(10000);
  const files = [], errors = [];
  page.on('pageerror',e => errors.push(e.message));
  await page.route('**/*', route => {
    const url = route.request().url();
    const file = url.slice(base.length) || 'index.html';
    if (!url.startsWith(base) || !/^(index\.html|game-assets\/[\w-]+\.[a-f0-9]{16}\.\w+)$/.test(file)) {
      errors.push(url);
      return route.abort();
    }
    files.push(file);
    return route.fulfill({path:resolve(root,file)});
  });
  await page.addInitScript(() => {
    window.clips = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (!this.loop && args[1] === 0 && args[2] === this.buffer?.duration &&
          this.buffer.getChannelData(0).some(v => Math.abs(v) > .03)) clips.push(args[2]);
      return start.apply(this,args);
    };
  });
  const tap = action => page.locator('[data-do="' + action + '"]').first().tap();
  const audio = () => files.filter(f => f.endsWith('.mp3'));
  await page.goto(base);
  await page.waitForSelector('[data-do="skipIntro"]');
  assert.deepEqual(audio(),[],'首次轻触前不应下载音频');
  assert.ok(statSync(resolve(root,'index.html')).size < 8192);
  const bundle = files.find(f => f.endsWith('.js'));
  assert.ok(!readFileSync(resolve(root,bundle),'utf8').includes('data:audio/mpeg;base64,'));
  const initial = [...new Set(files)].reduce((n,f) => n + statSync(resolve(root,f)).size,0);
  assert.ok(initial < 5 * 1024 * 1024,'首屏不应包含全部关卡资源');
  await tap('skipIntro');
  await page.waitForSelector('.home .start-btn');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll('.home img')].map(img => img.decode()));
  });
  assert.ok(audio().every(f => f.includes('sunrun.')));
  await tap('start');
  await page.waitForSelector('[data-do="auto"][aria-pressed]');
  // 复用存档模拟更新前停在第五岛的结算页。两步算式需要两包录音。
  const checkpoint = await page.evaluate(() => {
    const qs = Lessons.plan(5,2);
    qs[4] = Lessons.make(5,9,'story',0,1);
    return JSON.stringify({
      v:1,levels:Object.fromEntries(Array.from({length:13},(_,i)=>[i+1,3])),facts:{},
      auto:true,autoFull:false,read:false,music:false,sfx:false,
      checkpoint:{n:14,qs,idx:4,atGate:true,result:true,assists:[4],wrong:[],coins:[]},
    });
  });
  // 原关卡会在 pagehide 保存进度，须在重载之后、游戏初始化之前设置测试档。
  await page.addInitScript(text => localStorage.setItem('starseed.v1',text),checkpoint);
  files.length = 0;
  await page.reload();
  await tap('start');
  assert.equal(await page.locator('.reward p').innerText(),'1 + 8 = 9（篮），5 × 9 = 45（颗）。');
  const play = () => page.locator('.reward .rhyme [data-do="read"]').tap();
  await play();
  await page.waitForFunction(() => clips.some(d => d > 5));
  await play();
  await page.waitForFunction(() => clips.filter(d => d > 5).length === 2);
  assert.deepEqual(audio().map(f=>f.split('/')[1].split('.')[0]).sort(),['jranswers0','jrreading0']);
  assert.deepEqual(errors,[]);
  console.log('网站首屏',initial,'字节。进关、旧档续玩和两次重播通过，语音包各请求一次。');
}

(async () => {
  const browser = engine ? await webkit.launch({executablePath:engine}) : await chromium.launch({channel:'chrome'});
  try { await test(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
