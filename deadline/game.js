// ==========================================
// DEADLINE: 000 - Revised Build (Claude Review Applied)
// ==========================================

const container = document.getElementById('game-container');
const stageBadgeEl = document.getElementById('stage-badge');
const hpBarEl = document.getElementById('hp-bar');
const distanceVal = document.getElementById('distance-val');
const scoreVal = document.getElementById('score-val');
const comboVal = document.getElementById('combo-val');
const reticleEl = document.getElementById('reticle');
const ammoValEl = document.getElementById('ammo-val');
const ammoMaxEl = document.getElementById('ammo-max');
const reloadMsgEl = document.getElementById('reload-msg');
const aimPad = document.getElementById('aim-pad');
const aimKnob = document.getElementById('aim-knob');
const btnFire = document.getElementById('btn-fire');
const btnReload = document.getElementById('btn-reload');
const btnMute = document.getElementById('btn-mute');
const damageFlashEl = document.getElementById('damage-flash');
const blastFlashEl = document.getElementById('blast-flash');
const healFlashEl = document.getElementById('heal-flash');
const lowHpVignette = document.getElementById('low-hp-vignette');
const stageBannerEl = document.getElementById('stage-banner');
const bossHudEl = document.getElementById('boss-hud');
const bossHpBarEl = document.getElementById('boss-hp-bar');
const overlayEl = document.getElementById('overlay');
const overlayTitleEl = document.getElementById('overlay-title');
const overlaySubEl = document.getElementById('overlay-sub');
const btnStart = document.getElementById('btn-start');

// --- シーン・カメラ・レンダラー ---
const scene = new THREE.Scene();
const initialSky = GAME_DATA.stages[0].skyColor;
scene.background = new THREE.Color(initialSky);
scene.fog = new THREE.FogExp2(initialSky, GAME_DATA.stages[0].fogDensity);

const camera = new THREE.PerspectiveCamera(
  60,
  container.clientWidth / container.clientHeight,
  0.1,
  150
);
// 改善1: 少し高くして中央下を見やすく
camera.position.set(0, 3.05, 5.6);
camera.lookAt(0, 1.4, -18);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
// 改善4: pixelRatio上限を 2 -> 1.5 に
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
// W8: sRGBEncoding 出力で差し替え画像の暗さを解消
renderer.outputEncoding = THREE.sRGBEncoding;
container.insertBefore(renderer.domElement, container.firstChild);

const hemiLight = new THREE.HemisphereLight(0xffa47a, 0x2a1a2e, 1.15);
scene.add(hemiLight);
const dirLight = new THREE.DirectionalLight(0xffb370, 1.05);
dirLight.position.set(-10, 20, -20);
scene.add(dirLight);
const backLight = new THREE.PointLight(0xffffff, 0.7, 15);
backLight.position.set(0, 4, 6);
scene.add(backLight);
const beaconLight = new THREE.PointLight(0xff1e42, 0, 48);
beaconLight.position.set(0, 9, -22);
scene.add(beaconLight);

// --- ジオメトリ・マテリアルの共有キャッシュ（C4: メモリリーク防止） ---
const CACHE = {
  box1: new THREE.BoxGeometry(1, 1, 1),
  barrelCyl: new THREE.CylinderGeometry(0.45, 0.45, 1.2, 10),
  barrelBand: new THREE.CylinderGeometry(0.47, 0.47, 0.16, 10),
  barrelBandMat: new THREE.MeshBasicMaterial({ color: 0xffd166 }),
  medkitBox: new THREE.BoxGeometry(0.95, 0.7, 0.4),
  medkitCrossH: new THREE.BoxGeometry(0.55, 0.16, 0.44),
  medkitCrossV: new THREE.BoxGeometry(0.16, 0.55, 0.44),
  medkitCrossMat: new THREE.MeshBasicMaterial({ color: 0xff2a6d }),
  enemyBody: new THREE.BoxGeometry(0.75, 1.25, 0.45),
  enemyHead: new THREE.BoxGeometry(0.45, 0.45, 0.45),
  bossCoreGeo: new THREE.SphereGeometry(0.35, 10, 10),
  projectileGeo: new THREE.SphereGeometry(0.28, 8, 8),
  projectileMat: new THREE.MeshBasicMaterial({ color: 0xc77dff }),
  hitBoxMat: new THREE.MeshBasicMaterial({ visible: false }),
  shockwaveGeo: new THREE.RingGeometry(0.4, 0.75, 24),
  particleGeo: new THREE.BoxGeometry(1, 1, 1),
  particleMats: {}
};

function getParticleMat(colorHex) {
  if (!CACHE.particleMats[colorHex]) {
    CACHE.particleMats[colorHex] = new THREE.MeshBasicMaterial({ color: colorHex });
  }
  return CACHE.particleMats[colorHex];
}

