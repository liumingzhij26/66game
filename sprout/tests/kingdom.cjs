// node sprout/tests/kingdom.cjs [index.html]。旧存档只预置前 26 关，最后一关和进阶篇由实际游戏推进。
// SPROUT_RAINBOW=1 交替独立选门和提示后选门，核对奖励和九九篇学习记录。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const engine = process.env.SPROUT_WEBKIT;
const rainbow = process.env.SPROUT_RAINBOW === '1';
async function play(browser) {
  const page = await browser.newPage({ viewport:{width:874,height:358}, hasTouch:true, isMobile:true,
    reducedMotion:'reduce',offline:!engine });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/i, r => { errors.push(r.request().url()); return r.abort(); });
  await page.addInitScript(rainbow => {
    if (!localStorage.getItem('starseed.v1')) localStorage.setItem('starseed.v1', JSON.stringify({
      v:1, levels:Object.fromEntries(Array.from({length:26},(_,i)=>[i+1,1])),
      facts:{},auto:true,autoFull:false,muted:true,rainbow,
    }));
    const frames = new Map();
    let now = 0, id = 0;
    window.requestAnimationFrame = fn => { frames.set(++id,fn); return id; };
    window.cancelAnimationFrame = n => frames.delete(n);
    window.playTo = (selector,limit) => {
      for (let i=0; i<limit; i++) {
        if (document.querySelector(selector)) return;
        now += 120;
        for (const [key,fn] of [...frames]) if (frames.delete(key)) fn(now);
      }
      throw Error(selector + ' 未出现 ' + document.body.innerText.slice(0,190));
    };
  }, rainbow);
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const click = sel => page.evaluate(s => {
    const el = document.querySelector(s);
    if (!el || el.disabled || el.closest('[inert]')) throw Error('不可点击 ' + s + ' ' + document.body.innerText.slice(0,180));
    el.click();
  },sel);
  const hit = id => click('[data-do="'+id+'"]');
  const resize = async (width,height) => {
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h]) => innerWidth===w && innerHeight===h &&
      document.getElementById('app').clientHeight===h, [width,height], {polling:20});
  };
  const checkMapButtons = async selector => {
    for (const [width,height] of [[320,568],[492,233],[1280,720],[874,358]]) {
      await resize(width,height);
      // 窄屏按原有布局隐藏星星统计，只检查正在显示的按钮。
      const blocked = await page.locator(selector + ':visible').evaluateAll(buttons => {
        const rects = buttons.map(b => b.getBoundingClientRect());
        return buttons.filter((button,i) => {
          const r = rects[i];
          return !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) ||
            rects.some((o,j) => i!==j && r.left<o.right && o.left<r.right && r.top<o.bottom && o.top<r.bottom);
        }).map(b => b.dataset.do);
      });
      assert.deepEqual(blocked, [], '地图按钮应能独立点按 '+width+'×'+height);
    }
  };
  const lab = id => click('[data-lab="'+id+'"]');
  const wait = s => page.waitForFunction(s => !!document.querySelector(s),s,{polling:15});
  const ready = () => wait('[data-do="auto"][aria-pressed=true],.starlab');
  const advance = (s,n=400) => page.evaluate(([s,n]) => window.playTo(s,n),[s,n]);
  const snap = async id => {
    if (!process.env.SPROUT_SHOTS || engine) return;
    await page.waitForTimeout(160);
    await page.screenshot({path:resolve(process.env.SPROUT_SHOTS,id+'.png'),mask:[page.locator('.star-photo,.real-photo')]});
  };
  const refresh = async () => {
    await page.reload();
    await hit('start');
    await ready();
  };
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'sprout/index.html')).href);
  await hit('skipIntro');
  await hit('map');
  assert.equal(await page.locator('[data-do=kingdom]').count(),0);
  // 九九篇还差最后一关。地图和选岛面板都能预览，但不能进入进阶玩法。
  const beforePreview = await read();
  const preview = '.kingdom .orbit-preview';
  const gatedActions = '[data-do^="voyage:"],[data-do^="switchStar:"],[data-do=screening],[data-do=lionPet]';
  await checkMapButtons('.map button');
  await click('.map [data-do=previewKingdom]');
  assert.equal(await page.locator(preview + ' .orbit-stop.sealed').count(),10);
  await checkMapButtons('.kingdom button');
  assert.match(await page.locator('.kingdom').innerText(),/9\s*×\s*19/);
  assert.equal(await page.locator('.kingdom-seal').innerText(),'未解锁');
  assert.equal(await page.locator('.orbit-unlock progress').getAttribute('value'),'26');
  assert.match(await page.locator('.orbit-unlock').innerText(),/已解锁星狮先遣体验/);
  assert.equal(await page.locator('[data-do="vanguard:10"]').count(),1);
  assert.equal(await page.locator(gatedActions).count(),0);
  for (let b=10; b<=19; b++) {
    await hit('selectStar:' + b);
    assert.equal(await page.locator(preview + ' .orbit-stop[aria-pressed=true]').getAttribute('data-do'),'selectStar:' + b);
    assert.equal(await page.locator('[data-do^="vanguard:"]').count(),b <= 14 ? 1 : 0);
    if (b > 14) assert.match(await page.locator('.orbit-unlock').innerText(),/再过 1 关/);
    assert.equal(await page.locator(gatedActions).count(),0,'预览 ×' + b + ' 不能提前开放进阶玩法');
  }
  assert.equal(await page.locator('.orbit-trip h2').innerText(),'日耀王座');
  assert.match(await page.locator('.orbit-detail').innerText(),/星狮父子接力[\s\S]*9 × 19/);
  await snap('kingdom-preview');
  await hit('map');
  await hit('island:9');
  assert.match(await page.locator('.advanced-lock').innerText(), /9 × 19.*27/);
  await click('.stage-select [data-do=previewKingdom]');
  assert.equal(await page.locator(preview + ' .orbit-stop.sealed').count(),10);
  assert.equal(await page.locator(gatedActions).count(),0);
  await hit('map');
  assert.deepEqual(await read(),beforePreview,'预览和返回不改变存档');
  await hit('island:9');
  await hit('level:27');
  await ready();
  for (let i=0;i<5;i++){
    if (rainbow && (await read()).checkpoint.rain.slots[i]) {
      await advance('[data-lane]');
      const cp = (await read()).checkpoint;
      assert.equal(cp.idx,i);
      await click('[data-lane="'+cp.rain.slots[i].correct+'"]');
      continue;
    }
    await advance('.problem');
    const cp=(await read()).checkpoint;
    const q=cp.qs[i];
    if(q.kind==='memory') await hit('flip');
    if(await page.locator('[data-mx="move:2"]').count()) await click('[data-mx="move:2"]');
    await hit('answer:'+q.options.indexOf(q.answer));
    await hit('continue');
  }
  await ready();
  await advance('.boss-meter[data-wave="3"]',700);
  assert.equal(Object.keys((await read()).levels).length,26);
  await advance('.victory');
  const old = await read();
  assert.equal(Object.keys(old.levels).length,27);
  for(const [width,height] of [[320,568],[568,320],[874,358]]) {
    await resize(width,height);
    const inside = await page.evaluate(() => {
      const result=document.querySelector('.journal-result');
      const button=result.querySelector('[data-do=kingdom]');
      const r=button.getBoundingClientRect();
      const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return target?.closest('button')===button && r.bottom<=innerHeight && r.top>=0 &&
        result.scrollHeight<=result.clientHeight+1;
    });
    await snap('ending'+width);
    assert.ok(inside,'旧版通关页需要完整显示进阶入口 '+width);
  }
  await hit('kingdom');
  assert.equal(await page.locator(preview + ',[data-do=previewKingdom]').count(),0);
  assert.equal(await page.locator('.orbit-stop.sealed').count(),9);
  assert.equal(await page.locator('[data-do="voyage:10"]:enabled').count(),1);
  await hit('selectStar:19');
  assert.equal(await page.locator('[data-do="voyage:19"]').count(),0);
  console.log('通过 26 关预览十座岛、存档保护及最后一战后解锁');
  await hit('screening');
  await hit('reel:19');
  await hit('watch:199');
  await lab('skip');
  assert.equal(await page.locator('.lab-star').count(),171);
  await lab('replay');
  await lab('skip');
  await lab('continue');
  assert.deepEqual((await read()).kingdom.seen,[199]);
  await hit('kingdom');
  // 在九九表的重玩关卡也留个进度，两份存档互不覆盖。
  await hit('map');
  await hit('island:1');
  await hit('level:1');
  await ready();
  await advance('.problem');
  await hit('close');
  await hit('home');
  await hit('map');
  await hit('kingdom');
  const baseline=await read();
  let gold=baseline.gold;
  let bonus=0;
  for(let b=10;b<=19;b++) {
    await hit('voyage:'+b);
    await ready();
    if(b===10){
      await hit('atlas');
      await click('[data-page="2"]');
      assert.equal(await page.locator('[data-use=travel]').count(),0);
      await hit('close');
      await hit('pause');
      await hit('home');
      await refresh();
    }
    await advance('.starlab');
    const before=await read();
    assert.equal(before.voyage.chapter,b);
    assert.equal(before.voyage.idx,2);
    if(b===12) { await refresh(); await wait('.starlab'); }
    const a=before.voyage.factor;
    assert.equal(await page.locator('.lab-star').count(),a*b);
    await lab('skip');
    assert.equal(await page.locator('.lab-product').textContent(),a+' × '+b+' = '+(a*b));
    if (b===19) await snap('kingdom-lab');
    await lab('continue');
    assert.equal((await read()).voyage.idx,3);
    const active = rainbow && b%2 === 0;
    if (rainbow) {
      await advance('[data-lane]');
      const slot = (await read()).voyage.rain.slots[3];
      assert.equal(slot.options[slot.correct], a*b);
      if (active) bonus += 5;
      else await click('[data-gate=hint]');
      await click('[data-lane="'+slot.correct+'"]');
    }
    await advance('.boss-meter');
    await ready();
    const waves = b < 16 ? 1 : 2;
    const hp = b < 13 ? 3 : b < 16 ? 4 : 5;
    if (b===10) {
      for(const [width,height] of [[568,240],[874,358]]) {
        await resize(width,height);
        const reachable=await page.locator('.wind-mode button:visible').evaluateAll(bs=>bs.length===2&&bs.every(btn=>{
          const r=btn.getBoundingClientRect();
          return btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }));
        assert.ok(reachable, '进阶自动战斗可直接接手最后一下 '+width);
      }
      await hit('takeStrike');
      assert.equal((await read()).voyage.finale,true);
      await hit('auto');
      assert.ok(!(await read()).voyage.finale);
    }
    const boss=(await read()).voyage;
    if (rainbow) assert.equal(boss.rain.results[3], active ? 'hit' : 'help');
    assert.equal(boss.remaining,hp);
    assert.equal(boss.coins.length,25);
    const name=()=>page.locator('.boss-meter').innerText();
    assert.match(await name(), b<13||b>=16 ? /小星王子/ : /日耀狮王/);
    if(waves===2) {
      await advance('.boss-meter[data-wave="2"]');
      assert.match(await name(),/日耀狮王/);
      if(b===19) {
        const wave=await read();
        await refresh();
        assert.equal((await read()).gold,wave.gold);
        assert.equal((await read()).voyage.wave,1);
        await advance('.boss-meter[data-state="jump"]');
        await snap('kingdom-king');
      }
    }
    await advance('.coronation');
    const done=await read();
    gold += waves * (30+Math.floor((b-10)/3)*5);
    assert.equal(done.gold,gold);
    assert.equal(done.kingdom.cleared,b-9);
    assert.equal(done.voyage,null);
    assert.deepEqual(done.checkpoint,baseline.checkpoint);
    assert.deepEqual(done.facts,baseline.facts);
    assert.deepEqual(done.recalls,baseline.recalls);
    assert.deepEqual(done.levels,old.levels);
    assert.equal(done.stars,baseline.stars + (b-9)*25 + bonus);
    if(b===10 || b===19) await snap('kingdom-result'+b);
    console.log('×'+b+' 通过，单次演示，'+waves+' 场首领战，各 '+hp+' 次命中');
  }
  await hit('replayStar');
  await lab('skip');
  await lab('continue');
  assert.equal((await read()).gold,gold);
  await hit('kingdom');
  assert.equal((await read()).kingdom.companion,true);
  await hit('lionPet');
  assert.equal((await read()).kingdom.companion,false);
  await hit('lionPet');
  await hit('selectStar:14');
  await hit('voyage:14');
  await ready();
  await advance('.starlab');
  const archive=await read();
  assert.notEqual(archive.voyage.factor,6);
  await page.reload();
  await hit('settings');
  await hit('backup');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), hit('import')]);
  await chooser.setFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(archive))});
  await wait('#confirm');
  await click('#confirm');
  await hit('start');
  await wait('.starlab');
  const imported=await read();
  assert.deepEqual(imported.kingdom,archive.kingdom);
  assert.equal(imported.voyage.factor,archive.voyage.factor);
  assert.equal(imported.checkpoint.n,1);
  await lab('skip');
  await lab('continue');
  if (rainbow) {
    await advance('[data-lane]');
    await click('[data-lane="'+(await read()).voyage.rain.slots[3].correct+'"]');
  }
  await advance('.boss-meter');
  await ready();
  await advance('.coronation');
  assert.equal((await read()).gold,gold+5);
  assert.deepEqual(errors,[]);
  console.log('通过重播、伙伴、主线与进阶两份断点导入、重玩金币和学习统计核对');
}
(async()=>{
  const browser=engine ? await webkit.launch({executablePath:engine}) : await chromium.launch({channel:'chrome'});
  try {await play(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
