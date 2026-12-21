// node sprout/tests/petvoices.cjs index.html。逐段检查离线包和播放器实际送到 Web Audio 的声音。
'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { runInNewContext } = require('node:vm');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;
const roles = ['prince', 'jr', 'rex', 'drake', 'griffin', 'king', 'cub'];
const lines = 'greet join pat pat2 high tap tap2 ask a b ask2 a2 b2 start cheer'.split(' ');
const cues = 'jump bridge gate retry boss star ready hint'.split(' ');

async function check(browser) {
  const page = await browser.newPage({
    viewport:{width:874, height:358}, isMobile:true, hasTouch:true, offline:!engine,
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/i, r => { errors.push(r.request().url()); return r.abort(); });
  await page.addInitScript(() => {
    localStorage.setItem('starseed.v1',JSON.stringify({
      v:1, levels:{}, facts:{}, music:false, sfx:false, petVoice:true, autoFull:false,
    }));
  });
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await page.locator('[data-do=skipIntro]').tap();
  await page.waitForFunction(() => SproutSound.context()?.state === 'running');

  const source = {};
  runInNewContext(readFileSync(require.resolve('../petlines.js'), 'utf8'), {window:source});
  const expected = {};
  for (const id of roles) {
    for (const key of [...lines, ...cues]) {
      const text = source.SproutPetLines[id][key] || source.SproutPetLines.common[key];
      assert.ok(typeof text === 'string' && text.trim(), id + '.' + key + ' 缺台词');
      expected[id + '.' + key] = text;
    }
  }
  const captions = await page.evaluate(() => Object.fromEntries(
    [...Object.keys(SproutPetVoices.clips), ...Object.keys(SproutJrVoices.clips)]
      .map(name => [name, SproutCompanions.text(...name.split('.'))])));
  assert.deepEqual(captions, expected, '七只灵宠各有 23 段录音，字幕与台词源文件一致');
  runInNewContext(readFileSync(require.resolve('../jrvoices.js'), 'utf8'), {window:source});
  assert.deepEqual(await page.evaluate(() => SproutJrVoices.clips), JSON.parse(JSON.stringify(source.SproutJrVoices.clips)),
    '离线游戏应包含最新的酷霸之子配音索引和口型');

  runInNewContext(readFileSync(require.resolve('../chieflines.js'), 'utf8'), {window:source});
  const chiefs = await page.evaluate(() => {
    const keys = Object.entries(SproutChiefs.sets).flatMap(([id,moves]) => ['enter',...moves].map(move => id + '.' + move));
    return { keys, clips:Object.keys(SproutChiefVoices.clips), lines:SproutChiefLines };
  });
  assert.deepEqual(chiefs.lines, JSON.parse(JSON.stringify(source.SproutChiefLines)));
  assert.deepEqual(chiefs.keys.sort(), chiefs.clips.sort());
  assert.equal(chiefs.clips.length,29);

  const inspect = name => page.evaluate(async pack => {
    const { src, clips } = window[pack];
    if (!src.startsWith('data:audio/mpeg;base64,')) throw Error('没有内嵌配音 MP3');
    const entries = Object.entries(clips).sort((a,b) => a[1][0] - b[1][0]);
    // 只旁听真实解码和播放，既不造假音频，也不另解码一份大文件。
    const decode = OfflineAudioContext.prototype.decodeAudioData;
    const start = AudioBufferSourceNode.prototype.start;
    let bank, played;
    OfflineAudioContext.prototype.decodeAudioData = function(bytes, success, failure) {
      return decode.call(this, bytes, audio => { bank = audio; success(audio); }, failure);
    };
    AudioBufferSourceNode.prototype.start = function(...args) {
      played = this.buffer;
      return start.apply(this, args);
    };
    try {
      const shapes = new Map();
      let last = 0, lag;
      for (const [name,[offset,duration,curve]] of entries) {
        played = null;
        await SproutPetSound.play(...name.split('.'));
        if (!bank || !played || !SproutPetSound.playing()) throw Error(name + ' 没有播放');
        SproutPetSound.stop();
        const hz = bank.sampleRate, pcm = bank.getChannelData(0);
        const a = Math.round(offset*hz), b = Math.round((offset+duration)*hz);
        if (!(a >= last && b <= pcm.length && duration > .3)) throw Error(name + ' 位置重叠或时长无效');
        const samples = played.getChannelData(0);
        if (played.sampleRate !== hz || samples.length !== b-a || !samples.every((v,i) => v === pcm[a+i]))
          throw Error(name + ' 播出的片段与角色索引不一致');
        if (pcm.subarray(last,a+Math.round(.02*hz)).some(v => Math.abs(v) > .005) ||
            samples.subarray(-Math.round(.03*hz)).some(v => Math.abs(v) > .005))
          throw Error(name + ' 首尾或间隔混入相邻台词');
        last = b;
        if (!/^\d+$/.test(curve) || curve.length !== Math.ceil(Math.round(duration*hz)*20/hz))
          throw Error(name + ' 口型帧数无效');
        if (shapes.has(curve)) throw Error(name + ' 和 ' + shapes.get(curve) + ' 重复使用一段声音');
        shapes.set(curve,name);

        // 与生成器独立对照每 50 ms 的波形。部分 WebKit 解码器会保留 576 个 MP3 起始采样。
        // 整包只校准一次，不能按句移动时间轴来掩盖索引漂移。
        function mismatch(shift) {
          let error = 0, peak = 0;
          for (let i=0; i<curve.length; ++i) {
            const from = Math.round(i*hz/20), to = Math.min(samples.length,Math.round((i+1)*hz/20));
            let energy = 0;
            for (let j=from; j<to; ++j) energy += (samples[j+shift] || 0) ** 2;
            const rms = 32768*Math.sqrt(energy/(to-from));
            peak = Math.max(peak,rms);
            const level = rms < 190 ? 0 : Math.min(9,Math.round(9*Math.sqrt(rms/8000)));
            error += Math.abs(level-Number(curve[i]));
          }
          if (!(peak > 1000)) throw Error(name + ' 没有有效语音');
          return error/curve.length;
        }
        if (lag === undefined) lag = mismatch(0) <= mismatch(576) ? 0 : 576;
        if (!(mismatch(lag) < .35)) throw Error(name + ' 口型与波形错位');
      }
      if (bank.duration - last/bank.sampleRate > .25) throw Error('最后一条台词后有未索引的音频');
      return { count:entries.length, seconds:bank.duration.toFixed(2), lag };
    } finally {
      SproutPetSound.stop();
      OfflineAudioContext.prototype.decodeAudioData = decode;
      AudioBufferSourceNode.prototype.start = start;
    }
  },name);
  const stats = await inspect('SproutPetVoices');
  const jr = await inspect('SproutJrVoices');
  const battle = await inspect('SproutChiefVoices');
  assert.equal(stats.count, 6 * 23);
  assert.equal(jr.count, 23);

  // 模拟触屏操作，确认换伙伴、邀请击掌、击掌和重播都由同一位伙伴发声。
  await page.locator('[data-do=petHome]').tap();
  for (const [selector, key] of [
    ['[data-spirit=jr]', 'join'], ['[data-play=high]', 'ready'],
    ['[data-play=pet]', 'high'], ['[data-play=repeat]', 'high'],
  ]) {
    await page.locator(selector).tap();
    assert.equal(await page.locator('.pet-bubble span').textContent(), expected['jr.' + key]);
    await page.waitForFunction(() => SproutPetSound.mouth('jr') > .1 && !SproutPetSound.mouth('prince'));
  }
  await page.locator('[data-play=voice]').tap();
  await page.locator('[data-play=repeat]').tap();
  assert.equal(await page.evaluate(() => SproutPetSound.playing()), false);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(battle.count+' 段首领语音共 '+battle.seconds+' 秒，9 位首领的登场与招式配音、口型通过。');
  console.log(stats.count+' 段灵宠语音共 '+stats.seconds+' 秒，逐句播放、字幕、索引、静音与口型通过，解码偏移 '+stats.lag+' 个采样');
  console.log(jr.count+' 段酷霸之子独立语音共 '+jr.seconds+' 秒，逐句播放、字幕、波形、击掌、重播与静音通过，解码偏移 '+jr.lag+' 个采样');
}

// 从第一岛试炼的检查点入场，确认战斗触发的声音与独立开关、口型和暂停一致。
async function checkChief(browser, enabled) {
  const page = await browser.newPage({
    viewport:{width:874,height:358}, isMobile:true, hasTouch:true, offline:!engine,
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(chiefVoice => {
    const key = 'starseed.v1';
    const save = JSON.parse(localStorage.getItem(key)) || {
      v:1, levels:{1:3,2:3}, facts:{}, autoFull:false, music:false, sfx:false,
      read:false, petVoice:true, chiefVoice, muted:false,
    };
    if (save.checkpoint && !save.checkpoint.boss) {
      Object.assign(save.checkpoint, {idx:4,first:5,streak:5,earned:10,paid:[2,2,2,2,2],boss:true,wave:0,remaining:3});
      delete save.checkpoint.position;
    }
    localStorage.setItem(key, JSON.stringify(save));
  }, enabled);
  const tap = action => page.locator('[data-do="' + action + '"]').first().tap();
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await tap('skipIntro');
  await tap('start');
  await page.waitForSelector('[data-do=auto][aria-pressed=false]');
  await page.reload();
  await page.evaluate(() => {
    const play = SproutPetSound.play;
    window.linesPlayed = [];
    SproutPetSound.play = (id,key,...args) => {
      linesPlayed.push(id + '.' + key);
      return play(id,key,...args);
    };
  });
  await tap('start');
  await page.waitForSelector('.boss-meter[data-chief=ape]');
  if (enabled) await page.waitForFunction(() => SproutPetSound.mouth('ape') > .05 && !SproutPetSound.mouth('prince'));
  await page.waitForFunction(() => document.querySelector('.battle-call')?.textContent.includes('投石'));
  const lines = await page.evaluate(() => linesPlayed.filter(id => id.startsWith('ape.')));
  assert.deepEqual(lines, enabled ? ['ape.enter','ape.stone'] : []);
  await tap('pause');
  assert.equal(await page.evaluate(() => SproutPetSound.playing()), false);
  assert.deepEqual(errors, []);
  await page.close();
}
(async () => {
  const browser = engine ? await webkit.launch(engine === '1' ? {} : { executablePath:engine }) :
    await chromium.launch({channel:'chrome'});
  try {
    await check(browser);
    await checkChief(browser, true);
    await checkChief(browser, false);
    console.log('试炼首领的登场、出招、独立语音开关、口型和暂停通过');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