// --- Canvasプロシージャル高精細テクスチャ ---
function createRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f2026';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const v = 26 + Math.random() * 24;
    ctx.fillStyle = `rgb(${v},${v},${v + 4})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  for (let i = 0; i < 10; i++) {
    const g = ctx.createRadialGradient(
      Math.random() * 512, Math.random() * 512, 10,
      Math.random() * 512, Math.random() * 512, 90
    );
    g.addColorStop(0, 'rgba(10,12,20,0.45)');
    g.addColorStop(1, 'rgba(10,12,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }
  ctx.fillStyle = 'rgba(220,220,220,0.85)';
  ctx.fillRect(18, 0, 10, 512);
  ctx.fillRect(484, 0, 10, 512);
  ctx.fillStyle = 'rgba(245,205,70,0.9)';
  ctx.fillRect(250, 40, 12, 170);
  ctx.fillRect(250, 300, 12, 170);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createBuildingTexture(baseColor) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);
  for (let y = 16; y < 480; y += 34) {
    for (let x = 14; x < 240; x += 32) {
      const lit = Math.random();
      ctx.fillStyle = lit > 0.72 ? (lit > 0.9 ? '#ffe8a3' : '#a8d8ff') : '#12151f';
      ctx.fillRect(x, y, 20, 22);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.strokeRect(x, y, 20, 22);
    }
  }
  ctx.fillStyle = 'rgba(255, 220, 160, 0.25)';
  ctx.fillRect(0, 470, 256, 42);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createNeonTexture(text, bgColor, textColor) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 128, 384);
  ctx.strokeStyle = textColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 120, 376);
  ctx.fillStyle = textColor;
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [...text].forEach((ch, idx) => ctx.fillText(ch, 64, 65 + idx * 72));
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const roadTex = createRoadTexture();
const buildingTextures = [
  createBuildingTexture('#262333'),
  createBuildingTexture('#1f2433'),
  createBuildingTexture('#2f2730'),
  createBuildingTexture('#232c33')
];
// 改善8: 「ホテル街」->「ゲーセン」
const neonData = [
  createNeonTexture('ラーメン', '#240b18', '#ff2a6d'),
  createNeonTexture('薬局24', '#08262e', '#05d9e8'),
  createNeonTexture('カラオケ', '#2b1e08', '#ffd166'),
  createNeonTexture('ゲーセン', '#1c0f2e', '#c77dff')
];

// --- W7: manifest.json を使ったエラーの出ない画像読み込み ---
const texLoader = new THREE.TextureLoader();
const SPRITE_TEXTURES = {
  player: null, normal: null, fast: null, ranged: null, boss: null,
  elder: null, woman: null,
  stage2_normal: null, stage2_ranged: null,
  stage3_normal: null, stage3_boss: null
};
const PHOTO_TEXTURES = {
  building_facade_1: null,
  building_facade_2: null,
  car_set_1: null,
  car_set_2: null,
  stage2_bg: [],
  stage3_bg: []
};
const ASSET_PATHS = {
  player: 'assets/player_back.png',
  normal: 'assets/zombie_normal.png',
  fast: 'assets/zombie_fast.png',
  ranged: 'assets/zombie_ranged.png',
  boss: 'assets/zombie_boss.png',
  elder: 'assets/zombie_elder.png',
  woman: 'assets/zombie_woman.png',
  stage2_normal: 'assets/stage2_normal.png',
  stage2_ranged: 'assets/stage2_ranged.png',
  stage3_normal: 'assets/stage3_normal.png',
  stage3_boss: 'assets/stage3_boss.png'
};
const PHOTO_PATHS = {
  // ステージ1の 手前の ビル（写真の 空と 道路を けずった もの）
  building_facade_1: 'assets/building_front_1.jpg',
  building_facade_2: 'assets/building_front_2.jpg',
  car_set_1: 'assets/car_set_1.jpg',
  car_set_2: 'assets/car_set_2.jpg'
};

function preloadAssets() {
  return new Promise((resolve) => {
    if (location.protocol === 'file:') {
      resolve();
      return;
    }
    fetch('assets/manifest.json')
      .then((res) => (res.ok ? res.json() : {}))
      .then((manifest) => {
        const jobs = [];
        Object.keys(ASSET_PATHS).forEach((key) => {
          if (manifest && manifest[key] === true) {
            jobs.push(new Promise((res) => {
              texLoader.load(ASSET_PATHS[key], (tex) => {
                tex.encoding = THREE.sRGBEncoding;
                SPRITE_TEXTURES[key] = tex;
                res();
              }, undefined, () => res());
            }));
          }
        });
        Object.keys(PHOTO_PATHS).forEach((key) => {
          if (manifest && manifest[key] === true) {
            jobs.push(new Promise((res) => {
              texLoader.load(PHOTO_PATHS[key], (tex) => {
                tex.encoding = THREE.sRGBEncoding;
                PHOTO_TEXTURES[key] = tex;
                res();
              }, undefined, () => res());
            }));
          }
        });
        const n2 = (manifest && manifest.stage2_bg_count) || 0;
        for (let i = 1; i <= n2; i++) {
          jobs.push(new Promise((res) => {
            texLoader.load(`assets/stage2_bg_${i}.jpg`, (tex) => {
              tex.encoding = THREE.sRGBEncoding;
              PHOTO_TEXTURES.stage2_bg.push(tex);
              res();
            }, undefined, () => res());
          }));
        }
        const n3 = (manifest && manifest.stage3_bg_count) || 0;
        for (let i = 1; i <= n3; i++) {
          jobs.push(new Promise((res) => {
            texLoader.load(`assets/stage3_bg_${i}.jpg`, (tex) => {
              tex.encoding = THREE.sRGBEncoding;
              PHOTO_TEXTURES.stage3_bg.push(tex);
              res();
            }, undefined, () => res());
          }));
        }
        if (jobs.length === 0) resolve();
        else Promise.all(jobs).then(() => resolve());
      })
      .catch(() => resolve());
  });
}

// --- 主人公（改善1: 左下オフセット / 改善6: 腕付き） ---
const playerGroup = new THREE.Group();
const torsoGroup = new THREE.Group();
torsoGroup.position.set(0, 1.05, 0);
playerGroup.add(torsoGroup);

const torsoMat = new THREE.MeshStandardMaterial({ color: 0x2b303a, roughness: 0.7 });
const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.85, 0.36), torsoMat);
torsoMesh.position.y = 0.42;
torsoGroup.add(torsoMesh);

const pack = new THREE.Mesh(
  new THREE.BoxGeometry(0.46, 0.56, 0.22),
  new THREE.MeshStandardMaterial({ color: 0x454947, roughness: 0.8 })
);
pack.position.set(0, 0.44, 0.26);
torsoGroup.add(pack);

const head = new THREE.Mesh(
  new THREE.BoxGeometry(0.36, 0.38, 0.36),
  new THREE.MeshStandardMaterial({ color: 0xd9a077, roughness: 0.6 })
);
head.position.y = 1.05;
torsoGroup.add(head);

const hair = new THREE.Mesh(
  new THREE.BoxGeometry(0.4, 0.22, 0.4),
  new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.5 })
);
hair.position.y = 1.18;
torsoGroup.add(hair);

// 改善6: 左腕（ランニングで振る）
const leftArmGroup = new THREE.Group();
leftArmGroup.position.set(-0.44, 0.72, 0);
const leftArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), torsoMat);
leftArmMesh.position.y = -0.26;
leftArmGroup.add(leftArmMesh);
torsoGroup.add(leftArmGroup);

function createLeg(xOffset) {
  const hip = new THREE.Group();
  hip.position.set(xOffset, 1.02, 0);
  const thigh = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.5, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.8 })
  );
  thigh.position.y = -0.25;
  hip.add(thigh);
  const knee = new THREE.Group();
  knee.position.set(0, -0.5, 0);
  hip.add(knee);
  const calf = new THREE.Mesh(
    new THREE.BoxGeometry(0.21, 0.5, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.8 })
  );
  calf.position.y = -0.25;
  knee.add(calf);
  const boot = new THREE.Mesh(
    new THREE.BoxGeometry(0.23, 0.16, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 })
  );
  boot.position.set(0, -0.5, -0.05);
  knee.add(boot);
  playerGroup.add(hip);
  return { hip, knee };
}
const leftLeg = createLeg(-0.18);
const rightLeg = createLeg(0.18);

// 右腕 + 銃（銃が浮かないよう接続）
const gunGroup = new THREE.Group();
gunGroup.position.set(0.42, 0.62, -0.08);
torsoGroup.add(gunGroup);

const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.52), torsoMat);
rightArmMesh.position.set(0, -0.02, -0.22);
gunGroup.add(rightArmMesh);

const handMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.15, 0.15, 0.16),
  new THREE.MeshStandardMaterial({ color: 0xd9a077, roughness: 0.6 })
);
handMesh.position.set(0, -0.04, -0.45);
gunGroup.add(handMesh);

const gunBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.11, 0.15, 0.9),
  new THREE.MeshStandardMaterial({ color: 0x141418, metalness: 0.8, roughness: 0.3 })
);
gunBody.position.set(0, 0.0, -0.55);
gunGroup.add(gunBody);

const muzzleFlash = new THREE.Mesh(
  new THREE.SphereGeometry(0.18, 6, 6),
  new THREE.MeshBasicMaterial({ color: 0xffd166 })
);
muzzleFlash.position.set(0, 0.02, -1.08);
muzzleFlash.visible = false;
gunGroup.add(muzzleFlash);

const muzzleLight = new THREE.PointLight(0xffb703, 0, 8);
muzzleLight.position.set(0, 0.05, -1.15);
gunGroup.add(muzzleLight);

// 改善1: 主人公を左下に寄せて中央下を見やすく
playerGroup.position.set(-0.6, 0, 1.9);
scene.add(playerGroup);

let playerSpriteRef = null;
let playerSpriteBaseW = 1.6;
let playerSpriteBaseH = 2.3;

function applyPlayerSpriteIfLoaded() {
  const tex = SPRITE_TEXTURES.player;
  if (!tex) return;
  const img = tex.image;
  const aspect = img && img.height > 0 ? img.width / img.height : 0.7;
  const h = 2.35;
  const w = h * aspect;
  playerSpriteBaseW = w;
  playerSpriteBaseH = h;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.45
  }));
  sprite.scale.set(w, h, 1);
  sprite.position.set(0, h / 2, 0);
  torsoGroup.visible = false;
  leftLeg.hip.visible = false;
  rightLeg.hip.visible = false;
  playerGroup.add(sprite);
  playerSpriteRef = sprite;
}

// --- 市街地ブロック ---
const CHUNK_LENGTH = 20;
const CHUNK_COUNT = 6;
const chunks = [];
const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.55, metalness: 0.15 });
const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x3b3d46, roughness: 0.8 });

const hazardLights = [];
const wireMat = new THREE.LineBasicMaterial({ color: 0x0c0e14, transparent: true, opacity: 0.75 });
const metalMat = new THREE.MeshStandardMaterial({ color: 0x5c6470, metalness: 0.65, roughness: 0.35 });
const darkPoleMat = new THREE.MeshStandardMaterial({ color: 0x1c1e24, metalness: 0.6, roughness: 0.5 });
const tireMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.9 });
const windowMat = new THREE.MeshStandardMaterial({ color: 0x1a2634, metalness: 0.85, roughness: 0.2 });

function createAbandonedCar(x, z, rotY) {
  const spec = GAME_DATA.vehicles[Math.floor(Math.random() * GAME_DATA.vehicles.length)];
  const car = new THREE.Group();
  car.position.set(x, 0, z);
  car.rotation.y = rotY;
  const photoTex = (spec.id === 'nv200' || spec.id === 'keitruck') ? PHOTO_TEXTURES.car_set_2 : PHOTO_TEXTURES.car_set_1;
  const bMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    map: photoTex || null,
    metalness: 0.6,
    roughness: 0.38
  });
  const lower = new THREE.Mesh(new THREE.BoxGeometry(spec.width, 0.56, spec.length), bMat);
  lower.position.y = 0.52;
  car.add(lower);

  const cabinLen = spec.id === 'keitruck' ? spec.length * 0.42 : spec.length * 0.52;
  const cabinZ = spec.id === 'keitruck' ? -spec.length * 0.22 : -0.12;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.88, spec.cabinH, cabinLen), bMat);
  cabin.position.set(0, 0.78 + spec.cabinH * 0.5, cabinZ);
  car.add(cabin);

  const wind = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.84, spec.cabinH * 0.78, cabinLen + 0.05), windowMat);
  wind.position.set(0, 0.78 + spec.cabinH * 0.5, cabinZ);
  car.add(wind);

  if (spec.hasRack) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.76, 0.14, spec.length * 0.45), metalMat);
    rack.position.set(0, 0.84 + spec.cabinH, 0.15);
    car.add(rack);
  }

  const wxOff = spec.width * 0.46;
  const wzOff = spec.length * 0.31;
  [[-wxOff, wzOff], [wxOff, wzOff], [-wxOff, -wzOff], [wxOff, -wzOff]].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.32, wz);
    car.add(tire);
  });

  const headMat = new THREE.MeshBasicMaterial({ color: 0xffeed0 });
  const tailMat = new THREE.MeshBasicMaterial({ color: spec.hazard });
  [-spec.width * 0.33, spec.width * 0.33].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.06), headMat);
    hl.position.set(lx, 0.56, -spec.length * 0.5 - 0.02);
    car.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.06), tailMat);
    tl.position.set(lx, 0.56, spec.length * 0.5 + 0.02);
    car.add(tl);
    hazardLights.push(tl);
  });
  return car;
}

function createVendingMachine(x, z, rotY) {
  const vm = new THREE.Group();
  vm.position.set(x, 0.2, z);
  vm.rotation.y = rotY;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 1.85, 0.68),
    new THREE.MeshStandardMaterial({ color: Math.random() > 0.5 ? 0xb52b27 : 0x20608a, roughness: 0.45 })
  );
  body.position.y = 0.92;
  vm.add(body);
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.9, 0.05),
    new THREE.MeshBasicMaterial({ color: 0xe8f7ff })
  );
  screen.position.set(0, 1.25, 0.34);
  vm.add(screen);
  return vm;
}

function createStreetChunk(zPos) {
  const chunk = new THREE.Group();
  chunk.position.z = zPos;

  const road = new THREE.Mesh(new THREE.PlaneGeometry(10, CHUNK_LENGTH), roadMat);
  road.rotation.x = -Math.PI / 2;
  chunk.add(road);

  [-7, 7].forEach((x) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, CHUNK_LENGTH), sidewalkMat);
    sw.position.set(x, 0.1, 0);
    chunk.add(sw);
  });

  [-1, 1].forEach((side) => {
    // ビル群とネオン看板
    for (let i = 0; i < 2; i++) {
      const bW = 5 + Math.random() * 2;
      const bH = 12 + Math.random() * 18;
      const tex = buildingTextures[Math.floor(Math.random() * buildingTextures.length)];
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(bW, bH, CHUNK_LENGTH / 2 - 0.4),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })
      );
      building.position.set(side * (9.2 + bW / 2), bH / 2, (i - 0.5) * (CHUNK_LENGTH / 2));
      chunk.add(building);

      if (Math.random() > 0.3) {
        const nTex = neonData[Math.floor(Math.random() * neonData.length)];
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 3.4, 1.1),
          new THREE.MeshBasicMaterial({ map: nTex })
        );
        sign.position.set(side * 8.6, 5.2 + Math.random() * 4.5, (i - 0.5) * (CHUNK_LENGTH / 2));
        chunk.add(sign);
      }
    }

    // ガードレール
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, CHUNK_LENGTH - 1.5), metalMat);
    rail.position.set(side * 5.05, 0.78, 0);
    chunk.add(rail);
    for (let p = -8; p <= 8; p += 4) {
      const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), metalMat);
      rPost.position.set(side * 5.05, 0.45, p);
      chunk.add(rPost);
    }

    // 街灯・電柱
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6.2, 6), darkPoleMat);
    pole.position.set(side * 5.25, 3.1, 0);
    chunk.add(pole);

    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.14, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xffe4b5 })
    );
    lamp.position.set(side * 4.75, 5.9, 0);
    chunk.add(lamp);

    // たわむ電線（奥行き方向）
    const wirePts = [];
    for (let w = 0; w <= 6; w++) {
      const t = w / 6;
      const wz = -CHUNK_LENGTH / 2 + t * CHUNK_LENGTH;
      const sag = Math.sin(t * Math.PI) * 0.45;
      wirePts.push(new THREE.Vector3(side * 5.25, 6.1 - sag, wz));
    }
    chunk.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), wireMat));

    // 信号機（一部チャンク）
    if (Math.random() > 0.6) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.12), darkPoleMat);
      arm.position.set(side * 3.9, 5.1, -6);
      chunk.add(arm);
      const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.25), darkPoleMat);
      sigBox.position.set(side * 3.2, 5.1, -5.85);
      chunk.add(sigBox);
      const redLight = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff2a3c }));
      redLight.position.set(side * 3.2 - 0.25, 5.1, -5.72);
      chunk.add(redLight);
    }

    // 自動販売機
    if (Math.random() > 0.45) {
      chunk.add(createVendingMachine(side * 8.15, (Math.random() - 0.5) * 12, side > 0 ? -Math.PI / 2 : Math.PI / 2));
    }
  });

  // 放置車両（ハザードランプ付き・中央の射線を塞ぎすぎないよう路肩寄り）
  if (Math.random() > 0.4) {
    const carSide = Math.random() > 0.5 ? 1 : -1;
    const carX = carSide * (3.1 + Math.random() * 0.5);
    const carZ = (Math.random() - 0.5) * 10;
    chunk.add(createAbandonedCar(carX, carZ, (Math.random() - 0.5) * 0.25));
  }

  // Stage 2 / Stage 3 専用シーンパネル（道路中央を塞がないよう左右壁＆最奥配置）
  const stage2Panel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
  );
  stage2Panel.position.set(0, 6.2, -CHUNK_LENGTH * 0.5);
  chunk.add(stage2Panel);

  const stage3Panel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
  );
  stage3Panel.position.set(0, 6.4, -CHUNK_LENGTH * 0.5);
  chunk.add(stage3Panel);

  chunk.userData = { stage2Panel, stage3Panel, chunkIdx: chunks.length };
  scene.add(chunk);
  return chunk;
}
for (let i = 0; i < CHUNK_COUNT; i++) chunks.push(createStreetChunk(-i * CHUNK_LENGTH + CHUNK_LENGTH));

// ==========================================
// ステージごとの けしき（街 / 雑居ビルの中 / 公園）を チャンクごとに 用意して 切りかえる
// ==========================================
function makeCanvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}
// 床：ビルの中は タイル、公園は 石だたみ
const floorTex = {
  street: roadTex,
  building: makeCanvasTex(256, 512, (x, w, h) => {
    x.fillStyle = '#4a4d4f'; x.fillRect(0, 0, w, h);
    for (let yy = 0; yy < h; yy += 64) for (let xx = 0; xx < w; xx += 64) {
      const v = 70 + Math.random() * 25; x.fillStyle = `rgb(${v},${v + 2},${v + 4})`; x.fillRect(xx + 2, yy + 2, 60, 60);
    }
    for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(30,25,20,0.25)'; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 30, 6 + Math.random() * 16, 0, 0, 7); x.fill(); }
  }),
  park: makeCanvasTex(256, 512, (x, w, h) => {
    x.fillStyle = '#3d3a36'; x.fillRect(0, 0, w, h);
    for (let yy = 0; yy < h; yy += 32) for (let xx = (yy / 32) % 2 ? -24 : 0; xx < w; xx += 48) {
      const v = 80 + Math.random() * 30; x.fillStyle = `rgb(${v},${v - 4},${v - 10})`; x.fillRect(xx + 2, yy + 2, 44, 28);
    }
  })
};
const wallTex = makeCanvasTex(512, 256, (x, w, h) => {
  x.fillStyle = '#8b8a83'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(40,38,30,${0.05 + Math.random() * 0.12})`; x.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 80, 4 + Math.random() * 60); }
  x.fillStyle = '#5f625f'; x.fillRect(0, h - 26, w, 26);            // はばき
  x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 2;
  for (let xx = 0; xx < w; xx += 128) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, h); x.stroke(); }
}, 2, 1);
const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
const ceilMat = new THREE.MeshStandardMaterial({ color: 0x6b6d6a, roughness: 0.95 });
const doorMat = new THREE.MeshStandardMaterial({ color: 0x3b4a52, roughness: 0.6, metalness: 0.3 });
const tubeMat = new THREE.MeshBasicMaterial({ color: 0xe9fff4 });
const exitMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
const grassMat = new THREE.MeshStandardMaterial({ color: 0x1f3a2a, roughness: 1 });
const leafMat = new THREE.MeshStandardMaterial({ color: 0x1d4a32, roughness: 0.9 });
const barkMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.9 });
const benchMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.8 });
const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff1c9 });
const USE_FRONT_PHOTOS = false;   // 写真の ビルは 見た目が 不自然なので つかわない
const frontFaces = [];   // 写真を はる ビルの 正面（あとで 写真が 読みこめたら 差しかえる）

