'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const source = name => readFileSync(require.resolve('../' + name + '.js'), 'utf8');
function setup(defer = false) {
  const played = [], spoken = [], pending = [];
  const env = {
    document: { hidden:false }, setTimeout, clearTimeout,
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    speechSynthesis: {
      getVoices: () => [{name:'云端',lang:'zh-CN',localService:false}, {name:'婷婷',lang:'zh-CN',localService:true}],
      cancel() {},
      speak(u) { spoken.push([u.voice.name,u.text]); u.onstart(); u.onend(); },
    },
  };
  env.window = env;
  runInNewContext(['lessons','mandarin','jrreading','jranswers'].map(source).join('\n'), env);

  // 按真实索引把每段录音涂成不同的编号，从最终播出的样本还原片段顺序。
  const banks = new Map(), labels = ['空白'], hz = 100;
  function buffer(channels, length, sampleRate) {
    const data = new Float32Array(length);
    return { sampleRate, duration:length/sampleRate, getChannelData:() => data };
  }
  for (const {src, clips} of env.SproutJrReading) {
    const end = Math.max(...Object.values(clips).map(([at,len]) => at+len));
    const bank = buffer(1,Math.ceil(end*hz),hz);
    for (const [text,[at,len]] of Object.entries(clips))
      bank.getChannelData(0).fill(labels.push(text)-1, Math.round(at*hz), Math.round((at+len)*hz));
    banks.set(src,bank);
  }
  env.fetch = async src => ({arrayBuffer:() => banks.get(src)});
  const ctx = {
    createBuffer:buffer,
    decodeAudioData(bank, done) {
      if (defer) pending.push(() => done(bank));
      else done(bank);
    },
    createBufferSource() {
      return {
        playbackRate:{}, connect() {}, stop() {},
        start() {
          const samples = this.buffer.getChannelData(0);
          const changes = samples.filter((n,i) => n !== samples[i-1]);
          played.push(Array.from(changes,n => labels[n]));
        },
      };
    },
  };
  env.SproutSound = { context:() => ctx, duck() {} };
  runInNewContext(source('narrator'),env);
  return { narrator:env.SproutNarrator, lessons:env.Lessons, played, spoken, pending };
}

test('酷霸之子只读题面，三档难度、六种题型和十二种故事均不补出答案', async () => {
  const { narrator, lessons, played, spoken } = setup();
  assert.equal(narrator.profile().id,'jr');
  async function check(text, expected) {
    await narrator.say(text,undefined,() => assert.fail(text));
    assert.deepEqual(played.pop(),expected,text);
  }
  for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) {
    for (const difficulty of [0,1,2]) {
      for (const kind of ['calc','memory','pattern']) {
        const {prompt,equation} = lessons.make(a,b,kind,0,difficulty);
        await check(prompt+equation,[prompt,...equation.split('，')]);
      }
      for (const kind of ['array','missing']) {
        const {prompt} = lessons.make(a,b,kind,0,difficulty);
        const end = prompt.indexOf('，')+1;
        await check(prompt,[prompt.slice(0,end),prompt.slice(end)]);
      }
      for (let id = 0; id < 12; id++) {
        const {prompt} = lessons.make(a,b,'story',id,difficulty);
        const split = prompt.search(/[，。]/);
        await check(prompt,[prompt.slice(0,split),prompt.slice(split+1)]);
      }
    }
  }
  assert.deepEqual(spoken,[]);
});

test('结果页重播五九四十五和两步解题过程，保留量词和手选音色', async () => {
  const { narrator, lessons, played, spoken } = setup();
  const q = lessons.make(5,9,'story',0,1);
  const text = lessons.rhyme(5,9) + '。' + q.explain;
  await narrator.say(text,'jr',assert.fail);
  assert.deepEqual(played.pop(),['五九四十五','1 + 8 = 9','（篮）','5 × 9 = 45','（颗）']);
  assert.deepEqual(spoken,[]);
  await narrator.say(text,'standard',assert.fail);
  assert.deepEqual(spoken,[['婷婷','五九四十五。1 加 8 等于 9（篮），5 乘以 9 等于 45（颗）。']]);
});

