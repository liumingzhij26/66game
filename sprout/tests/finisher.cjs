// node sprout/tests/finisher.cjs [index.html]。从第 12 关实走两道彩虹门和两波首领。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;

async function verify(browser, reduced) {
  const p = await browser.newPage({
    viewport:{width:874,height:358}, isMobile:true, hasTouch:true, offline:!engine,
    reducedMotion:reduced ? 'reduce' : 'no-preference',
  });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on('pageerror', e=>errors.push(e.message));
  await p.route(/^https?:/i, r=>{ errors.push(r.request().url()); return r.abort(); });
  await p.addInitScript(reduced=>{
    localStorage.setItem('starseed.v1', JSON.stringify({
      v:1, levels:Object.fromEntries(Array.from({length:11},(_,i)=>[i+1,3])), facts:{},
      auto:true, autoFull:false, rainbow:true, reduced, music:false, read:!reduced, petVoice:true,
      muted:false, sfx:true, kid:true, spirit:'drake',
    }));
    const frames = new Map();
    let id = 0, now = 0;
    window.requestAnimationFrame = fn=>{ frames.set(++id,fn); return id; };
    window.cancelAnimationFrame = key=>frames.delete(key);
    window.hp = [];
    window.banners = new Set();
    window.advance = selector=>{
      let zeroFrames = 0;
      for (let i=0; i<400; i++) {
        if (document.querySelector(selector)) return;
        now += 100;
        for (const [key,fn] of [...frames]) if (frames.delete(key)) fn(now);
        const meter = document.querySelector('.boss-meter');
        if (!meter) continue;
        const life = Number(meter.querySelector('strong').textContent);
        if (life !== hp.at(-1)) hp.push(life);
        // 终结原本用时 0.83 秒，减少动效用时 0.23 秒，另留命中停顿和一帧误差。
        if (life===0 && ++zeroFrames > (reduced ? 4 : 10)) throw Error('首领倒下后等待过久');
        for (const el of document.querySelectorAll('.rhyme-shout,.wind-double'))
          banners.add(el.className);
      }
      throw Error('未抵达 '+selector);
    };
  },reduced);
  const save = ()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const hit = name=>p.locator('[data-do="'+name+'"]').first().tap();
  const tick = selector=>p.evaluate(s=>advance(s),selector);
  const ready = ()=>p.waitForFunction(()=>document.querySelector('[data-do=auto][aria-pressed=true]'),null,{polling:20});
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await hit('skipIntro');
  await hit('start');
  await ready();
  const {qs,rain} = (await save()).checkpoint;
  assert.equal(rain.slots[3].special,'boss');
  for (const [i,q] of qs.entries()) {
    if (rain.slots[i]) {
      await tick('.rainbow-run [data-lane]');
      await p.keyboard.press(String(rain.slots[i].correct+1));
      continue;
    }
    await tick('.problem');
    if (q.kind==='memory') await hit('flip');
    await hit('answer:'+q.options.indexOf(q.answer));
    await hit('continue');
  }
  await ready();
  assert.equal((await save()).checkpoint.rain.strike,true);
  // 分别检查开启读题和只开伙伴声音两种情况，允许通关后朗读结算标题。
  await p.evaluate(()=>{
    const say = SproutNarrator.say;
    window.words = [];
    SproutNarrator.say = (text,...args)=>{
      if (document.querySelector('.arena, .journal-sheet')) words.push(text);
      return say(text,...args);
    };
    const play = SproutSound.play, draw = SproutPetFace.draw;
    window.cues = [];
    window.cheers = new Set();
    SproutSound.play = (name,...args)=>{
      if (['bossDouble','finishHit','bossCoins'].includes(name)) cues.push(name);
      return play(name,...args);
    };
    SproutPetFace.draw = (c,image,id,size,pose)=>{
      if (id==='drake' && pose.mood==='cheer' && pose.action==='cheer')
        cheers.add(document.querySelector('.boss-meter').dataset.wave);
      return draw(c,image,id,size,pose);
    };
  });
  await tick('.boss-meter[data-wave="2"]');
  assert.equal((await save()).gold,25);
  await tick('.victory');
  assert.equal((await save()).gold,50);
  assert.deepEqual(await p.evaluate(()=>hp),[4,2,1,0,4,3,2,1,0],'双倍反击只消耗一次');
  const ending = reduced ? ['bossCoins'] : ['finishHit','bossCoins'];
  assert.deepEqual(await p.evaluate(()=>cues),['bossDouble',...ending,...ending],'反击、重击和金币音效各播一次');
  if (!reduced) assert.deepEqual(await p.evaluate(()=>[...cheers]),['1','2'],'两次终结都有伙伴欢呼');
  assert.deepEqual(await p.evaluate(()=>[...banners]),[],'反击和终结不弹字条');
  assert.deepEqual(await p.evaluate(()=>words),[],'战斗不会自动朗读口诀');
  await hit('journal');
  const rhyme = await p.locator('[data-do="chant:3"] span').textContent();
  await hit('chant:3');
  assert.deepEqual(await p.evaluate(()=>words),[rhyme],'手记里仍可主动点读');
  assert.deepEqual(errors,[]);
  await p.close();
  console.log((reduced?'减少动效':'普通动效')+'下，双倍反击、两波终结、金币结算和手记点读通过');
}
(async()=>{
  const b = engine ? await webkit.launch({executablePath:engine}) :
    await chromium.launch({channel:'chrome',args:['--disable-audio-output']});
  try { for (const reduced of [false,true]) await verify(b,reduced); }
  finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