function buildSceneSets(chunk) {
  const ud = chunk.userData;
  const keep = new Set([chunk.children[0], ud.stage2Panel, ud.stage3Panel]);   // 0番目は 床
  // --- 街：いまの けしきを まとめる。高い ビルは うしろへ さげて、手前に 写真の ビルを ならべる ---
  const street = new THREE.Group();
  chunk.children.filter((c) => !keep.has(c)).forEach((c) => street.add(c));
  street.children.forEach((c) => {
    if (c.geometry && c.geometry.type === 'BoxGeometry' && c.geometry.parameters.height >= 12 && Math.abs(c.position.x) > 9) {
      /* 写真ビルは やめたので 位置は そのまま */
    }
  });
  if (USE_FRONT_PHOTOS) [-1, 1].forEach((side) => {
    for (let i = 0; i < 2; i++) {
      const H = 10.9, D = CHUNK_LENGTH / 2 - 0.4;   // 写真の たて横の 比（720:820）に あわせる
      const base = new THREE.MeshStandardMaterial({ map: buildingTextures[(i + (side > 0 ? 1 : 0)) % buildingTextures.length], roughness: 0.8 });
      const mats = [base, base, base, base, base, base];
      const b = new THREE.Mesh(new THREE.BoxGeometry(5, H, D), mats);
      // すこし 手前（プレイヤー側）に むけて、写真の 正面が 見えるように ならべる（のこぎり状）
      b.position.set(side * 13.4, H / 2, (i - 0.5) * (CHUNK_LENGTH / 2));
      b.rotation.y = side * 0.5;
      street.add(b);
      frontFaces.push({ mesh: b, face: side < 0 ? 0 : 1, flip: (i + (side > 0 ? 1 : 0)) % 2 === 1, pick: (chunk.userData.chunkIdx + i) % 2 });
    }
  });
  chunk.add(street);

  // --- 雑居ビルの 廊下：左右の かべ・天井・蛍光灯・ドア・非常口 ---
  const corridor = new THREE.Group();
  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.4, CHUNK_LENGTH), wallMat);
    wall.position.set(side * 5.45, 3.2, 0);
    corridor.add(wall);
    [-6, 4].forEach((dz, k) => {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 1.3), doorMat);
      door.position.set(side * 5.18, 1.2, dz + (side > 0 ? 2 : 0));
      corridor.add(door);
      if (k === 0 && side < 0) {
        const exit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.7), exitMat);
        exit.position.set(side * 5.15, 2.75, dz);
        corridor.add(exit);
      }
    });
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, CHUNK_LENGTH, 8), metalMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(side * 4.6, 6.0, 0);
    corridor.add(pipe);
  });
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.3, CHUNK_LENGTH), ceilMat);
  ceil.position.set(0, 6.55, 0);
  corridor.add(ceil);
  [-5, 5].forEach((dz) => {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 2.4), tubeMat);
    tube.position.set(0, 6.36, dz);
    corridor.add(tube);
  });
  corridor.visible = false;
  chunk.add(corridor);

  // --- 霧の 公園：しばふ・木・街灯・ベンチ・低い さく ---
  const park = new THREE.Group();
  [-1, 1].forEach((side) => {
    const grass = new THREE.Mesh(new THREE.BoxGeometry(14, 0.12, CHUNK_LENGTH), grassMat);
    grass.position.set(side * 12, 0.04, 0);
    park.add(grass);
    for (let k = 0; k < 3; k++) {
      const tx = side * (7.2 + Math.random() * 6), tz = -8 + k * 7 + Math.random() * 2;
      const h = 2.2 + Math.random() * 1.5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, h, 6), barkMat);
      trunk.position.set(tx, h / 2, tz);
      park.add(trunk);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + Math.random() * 0.8, 0), leafMat);
      crown.position.set(tx, h + 1.1, tz);
      park.add(crown);
    }
    const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 6), darkPoleMat);
    lp.position.set(side * 5.6, 1.8, side * 4);
    park.add(lp);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), lampGlowMat);
    glow.position.set(side * 5.6, 3.7, side * 4);
    park.add(glow);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 1.8), benchMat);
    bench.position.set(side * 6.3, 0.25, -side * 5);
    park.add(bench);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, CHUNK_LENGTH), darkPoleMat);
    rail.position.set(side * 5.25, 0.5, 0);
    park.add(rail);
  });
  park.visible = false;
  chunk.add(park);

  ud.sets = { street, building: corridor, park };
}
chunks.forEach(buildSceneSets);

