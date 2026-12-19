// node sprout/make-jrvoices.mjs "$BASE" (--reading | --answers)
// 使用本机 mlx-community/Qwen3-TTS-12Hz-0.6B-Base-4bit、Python 环境见 README 的配音章节。
// 取游戏内原创合成声作临时样声。新台词全部在本机合成，最终包与首领、其他灵宠独立。
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const base = process.argv[2] || process.env.BASE;
const narration = process.argv.filter(arg => arg === '--reading' || arg === '--answers');
if (!narration.length) throw Error('请选择 --reading 或 --answers');
if (!base) throw Error('请指定本机 Qwen3-TTS Base 模型目录');
const target = path => fileURLToPath(new URL(path, import.meta.url));
const host = { window: {} };
for (const path of ['chiefvoices.js', 'chieflines.js']) {
  runInNewContext(await readFile(target(path), 'utf8'), host);
}

const { clips, src } = host.window.SproutChiefVoices;
const lines = host.window.SproutChiefLines.shell;
const keys = Object.keys(lines);
const [start] = clips['shell.' + keys[0]];
const [last, duration] = clips['shell.' + keys.at(-1)];
const dir = await mkdtemp(join(tmpdir(), 'sprout-jr-'));
try {
  const ref = join(dir, 'ref');
  await mkdir(ref);
  // 降低样声音高，保留小犰狳说话时的弹性和轻快重音。
  execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-ss', String(start), '-t', (last + duration - start).toFixed(3),
    '-i', target(src), '-af', 'asetrate=20507,aresample=24000', join(ref, 'jr.wav'),
  ]);
  execFileSync('python3', [
    target('render-petvoices.py'), '--base', base, '--out', dir, '--jr', Object.values(lines).join(''),
    ...narration,
  ], { stdio: 'inherit' });
  execFileSync(process.execPath, [
    target('make-mandarin.mjs'), join(dir, 'raw'), '--jr', ...narration,
  ], { stdio: 'inherit' });
} finally {
  await rm(dir, { recursive: true, force: true });
}
