// node sprout/make-petvoices.mjs <录音目录>。仅制作语音包时依赖 ffmpeg。
// --script 列出需要录制的台词。角色名.场景名.wav 和 script.json 一起交给打包器。
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { runInNewContext } from 'node:vm';
import { jrFilters } from './jr-filter.mjs';

const chiefs = process.argv.includes('--chiefs');
const jr = process.argv.includes('--jr');
if (chiefs && jr) throw Error('请分别制作首领和酷霸之子的配音');
const pack = chiefs ? 'chiefvoices' : jr ? 'jrvoices' : 'petvoices';
const globalName = chiefs ? 'SproutChiefVoices' : jr ? 'SproutJrVoices' : 'SproutPetVoices';
const target = path => new URL(path, import.meta.url);
const host = { window: {} };
runInNewContext(await readFile(target(chiefs ? 'chieflines.js' : 'petlines.js'), 'utf8'), host);
const lines = chiefs ? host.window.SproutChiefLines : host.window.SproutPetLines;
const exec = promisify(execFile);
const ffmpeg = (...args) => exec('ffmpeg', ['-nostdin', '-v', 'error', ...args]);
const sampleRate = 22050;
const pcmArgs = ['-f', 's16le', '-ar', String(sampleRate), '-ac', '1'];
const fromSeconds = secs => Math.round(sampleRate * secs);
const toSeconds = n => +(n / sampleRate).toFixed(6);
const silence = secs => Buffer.alloc(2 * fromSeconds(secs));
const lead = silence(.075), tail = silence(.12), guard = silence(.055);

const keys = 'greet join pat pat2 high tap tap2 ask a b ask2 a2 b2 start cheer ready retry star hint jump bridge gate boss'.split(' ');
const script = {};
for (const [role, linesByKey] of Object.entries(lines)) {
  if (chiefs) {
    for (const [key, text] of Object.entries(linesByKey)) script[role + '.' + key] = text;
    continue;
  }
  // 酷霸之子按需加载，重做其他灵宠时不能将它也录入主语音包。
  if (role === 'common' || (role === 'jr') !== jr) continue;
  for (const pair of [linesByKey.choices, linesByKey.choices2]) {
    if (pair?.length !== 2 || pair.some(text => !text || text.length > 5))
      throw Error(role + ' 缺少合适的两个对话选项');
  }
  // 相同的操作提示也按角色单独配音。台词允许覆盖通用说法。
  for (const key of keys) {
    const phrase = linesByKey[key] ?? lines.common[key];
    if (typeof phrase !== 'string' || !phrase.trim()) throw Error(role + ' 缺失台词 ' + key);
    script[role + '.' + key] = phrase;
  }
}
const recordings = process.argv[2];
if (recordings === '--script') {
  console.log(JSON.stringify(script, null, 2));
  process.exit(0);
}
if (!recordings) throw Error('请指定录音目录，参见 README.md 中的灵宠配音说明');
const recorded = JSON.parse(await readFile(join(recordings, 'script.json'), 'utf8'));
const clips = Object.keys(script).map(id => {
  if (recorded[id] !== script[id]) throw Error('录音台词过期或缺失 ' + id);
  return { id };
});

const dir = await mkdtemp(join(tmpdir(), 'sprout-pets-'));
async function prepare(clip) {
  const { id } = clip;
  const wav = join(recordings, id + '.wav');
  const raw = join(dir, id + '.pcm');
  // 狮王和小星王子说话比较慢，保留音高，略收紧节奏。战斗指令要尽早说完。
  const [role, key] = id.split('.');
  const tempo = role === 'king' || role === 'cub' ? 1.10 : 1;
  let speed = ['boss', 'jump', 'gate'].includes(key) ? tempo * 1.09 : tempo;
  const filters = ['highpass=f=65'];
  if (chiefs) {
    // 低音角色保留胸腔共鸣。缩短词间停顿，让出下一拍的起跳提示。
    const pitch = {ape:.96, grove:1.03, boar:.90, yak:.96, sphinx:.97, comet:.88}[role] || 1;
    const rate = {boar:1.29, sphinx:1.19, comet:1.22}[role] || 1.05;
    speed = (rate + (key === 'enter' ? 0 : .09)) / pitch;
    filters.push('aresample=24000', 'asetrate=' + Math.round(24000*pitch), 'aresample=24000');
    if (role === 'sphinx' || role === 'comet')
      filters.push('silenceremove=stop_periods=-1:stop_duration=0.17:stop_threshold=-46dB:stop_silence=0.068');
  }
  if (jr) filters.push(...jrFilters(speed));
  else if (speed !== 1) filters.push('atempo=' + speed);
  filters.push('aresample=' + sampleRate, 'ebur128');
  const { stderr } = await ffmpeg('-v', 'info', '-hide_banner', '-nostats', '-i', wav, '-af', filters.join(','), ...pcmArgs, raw);
  const loudness = Number(stderr.match(/Integrated loudness:\s*I:\s*(-?[\d.]+) LUFS/)?.[1]);
  const bytes = await readFile(raw);
  const samples = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
  if (!Number.isFinite(loudness) || loudness < -45 || samples.length < sampleRate * (chiefs ? .32 : .5) || samples.length > sampleRate * 6)
    throw Error('请检查录音响度和长度 ' + id);

  // 去除首尾多余空白，保留起音、气声和尾韵。统一感知响度，仅柔化过高的峰值。
  const gain = 10 ** ((-18 - loudness) / 20);
  const active = s => Math.abs(s) * gain >= 130;
  // 忽略样句结尾残余的弱噪声，以免摸头后空等半秒才开口。
  const onset = jr ? s => Math.abs(s) * gain >= 900 : active;
  const begin = Math.max(0, samples.findIndex(onset) - fromSeconds(.04));
  const end = Math.min(samples.length, samples.findLastIndex(active) + fromSeconds(.075));
  for (let i = begin; i < end; i++) {
    const fade = Math.min(1, (i - begin) / 88, (end - 1 - i) / 155);
    const level = Math.abs(samples[i]) * gain;
    const limited = level <= 20000 ? level : 20000 + 7600 * Math.tanh((level - 20000) / 7600);
    samples[i] = Math.round(Math.sign(samples[i]) * limited * fade);
  }
  clip.bytes = Buffer.concat([lead, bytes.subarray(begin * 2, end * 2), tail]);
}