function setSceneTheme(theme) {
  chunks.forEach((ch) => {
    const st = ch.userData.sets;
    if (!st) return;
    st.street.visible = theme === 'street';
    st.building.visible = theme === 'building';
    st.park.visible = theme === 'park';
  });
  roadMat.map = floorTex[theme] || roadTex;
  roadMat.needsUpdate = true;
}

// 写真が 読みこめたら、手前の ビルの 正面に はる（左右反転で 変化を つける）
function applyFrontPhotos() {
  const photos = [PHOTO_TEXTURES.building_facade_1, PHOTO_TEXTURES.building_facade_2].filter(Boolean);
  if (!photos.length) return;
  const photoMats = [];
  photos.forEach((tex) => {
    const flipped = tex.clone(); flipped.wrapS = THREE.RepeatWrapping; flipped.repeat.x = -1; flipped.needsUpdate = true;
    photoMats.push([new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), new THREE.MeshStandardMaterial({ map: flipped, roughness: 0.85 })]);
  });
  frontFaces.forEach((f) => {
    const mats = f.mesh.material.slice();
    mats[f.face] = photoMats[f.pick % photoMats.length][f.flip ? 1 : 0];
    f.mesh.material = mats;
  });
}

// --- 雨パーティクル ---
const rainGeo = new THREE.BufferGeometry();
const rainCount = 450;
const rainPos = new Float32Array(rainCount * 3);
for (let i = 0; i < rainCount; i++) {
  rainPos[i * 3] = (Math.random() - 0.5) * 24;
  rainPos[i * 3 + 1] = Math.random() * 14;
  rainPos[i * 3 + 2] = -Math.random() * 55 + 6;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.PointsMaterial({ color: 0xaaccff, size: 0.14, transparent: true, opacity: 0.08 });
const rainPoints = new THREE.Points(rainGeo, rainMat);
scene.add(rainPoints);

// --- W5: localStorage 安全な読み書き ---
const STORAGE_KEY = 'deadline_000_save_v1';
function sanitizeSave(obj) {
  const src = obj && typeof obj === 'object' ? obj : {};
  return {
    highScore: Number.isFinite(src.highScore) && src.highScore >= 0 ? Math.floor(src.highScore) : 0,
    maxCombo: Number.isFinite(src.maxCombo) && src.maxCombo >= 0 ? Math.floor(src.maxCombo) : 0,
    bestStage: Number.isFinite(src.bestStage) && src.bestStage >= 1 ? Math.floor(src.bestStage) : 1
  };
}
function loadSaveData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeSave(JSON.parse(raw));
  } catch (e) {}
  return sanitizeSave(null);
}
function saveRecord(currentScore, currentMaxCombo, reachedStage) {
  const prev = loadSaveData();
  const safeScore = Number.isFinite(currentScore) ? Math.floor(currentScore) : 0;
  const safeCombo = Number.isFinite(currentMaxCombo) ? Math.floor(currentMaxCombo) : 0;
  const safeStage = Number.isFinite(reachedStage) ? Math.max(1, Math.floor(reachedStage)) : 1;
  const isNewScore = safeScore > prev.highScore;
  const next = sanitizeSave({
    highScore: Math.max(prev.highScore, safeScore),
    maxCombo: Math.max(prev.maxCombo, safeCombo),
    bestStage: Math.max(prev.bestStage, safeStage)
  });
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch (e) {}
  return { data: next, isNewScore };
}

// --- ゲーム状態 ---
let gameState = 'TITLE';
let currentStageIdx = 0;
let stageKills = 0;   // いまの ステージで たおした 数（ノルマを こえると 次へ）
const stageQuota = (st) => st.killsToClear || 0;
let hp = GAME_DATA.player.maxHp;
let score = 0;
let combo = 0;
let maxCombo = 0;
let comboTimer = 0;
let totalDistance = 0;
let ammo = GAME_DATA.player.maxAmmo;
let isReloading = false;
let reloadTimer = 0;
let isFiring = false;
let fireCooldown = 0;
let muzzleFlashTimer = 0;
let screenShake = 0;
let hitstopTimer = 0;

let enemies = [];
let projectiles = [];
let particles = [];
let tracers = [];
let shockwaves = [];
let delayedExplosions = [];

let enemySpawnTimer = 1.0;
let bossRef = null;
let bossAttackTimer = GAME_DATA.enemies.boss.attackInterval;
// ボスの 種類（boss / stage3_boss など attackInterval を もつ敵）をまとめて あつかう
const isBossType = (t) => !!(GAME_DATA.enemies[t] && GAME_DATA.enemies[t].attackInterval);
const bossSpec = () => GAME_DATA.enemies[(bossRef && bossRef.userData.type) || 'boss'] || GAME_DATA.enemies.boss;
let bossTelegraphTimer = 0;
let bossTelegraphHits = 0;
let bossPhase2 = false;

let aimX = 0.5;
let aimY = 0.42;
let lockedEnemy = null;
let lockedWeakpoint = false;
let lockedHitPoint = null;

// W2 / W3: setTimeout ID 管理
let bannerTimeoutId = null;
let damageFlashTimeoutId = null;
let blastFlashTimeoutId = null;
let healFlashTimeoutId = null;
let reticleFireTimeoutId = null;

const raycaster = new THREE.Raycaster();
const ndcPointer = new THREE.Vector2();
const hitMeshes = [];

// ミュート状態の復元
function updateMuteButtonUI(muted) {
  btnMute.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
  btnMute.style.opacity = muted ? '0.6' : '1';
}
updateMuteButtonUI(SoundEngine.loadMutePreference());

ammoMaxEl.textContent = ` / ${GAME_DATA.player.maxAmmo}`;
const initialSave = loadSaveData();
if (initialSave.highScore > 0) {
  overlaySubEl.textContent += `

BEST SCORE: ${initialSave.highScore} / MAX COMBO: ${initialSave.maxCombo}`;
}

function clearUiTimeouts() {
  if (bannerTimeoutId) { clearTimeout(bannerTimeoutId); bannerTimeoutId = null; }
  if (damageFlashTimeoutId) { clearTimeout(damageFlashTimeoutId); damageFlashTimeoutId = null; }
  if (blastFlashTimeoutId) { clearTimeout(blastFlashTimeoutId); blastFlashTimeoutId = null; }
  if (healFlashTimeoutId) { clearTimeout(healFlashTimeoutId); healFlashTimeoutId = null; }
  if (reticleFireTimeoutId) { clearTimeout(reticleFireTimeoutId); reticleFireTimeoutId = null; }
}

// W3: バナー表示タイマーの重複防止
function showBanner(text, duration = 2000) {
  if (bannerTimeoutId) clearTimeout(bannerTimeoutId);
  stageBannerEl.textContent = text;
  stageBannerEl.style.opacity = '1';
  bannerTimeoutId = setTimeout(() => {
    stageBannerEl.style.opacity = '0';
    bannerTimeoutId = null;
  }, duration);
}

// ステージの 進み具合（STAGE1 → 2 → 3 → BOSS）
function updateQuota(stage, left, atEnd) {
  const el = document.getElementById('quota-val');
  if (!el) return;
  const q = stageQuota(stage);
  if (!q) { el.textContent = ''; return; }
  el.textContent = left > 0 ? `撃破 ${Math.min(stageKills, q)} / ${q}` : 'CLEAR ▶';
  el.classList.toggle('warn', left > 0 && atEnd);
}
function updateRouteBar() {
  const fill = document.getElementById('route-fill');
  if (!fill) return;
  const last = GAME_DATA.stages[GAME_DATA.stages.length - 1].targetDistance;
  if (!fill.dataset.marked) {
    fill.dataset.marked = '1';
    const marks = document.querySelectorAll('.route i');
    GAME_DATA.stages.slice(0, -1).forEach((st, k) => { if (marks[k]) marks[k].style.left = `${(st.targetDistance / last) * 100}%`; });
  }
  fill.style.width = `${Math.min(100, (totalDistance / last) * 100)}%`;
}

function updateHpBarUI() {
  const pct = (hp / GAME_DATA.player.maxHp) * 100;
  hpBarEl.style.width = `${pct}%`;
  hpBarEl.style.background = pct < 35
    ? 'linear-gradient(90deg, #ff2a6d, #ff6b81)'
    : 'linear-gradient(90deg, #00f5d4, #05d9e8)';
}