test('六种题型、三档难度重播时整段讲解都用酷霸之子', async () => {
  const { narrator, lessons, played, spoken } = setup();
  const compact = text => text.replace(/[，。\s]/g,'');
  for (let a = 1; a <= 9; ++a) for (let b = 1; b <= 9; ++b) {
    const chant = lessons.rhyme(a,b);
    for (const difficulty of [0,1,2]) {
      for (const kind of ['calc','memory','pattern','array','missing','story']) {
        for (let id = 0; id < (kind === 'story' ? 12 : 1); ++id) {
          const {explain} = lessons.make(a,b,kind,id,difficulty);
          const text = chant + '。' + explain;
          await narrator.say(text,'jr',assert.fail);
          const parts = played.pop();
          assert.equal(parts?.[0],chant,text);
          assert.equal(compact(parts.slice(1).join('')),compact(explain),text);
        }
      }
    }
  }
  assert.deepEqual(spoken,[]);
});

test('机关的听口诀按顺序读出算式、口诀和过关提示', async () => {
  const { narrator, played, spoken } = setup();
  for (const parts of [
    ['3 × 5 = 15','三五十五','灯塔亮啦！星光会照出首领的第一招。'],
    ['6 × 6 = 36','六六三十六','六六星醒啦！','五六三十，再添一排，30 ＋ 6 ＝ 36！'],
    ['9 × 5 = 45','五九四十五','晚安，星辉城堡！63 − 18 ＝ 45。'],
  ]) {
    const text = parts[0].replace('=','＝') + '　' + parts[1] + '。' + parts.slice(2).join('');
    await narrator.say(text,'jr',assert.fail);
    assert.deepEqual(played.pop(),parts,text);
  }
  assert.deepEqual(spoken,[]);
});

test('解码中切换音色或取消，旧的读题录音不会补播', async () => {
  for (const change of [false,true]) {
    const { narrator, pending, played, spoken } = setup(true);
    const reading = narrator.say(narrator.preview,'jr',assert.fail);
    await new Promise(setImmediate);
    assert.ok(narrator.busy() && pending.length);
    if (change) narrator.say(narrator.preview,'standard',assert.fail);
    else narrator.stop();
    pending.forEach(done => done());
    await reading;
    assert.equal(narrator.busy(),false);
    assert.deepEqual(played,[]);
    assert.deepEqual(spoken,change ? [['婷婷',narrator.preview]] : []);
  }
});

test('彩虹门、开场、机关和果园旁白可分句播放，进阶算式不会截成个位数', async () => {
  const { narrator, played, spoken } = setup();
  for (const [text, parts] of [
    ['3 乘 4 等于几？',['3 × 4 = □']],
    ['答对啦！三四十二！',['答对啦！','三四十二']],
    ['欢迎你，六六！接着探索溪流花园吧！',['欢迎你，六六！','接着探索溪流花园吧！']],
    ['每架风车补 1 片叶，4 架共补几片？。再想一想。每架只缺 1 片，把 4 个 1 加起来。',
      ['每架风车补 1 片叶，4 架共补几片？','再想一想。','每架只缺 1 片，把 4 个 1 加起来。']],
    ['3 盘桃子，每盘 4 个。一共有多少个桃子？选一个算式吧！',
      ['3 盘桃子，每盘 4 个。','一共有多少个桃子？选一个算式吧！']],
  ]) {
    await narrator.say(text,'jr',assert.fail);
    assert.deepEqual(played.pop(),parts);
  }
  await narrator.say('19 × 9 = □','jr',assert.fail);
  assert.deepEqual(spoken,[['婷婷','19 乘以 9 等于 几']]);
  assert.deepEqual(played,[]);
});

test('只有开头录过的句子交给本机普通话完整朗读', async () => {
  const { narrator, spoken, played } = setup();
  const text = '再想一想。每箱有 16 本书，几箱能凑齐 96 本书？';
  await narrator.say(text,'jr',assert.fail);
  assert.deepEqual(spoken,[['婷婷',text]]);
  assert.deepEqual(played,[]);
});
