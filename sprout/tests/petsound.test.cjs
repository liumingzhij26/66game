// node --test sprout/tests/petsound.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const source = readFileSync(require.resolve('../petsound.js'), 'utf8');

function setup() {
  const sources = [], duck = [], pending = [];
  function buffer(channels, length, sampleRate) {
    const samples = new Float32Array(length);
    return { sampleRate, length, duration: length / sampleRate, getChannelData: () => samples };
  }
  const bank = buffer(1, 500, 1000);
  bank.getChannelData().fill(.2, 100, 200);
  bank.getChannelData().fill(.4, 250, 300);
  const ctx = {
    state: 'running', currentTime: 3,
    createBuffer: buffer,
    decodeAudioData(bytes, resolve, reject) {
      pending.push({ bytes, success: (audio = bank) => resolve(audio), fail: () => reject(Error('解码失败')) });
    },
    createBufferSource() {
      const node = {
        playbackRate: { value:1 },
        connect(gain) { this.out = gain; },
        start(when) { this.when = when; sources.push(this); },
        stop(when) { this.until = when; },
        disconnect() { this.out = null; },
      };
      return node;
    },
    createGain() {
      return {
        connect() {}, disconnect() {},
        gain: { setTargetAtTime(value, at, step) { this.target = [value, at, step]; } },
      };
    },
  };
  const document = { hidden: false };
  const narrator = { reading: false, busy: () => narrator.reading };
  const window = {
    SproutPetVoices: {
      src: 'data:audio/mpeg;base64,AA==',
      clips: { 'prince.greet': [.1, .1, '09'], 'common.jump': [.25, .15] },
    },
    SproutSound: { context: () => ctx, duck: value => duck.push(value) },
    SproutNarrator: narrator,
  };
  vm.runInNewContext(source, { window, document, atob, clearTimeout, setTimeout });
  return { player: window.SproutPetSound, sources, pending, ctx, document, duck, narrator, window };
}

test('灵宠切换共用首次解码，通用台词只播本句，按实际响度张口并在停顿时闭口', async () => {
  const { player, pending, duck, sources, ctx } = setup();
  const ends = [];
  const first = player.play('prince', 'greet', () => ends.push('旧'));
  const next = player.play('rex', 'jump', () => ends.push('新'));
  assert.equal(player.playing(), true);
  assert.equal(player.mouth(), 0);
  assert.equal(pending.length, 1);
  pending[0].success();
  await Promise.all([first, next]);
  assert.equal(sources.length, 1);
  const voice = sources[0];
  assert.equal(voice.buffer.duration, .15);
  assert.equal(voice.buffer.getChannelData()[0], Math.fround(.4));
  assert.deepEqual(duck, [true]);
  ctx.currentTime = voice.when;
  assert.equal(player.mouth(), 1);
  ctx.currentTime += .1;
  assert.equal(player.mouth(), 0);
  voice.onended();
  assert.deepEqual(ends, ['新']);
  assert.deepEqual(duck, [true, false]);
  assert.equal(player.playing(), false);
  assert.equal(voice.out, null);
});

test('对话用音频时钟插值口型，连续点按时旧声音先淡出，迟到的结束事件不影响下一句', async () => {
  const { player, pending, duck, sources, ctx } = setup();
  let ended = 0;
  const next = () => player.play('prince', 'greet', () => ++ended);
  const first = next();
  pending[0].success();
  await first;
  ctx.currentTime = sources[0].when + .025 / sources[0].playbackRate.value;
  assert.ok(Math.abs(player.mouth() - .5) < 1e-6);
  await next();
  assert.equal(pending.length, 1);
  assert.equal(sources[0].out.gain.target[0], 0);
  assert.ok(sources[0].until > ctx.currentTime && sources[0].until <= sources[1].when);
  sources[0].onended();
  assert.equal(ended, 0);
  assert.equal(player.playing(), true);
  assert.equal(duck.at(-1), true);
  player.stop();
  sources[1].onended();
  assert.equal(ended, 0);
  assert.equal(player.mouth(), 0);
  assert.equal(duck.at(-1), false);
});

test('六只伙伴的语调按场景变化，慢速和快速台词的口型都跟随录音进度，路上提示原速', async () => {
  const { window, ctx, player, pending, sources } = setup();
  const clips = window.SproutPetVoices.clips;
  const highRates = new Set();
  for (const id of ['prince','rex','drake','griffin','king','cub']) {
    const rates = {};
    for (const key of ['join','pat','high','gate']) {
      clips[id+'.'+key] = [.1,.3,'099950'];
      const ready = player.play(id,key);
      if (!sources.length) pending[0].success();
      await ready;
      const node = sources.at(-1), rate = rates[key] = node.playbackRate.value;
      assert.ok(player.playing(id) && !player.playing('jr'));
      assert.ok(rate>.9 && rate<1.1);
      ctx.currentTime = node.when + .2/rate;
      assert.ok(Math.abs(player.mouth(id)-5/9)<1e-6, id+'.'+key);
      assert.equal(player.mouth('jr'),0);
      assert.ok(player.accent(id)>0);
      ctx.currentTime = node.when + .301/rate;
      assert.equal(player.mouth(id),0);
      assert.equal(player.accent(id),0);
      node.onended();
    }
    assert.equal(rates.gate,1);
    assert.notEqual(rates.pat,rates.join);
    assert.notEqual(rates.pat,rates.high);
    highRates.add(rates.high);
  }
  assert.equal(highRates.size,6);
});

