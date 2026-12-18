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
      pending.push({ success: () => resolve(bank), fail: () => reject(Error('解码失败')) });
    },
    createBufferSource() {
      const node = {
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
  return { player: window.SproutPetSound, sources, pending, ctx, document, duck, narrator };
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
  ctx.currentTime = sources[0].when + .025;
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
