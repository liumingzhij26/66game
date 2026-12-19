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
    window.jrPlayed = [];
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>dir, cancel:()=>{},
      speak(u){window.spoken.push([u.text,u.voice.name,u.pitch,u.rate]);u.onstart?.();u.onend?.();}
    }});
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(s){this.text=s;}}});
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!this.loop && args[1] === 0 && args[2] === this.buffer?.duration && args[2] < 50) {
        const a=this.buffer.getChannelData(0);
        window.jrPlayed.push({speed:this.playbackRate.value,length:args[2],signal:a.some(s=>Math.abs(s)>.03)});
      }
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
  const selected=()=>page.locator('.voice-option[aria-pressed=true] b').innerText();
  assert.equal(await selected(),'酷霸之子');
  await act('voice:jr');
  await page.waitForFunction(()=>jrPlayed.length===1);
  assert.equal(await last(),undefined,'有本机普通话时也优先使用酷霸之子的内置录音');
  assert.equal((await save()).read,false);
  assert.equal((await save()).voiceStyle,'jr');
  assert.ok(await page.evaluate(()=>jrPlayed[0].signal && jrPlayed[0].speed===1 &&
    Math.abs(jrPlayed[0].length-SproutJrReading[0].clips[SproutNarrator.preview][1])<.001));
  if (shots) await page.locator('.voices').screenshot({path:resolve(shots,'读题声音.jpg'),quality:94});
  await act('voice:bright');assert.equal((await last())[1],'婷婷');
  assert.equal(await page.evaluate(()=>SproutNarrator.busy()),false,'切换选项后旧试听停止');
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
  await act('voice:jr');
  await page.waitForFunction(()=>jrPlayed.length===1);
  const count=await page.evaluate(async()=>{
    // 完全离线，按实际索引逐段检查声音、时长和朗读速度。
    let count=0;
    for (const {src,clips} of SproutJrReading) {
      if (!src.startsWith('data:audio/mpeg;base64,')) throw Error('读题声音未内联');
      for (const [text,[,duration]] of Object.entries(clips)) {
        const before=jrPlayed.length;
        await SproutNarrator.say(text,'jr',()=>{throw Error('朗读失败 '+text)});
        const result=jrPlayed.at(-1);
        if (jrPlayed.length!==before+1 || !result.signal || result.speed!==1 || Math.abs(result.length-duration)>.001)
          throw Error('音频或时长不匹配 '+text);
        SproutNarrator.stop();
        ++count;
      }
    }
    const lines=[
      '欢迎你，六六！跟小芽一起，点亮九座浮岛！',
      '算一算，选出答案。3 × 4 = □',
      '六六，答对啦！三四十二',
      '每架风车补 1 片叶，4 架共补几片？。点风车装上蓝叶，也可以直接选答案。',
      '每篮有 3 颗草莓，4 篮一共几颗？',
      '找规律，方框里填几？6，12，□，24',
      '每组 8 个，几组能凑到 24 个？',
    ];
    for (const text of lines) {
      const before=jrPlayed.length;
      await SproutNarrator.say(text,'jr',()=>{throw Error(text)});
      if (jrPlayed.length!==before+1 || !jrPlayed.at(-1).signal) throw Error('未播放酷霸之子配音 '+text);
    }
    return count;
  });
  await act('voice:standard');
  await page.reload();await act('settings');await act('voices');
  assert.equal(await selected(),'标准普通话','手动选回标准普通话后刷新保留');
  await page.evaluate(()=>{
    const key='starseed.v1', data=JSON.parse(localStorage.getItem(key));
    delete data.voicePicked;
    localStorage.setItem(key,JSON.stringify(data));
  });
  await page.reload();await act('settings');await act('voices');
  assert.equal(await selected(),'酷霸之子','旧档使用新默认读题声');
  assert.equal((await save()).read,true);
  // 从第五岛寻宝关的结算断点重播。关闭自动读题，单独检查「听口诀」按钮。
  await page.evaluate(()=>{
    const qs=Lessons.plan(5,2);
    qs[4]=Lessons.make(5,9,'story',0,1);
    localStorage.setItem('starseed.v1',JSON.stringify({
      v:1,levels:Object.fromEntries(Array.from({length:13},(_,i)=>[i+1,3])),facts:{},
      auto:true,autoFull:false,read:false,music:false,sfx:false,
      checkpoint:{n:14,qs,idx:4,atGate:true,result:true,assists:[4],wrong:[],coins:[]},
    }));
  });
  await page.reload();await act('start');
  assert.equal(await page.locator('.reward p').innerText(),'1 + 8 = 9（篮），5 × 9 = 45（颗）。');
  await page.locator('.reward .rhyme [data-do="read"]').tap();
  await page.waitForFunction(()=>jrPlayed.length || spoken.length || played.length);
  assert.equal(await last(),undefined,'结果页重播不能把整句切回本机普通话');
  assert.ok(await page.evaluate(()=>!played.length && jrPlayed.length===1 && jrPlayed[0].signal && jrPlayed[0].speed===1 &&
    jrPlayed[0].length>SproutJrReading[0].clips['五九四十五'][1]+2),'口诀后还应播放两步算式');
  assert.deepEqual(errors,[]);
  console.log(count+' 段酷霸之子读题、四种音色、切换试听、拒用云端语音、自动读题、结算页重播、旧档与刷新续用通过');
}
(async()=>{
  const browser=engine?await webkit.launch({executablePath:engine}):await chromium.launch({channel:'chrome'});
  try{await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
