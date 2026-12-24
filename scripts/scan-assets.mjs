// Ищет видео и дополнительные вырезки и записывает манифест. Запускается перед dev и build.
import { readdirSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'public', 'assets');
const list = (dir) => (existsSync(join(assets, dir)) ? readdirSync(join(assets, dir)) : []);

const videos = list('videos').filter((f) => /\.(mp4|webm)$/i.test(f)).sort();
const expectedVideos = ['hero-01-mafia-noir.mp4', 'hero-02-royal-baroque.mp4', 'hero-03-midnight-glacier.mp4'];
const expectedExtra = {
  'mafia-ruby-black-diamond-earrings.png': 'mafia-noir',
  'mafia-panther-brooch.png': 'mafia-noir',
  'mafia-halo-solitaire-ring.png': 'mafia-noir',
  'botanical-floral-pendant-hd.png': 'botanical',
};

const extra = {};
for (const [name, col] of Object.entries(expectedExtra)) {
  const dir = ['collections/extra', `collections/${col}`].find((d) => list(d).includes(name));
  if (dir) extra[name] = `/assets/${dir}/${name}`;
}

writeFileSync(
  join(root, 'src', 'data', 'assetManifest.json'),
  JSON.stringify({ videos: videos.map((f) => `/assets/videos/${f}`), extra }, null, 2) + '\n'
);

for (const f of expectedVideos) console.log(`${videos.includes(f) ? 'OK ' : 'нет'}  видео   ${f}`);
for (const f of Object.keys(expectedExtra)) console.log(`${extra[f] ? 'OK ' : 'нет'}  вырезка ${f}`);
const unknown = [...videos.filter((f) => !expectedVideos.includes(f)), ...list('collections/extra').filter((f) => f.endsWith('.png') && !expectedExtra[f])];
if (unknown.length) console.log('Файлы с другими именами (проверьте):', unknown.join(', '));
