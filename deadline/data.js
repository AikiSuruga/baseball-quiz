// ==========================================
// DEADLINE: 000 - Game Data Configuration
// ==========================================

const GAME_DATA = {
  player: {
    maxHp: 100,
    maxAmmo: 24,
    reloadTime: 1.1,
    fireRate: 0.13,
    moveSpeed: 14.0
  },

  enemies: {
    normal: {
      name: '通常ゾンビ',
      hp: 3,
      score: 100,
      damage: 15,
      speedOffset: -4.0,
      color: 0x5c8057,
      scale: 1.0
    },
    fast: {
      name: '高速ゾンビ',
      hp: 2,
      score: 150,
      damage: 12,
      speedOffset: 1.5,
      color: 0x3b6e6c,
      scale: 0.9
    },
    ranged: {
      name: '遠距離ゾンビ',
      hp: 4,
      score: 220,
      damage: 16,
      speedOffset: -5.0,
      color: 0x7b3f61,
      scale: 1.08,
      projectileSpeed: 16.0
    },
    barrel: {
      name: 'ドラム缶',
      hp: 1,
      score: 50,
      damage: 0,
      speedOffset: 0,
      color: 0xd9381e,
      blastRadius: 6.0,   // 道幅10に対して適切な範囲へ縮小
      blastDamage: 5,
      chainDelay: 0.08    // 連鎖爆発の遅延(秒)
    },
    medkit: {
      name: '救急箱',
      hp: 1,
      score: 120,
      damage: 0,
      healAmount: 30,
      speedOffset: 0,
      color: 0x00f5a0
    },
    boss: {
      name: '変異体タイラント',
      hp: 130,            // 55 -> 130 に強化
      score: 2500,
      damage: 20,
      speedOffset: 0,
      color: 0x4a2545,
      scale: 2.3,
      attackInterval: 3.4,
      telegraphDuration: 1.1, // 攻撃前の予告時間(秒)
      cancelHits: 3           // 予告中に弱点へ当てて止める回数
    }
  },

  stages: [
    {
      id: 1,
      name: 'STAGE 1 : 繁華街・大通り',
      skyColor: 0x2a1830,
      fogDensity: 0.016,
      targetDistance: 250,
      spawnInterval: 1.5,
      pool: ['normal', 'normal', 'normal', 'barrel'],
      hasBoss: false
    },
    {
      id: 2,
      name: 'STAGE 2 : 高架下・路地裏',
      skyColor: 0x111524,
      fogDensity: 0.02,
      targetDistance: 500,
      spawnInterval: 1.2,
      pool: ['normal', 'fast', 'fast', 'ranged', 'barrel'],
      hasBoss: false
    },
    {
      id: 3,
      name: 'STAGE 3 : 中央交差点・防衛線',
      skyColor: 0x1f0c14,
      fogDensity: 0.019,
      targetDistance: 750,
      spawnInterval: 1.35,
      pool: ['normal', 'fast', 'ranged', 'barrel'],
      hasBoss: true
    }
  ]
};
