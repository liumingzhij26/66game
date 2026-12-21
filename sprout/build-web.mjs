// node sprout/build-web.mjs 生成同源网站。双击可玩的离线版仍用 build.mjs。
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { licenses } from './licenses.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const out = join(dir, '..', 'dist', 'web');
const read = name => readFileSync(join(dir, name), 'utf8');
const binary = name => readFileSync(join(dir, 'assets', name));
const files = new Map();
mkdirSync(join(out, 'game-assets'), {recursive:true});

// 文件名只随内容变化。先上传资源，再切换入口，旧页面仍能读取上一版资源。
function publish(name, content = binary(name)) {
  const ext = extname(name);
  const hash = createHash('sha256').update(content).digest('hex').slice(0,16);
  const url = 'game-assets/' + basename(name,ext) + '.' + hash + ext;
  writeFileSync(join(out,url), content);
  files.set(name,url);
  return url;
}

const art = {};
for (const name of readdirSync(join(dir,'assets')).sort()) {
  if (!name.endsWith('.webp') || name === 'isles.webp') continue;
  const key = basename(name,'.webp');
  // 家庭照片和立绘沿用原有内嵌方式，不生成可独立访问的照片对象。
  art[key] = key === 'photo' || key === 'liuliu'
    ? 'data:image/webp;base64,' + binary(name).toString('base64')
    : publish(name);
}

// 以游戏源码中的标签顺序为准。只合并文本，图片和语音的引用保留为相对地址。
const styles = [], scripts = [];
const font = publish('yuan.woff2');
const template = read('index.html')
  .replace('assets/star.webp',art.star)
  .replace(/assets\/(icon(?:192|512)\.png)/g, (_,name) => publish(name))
  .replace(/<link rel="stylesheet" href="([a-z0-9]+\.css)">/g, (_,name) => {
    styles.push(read(name).replace('assets/yuan.woff2',basename(font)));
    return '';
  })
  .replace(/<script src="([a-z0-9]+\.js)"><\/script>/g, (_,name) => {
    if (name === 'game.js') scripts.push('window.sproutArt=' + JSON.stringify(art));
    scripts.push(read(name).replace(/assets\/([a-z0-9]+\.mp3)/g, (_,mp3) => publish(mp3)));
    return '';
  })
  .replace(/\n(?:[ \t]*\r?\n)+/g,'\n');
if (!styles.length || !scripts.length || /<(?:script src=|link rel="stylesheet")/.test(template))
  throw Error('入口标签有变化，请核对网站打包规则');

// CSS 中的字体相对于样式表，JS 中的图片和声音相对于页面。
const css = publish('game.css', styles.join('\n') + '\n/*\n' + read('assets/FontLicense.txt') + '\n*/\n');
const js = publish('game.js', scripts.join('\n;\n') + '\n');
// 游戏第一次绘制首页时会替换 #view。脚本下载失败时保留可点击的重试入口。
const loading = `<div id="view">
  <div id="loading" role="status" style="height:100%;display:grid;place-content:center;text-align:center;color:#144769;background:#a9edff">
    <img alt="星芽奇旅" src="${art.logo}" style="width:min(64vw,55vh,380px);margin:auto">
    <p>正在加载游戏…</p>
  </div>
</div>
<script>
  document.addEventListener('DOMContentLoaded', () => {
    const tip = document.querySelector('#loading p');
    if (tip) tip.innerHTML = location.protocol === 'file:'
      ? '这是网站入口，请<a href="https://66.biyeyuan.com/">在线打开</a>。'
      : '游戏加载失败，<a href="">点这里重试</a>。';
  });
</script>`;
const html = template.replace('<div id="view"></div>', () => loading).replace('</head>', () => [
  '<link rel="license" type="text/plain" href="' + publish('licenses.txt', licenses) + '">',
  '<link rel="stylesheet" href="' + css + '">',
  '<script defer src="' + js + '"></script>',
  '<link rel="preload" href="' + font + '" as="font" type="font/woff2" crossorigin>',
  '<link rel="preload" href="' + art.logo + '" as="image">',
  '</head>',
].join('\n'));
writeFileSync(join(out,'index.html'), html);
console.log('dist/web/index.html', Buffer.byteLength(html), '字节，独立资源', files.size, '个');
