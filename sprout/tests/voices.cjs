// 使用隔离存档，模拟不同系统语音目录。无系统语音时用浏览器实际解码并播放随游戏打包的 MP3。
'use strict';
const assert = require('node:assert/strict');
const { chromium, webkit } = require('./browser.cjs');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const entry = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;
const engine = process.env.SPROUT_WEBKIT;
const shots = process.env.SPROUT_SHOTS;
async function test(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',offline:!engine});
  const errors = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:/i,r=>{errors.push(r.request().url());return r.abort()});
  await page.addInitScript(()=>{
    const dir = [{name:'云端童声',lang:'zh-CN',localService:false},{name:'婷婷',lang:'zh-CN',localService:true}];
    window.dir = dir;
    window.spoken = [];
    window.played = [];
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>dir, cancel:()=>{},
      speak(u){window.spoken.push([u.text,u.voice.name,u.pitch,u.rate]);u.onstart?.();u.onend?.();}
    }});
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(s){this.text=s;}}});
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!this.loop && this.buffer?.duration > 50) {
        const a=this.buffer.getChannelData(0),hz=this.buffer.sampleRate;
        const from=Math.floor(args[1]*hz),end=from+Math.floor(args[2]*hz);
        window.played.push({speed:this.playbackRate.value,offset:args[1],length:args[2],signal:a.subarray(from,end).some(s=>Math.abs(s)>.03)});
      }
      return start.apply(this,args);
    };
  });
  const act=id=>page.locator('[data-do="'+id+'"]').first().tap();
  const last=()=>page.evaluate(()=>window.spoken.at(-1));
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const snap=async id=>{
    if (shots) await page.screenshot({path:resolve(shots,id+'.jpg'),quality:90,mask:[page.locator('.portrait,.real-photo')]});
  };
  await page.goto(entry);await act('skipIntro');await act('settings');await act('voices');
  await act('voice:bright');assert.equal((await last())[1],'婷婷');
  assert.ok((await last())[2]>1.25);
  assert.equal((await save()).read,false,'试听不改变自动读题开关');
  await act('voice:standard');assert.equal((await last())[2],1);
  await act('voice:soft');assert.ok((await last())[3]<.85);
  await page.evaluate(()=>dir.push({name:'童声',lang:'zh_CN',localService:true}));
  await act('voice:bright');assert.equal((await last())[1],'童声');
  await act('toggle:read');assert.equal((await save()).read,true);
  for(const [width,height] of [[320,568],[390,844],[568,320],[874,358]]) {
    await page.setViewportSize({width,height});await page.waitForTimeout(120);await snap('voice'+width);
    const clip=await page.locator('.voices').evaluate(el=>el.scrollWidth-el.clientWidth);
    assert.ok(clip<2,'声音选择宽度');
  }
  await act('close');await snap('newsettings');await act('close');
  await page.reload();await act('book');await act('number:6');await act('fact:6');await act('speakFact');
  assert.equal((await save()).voiceStyle,'bright');
  assert.equal((await last())[0],'六六三十六');
  assert.ok((await last())[2]>1.25);
  await act('home');await act('settings');await act('voices');
  await page.evaluate(()=>dir.length=1);
  for (const [i,id] of ['standard','bright','soft'].entries()) {
    await act('voice:'+id);
    await page.waitForFunction(n=>played.length===n,i+1);
  }
  const played=await page.evaluate(()=>window.played);
  assert.ok(played.every(a=>a.signal));
  assert.ok(played[1].speed>played[2].speed && played[2].speed>played[0].speed);
  await page.evaluate(()=>SproutNarrator.say('算一算，选出答案。9 × 9 = □','bright',()=>{throw Error('音频播放失败')}));
  await page.waitForFunction(()=>played.length===4);
  assert.ok(await page.evaluate(()=>played.at(-1).signal && played.at(-1).offset===SproutMandarin.clips['9 × 9 = □'][0]));
  await page.evaluate(()=>SproutNarrator.say('六六，答对啦！六六三十六','soft',()=>{throw Error('口诀播放失败')}));
  await page.waitForFunction(()=>played.length===5);
  assert.ok(await page.evaluate(()=>played.at(-1).signal && played.at(-1).offset===SproutMandarin.clips['六六三十六'][0]));
  assert.ok(await page.evaluate(()=>{
    let missed=false;
    SproutNarrator.say('每组 8 个，几组能凑到 24 个？','bright',()=>{missed=true});
    return missed;
  }),'缺因数不能播放透露答案的口算');
  assert.deepEqual(errors,[]);
  console.log('三种音色、切换试听、系统童声优先、拒用云端语音、自动读题、刷新续用和离线音频通过');
}
(async()=>{
  const browser=engine?await webkit.launch({executablePath:engine}):await chromium.launch({channel:'chrome'});
  try{await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
