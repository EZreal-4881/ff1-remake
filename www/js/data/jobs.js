export const jobs = {
    warrior: {
        name: 'WARRIOR',
        role: 'TANK',
        maxHp: 220, maxMp: 50, atk: 26, mag: 8, def: 28,
        speed: 82, attackRange: 22, attackCooldown: 0.35,
        growth: { hp: 28, mp: 6, atk: 4, mag: 1, def: 4 },
        weapon: 'Pedang Besi', armor: 'Zirah Kulit'
    },
    thief: {
        name: 'THIEF',
        role: 'FLANK',
        maxHp: 170, maxMp: 65, atk: 21, mag: 10, def: 16,
        speed: 100, attackRange: 18, attackCooldown: 0.23,
        growth: { hp: 20, mp: 8, atk: 3, mag: 2, def: 2 },
        weapon: 'Belati Tajam', armor: 'Rompi Kulit'
    },
    black_mage: {
        name: 'B. MAGE',
        role: 'RANGED_DPS',
        maxHp: 130, maxMp: 140, atk: 10, mag: 32, def: 12,
        speed: 74, attackRange: 95, attackCooldown: 0.46,
        growth: { hp: 14, mp: 18, atk: 1, mag: 5, def: 2 },
        weapon: 'Tongkat Kayu', armor: 'Jubah Biru'
    },
    white_mage: {
        name: 'W. MAGE',
        role: 'HEALER',
        maxHp: 150, maxMp: 130, atk: 11, mag: 28, def: 15,
        speed: 76, attackRange: 80, attackCooldown: 0.48,
        growth: { hp: 16, mp: 16, atk: 1, mag: 4, def: 2 },
        weapon: 'Tongkat Suci', armor: 'Jubah Putih'
    }
};
