// node sprout/tests/mobilecontrols.cjs [index.html]
// 使用 Chrome 原生触点经过浏览器命中测试、捕获、滑动和多指释放。只读写临时存档。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('./browser.cjs');
const entry = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;
const phone = {width:874, height:358};
const errors = [];
const read = page => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));

async function open(browser, legacy) {
  const page = await browser.newPage({
    viewport:phone, deviceScaleFactor:2, hasTouch:true, isMobile:true, offline:true, reducedMotion:'reduce',
  });
  page.setDefaultTimeout(6500);
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/i, route => {errors.push(route.request().url());return route.abort()});
  if (legacy) await page.addInitScript(saved => localStorage.setItem('starseed.v1', JSON.stringify(saved)),legacy);
  await page.goto(entry);
  await page.locator('[data-do="skipIntro"]').tap();
  // 保留正式物理、连发和场景逻辑，只观察角色状态、点地指令和动作提示音。
  await page.evaluate(() => {
    window.inputLog = {walks:0, sounds:[]};
    const battle = window.createBattle;
    window.createBattle = options => {
      inputLog.hero = options.hero;
      return battle(options);
    };
    const create = window.createField;
    window.createField = (canvas,cfg) => {
      const play = cfg.sound;
      cfg.sound = name => {inputLog.sounds.push(name);play(name)};
      const field = create(canvas,cfg);
      const walk = field.walkTo;
      field.walkTo = x => {inputLog.walks++;walk(x)};
      return field;
    };
  });
  await page.locator('[data-do="start"]').tap();
  await page.waitForSelector('.field [data-do="auto"][aria-pressed="false"]');
  assert.equal(await page.locator('.field .control-bar.large-pad').count(),1,
    (legacy ? '旧档' : '新档')+'应默认使用儿童大按键');
  return page;
}

async function layout(page) {
  for (const [width,height] of [[320,568],[402,776],[568,320],[667,375],[812,270],[844,390],[874,358]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h]) => innerWidth===w && innerHeight===h,[width,height]);
    const boxes = await page.locator('.field .control-bar button:visible').evaluateAll(buttons =>
      buttons.map(el => {
        const {left,right,top,bottom,width,height}=el.getBoundingClientRect();
        const hit=document.elementFromPoint(left+width/2,top+height/2);
        const radius=getComputedStyle(el).borderRadius;
        return {name:el.dataset.do,left,right,top,bottom,width,height,radius,visible:el.contains(hit)};
      }));
    const size = width+'×'+height;
    for (const key of ['left','right','attack','jump','auto']) {
      assert.ok(boxes.some(b=>b.name===key),size+' 找不到 '+key);
    }
    for (const [i,a] of boxes.entries()) {
      assert.ok(a.visible && a.left>=-1 && a.right<=width+1 && a.top>=-1 && a.bottom<=height+1,
        size+' 越界或被遮挡 '+JSON.stringify(a));
      for (const b of boxes.slice(i+1)) {
        assert.ok(a.right<=b.left+1 || a.left>=b.right-1 || a.bottom<=b.top+1 || a.top>=b.bottom-1,
          size+' 控件重叠 '+a.name+' '+b.name);
      }
    }
    if (width===phone.width) {
      for (const [key,min] of Object.entries({attack:58,jump:66})) {
        assert.ok(boxes.find(b=>b.name===key).width>=min,size+' '+key+' 热区太窄');
      }
      const [left,right]=['left','right'].map(name=>boxes.find(b=>b.name===name));
      for (const key of [left,right]) {
        const radius=key.radius.endsWith('%') ? parseFloat(key.radius)*key.width/100 : parseFloat(key.radius);
        assert.ok(key.width>=54 && key.width<=68 && Math.abs(key.width-key.height)<1 &&
          !key.radius.includes(' ') && radius>=key.width/2,size+' 应为独立大圆键 '+JSON.stringify(key));
      }
      assert.ok(Math.abs(left.width-right.width)<1 && right.left-left.right>=16,
        size+' 左右键应等大且中间留出空隙');
    }
  }
}

