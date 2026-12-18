// 在仓库根目录运行 node sprout/make-petvoices.mjs，依赖 macOS 婷婷和 ffmpeg。
// 台词只发给本机语音合成器。一次编码整段 MP3，避免每句话叠加编码延迟。
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { runInNewContext } from 'node:vm';

const target = path => new URL(path, import.meta.url);
const host = { window: {} };
runInNewContext(await readFile(target('petlines.js'), 'utf8'), host);
const lines = host.window.SproutPetLines;
const exec = promisify(execFile);
const ffmpeg = (...args) => exec('ffmpeg', ['-nostdin', '-v', 'error', ...args]);
const sampleRate = 22050;
const pcmArgs = ['-f', 's16le', '-ar', String(sampleRate), '-ac', '1'];
const fromSeconds = secs => Math.round(sampleRate * secs);
const toSeconds = n => +(n / sampleRate).toFixed(6);
const silence = secs => Buffer.alloc(2 * fromSeconds(secs));
const lead = silence(.075), tail = silence(.12), guard = silence(.055);

// 用不同的语速抵消变调带来的快慢差异。龙王靠近低音区，冰翼龙带轻微的山谷反射。
const timbre = {
  prince: [147, 1.20, 'equalizer=f=2450:w=1.4:g=1.5'],
  rex: [212, .76, 'equalizer=f=230:w=1:g=2.1,aecho=1:.86:24|49:.09|.04'],
  drake: [148, 1.10, 'equalizer=f=3700:w=1.4:g=1.6,aecho=1:.81:64|103:.11|.07'],
  griffin: [169, 1.01, 'equalizer=f=1400:w=1.2:g=1.6'],
  king: [180, .86, 'equalizer=f=460:w=1:g=1.4,aecho=1:.91:37:.08'],
  cub: [134, 1.30, 'equalizer=f=4100:w=1.4:g=-2'],
  common: [159, 1.12, 'equalizer=f=1700:w=1.3:g=1'],
};
const keys = 'greet join pat pat2 high tap tap2 ask a b ask2 a2 b2 start cheer'.split(' ');
const cues = 'jump bridge gate retry boss star ready hint'.split(' ');
const clips = [];
for (const [id, voice] of Object.entries(timbre)) {
  const role = lines[id];
  if (id !== 'common') {
    for (const pair of [role.choices, role.choices2]) {
      if (pair?.length !== 2 || pair.some(text => !text || text.length > 5))
        throw Error(id + ' 缺少合适的两个对话选项');
    }
  }
  for (const key of id === 'common' ? cues : keys) {
    if (!role[key]) throw Error(id + ' 缺失台词 ' + key);
    clips.push({ id: id + '.' + key, voice, key, text: role[key] });
  }
}

const dir = await mkdtemp(join(tmpdir(), 'sprout-pets-'));
async function synthesize(clip) {
  const { id, voice: [rate, pitch, eq], key, text } = clip;
  const wav = join(dir, id + '.wav');
  const raw = join(dir, id + '.pcm');
  const tempo = key === 'high' || key === 'cheer' ? 1.04 : key.startsWith('pat') ? .96 : 1;
  await exec('/usr/bin/say', ['-v', 'Tingting', '-r', String(Math.round(rate * tempo)),
    '--file-format=WAVE', '--data-format=LEI16@' + sampleRate, '-o', wav, text]);
  const filters = 'asetrate=' + Math.round(sampleRate * pitch) + ',aresample=' + sampleRate + ',highpass=f=85,' + eq;
  await ffmpeg('-i', wav, '-af', filters, ...pcmArgs, raw);
  const bytes = await readFile(raw);
  const samples = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
  const rms = Math.sqrt(samples.reduce((sum, s) => sum + s*s, 0) / samples.length);
  if (samples.length < sampleRate / 2 || samples.length > sampleRate * 5 || rms < 100)
    throw Error('合成异常，请检查本机婷婷语音包。' + id);

  // 用平滑的峰值限制和短淡入淡出，让各句响度接近，同时留出混音余量。
  const gain = Math.min(4800 / rms, 2.4);
  for (let i = 0; i < samples.length; i++) {
    const fade = Math.min(1, i / 72, (samples.length - 1 - i) / 140);
    samples[i] = Math.round(24400 * Math.tanh(gain * samples[i] / 24400) * fade);
  }
  clip.bytes = Buffer.concat([lead, bytes, tail]);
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
    while (next < clips.length) await synthesize(clips[next++]);
  });
  const failure = (await Promise.allSettled(workers)).find(r => r.status === 'rejected');
  if (failure) throw failure.reason;
  const pcm = join(dir, 'all.pcm'), mp3 = join(dir, 'all.mp3'), decoded = join(dir, 'check.pcm');
  const combined = Buffer.concat(clips.flatMap(clip => [clip.bytes, guard]));
  await writeFile(pcm, combined);
  await ffmpeg(...pcmArgs, '-i', pcm, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '48k', '-write_xing', '1', mp3);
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
    "window.SproutPetVoices = {\n  src: 'assets/petvoices.mp3',\n  clips: {\n" + index.join('\n') + '\n  },\n};\n';
  const audio = await readFile(mp3);
  await writeFile(target('assets/petvoices.mp3'), audio);
  await writeFile(target('petvoices.js'), source);
  console.log(clips.length, '段灵宠语音，', toSeconds(offset / 2), '秒，', audio.length, '字节，已逐段核对波形和口型。');
} finally {
  await rm(dir, { recursive: true, force: true });
}