let stageFadeTimer = null;
function applyStage(idx) {
  const fade = document.getElementById('stage-fade');
  if (idx > 0 && gameState === 'PLAYING' && fade) {
    // つぎの 場所へ 移動：いったん 暗くして、そのあいだに けしきを 入れかえる
    currentStageIdx = idx;
    const stage = GAME_DATA.stages[idx];
    fade.querySelector('.fade-title').textContent = stage.name;
    fade.classList.add('on');
    if (stageFadeTimer) clearTimeout(stageFadeTimer);
    stageFadeTimer = setTimeout(() => {
      stageFadeTimer = null;
      if (gameState !== 'PLAYING' || currentStageIdx !== idx) { fade.classList.remove('on'); return; }
      // 前の 場所の ゾンビ・弾は のこさない
      enemies.slice().forEach((e) => { if (!isBossType(e.userData.type)) removeEnemy(e); });
      projectiles.slice().forEach((pr) => removeProjectile(pr));
      enemySpawnTimer = 1.4;
      applyStageNow(idx);
      setTimeout(() => fade.classList.remove('on'), 350);
    }, 700);
    return;
  }
  applyStageNow(idx);
}

function applyStageNow(idx) {
  stageKills = 0;
  currentStageIdx = idx;
  const stage = GAME_DATA.stages[idx];
  stageBadgeEl.textContent = stage.name;
  if (idx === 0) {
    stageBadgeEl.style.background = 'rgba(200, 90, 30, 0.9)';
    stageBadgeEl.style.borderColor = '#ffaa66';
  } else if (idx === 1) {
    stageBadgeEl.style.background = 'rgba(25, 95, 175, 0.9)';
    stageBadgeEl.style.borderColor = '#66c2ff';
  } else {
    stageBadgeEl.style.background = 'rgba(210, 20, 55, 0.94)';
    stageBadgeEl.style.borderColor = '#ff5c7a';
  }
  scene.background.setHex(stage.skyColor);
  scene.fog.color.setHex(stage.skyColor);
  scene.fog.density = stage.fogDensity;
  hemiLight.color.setHex(stage.lightHemiSky);
  hemiLight.groundColor.setHex(stage.lightHemiGround);
  hemiLight.intensity = stage.lightHemiIntensity;
  dirLight.color.setHex(stage.lightDirColor);
  dirLight.intensity = stage.lightDirIntensity;
  rainMat.opacity = stage.rainOpacity;
  chunks.forEach((ch, ci) => {
    const ud = ch.userData;
    if (!ud || !ud.stage2Panel || !ud.stage3Panel) return;
    if (stage.theme === 'building' && PHOTO_TEXTURES.stage2_bg.length > 0) {
      const tex = PHOTO_TEXTURES.stage2_bg[(ci + idx) % PHOTO_TEXTURES.stage2_bg.length];
      ud.stage2Panel.material.map = tex;
      ud.stage2Panel.material.opacity = ci === CHUNK_COUNT - 1 ? 0.65 : 0.0;
      ud.stage2Panel.position.z = -CHUNK_LENGTH * 0.5;
      ud.stage2Panel.material.needsUpdate = true;
      ud.stage3Panel.material.opacity = 0;
    } else if (stage.theme === 'park' && PHOTO_TEXTURES.stage3_bg.length > 0) {
      const tex = PHOTO_TEXTURES.stage3_bg[(ci + idx) % PHOTO_TEXTURES.stage3_bg.length];
      ud.stage3Panel.material.map = tex;
      ud.stage3Panel.material.opacity = ci === CHUNK_COUNT - 1 ? 0.65 : 0.0;
      ud.stage3Panel.position.z = -CHUNK_LENGTH * 0.5;
      ud.stage3Panel.material.needsUpdate = true;
      ud.stage2Panel.material.opacity = 0;
    } else {
      ud.stage2Panel.material.opacity = 0;
      ud.stage3Panel.material.opacity = 0;
    }
  });
  setSceneTheme(stage.theme || 'street');
  // 道路の上の パネルは つかわない（ゾンビが かくれるため）。かわりに 道の いちばん奥に 遠景として 1まい表示
  chunks.forEach((ch) => { const ud = ch.userData; if (ud && ud.stage2Panel) { ud.stage2Panel.visible = false; ud.stage3Panel.visible = false; } });
  const bgList = stage.theme === 'building' ? PHOTO_TEXTURES.stage2_bg : (stage.theme === 'park' ? PHOTO_TEXTURES.stage3_bg : []);
  if (!window.stageBackdrop) {
    window.stageBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 107),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: false })
    );
    window.stageBackdrop.position.set(0, 20, -118);
    window.stageBackdrop.renderOrder = -1;
    scene.add(window.stageBackdrop);
  }
  if (bgList.length > 0) {
    window.stageBackdrop.material.map = bgList[Math.floor(Math.random() * bgList.length)];
    window.stageBackdrop.material.needsUpdate = true;
    window.stageBackdrop.visible = true;
  } else {
    window.stageBackdrop.visible = false;
  }
  showBanner(stage.name, 2000);
  if (idx > 0) spawnEntity('medkit');
}

// --- エフェクト関数（C4: キャッシュ共有 & 破棄対応） ---
function spawnParticles(pos, colorHex, count = 8, speed = 7, size = 0.14) {
  const mat = getParticleMat(colorHex);
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(CACHE.particleGeo, mat);
    mesh.scale.setScalar(size);
    mesh.position.copy(pos);
    const vel = new THREE.Vector3(
      (Math.random() - 0.5) * speed * 1.4,
      Math.random() * speed * 0.9 + 1.5,
      (Math.random() - 0.5) * speed * 1.4
    );
    scene.add(mesh);
    particles.push({ mesh, vel, life: 0.35 + Math.random() * 0.25 });
  }
}

function spawnShockwave(pos) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9
  });
  const ring = new THREE.Mesh(CACHE.shockwaveGeo, mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(pos.x, 0.2, pos.z);
  scene.add(ring);
  shockwaves.push({ mesh: ring, life: 0.45, maxLife: 0.45 });
}

function spawnTracer(endPos) {
  const startPos = new THREE.Vector3();
  muzzleFlash.getWorldPosition(startPos);
  const geo = new THREE.BufferGeometry().setFromPoints([startPos, endPos]);
  const mat = new THREE.LineBasicMaterial({ color: 0xffe66d, transparent: true, opacity: 0.9 });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  tracers.push({ line, life: 0.06 });
}

function spawnFloatText(screenXPercent, screenYPercent, text, cls = 'normal') {
  const el = document.createElement('div');
  el.className = `float-text ${cls}`;
  el.textContent = text;
  el.style.left = `${screenXPercent}%`;
  el.style.top = `${screenYPercent}%`;
  container.appendChild(el);
  setTimeout(() => el.remove(), 650);
}

// --- 遠距離ゾンビの弾（撃ち落とし可能） ---
function spawnProjectile(originPos) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(CACHE.projectileGeo, CACHE.projectileMat);
  group.add(mesh);
  group.position.copy(originPos);
  group.position.y = 1.3;

  const hitBox = new THREE.Mesh(CACHE.box1, CACHE.hitBoxMat);
  hitBox.scale.set(0.9, 0.9, 0.9);
  hitBox.userData = { root: group, isWeakpoint: false, isProjectile: true };
  group.add(hitBox);

  group.userData = {
    type: 'projectile',
    hp: 1,
    isDead: false,
    hitMeshes: [hitBox],
    speed: GAME_DATA.enemies.ranged.projectileSpeed
  };
  scene.add(group);
  projectiles.push(group);
}

// --- 敵・ギミック生成（C4: キャッシュ利用 / 改善7: 画像アスペクト比反映） ---
function spawnEntity(type) {
  const spec = GAME_DATA.enemies[type];
  const group = new THREE.Group();
  let bodyMat = null;
  let coreMesh = null;
  let coreMat = null;

  if (type === 'barrel') {
    bodyMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.6 });
    const cyl = new THREE.Mesh(CACHE.barrelCyl, bodyMat);
    cyl.position.y = 0.6;
    group.add(cyl);
    const band = new THREE.Mesh(CACHE.barrelBand, CACHE.barrelBandMat);
    band.position.y = 0.8;
    group.add(band);

    const hitBox = new THREE.Mesh(CACHE.box1, CACHE.hitBoxMat);
    hitBox.scale.set(1.0, 1.3, 1.0);
    hitBox.position.y = 0.65;
    hitBox.userData = { root: group, isWeakpoint: false };
    group.add(hitBox);
    group.userData.hitMeshes = [hitBox];
  } else if (type === 'medkit') {
    bodyMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.4 });
    const box = new THREE.Mesh(CACHE.medkitBox, bodyMat);
    box.position.y = 1.05;
    group.add(box);
    const ch = new THREE.Mesh(CACHE.medkitCrossH, CACHE.medkitCrossMat);
    ch.position.y = 1.05;
    group.add(ch);
    const cv = new THREE.Mesh(CACHE.medkitCrossV, CACHE.medkitCrossMat);
    cv.position.y = 1.05;
    group.add(cv);

    const hitBox = new THREE.Mesh(CACHE.box1, CACHE.hitBoxMat);
    hitBox.scale.set(1.15, 1.0, 0.9);
    hitBox.position.y = 1.05;
    hitBox.userData = { root: group, isWeakpoint: false };
    group.add(hitBox);
    group.userData.hitMeshes = [hitBox];
  } else {
    const s = spec.scale || 1.0;
    const loadedTex = SPRITE_TEXTURES[type];
    let hitW = 0.9 * s;
    let hitH = 1.9 * s;

    if (loadedTex) {
      const img = loadedTex.image;
      const aspect = img && img.height > 0 ? img.width / img.height : 0.67;
      const spH = 2.1 * s;
      const spW = spH * aspect;
      hitW = spW * 0.72;
      hitH = spH * 0.9;

      bodyMat = new THREE.SpriteMaterial({
        map: loadedTex,
        transparent: true,
        alphaTest: 0.5,
        color: 0xffffff
      });
      const sprite = new THREE.Sprite(bodyMat);
      sprite.scale.set(spW, spH, 1);
      sprite.position.y = spH / 2;
      group.add(sprite);
    } else {
      bodyMat = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.7 });
      const body = new THREE.Mesh(CACHE.enemyBody, bodyMat);
      body.scale.setScalar(s);
      body.position.y = 0.8 * s;
      group.add(body);
      const headMesh = new THREE.Mesh(CACHE.enemyHead, bodyMat);
      headMesh.scale.setScalar(s);
      headMesh.position.y = 1.65 * s;
      group.add(headMesh);
    }

    const hitBox = new THREE.Mesh(CACHE.box1, CACHE.hitBoxMat);
    hitBox.scale.set(hitW, hitH, 0.7 * s);
    hitBox.position.y = hitH / 2;
    hitBox.userData = { root: group, isWeakpoint: false };
    group.add(hitBox);
    const meshes = [hitBox];

    if (isBossType(type)) {
      coreMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
      coreMesh = new THREE.Mesh(CACHE.bossCoreGeo, coreMat);
      coreMesh.position.set(0, 1.15 * s, 0.42 * s);
      coreMesh.userData = { root: group, isWeakpoint: true };
      group.add(coreMesh);
      meshes.push(coreMesh);
    }
    group.userData.hitMeshes = meshes;
  }

  group.position.set(isBossType(type) ? 0 : (Math.random() - 0.5) * 6.8, 0, isBossType(type) ? -18 : -58);
  group.userData = Object.assign(group.userData, {
    type,
    hp: spec.hp,
    maxHp: spec.hp,
    isDead: false,
    hitFlash: 0,
    speedOffset: spec.speedOffset,
    baseColor: SPRITE_TEXTURES[type] ? 0xffffff : spec.color,
    bodyMat,
    coreMesh,
    coreMat,
    attackTimer: 2.2 + Math.random() * 1.4
  });

  scene.add(group);
  enemies.push(group);

  if (isBossType(type)) {
    bossRef = group;
    bossAttackTimer = bossSpec().attackInterval;
    bossTelegraphTimer = 0;
    bossTelegraphHits = 0;
    bossPhase2 = false;
    bossHudEl.style.display = 'block';
    bossHpBarEl.style.width = '100%';
    showBanner('WARNING: タイラント出現！', 2500);
  }
}