test('解码中取消、转入后台或读题抢占时，灵宠不补播也不释放读题的配乐降音', async () => {
  for (const scenario of ['取消', '后台', '读题']) {
    const { player, pending, duck, sources, document, narrator } = setup();
    let ended = 0;
    const first = player.play('prince', 'greet', () => ++ended);
    if (scenario === '取消') player.stop();
    document.hidden = scenario === '后台';
    narrator.reading = scenario === '读题';
    pending[0].success();
    await first;
    assert.equal(player.playing(), false);
    assert.equal(ended, scenario === '取消' ? 0 : 1);
    assert.deepEqual(sources, []);
    assert.deepEqual(duck, []);
  }
});

test('语音包失败可重试，缺台词直接结束，朗读接手时不抢音量', async () => {
  const { player, pending, duck, narrator, sources } = setup();
  let ended = 0;
  const next = key => player.play('prince', key, () => ++ended);
  await next('notFound');
  assert.equal(pending.length, 0);
  const broken = next('greet');
  pending[0].fail();
  await broken;
  assert.equal(ended, 2);
  assert.deepEqual(duck, []);
  const retry = next('greet');
  pending[1].success();
  await retry;
  assert.equal(sources.length, 1);
  narrator.reading = true;
  player.stop();
  sources[0].onended();
  assert.deepEqual(duck, [true]);
  assert.equal(ended, 2);
});

test('酷霸之子 23 段独立语音包索引完整，口型包络随音频时钟准确驱动', async () => {
  const { window, document, ctx, player, pending, sources } = setup();
  for (const name of ['petlines', 'jrvoices', 'companions']) {
    vm.runInNewContext(readFileSync(require.resolve('../' + name + '.js'), 'utf8'), { window, document });
  }
  const { SproutPetLines: lines, SproutJrVoices: pack, SproutCompanions: friends } = window;
  const captions = Object.entries({ ...lines.common, ...lines.jr }).filter(([, text]) => typeof text === 'string');
  assert.equal(captions.length, 23);
  assert.deepEqual(Object.keys(pack.clips).sort(), captions.map(([key]) => 'jr.' + key).sort());
  const mp3 = readFileSync(require.resolve('../' + pack.src));
  pack.src = 'data:audio/mpeg;base64,' + mp3.toString('base64');
  const hz = 22050;
  const duration = Math.max(...Object.values(pack.clips).map(([at, len]) => at + len));
  const bank = ctx.createBuffer(1, Math.ceil(duration * hz), hz);
  for (const [key, text] of captions) {
    const id = 'jr.' + key;
    const [start, len, curve] = pack.clips[id];
    assert.equal(friends.text('jr', key), text, id);
    assert.ok(start >= 0 && len > .3 && /[5-9]/.test(curve), id);
    const count = sources.length;
    friends.play({ petVoice:true }, 'jr', key);
    assert.equal(pending.length, 1, id + ' 应复用独立语音包');
    if (!count) {
      assert.ok(mp3.equals(Buffer.from(pending[0].bytes)), '通用提示也应使用酷霸之子的配音');
      pending[0].success(bank);
    }
    await new Promise(setImmediate);
    assert.equal(sources.length, count + 1, id);
    const voice = sources[count];
    assert.equal(voice.buffer.length, Math.round((start + len) * hz) - Math.round(start * hz), id);
    assert.equal(player.mouth('jr'), 0, id + ' 播放前闭口');
    let peak = 0;
    for (let i = 0; i < curve.length; i++) {
      ctx.currentTime = voice.when + i / 20;
      assert.ok(Math.abs(player.mouth('jr') - Number(curve[i]) / 9) < 1e-6, id + ' 第 ' + i + ' 帧');
      assert.equal(player.mouth('prince'), 0);
      assert.equal(player.accent('prince'), 0);
      peak = Math.max(peak,player.accent('jr'));
    }
    assert.ok(peak>0 && peak<=1, id + ' 重读时应带动身体');
    voice.onended();
    assert.equal(player.mouth('jr'), 0);
    assert.equal(player.accent('jr'), 0);
    assert.equal(player.playing(), false);
  }
});
