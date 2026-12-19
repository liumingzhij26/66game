// node sprout/make-mandarin.mjs 生成婷婷普通话。酷霸之子读题和讲解由 make-jrvoices.mjs 调用。
// 所有文字和音频均在本机生成。索引使用解码后的 PCM 时间，最后只编码一次，避免逐句编码的延迟累积。
import { execFile } from 'node:child_process';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import './lessons.js';
import { readingLines, answerLines } from './reading-lines.mjs';
import { jrFilters } from './jr-filter.mjs';

const exec = promisify(execFile);
const rate = 22050;
const sampleSize = 2;
const pad = ms => Buffer.alloc(Math.round(ms * rate / 1000) * sampleSize);
const seconds = bytes => Number((bytes / sampleSize / rate).toFixed(6));
const voice = 'Tingting';
const standard = [];
const say = (key, words = key) => standard.push({key, words});
for (const text of [
  '六六你好，跟小芽一起读，三四十二！',
  '你好，一起来冒险吧。',
  '六六，带小芽去开宝箱吧！',
  '六六，答对啦！',
  '欢迎你，六六！',
  '六六，闯关成功！',
  '再想一想。',
  '记住三张牌上的数字，准备好就翻面。',
]) say(text);

const digits = '零一二三四五六七八九';
for (let b = 1; b <= 9; b++) {
  for (let a = 1; a <= b; a++) {
    const line = Lessons.rhyme(a, b);
    say(line, line + '。');
  }
}
for (let a = 1; a <= 9; a++) {
  for (let b = 1; b <= 9; b++) {
    say(Lessons.make(a,b).equation, digits[a] + '乘以' + digits[b] + '等于几？');
  }
}
const napLine = '六六今天超棒！小芽要眯一会儿保护眼睛啦，我们明天再来冒险好不好？';
say(napLine);
for (let a = 1; a <= 9; a++) say(`凑十最省力！${a} 个十是 ${a * 10}！`);
// 晚安对白由灵宠开关控制，沿用原先的轻柔童声。
const jr = process.argv.includes('--jr');
const answers = jr && process.argv.includes('--answers');
const rows = answers ? answerLines() : jr ? readingLines(standard.filter(row => row.key !== napLine)) : standard;
if (new Set(rows.map(r => r.key)).size !== rows.length) throw Error('存在重复的索引键');
const script = Object.fromEntries(rows.map(({words},i) => ['jr.' + i, words]));
if (process.argv.includes('--script')) {
  console.log(JSON.stringify(script, null, 2));
  process.exit(0);
}
if (jr) {
  const recorded = JSON.parse(await readFile(join(process.argv[2], 'script.json'), 'utf8'));
  for (const key of Object.keys(script)) {
    if (recorded[key] !== script[key]) throw Error('录音台词过期或缺失 ' + key);
  }
}

const folder = await mkdtemp(join(tmpdir(), 'liuliu-voice-'));
const raw = join(folder, 'all.pcm');
const mp3 = join(folder, 'mandarin.mp3');
const decoded = join(folder, 'check.pcm');
const args = ['-f','s16le','-ar',String(rate),'-ac','1'];
const ffmpeg = (...params) => exec('ffmpeg', ['-nostdin', '-v', 'error', ...params]);
const lead = pad(90), tail = pad(130), guard = pad(45);

async function synthesize(n) {
  const line = rows[n], wav = join(folder,n+'.wav'), pcm = join(folder,n+'.pcm');
  if (jr) {
    const filter = ['highpass=f=65', ...jrFilters()].join(',');
    await ffmpeg('-i',join(process.argv[2], 'jr.'+n+'.wav'),'-af',filter,...args,pcm);
  } else {
    await exec('/usr/bin/say', ['-v',voice,'-r','150','--file-format=WAVE','--data-format=LEI16@'+rate,'-o',wav,line.words]);
    await ffmpeg('-i',wav,...args,pcm);
  }
  let bytes = await readFile(pcm);
  if (jr) {
    const samples = new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2);
    const active = x => Math.abs(x) > 125;
    const start = Math.max(0,samples.findIndex(active)-Math.round(.04*rate));
    const end = samples.findLastIndex(active)+Math.round(.06*rate);
    bytes = bytes.subarray(start*2,end*2);
  }
  if (bytes.length % sampleSize || seconds(bytes.length)<(jr ? .16 : .55) || seconds(bytes.length)>(line.key === napLine ? 14 : 8))
    throw Error('语音时长异常，检查录音。' + line.key);
  // 按各句响度微调，给 MP3 的重建峰值留出余量。开头和结尾少量渐变避免爆音。
  const speech = new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2);
  let peak = 0, energy = 0;
  for (const s of speech) {
    peak = Math.max(peak, Math.abs(s));
    energy += s*s;
  }
  const rms = Math.sqrt(energy / speech.length);
  if (rms < 100) throw Error('未合成有效语音。' + line.key);
  const gain = Math.min(23300/peak,4125/rms,jr ? 6 : 1.5);
  for (let i=0;i<speech.length;i++) {
    speech[i] = Math.round(speech[i]*gain*Math.min(1,i/88,(speech.length-1-i)/176));
  }
  line.samples = Buffer.concat([lead,bytes,tail]);
}

