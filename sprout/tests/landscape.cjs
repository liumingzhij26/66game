// 手机在同一页内旋转。874 × 358 是 2622 × 1206 截图扣除顶部栏后的 CSS 尺寸。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;

async function check(browser) {
  const page = await browser.newPage({
    isMobile: true, hasTouch: true, deviceScaleFactor: 3, reducedMotion: 'reduce',
    viewport: {width:402, height:874}, offline:!engine,
  });
  const errors = [];
  page.setDefaultTimeout(6000);
  await page.route(/^https?:/i, route => {errors.push(route.request().url());return route.abort()});
  page.on('pageerror', e => errors.push(e.message));
  const tap = name => page.locator('[data-do="' + name + '"]').first().tap();
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await tap('skipIntro');
  await page.evaluate(() => document.fonts.ready);
  for (const kid of [true,false]) {
    if (!kid) {
      await tap('more');
      await tap('pack');
      await tap('original');
      await tap('close');
    }
    for (const [width,height] of [[402,874],[874,358],[874,402],[402,874],[844,390],
      [812,270],[568,320],[667,375],[1024,768],[1280,720],[874,358]]) {
      await page.setViewportSize({width,height});
      await page.waitForFunction(([w,h]) => {
        const sky = document.querySelector('.home .sky');
        return sky?.naturalWidth && innerWidth === w && innerHeight === h &&
          document.querySelector('#app').clientHeight === h;
      }, [width,height]);
      const info = await page.evaluate(() => {
        const sky = document.querySelector('.home .sky');
        const box = sky.getBoundingClientRect();
        const ratio = (box.width / box.height) / (sky.naturalWidth / sky.naturalHeight);
        const outside = [...document.querySelectorAll('.home .tools button,.home .start-btn,.home-nav button,.home .logo')]
          .filter(el => {
            const b = el.getBoundingClientRect();
            return b.left < -1 || b.right > innerWidth+1 || b.top < -1 || b.bottom > innerHeight+1;
          }).map(el => el.dataset.do || el.className);
        return {kid:sky.parentElement.classList.contains('with-liu'),ratio,fit:getComputedStyle(sky).objectFit,
          x:box.left,y:box.top,w:box.width,h:box.height,outside};
      });
      const tag = (kid ? '六六' : '小芽') + ' ' + width + '×' + height;
      assert.equal(info.kid,kid,tag);
      assert.deepEqual(info.outside,[],tag+' 菜单越界');
      assert.ok(['contain','cover'].includes(info.fit),tag+' 不能强制拉伸');
      if (width>height) {
        assert.ok(Math.abs(info.ratio-1)<.003,tag+' 封面应保留原图比例');
        // 原画中角色群的外接区域，检查头发、脚和龙翼没有被屏幕边缘裁去。
        assert.ok(info.x+info.w*.39>=-1 && info.x+info.w*.96<=width+1 &&
          info.y>=-1 && info.y+info.h*(kid ? .84 : .93)<=height+1,tag+' 角色越界');
      }
    }
  }
  // 同一块长面板要能用单指翻阅，双指捏合仍应被游戏拦截。
  await tap('settings');
  await tap('help');
  const panel = await page.locator('.sheet.help').evaluate(el => {
    const canMove = count => {
      const event = new Event('touchmove',{cancelable:true,bubbles:true});
      event.touches = Array(count);
      return el.dispatchEvent(event);
    };
    return {long:el.scrollHeight>el.clientHeight,one:canMove(1),two:canMove(2)};
  });
  assert.deepEqual(panel,{long:true,one:true,two:false});
  assert.deepEqual(errors,[]);
  console.log('两张封面竖屏转横屏、保留顶栏、全屏、恢复竖屏和多种平板尺寸均保持比例，菜单未越界。');
}
(async()=>{
  const browser = engine ? await webkit.launch({executablePath:engine}) : await chromium.launch({channel:'chrome'});
  try {await check(browser);} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