// 使用最终解码的音频做口型，50 毫秒一帧。低电平闭嘴，停顿不会一直开合。
function mouth(samples, id) {
  let curve = '', peak = 0, leak = 0;
  for (let frame = 0; frame < Math.ceil(samples.length * 20 / sampleRate); frame++) {
    const from = fromSeconds(frame / 20), to = Math.min(samples.length, fromSeconds((frame + 1) / 20));
    let energy = 0;
    for (let i = from; i < to; i++) {
      const s = Math.abs(samples[i]);
      if (i < sampleRate * .04 || samples.length - i < sampleRate * .07) leak = Math.max(leak, s);
      peak = Math.max(peak, s);
      energy += s * s;
    }
    const rms = Math.sqrt(energy / (to - from));
    curve += rms < 190 ? '0' : String(Math.min(9, Math.round(9 * Math.sqrt(rms / 8000))));
  }
  if (leak > 60 || peak < 5000 || peak >= 32767 || !/[6-9]/.test(curve))
    throw Error('语音响度或停顿异常 ' + id + ' ' + peak + ' ' + leak);
  return curve;
}

try {
  let next = 0;
  const workers = Array.from({length: 3}, async () => {
    while (next < clips.length) await prepare(clips[next++]);
  });
  const failure = (await Promise.allSettled(workers)).find(r => r.status === 'rejected');
  if (failure) throw failure.reason;
  const pcm = join(dir, 'all.pcm'), mp3 = join(dir, 'all.mp3'), decoded = join(dir, 'check.pcm');
  const combined = Buffer.concat(clips.flatMap(clip => [clip.bytes, guard]));
  await writeFile(pcm, combined);
  await ffmpeg(...pcmArgs, '-i', pcm, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '1', mp3);
  await ffmpeg('-i', mp3, ...pcmArgs, decoded);
  const check = await readFile(decoded);
  if (check.length !== combined.length) throw Error('解码长度变化，无法保证定位准确');
  let offset = 0;
  const index = clips.map(({id, bytes}) => {
    const samples = new Int16Array(check.buffer, check.byteOffset + offset, bytes.length / 2);
    const span = [toSeconds(offset / 2), toSeconds(samples.length), mouth(samples, id)];
    offset += bytes.length + guard.length;
    return '    ' + JSON.stringify(id) + ': ' + JSON.stringify(span) + ',';
  });
  const source = '// make-petvoices.mjs 生成。依次为起点（秒）、时长（秒）、每秒 20 帧的口型强度（0~9）。\n' +
    "window." + globalName + " = {\n  src: 'assets/" + pack + ".mp3',\n  clips: {\n" + index.join('\n') + '\n  },\n};\n';
  // README 试听用相同的混音素材，角色间留半拍空白。试听片段不打进游戏。
  if (!jr) {
    const preview = join(dir, 'preview.mp3'), greetings = join(dir, 'greetings.pcm');
    const intros = clips.filter(clip => clip.id.endsWith(chiefs ? '.enter' : '.greet'));
    await writeFile(greetings, Buffer.concat(intros.flatMap(clip => [clip.bytes, silence(.26)])));
    await ffmpeg(...pcmArgs, '-i', greetings, '-c:a', 'libmp3lame', '-b:a', '64k', preview);
    await writeFile(target(chiefs ? 'preview/首领登场试听.mp3' : 'preview/灵宠问候试听.mp3'), await readFile(preview));
  }
  const audio = await readFile(mp3);
  await writeFile(target('assets/' + pack + '.mp3'), audio);
  await writeFile(target(pack + '.js'), source);
  console.log(clips.length, chiefs ? '段首领语音，' : jr ? '段酷霸之子语音，' : '段灵宠语音，', toSeconds(offset / 2), '秒，', audio.length, '字节，已逐段核对波形和口型。');
} finally {
  await rm(dir, { recursive: true, force: true });
}