// C4: 個別マテリアルのみ破棄してシーンから削除
function disposeEnemyResources(target) {
  if (target.userData.bodyMat) target.userData.bodyMat.dispose();
  if (target.userData.coreMat) target.userData.coreMat.dispose();
}

function removeEnemy(target) {
  if (lockedEnemy === target) {
    lockedEnemy = null;
    lockedWeakpoint = false;
    lockedHitPoint = null;
  }
  disposeEnemyResources(target);
  scene.remove(target);
  const idx = enemies.indexOf(target);
  if (idx > -1) enemies.splice(idx, 1);
}

function removeProjectile(target) {
  if (lockedEnemy === target) {
    lockedEnemy = null;
    lockedWeakpoint = false;
    lockedHitPoint = null;
  }
  scene.remove(target);
  const idx = projectiles.indexOf(target);
  if (idx > -1) projectiles.splice(idx, 1);
}

function takeDamage(amount) {
  if (gameState !== 'PLAYING') return;
  SoundEngine.playDamage();
  hp = Math.max(0, hp - amount);
  updateHpBarUI();
  damageFlashEl.style.opacity = '1';
  if (damageFlashTimeoutId) clearTimeout(damageFlashTimeoutId);
  damageFlashTimeoutId = setTimeout(() => { damageFlashEl.style.opacity = '0'; damageFlashTimeoutId = null; }, 140);
  screenShake = 0.25;
  if (hp <= 0) endGame('GAMEOVER');
}

function healPlayer(amount) {
  SoundEngine.playHeal();
  hp = Math.min(GAME_DATA.player.maxHp, hp + amount);
  updateHpBarUI();
  healFlashEl.style.opacity = '1';
  if (healFlashTimeoutId) clearTimeout(healFlashTimeoutId);
  healFlashTimeoutId = setTimeout(() => { healFlashEl.style.opacity = '0'; healFlashTimeoutId = null; }, 220);
  spawnFloatText(aimX * 100, aimY * 100, `+${amount} HP`, 'heal');
}

function explodeBarrel(pos) {
  const spec = GAME_DATA.enemies.barrel;
  SoundEngine.playExplosion();
  blastFlashEl.style.opacity = '1';
  if (blastFlashTimeoutId) clearTimeout(blastFlashTimeoutId);
  blastFlashTimeoutId = setTimeout(() => { blastFlashEl.style.opacity = '0'; blastFlashTimeoutId = null; }, 220);
  screenShake = 0.4;
  hitstopTimer = 0.06;
  spawnParticles(pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xff6b35, 22, 13, 0.24);
  spawnShockwave(pos);

  const targetsInRange = enemies.filter((e) => !e.userData.isDead && e.userData.type !== 'medkit' && e.position.distanceTo(pos) <= spec.blastRadius);
  for (const t of targetsInRange) {
    if (t.userData.type === 'barrel') {
      // 連鎖爆発を0.08秒ずつ遅延
      t.userData.isDead = true;
      const bPos = t.position.clone();
      removeEnemy(t);
      delayedExplosions.push({ pos: bPos, timer: spec.chainDelay });
    } else {
      damageEnemy(t, spec.blastDamage, false, true);
    }
  }
}

function damageEnemy(target, dmg, isWeakpoint, fromExplosion = false) {
  if (!target || target.userData.isDead || gameState !== 'PLAYING') return;

  if (target.userData.type === 'projectile') {
    target.userData.isDead = true;
    SoundEngine.playHit(false);
    spawnParticles(target.position.clone(), 0xc77dff, 6, 5, 0.12);
    score += 30;
    scoreVal.textContent = score;
    removeProjectile(target);
    return;
  }

  target.userData.hp -= isWeakpoint ? dmg * 2 : dmg;
  target.userData.hitFlash = 0.1;

  if (!fromExplosion && target.userData.type !== 'medkit') {
    SoundEngine.playHit(isWeakpoint);
    const hitPos = lockedHitPoint || target.position.clone().add(new THREE.Vector3(0, 1.2, 0));
    spawnParticles(hitPos, isWeakpoint ? 0xffd166 : 0xff2a6d, isWeakpoint ? 12 : 6);
    if (isWeakpoint) spawnFloatText(aimX * 100, aimY * 100, 'CRITICAL!', 'crit');
  }

  if (!isBossType(target.userData.type) && target.userData.type !== 'barrel' && target.userData.type !== 'medkit') {
    target.position.z -= 0.55;
  }

  // ボスの弱点ヒットで攻撃予告をキャンセル + フェーズ2移行
  if (isBossType(target.userData.type)) {
    const pct = Math.max(0, (target.userData.hp / target.userData.maxHp) * 100);
    bossHpBarEl.style.width = `${pct}%`;

    if (isWeakpoint && bossTelegraphTimer > 0) {
      bossTelegraphHits++;
      if (bossTelegraphHits >= bossSpec().cancelHits) {
        bossTelegraphTimer = 0;
        bossTelegraphHits = 0;
        bossAttackTimer = bossSpec().attackInterval;
        showBanner('ATTACK CANCELED!', 900);
      }
    }
    if (!bossPhase2 && target.userData.hp <= target.userData.maxHp * 0.5 && target.userData.hp > 0) {
      bossPhase2 = true;
      showBanner('BOSS PHASE 2: 弱点移動＆増援！', 1800);
      if (target.userData.coreMesh) {
        target.userData.coreMesh.position.set(0.65, 1.45 * bossSpec().scale, 0.42 * bossSpec().scale);
      }
      spawnEntity('normal');
      spawnEntity('fast');
    }
  }

  if (target.userData.hp <= 0) {
    target.userData.isDead = true;
    const tType = target.userData.type;
    const spec = GAME_DATA.enemies[tType];
    const deathPos = target.position.clone();
    removeEnemy(target);

    if (tType === 'barrel') {
      explodeBarrel(deathPos);
    } else if (tType === 'medkit') {
      healPlayer(spec.healAmount);
      score += spec.score;
      scoreVal.textContent = score;
    } else {
      combo++;
      if (!isBossType(tType)) stageKills++;
      if (combo > maxCombo) maxCombo = combo;
      comboTimer = 3.2;
      // 改善5: コンボボーナス込みの実際の加算点を表示
      const gained = spec.score + combo * 15;
      score += gained;
      scoreVal.textContent = score;
      comboVal.textContent = `${combo} COMBO`;
      comboVal.style.opacity = '1';
      if (!fromExplosion) spawnFloatText(aimX * 100, aimY * 100 - 4, `+${gained}`, 'normal');
    }

    if (isBossType(tType)) {
      bossRef = null;
      bossHudEl.style.display = 'none';
      endGame('CLEAR');
    }
  }
}

// --- W2 & C4: リスタート時の完全初期化と破棄 ---
function startGame() {
  SoundEngine.init();
  clearUiTimeouts();

  for (const e of enemies) { disposeEnemyResources(e); scene.remove(e); }
  enemies = [];
  for (const pr of projectiles) scene.remove(pr);
  projectiles = [];
  for (const p of particles) scene.remove(p.mesh);
  particles = [];
  for (const s of shockwaves) { s.mesh.material.dispose(); scene.remove(s.mesh); }
  shockwaves = [];
  for (const t of tracers) { t.line.geometry.dispose(); t.line.material.dispose(); scene.remove(t.line); }
  tracers = [];
  delayedExplosions = [];

  bossRef = null;
  bossHudEl.style.display = 'none';
  bossAttackTimer = GAME_DATA.enemies.boss.attackInterval;
  bossTelegraphTimer = 0;
  bossTelegraphHits = 0;
  bossPhase2 = false;

  lockedEnemy = null;
  lockedWeakpoint = false;
  lockedHitPoint = null;
  isFiring = false;
  btnFire.classList.remove('active');
  fireCooldown = 0;
  muzzleFlashTimer = 0;
  muzzleFlash.visible = false;
  muzzleLight.intensity = 0;
  hitstopTimer = 0;
  screenShake = 0;
  damageFlashEl.style.opacity = '0';
  blastFlashEl.style.opacity = '0';
  healFlashEl.style.opacity = '0';

  hp = GAME_DATA.player.maxHp;
  updateHpBarUI();
  lowHpVignette.style.display = 'none';

  score = 0;
  combo = 0;
  maxCombo = 0;
  comboTimer = 0;
  totalDistance = 0;
  updateRouteBar();
  ammo = GAME_DATA.player.maxAmmo;
  isReloading = false;
  reloadTimer = 0;
  reloadMsgEl.textContent = '';
  ammoValEl.textContent = ammo;
  scoreVal.textContent = '0';
  comboVal.style.opacity = '0';
  enemySpawnTimer = 1.0;

  applyStage(0);
  overlayEl.classList.add('hidden');
  gameState = 'PLAYING';
}

