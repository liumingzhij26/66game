// Both the game and the three-bridge sample run offline without a server.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { licenses } from './licenses.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const read = (name) => fs.readFileSync(path.join(dir, name), 'utf8');
const data = (name) =>
  'data:' +
  ({ '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg' }[path.extname(name)] || 'image/webp') +
  ';base64,' +
  fs.readFileSync(path.join(dir, 'assets', name)).toString('base64');
const assets = Object.fromEntries(
  fs
    .readdirSync(path.join(dir, 'assets'))
    .filter((n) => n.endsWith('.webp') && n !== 'isles.webp')
    .map((n) => [n.split('.')[0], data(n)]),
);
const styles = read('style.css').replace('assets/yuan.woff2', data('yuan.woff2'));
// 纯文本数据块可以原样保留协议中的双连字符及网址。
const notices = licenses + '\n【sprout/assets/FontLicense.txt】\n' + read('assets/FontLicense.txt');
if (/<\/script/i.test(notices)) throw Error('许可文本包含脚本结束标签，无法安全内嵌');
function script(file, source) {
  const js = read(file);
  if (file === 'petvoices.js') return js.replace('assets/petvoices.mp3', () => data('petvoices.mp3'));
  if (file === 'jrvoices.js') return js.replace('assets/jrvoices.mp3', () => data('jrvoices.mp3'));
  if (file === 'chiefvoices.js') return js.replace('assets/chiefvoices.mp3', () => data('chiefvoices.mp3'));
  if (file === 'mandarin.js') return js.replace('assets/mandarin.mp3', () => data('mandarin.mp3'));
  if (file === 'jrreading.js' || file === 'jranswers.js')
    return js.replace(/assets\/(jr(?:reading|answers)\d+\.mp3)/g, (_,file) => data(file));
  if (file === 'audio.js' && source === 'index.html')
    return js.replace('assets/sunrun.mp3', () => data('sunrun.mp3'));
  return js;
}
function build(source, output, art, entry) {
  const html = read(source)
    .replace('assets/star.webp', assets.star)
    .replace(/assets\/(icon(?:192|512)\.png)/g, (_, file) => data(file))
    .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + styles + '</style>')
    .replace(/<link rel="stylesheet" href="([a-z0-9]+\.css)">/g, (_, file) => '<style>' + read(file) + '</style>')
    .replace('</head>', () => '<script id="licenses" type="text/plain">\n' + notices + '</script>\n</head>')
    .replace(/<script src="([a-z0-9]+\.js)"><\/script>/g, (_, file) =>
      '<script>\n' +
      (file === entry ? 'window.sproutArt=' + JSON.stringify(art) + ';\n' : '') +
      script(file, source) +
      '\n</script>',
    );
  fs.writeFileSync(path.join(dir, '..', output), html);
  console.log(output, Buffer.byteLength(html), 'bytes');
}
build('index.html', 'index.html', assets, 'game.js');
// Keep the standalone sample free of family photographs, save data and the game loader.
const sample = ['star', 'field', 'dusk', 'night', 'kididle', 'kidjump', 'idle', 'jump', 'bulb', 'meadow', 'chest', 'cloud'];
build('bridge.html', '星桥救援试玩.html', Object.fromEntries(sample.map(k => [k, assets[k]])), 'bridge.js');
