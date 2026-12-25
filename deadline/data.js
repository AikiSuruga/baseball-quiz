// ==========================================
// DEADLINE: 000 - Game Data Configuration
// ==========================================

const GAME_DATA = {
  player: {
    maxHp: 100,
    maxAmmo: 24,
    reloadTime: 1.0,
    fireRate: 0.125,
    moveSpeed: 16.5
  },

  enemies: {
    normal: {
      name: '通常ゾンビ',
      hp: 3,
      score: 100,
      damage: 15,
      speedOffset: -4.2,
      color: 0x5c8057,
      scale: 1.0,
      isRanged: false
    },
    elder: {
      name: '高齢ゾンビ',
      hp: 2,
      score: 110,
      damage: 12,
      speedOffset: -5.5,
      color: 0x8b7e66,
      scale: 0.96,
      isRanged: false
    },
    woman: {
      name: '女性ゾンビ',
      hp: 2,
      score: 160,
      damage: 14,
      speedOffset: 1.8,
      color: 0xb5894c,
      scale: 0.95,
      isRanged: false
    },
    fast: {
      name: '高速ゾンビ',
      hp: 2,
      score: 150,
      damage: 13,
      speedOffset: 2.2,
      color: 0x3b6e6c,
      scale: 0.9,
      isRanged: false
    },
    ranged: {
      name: '遠距離ゾンビ',
      hp: 4,
      score: 220,
      damage: 16,
      speedOffset: -5.2,
      color: 0x7b3f61,
      scale: 1.08,
      projectileSpeed: 18.0,
      isRanged: true
    },
    stage2_normal: {
      name: '作業員ゾンビ',
      hp: 3,
      score: 130,
      damage: 16,
      speedOffset: -3.2,
      color: 0x4b6377,
      scale: 1.02,
      isRanged: false
    },
    stage2_ranged: {
      name: '変異スーツゾンビ',
      hp: 4,
      score: 240,
      damage: 17,
      speedOffset: -4.8,
      color: 0x3f88c5,
      scale: 1.08,
      projectileSpeed: 18.5,
      isRanged: true
    },
    stage3_normal: {
      name: 'レンジャーゾンビ',
      hp: 4,
      score: 180,
      damage: 17,
      speedOffset: -1.8,
      color: 0x5c7457,
      scale: 1.05,
      isRanged: false
    },
    stage3_boss: {
      name: '変異体タイラント（最終形態）',
      hp: 130,
      score: 2500,
      damage: 20,
      speedOffset: 0,
      color: 0x6b1d2f,
      scale: 2.3,
      attackInterval: 3.1,
      telegraphDuration: 1.05,
      cancelHits: 3,
      isRanged: false
    },
    barrel: {
      name: 'ドラム缶',
      hp: 1,
      score: 50,
      damage: 0,
      speedOffset: 0,
      color: 0xd9381e,
      blastRadius: 6.0,
      blastDamage: 5,
      chainDelay: 0.08,
      isRanged: false
    },
    medkit: {
      name: '救急箱',
      hp: 1,
      score: 120,
      damage: 0,
      healAmount: 30,
      speedOffset: 0,
      color: 0x00f5a0,
      isRanged: false
    },
    boss: {
      name: '変異体タイラント',
      hp: 120,
      score: 2500,
      damage: 20,
      speedOffset: 0,
      color: 0x4a2545,
      scale: 2.3,
      attackInterval: 3.1,
      telegraphDuration: 1.05,
      cancelHits: 3,
      isRanged: false
    }
  },

  vehicles: [
    { id: 'prius', name: 'セダン（シルバー）', color: 0x9aa3ad, length: 4.1, width: 1.76, cabinH: 0.52, hasRack: false, hazard: 0xff3b30 },
    { id: 'nv200', name: '商用バン（ダークグレー）', color: 0x3b424c, length: 4.3, width: 1.72, cabinH: 0.78, hasRack: true, hazard: 0xff9f0a },
    { id: 'hiace', name: 'ワンボックス（ホワイト）', color: 0xd8dde3, length: 4.6, width: 1.85, cabinH: 0.96, hasRack: false, hazard: 0xff3b30 },
    { id: 'accord', name: '損傷セダン（ネイビー）', color: 0x22334d, length: 4.2, width: 1.8, cabinH: 0.5, hasRack: false, hazard: 0xff9f0a },
    { id: 'keitruck', name: '軽トラック（イエロー）', color: 0xc99c2a, length: 3.4, width: 1.48, cabinH: 0.72, hasRack: false, hazard: 0xff3b30 }
  ],

  stages: [
    {
      id: 1,
      theme: 'street',
      name: 'STAGE 1 : 繁華街・黄昏',
      skyColor: 0x3a1c2e,
      fogDensity: 0.014,
      targetDistance: 120,
      killsToClear: 16,
      speedMultiplier: 0.95,
      spawnInterval: 1.22,
      rainOpacity: 0.08,
      lightHemiSky: 0xffa47a,
      lightHemiGround: 0x2a1a2e,
      lightHemiIntensity: 1.15,
      lightDirColor: 0xffb370,
      lightDirIntensity: 1.05,
      emergencyBeacon: false,
      pool: ['normal', 'elder', 'woman', 'barrel'],
      hasBoss: false,
      bossType: 'boss'
    },
    {
      id: 2,
      theme: 'building',
      name: 'STAGE 2 : 雑居ビル・閉鎖廊下',
      skyColor: 0x12151a,
      fogDensity: 0.024,
      targetDistance: 240,
      killsToClear: 22,
      speedMultiplier: 1.08,
      spawnInterval: 0.96,
      rainOpacity: 0.0,
      lightHemiSky: 0xb7d4c8,
      lightHemiGround: 0x16191e,
      lightHemiIntensity: 0.95,
      lightDirColor: 0xd9f2e6,
      lightDirIntensity: 0.75,
      emergencyBeacon: false,
      pool: ['stage2_normal', 'elder', 'woman', 'stage2_ranged', 'barrel'],
      hasBoss: false,
      bossType: 'boss'
    },
    {
      id: 3,
      theme: 'park',
      name: 'STAGE 3 : 霧の公園・最終防衛線',
      skyColor: 0x0c1412,
      fogDensity: 0.022,
      targetDistance: 340,
      killsToClear: 26,
      speedMultiplier: 1.18,
      spawnInterval: 0.9,
      rainOpacity: 0.35,
      lightHemiSky: 0x89b8a5,
      lightHemiGround: 0x0b1210,
      lightHemiIntensity: 0.92,
      lightDirColor: 0xbcd0e0,
      lightDirIntensity: 1.1,
      emergencyBeacon: true,
      pool: ['stage3_normal', 'woman', 'fast', 'stage2_ranged', 'barrel'],
      hasBoss: true,
      bossType: 'stage3_boss'
    }
  ]
};