function endGame(result) {
  gameState = result;
  isFiring = false;
  fireTouchId = null;
  btnFire.classList.remove('active');
  overlayEl.classList.remove('hidden');

  const { data, isNewScore } = saveRecord(score, maxCombo, currentStageIdx + 1);
  if (result === 'CLEAR') {
    SoundEngine.playClear();
    overlayTitleEl.textContent = 'MISSION CLEAR!';
    overlayTitleEl.style.color = '#05d9e8';
    overlaySubEl.textContent = `市街地の防衛に成功した！
SCORE: ${score} / MAX COMBO: ${maxCombo}`;
  } else {
    SoundEngine.playGameOver();
    overlayTitleEl.textContent = 'GAME OVER';
    overlayTitleEl.style.color = '#ff2a6d';
    overlaySubEl.textContent = `到達ステージ: STAGE ${currentStageIdx + 1}
SCORE: ${score} / DISTANCE: ${Math.floor(totalDistance)}m`;
  }
  overlaySubEl.textContent += isNewScore
    ? `
★ NEW HIGH SCORE: ${data.highScore} ★`
    : `
HIGH SCORE: ${data.highScore} / BEST STAGE: ${data.bestStage}`;
  btnStart.textContent = 'RETRY MISSION';
}

btnStart.addEventListener('click', (e) => {
  e.currentTarget.blur();
  startGame();
});
btnMute.addEventListener('click', (e) => {
  SoundEngine.init();
  const muted = SoundEngine.toggleMute();
  updateMuteButtonUI(muted);
  e.currentTarget.blur(); // W1: フォーカスを外してSpace誤爆防止
});

// --- C1 / C2: 指の identifier ごとにタッチ管理 ---
function updateReticleUI() {
  reticleEl.style.left = `${aimX * 100}%`;
  reticleEl.style.top = `${aimY * 100}%`;
}

let aimTouchId = null;
let isDraggingAim = false;
let lastTouchX = 0, lastTouchY = 0, padCenterX = 0, padCenterY = 0;

function startAim(x, y) {
  isDraggingAim = true;
  lastTouchX = x;
  lastTouchY = y;
  const rect = aimPad.getBoundingClientRect();
  padCenterX = rect.left + rect.width / 2;
  padCenterY = rect.top + rect.height / 2;
}
function moveAim(x, y) {
  if (!isDraggingAim) return;
  const dx = x - lastTouchX;
  const dy = y - lastTouchY;
  lastTouchX = x;
  lastTouchY = y;
  aimX = Math.max(0.08, Math.min(0.92, aimX + dx * 0.0045));
  aimY = Math.max(0.12, Math.min(0.75, aimY + dy * 0.0045));
  updateReticleUI();
  aimKnob.style.transform = `translate(${Math.max(-42, Math.min(42, x - padCenterX))}px, ${Math.max(-42, Math.min(42, y - padCenterY))}px)`;
}
function endAim() {
  isDraggingAim = false;
  aimKnob.style.transform = 'translate(0, 0)';
}

aimPad.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (aimTouchId !== null) return;
  const t = e.changedTouches[0];
  aimTouchId = t.identifier;
  startAim(t.clientX, t.clientY);
}, { passive: false });

aimPad.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const t = [...e.changedTouches].find((touch) => touch.identifier === aimTouchId);
  if (t) moveAim(t.clientX, t.clientY);
}, { passive: false });

const endAimTouch = (e) => {
  if ([...e.changedTouches].some((touch) => touch.identifier === aimTouchId)) {
    aimTouchId = null;
    endAim();
  }
};
aimPad.addEventListener('touchend', endAimTouch);
aimPad.addEventListener('touchcancel', endAimTouch);

// PCマウス
aimPad.addEventListener('mousedown', (e) => startAim(e.clientX, e.clientY));
window.addEventListener('mousemove', (e) => moveAim(e.clientX, e.clientY));
window.addEventListener('mouseup', endAim);

// --- リロード & 射撃 ---
function startReload() {
  if (isReloading || ammo === GAME_DATA.player.maxAmmo || gameState !== 'PLAYING') return;
  SoundEngine.playReload();
  isReloading = true;
  reloadTimer = GAME_DATA.player.reloadTime;
  reloadMsgEl.textContent = 'RELOADING...';
}

function performShot() {
  if (gameState !== 'PLAYING' || isReloading) return;
  if (ammo <= 0) { startReload(); return; }
  ammo--;
  ammoValEl.textContent = ammo;
  fireCooldown = GAME_DATA.player.fireRate;
  muzzleFlashTimer = 0.05;
  SoundEngine.playShot();
  reticleEl.classList.add('firing');
  if (reticleFireTimeoutId) clearTimeout(reticleFireTimeoutId);
  reticleFireTimeoutId = setTimeout(() => { reticleEl.classList.remove('firing'); reticleFireTimeoutId = null; }, 60);

  // 改善2: レイキャストが当たった正確な座標へ弾道を向ける
  const targetPos = lockedHitPoint
    ? lockedHitPoint.clone()
    : new THREE.Vector3((aimX - 0.5) * 14, (0.5 - aimY) * 8 + 1.5, -35);
  spawnTracer(targetPos);

  if (lockedEnemy) {
    damageEnemy(lockedEnemy, 1, lockedWeakpoint, false);
  }
  if (ammo === 0) startReload();
}

let fireTouchId = null;
btnFire.addEventListener('touchstart', (e) => {
  e.preventDefault();
  SoundEngine.init();
  SoundEngine.resume();
  if (fireTouchId !== null) return;
  const t = e.changedTouches[0];
  fireTouchId = t.identifier;
  isFiring = true;
  btnFire.classList.add('active');
}, { passive: false });

const endFireTouch = (e) => {
  if ([...e.changedTouches].some((touch) => touch.identifier === fireTouchId)) {
    fireTouchId = null;
    isFiring = false;
    btnFire.classList.remove('active');
  }
};
btnFire.addEventListener('touchend', endFireTouch);
btnFire.addEventListener('touchcancel', endFireTouch);

btnFire.addEventListener('mousedown', () => {
  SoundEngine.init();
  SoundEngine.resume();
  isFiring = true;
  btnFire.classList.add('active');
});
window.addEventListener('mouseup', () => {
  isFiring = false;
  btnFire.classList.remove('active');
});

btnReload.addEventListener('touchstart', (e) => { e.preventDefault(); startReload(); }, { passive: false });
btnReload.addEventListener('click', (e) => { e.preventDefault(); e.currentTarget.blur(); startReload(); });

// W1: Space / R で preventDefault してボタン誤爆を防ぐ
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); isFiring = true; }
  if (e.code === 'KeyR') { e.preventDefault(); startReload(); }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') { e.preventDefault(); isFiring = false; }
});

// C2 & 音: アプリ切り替え・非表示時に射撃を解除、復帰時にAudioContext再開
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    isFiring = false;
    fireTouchId = null;
    aimTouchId = null;
    endAim();
    btnFire.classList.remove('active');
  } else {
    SoundEngine.resume();
  }
});

window.addEventListener('resize', () => {
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
});

