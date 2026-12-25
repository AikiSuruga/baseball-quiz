/* わくわくゲームひろば：オフラインでも ひらけるようにする しくみ（サービスワーカー）
   ・このサイトの ファイルは「さいしんを とりにいく → つながらないときは 保存しておいたもの」
     → GitHubで ファイルを 更新したら、つぎに ひらいたときに すぐ さいしんになります
   ・Tailwind・フォント・PeerJS などの 外部ファイルは「保存しておいたものを すぐ使い、うらで 更新」 */
const VERSION = 'hiroba-v9';
const CORE = [
  './', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './favicon-32.png',
  './defense.html', './pro.html', './party.html', './baseball.html', './airhockey.html', './marathon.html', './tango_ekiden.html',
  './kart.html', './afterschool_dash.html', './sled.html', './tank.html', './beat.html', './dokan.html', './hanauta.html', './puni_block.html', './tomochan.html', './crystal_duel.html', './kisekae.html',
  './deadline/', './deadline/index.html', './deadline/data.js', './deadline/audio.js', './deadline/game.js', './deadline/assets/manifest.json',
  './deadline/assets/player_back.png', './deadline/assets/zombie_normal.png', './deadline/assets/zombie_fast.png', './deadline/assets/zombie_ranged.png', './deadline/assets/zombie_boss.png'
];
// 3Dゲームで つかう 部品（three.js）と デザインの 部品（Tailwind）は、アプリを 入れたときに 先に 保存しておく
// → いちども ひらいていない 3Dゲームも オフラインで あそべる
const PRELOAD = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'https://cdn.tailwindcss.com'];
const CDN = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'unpkg.com', 'cdnjs.cloudflare.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})).concat(PRELOAD.map((u) => c.add(new Request(u, { mode: 'cors' })).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // さいしんを 優先（つながらないときだけ 保存したものを つかう）
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
    );
  } else if (CDN.includes(url.hostname)) {
    // 外部ファイル：保存したものを すぐ使い、うらで 更新
    e.respondWith(
      caches.open(VERSION).then((c) => c.match(req).then((hit) => {
        const net = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
        return hit || net;
      }))
    );
  }
});