async function gestures(page) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type,...touchPoints) => cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
  const center = async (name,id) => {
    const box = await page.locator('.field .hold[data-do="'+name+'"]').boundingBox();
    return {x:box.x+box.width/2,y:box.y+box.height/2,id};
  };
  async function pressed(expected) {
    // CDP 返回时最后一帧的 pointermove 可能仍在浏览器队列中。
    await page.waitForFunction(want => [...document.querySelectorAll('.field .hold.pressed')]
      .map(k=>k.dataset.do).sort().join(' ') === want,expected,{timeout:1000});
  }
  const left=await center('left',1), right=await center('right',1);
  const attack=await center('attack',2), jump=await center('jump',2);

  // 在平地上各做四连跳。按实际下落时机再按，避免固定延时受设备帧率影响。
  for (const slide of [false,true]) {
    await page.evaluate(()=>{inputLog.sounds=[]});
    if (slide) await touch('Start',attack);
    for (let n=1;n<=4;n++) {
      if (slide) {
        await touch('Move',jump);
        await pressed('attack jump');
        await touch('Move',attack);
        await pressed('attack');
      } else await page.touchscreen.tap(jump.x,jump.y);
      await page.waitForFunction(count=>{
        const hero=inputLog.hero;
        return !hero.on && hero.jumps===count && hero.dy>0 && hero.y>=270;
      },n,{timeout:2000});
    }
    if (slide) await touch('End');
    await pressed('');
    const casts=()=>page.evaluate(()=>inputLog.sounds.filter(name=>name.startsWith('cast')).length);
    const total=await casts();
    assert.ok(slide ? total>=3 : total===0,'滑动连跳应保持连发，直接点跳不能误攻击');
    await page.waitForFunction(()=>!!inputLog.hero.on && inputLog.hero.jumps===0);
    assert.equal(await casts(),total,'松手后停止连发并自然落地');
  }

  // 在圆外和两键间的空隙分别落指，验证实际能让角色走动的宽度。
  const middle=(left.x+right.x)/2;
  for (const [name,point,dir] of [['left',left,-1],['right',right,1]]) {
    const box=await page.locator('.field .move > button.round[data-do="'+name+'"]').boundingBox();
    const outside=point.x+dir*(box.width/2+7), inside=middle+dir*7;
    for (const x of [outside,inside]) {
      await touch('Start',{...point,x});
      await pressed(name);
      await page.waitForFunction(sign=>inputLog.hero.dx*sign>0,dir,{timeout:1000});
      await touch('End');
      await pressed('');
      await page.waitForFunction(()=>inputLog.hero.dx===0,null,{timeout:1000});
    }
    assert.ok(Math.abs(outside-inside)>=65,name+' 有效触摸宽度不足 65px');
  }

  // 一根手指按住右键，经过中间停住，再向左，不用抬手。
  await touch('Start',right);
  await pressed('right');
  await touch('Move',{...right,x:middle});
  await pressed('');
  await page.waitForFunction(()=>inputLog.hero.dx===0,null,{timeout:1000});
  await touch('Move',left);
  await pressed('left');
  await touch('Cancel');
  await pressed('');
  await page.touchscreen.tap(270,right.y);
  await page.touchscreen.tap(605,attack.y);
  assert.equal(await page.evaluate(()=>inputLog.walks),0,'操作区按偏不应触发点地移动');

  // 暂停、旋转后，原来的手指即使继续滑动也不应恢复未松开的动作。
  await touch('Start',attack);
  await pressed('attack');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.sheet.pause');
  await pressed('');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.sheet.pause',{state:'detached'});
  await touch('Move',jump);
  await pressed('');
  await touch('End');
  await touch('Start',left);
  await pressed('left');
  await page.setViewportSize({width:402,height:776});
  await page.waitForFunction(()=>innerHeight>innerWidth && !document.querySelector('.hold.pressed'));
  await touch('Cancel');
  await page.setViewportSize(phone);
  await page.waitForFunction(()=>innerWidth===874);

  await page.evaluate(()=>{inputLog.sounds=[]});
  await touch('Start',right);
  await touch('Start',right,attack);
  await pressed('attack right');
  await touch('Move',right,jump);
  await pressed('attack jump right');
  await page.waitForFunction(()=>inputLog.sounds.includes('jump') &&
    inputLog.sounds.filter(name=>name.startsWith('cast')).length>=2);
  await touch('Move',right,attack);
  await pressed('attack right');
  await touch('End',attack);
  await pressed('right');
  await touch('End');
  await pressed('');
  await page.touchscreen.tap(430,150);
  assert.equal(await page.evaluate(()=>inputLog.walks),1,'操作区以外仍然能点地移动');
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await open(browser);
    const legacy=await read(page);
    await layout(page);
    await gestures(page);
    await page.close();
    delete legacy.controls;
    legacy.stars=67;
    legacy.gold=32;
    const restored=await open(browser,legacy);
    const after=await read(restored);
    assert.equal(after.stars,67);
    assert.equal(after.gold,32);
    assert.deepEqual(after.checkpoint.qs,legacy.checkpoint.qs);
    assert.deepEqual(errors,[]);
    console.log('新旧档默认大按键、七种尺寸、圆形方向键边缘和间隙触控、方向滑动、点按和滑动四连跳、跳攻连发、分指释放、取消与防误触通过。');
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