// --- メインループ ---
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  let delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();
  if (hitstopTimer > 0) { hitstopTimer -= delta; delta *= 0.25; }

  const curStage = GAME_DATA.stages[currentStageIdx] || GAME_DATA.stages[0];
  const stageSpeed = GAME_DATA.player.moveSpeed * (curStage.speedMultiplier || 1.0);
  const baseSpeed = bossRef ? stageSpeed * 0.48 : stageSpeed;
  const moveDist = baseSpeed * delta;
  for (const chunk of chunks) {
    chunk.position.z += moveDist;
    if (chunk.position.z > CHUNK_LENGTH * 1.5) chunk.position.z -= CHUNK_LENGTH * CHUNK_COUNT;
  }

  const rArr = rainPoints.geometry.attributes.position.array;
  const rainSpeed = curStage.id === 2 ? 36 : 22;
  for (let i = 0; i < rainCount; i++) {
    rArr[i * 3 + 1] -= rainSpeed * delta;
    rArr[i * 3 + 2] += moveDist * 0.8;
    if (rArr[i * 3 + 1] < 0) rArr[i * 3 + 1] = 14;
    if (rArr[i * 3 + 2] > 6) rArr[i * 3 + 2] = -50;
  }
  rainPoints.geometry.attributes.position.needsUpdate = true;

  // 主人公ランニングモーション（3Dフォールバック + 画像スプライト共通）
  const runPhase = elapsed * 11;
  leftLeg.hip.rotation.x = Math.sin(runPhase) * 0.65;
  rightLeg.hip.rotation.x = Math.sin(runPhase + Math.PI) * 0.65;
  leftLeg.knee.rotation.x = -Math.max(0, Math.cos(runPhase) * 0.9 + 0.15);
  rightLeg.knee.rotation.x = -Math.max(0, Math.cos(runPhase + Math.PI) * 0.9 + 0.15);
  leftArmGroup.rotation.x = Math.sin(runPhase + Math.PI) * 0.5;
  torsoGroup.rotation.x = 0.12;
  playerGroup.position.y = Math.abs(Math.sin(runPhase)) * 0.09;
  playerGroup.rotation.z = Math.cos(runPhase * 0.5) * 0.03;

  // スプライト表示時の伸縮・射撃反動
  if (playerSpriteRef) {
    const recoil = muzzleFlashTimer > 0 ? 1.04 : 1.0;
    const bobStretch = 1.0 + Math.sin(runPhase * 2) * 0.025;
    playerSpriteRef.scale.set(playerSpriteBaseW * recoil, playerSpriteBaseH * bobStretch, 1);
  }

  // 放置車両のハザードランプ点滅
  const hazardOn = Math.floor(elapsed * 2.2) % 2 === 0;
  for (let i = 0; i < hazardLights.length; i++) {
    hazardLights[i].visible = hazardOn;
  }
  // STAGE 3 緊急封鎖ビーコンライト
  if (curStage.emergencyBeacon) {
    const pulse = (Math.sin(elapsed * 7.5) + 1) * 0.5;
    beaconLight.intensity = 0.25 + pulse * 0.7;
  } else {
    beaconLight.intensity = 0;
  }

  if (screenShake > 0) {
    screenShake -= delta;
    camera.position.x = (Math.random() - 0.5) * screenShake * 1.2;
    camera.position.y = 3.05 + (Math.random() - 0.5) * screenShake * 1.2;
  } else {
    camera.position.x = 0;
    camera.position.y = 3.05;
  }

  gunGroup.rotation.y = -(aimX - 0.5) * 1.0;
  gunGroup.rotation.x = -(aimY - 0.42) * 0.75;
  if (muzzleFlashTimer > 0) { muzzleFlashTimer -= delta; muzzleFlash.visible = true; muzzleLight.intensity = 3.0; }
  else { muzzleFlash.visible = false; muzzleLight.intensity = 0; }

  // 遅延連鎖爆発
  for (let i = delayedExplosions.length - 1; i >= 0; i--) {
    delayedExplosions[i].timer -= delta;
    if (delayedExplosions[i].timer <= 0) {
      const ex = delayedExplosions.splice(i, 1)[0];
      explodeBarrel(ex.pos);
    }
  }

  // エフェクト更新
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= delta;
    p.vel.y -= 18 * delta;
    p.mesh.position.addScaledVector(p.vel, delta);
    p.mesh.rotation.x += delta * 6;
    p.mesh.rotation.y += delta * 6;
    if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
  }
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const s = shockwaves[i];
    s.life -= delta;
    const progress = 1 - s.life / s.maxLife;
    const sc = 1 + progress * 8;
    s.mesh.scale.set(sc, sc, 1);
    s.mesh.material.opacity = Math.max(0, 1 - progress);
    if (s.life <= 0) { s.mesh.material.dispose(); scene.remove(s.mesh); shockwaves.splice(i, 1); }
  }
  for (let i = tracers.length - 1; i >= 0; i--) {
    const t = tracers[i];
    t.life -= delta;
    t.line.material.opacity = Math.max(0, t.life / 0.06);
    if (t.life <= 0) {
      t.line.geometry.dispose();
      t.line.material.dispose();
      scene.remove(t.line);
      tracers.splice(i, 1);
    }
  }

  if (gameState === 'PLAYING') {
    lowHpVignette.style.display = hp <= GAME_DATA.player.maxHp * 0.3 ? 'block' : 'none';
    const stage = GAME_DATA.stages[currentStageIdx];

    if (!bossRef) {
      // ノルマを たっせいするまでは ステージの おわり（targetDistance）で きょりを 止める
      const quotaLeft = Math.max(0, stageQuota(stage) - stageKills);
      totalDistance = quotaLeft > 0 ? Math.min(stage.targetDistance - 0.01, totalDistance + moveDist) : totalDistance + moveDist;
      distanceVal.textContent = `${Math.floor(totalDistance)} m`;
      updateRouteBar();
      updateQuota(stage, quotaLeft, totalDistance >= stage.targetDistance - 0.5);
      if (quotaLeft === 0 && totalDistance >= stage.targetDistance) {
        if (stage.hasBoss) spawnEntity(stage.bossType || 'boss');
        else if (currentStageIdx < GAME_DATA.stages.length - 1) applyStage(currentStageIdx + 1);
      }
    }

    if (isReloading) {
      reloadTimer -= delta;
      if (reloadTimer <= 0) {
        isReloading = false;
        ammo = GAME_DATA.player.maxAmmo;
        ammoValEl.textContent = ammo;
        reloadMsgEl.textContent = '';
      }
    }
    if (fireCooldown > 0) fireCooldown -= delta;
    if (isFiring && fireCooldown <= 0) performShot();

    if (comboTimer > 0) {
      comboTimer -= delta;
      if (comboTimer <= 0) { combo = 0; comboVal.style.opacity = '0'; }
    }

    enemySpawnTimer -= delta;
    if (enemySpawnTimer <= 0) {
      const pool = stage.pool;
      spawnEntity(pool[Math.floor(Math.random() * pool.length)]);
      enemySpawnTimer = bossRef ? stage.spawnInterval * 1.85 : stage.spawnInterval;
    }

    // 敵の弾の移動
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.position.z += pr.userData.speed * delta;
      if (pr.position.z > 2.2) {
        takeDamage(GAME_DATA.enemies.ranged.damage);
        removeProjectile(pr);
      }
    }

    // 敵の移動・攻撃（C3: 速度下限と画面外削除）
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      const d = e.userData;
      if (isBossType(d.type)) {
        const swaySpeed = bossPhase2 ? 1.25 : 0.9;
        e.position.x = Math.sin(elapsed * swaySpeed) * 2.6;

        if (bossTelegraphTimer > 0) {
          bossTelegraphTimer -= delta;
          if (d.coreMat) d.coreMat.color.setHex(Math.floor(elapsed * 20) % 2 === 0 ? 0xffffff : 0xff2a6d);
          if (bossTelegraphTimer <= 0) {
            takeDamage(bossSpec().damage);
            bossAttackTimer = bossSpec().attackInterval;
            bossTelegraphHits = 0;
          }
        } else {
          if (d.coreMat) d.coreMat.color.setHex(0xffd166);
          bossAttackTimer -= delta;
          if (bossAttackTimer <= 0) {
            bossTelegraphTimer = bossSpec().telegraphDuration;
            bossTelegraphHits = 0;
            showBanner('弱点を撃って攻撃を止めろ！', 1000);
          }
        }
      } else {
        const moveSpd = Math.max(1.5, baseSpeed + d.speedOffset);
        e.position.z += moveSpd * delta;

        if (GAME_DATA.enemies[d.type]?.isRanged && e.position.z > -42 && e.position.z < -6) {
          d.attackTimer -= delta;
          if (d.attackTimer <= 0) {
            spawnProjectile(e.position);
            d.attackTimer = 3.2;
          }
        }
        if (e.position.z > 2.2 || e.position.z < -70) {
          if (e.position.z > 2.2 && d.type !== 'barrel' && d.type !== 'medkit') {
            takeDamage(GAME_DATA.enemies[d.type].damage);
          }
          removeEnemy(e);
          continue;
        }
      }
      // ゾンビのスプライト揺れ・歩きアニメーション
      if (d.type === 'normal' || d.type === 'elder' || d.type === 'stage2_normal' || d.type === 'stage3_normal') {
        e.rotation.z = Math.sin(elapsed * 5.2 + e.id) * 0.09;
        e.position.y = Math.abs(Math.sin(elapsed * 5.2 + e.id)) * 0.08;
      } else if (d.type === 'fast' || d.type === 'woman') {
        e.rotation.z = Math.sin(elapsed * 14 + e.id) * 0.14;
        e.position.y = Math.abs(Math.sin(elapsed * 14 + e.id)) * 0.16;
      } else if (d.type === 'ranged') {
        e.position.y = Math.sin(elapsed * 3.5 + e.id) * 0.07;
      } else if (d.type === 'boss' || d.type === 'stage3_boss') {
        e.rotation.z = Math.sin(elapsed * 2.2) * 0.04;
        e.position.y = Math.abs(Math.sin(elapsed * 4.4)) * 0.14;
      }
      if (d.hitFlash > 0) {
        d.hitFlash -= delta;
        d.bodyMat.color.setHex(0xff2a6d);
      } else {
        d.bodyMat.color.setHex(d.baseColor);
      }
    }

    // Raycaster判定（見えないヒットボックス + ボス弱点 + 敵の弾）
    hitMeshes.length = 0;
    for (const e of enemies) {
      if (e.userData.hitMeshes) hitMeshes.push(...e.userData.hitMeshes);
    }
    for (const pr of projectiles) {
      if (pr.userData.hitMeshes) hitMeshes.push(...pr.userData.hitMeshes);
    }
    ndcPointer.x = aimX * 2 - 1;
    ndcPointer.y = -(aimY * 2 - 1);
    raycaster.setFromCamera(ndcPointer, camera);
    const intersects = raycaster.intersectObjects(hitMeshes, false);

    if (intersects.length > 0) {
      const hitObj = intersects[0].object;
      lockedEnemy = hitObj.userData.root;
      lockedWeakpoint = Boolean(hitObj.userData.isWeakpoint);
      lockedHitPoint = intersects[0].point.clone();
      reticleEl.classList.add('locked');
    } else {
      lockedEnemy = null;
      lockedWeakpoint = false;
      lockedHitPoint = null;
      reticleEl.classList.remove('locked');
    }
  }

  renderer.render(scene, camera);
}

// W7: 事前読み込み完了後に START ボタンを有効化
preloadAssets().then(() => {
  applyPlayerSpriteIfLoaded();
  applyFrontPhotos();
  buildingTextures.forEach((tex) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.needsUpdate = true;
  });
  btnStart.disabled = false;
  btnStart.textContent = 'START MISSION';
});

animate();