async function pack(group, name) {
  const chunks = [], clips = {};
  let bytes = 0;
  for (const {key,samples} of group) {
    clips[key] = [seconds(bytes),seconds(samples.length)];
    chunks.push(samples,guard);
    bytes += samples.length+guard.length;
  }
  // 22.05 kHz 的 MP3 每帧 576 个采样。补齐末帧，避免解码器在短尾帧多留几个采样。
  if (jr) {
    const padding = (576 - bytes / sampleSize % 576) % 576;
    chunks.push(Buffer.alloc(padding * sampleSize));
    bytes += padding * sampleSize;
  }
  await writeFile(raw,Buffer.concat(chunks));
  await ffmpeg('-y',...args,'-i',raw,'-map_metadata','-1','-c:a','libmp3lame','-b:a',jr ? '40k' : '32k','-write_xing','1',mp3);
  await ffmpeg('-y','-i',mp3,...args,decoded);
  const check = await readFile(decoded);
  if (check.length !== bytes) throw Error('解码前后时长不一致，不能保证跳转位置');
  for (const [key,[start,duration]] of Object.entries(clips)) {
    const lo = Math.round(start*rate), hi = lo + Math.round(duration*rate);
    let signal = 0, leakage = 0;
    for (let i=lo;i<hi;i++) {
      const sample = Math.abs(check.readInt16LE(2*i));
      if (i-lo<rate*0.05 || hi-i<rate*0.07) leakage = Math.max(sample,leakage);
      signal = Math.max(signal,sample);
    }
    if (signal<1500 || leakage>50) throw Error('语音或停顿检查失败。'+key);
  }
  const audio = await readFile(mp3);
  const indices = Object.entries(clips).map(([key,span])=>'    '+JSON.stringify(key)+': '+JSON.stringify(span)+',').join('\n');
  await writeFile(new URL('./assets/'+name+'.mp3',import.meta.url),audio);
  console.log(name, group.length, '段，', seconds(bytes), '秒，', audio.length, '字节。各段均有语音、首尾静音，解码总时长已核对。');
  return "{\n  src: 'assets/"+name+".mp3',\n  clips: {\n"+indices+'\n  },\n}';
}

try {
  // 读题分包，手机按需解码。每包只合成一次，片段定位基于实际采样数。
  const name = answers ? 'jranswers' : jr ? 'jrreading' : 'mandarin';
  const size = answers ? 160 : jr ? 150 : rows.length, banks = [];
  for (let begin = 0; begin < rows.length; begin += size) {
    const group = rows.slice(begin,begin+size);
    let cursor = begin;
    const workers = Array.from({length:3},async()=>{
      while (cursor < begin+group.length) await synthesize(cursor++);
    });
    const error = (await Promise.allSettled(workers)).find(r=>r.status==='rejected');
    if (error) throw error.reason;
    banks.push(await pack(group, jr ? name+banks.length : name));
    for (const row of group) delete row.samples;
  }
  const js = '// 由 make-mandarin.mjs 生成。每项是起点和时长，单位为秒。\n' +
    (answers ? 'window.SproutJrReading.push('+banks.join(', ')+');\n' :
      jr ? 'window.SproutJrReading = ['+banks.join(', ')+'];\n' : 'window.SproutMandarin = '+banks[0]+';\n');
  await writeFile(new URL('./'+name+'.js',import.meta.url),js);
} finally {
  await rm(folder,{recursive:true,force:true});
}
