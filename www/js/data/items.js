export const SHOP_ITEMS = [
    { id: 'potion',       name: 'Potion',       price: 40,  desc: 'Pulihkan +100 HP hero aktif.' },
    { id: 'ether',        name: 'Ether',        price: 80,  desc: 'Pulihkan +50 MP & hapus Stasis.' },
    { id: 'phoenix_down', name: 'Phoenix Down', price: 120, desc: 'Bangkitkan rekan yang KO/Danger.' },
    { id: 'antidote',     name: 'Antidote',     price: 30,  desc: 'Sembuhkan status Poison.' }
];

export const SHOP_WEAPONS = [
    { id: 'rapier',      name: 'Rapier',        slot: 'weapon', job: 'thief',      price: 90,  bonus: { atk: 7 },  desc: 'Pedang tusuk ringan (Thief +7 ATK)' },
    { id: 'broadsword',  name: 'Broadsword',    slot: 'weapon', job: 'warrior',    price: 140, bonus: { atk: 10 }, desc: 'Pedang baja Cornelia (Warrior +10 ATK)' },
    { id: 'oak_staff',   name: 'Flame Staff',   slot: 'weapon', job: 'black_mage', price: 140, bonus: { mag: 11 }, desc: 'Memperkuat sihir elemen (B. Mage +11 MAG)' },
    { id: 'healing_rod', name: 'Blessed Staff', slot: 'weapon', job: 'white_mage', price: 130, bonus: { mag: 10 }, desc: 'Meningkatkan daya Cure (W. Mage +10 MAG)' }
];

export const SHOP_ARMORS = [
    { id: 'chain_mail',   name: 'Chain Mail',   slot: 'armor', job: 'warrior',    price: 150, bonus: { def: 10, hp: 35 }, desc: 'Zirah rantai ksatria (Warrior +10 DEF, +35 HP)' },
    { id: 'leather_vest', name: 'Ranger Cloak', slot: 'armor', job: 'thief',      price: 110, bonus: { def: 7,  hp: 20 }, desc: 'Jubah ringan (Thief +7 DEF, +20 HP)' },
    { id: 'arcane_robe',  name: 'Arcane Robe',  slot: 'armor', job: 'black_mage', price: 120, bonus: { def: 6,  mp: 25 }, desc: 'Jubah tenun mana (B. Mage +6 DEF, +25 MP)' },
    { id: 'cleric_robe',  name: 'Cleric Robe',  slot: 'armor', job: 'white_mage', price: 120, bonus: { def: 7,  mp: 25 }, desc: 'Jubah berkah putih (W. Mage +7 DEF, +25 MP)' }
];

export const ALL_SPELLS = [
    // Black Magic (Lv1 Cornelia Shop)
    { id: 'fire',     school: 'black', name: 'FIRE (AoE)',    price: 100, mp: 18, type: 'dmg',  color: '#ff6622', radius: 34, mult: 1.85, desc: 'Bola api meledak ke area musuh.' },
    { id: 'blizzard', school: 'black', name: 'BLIZZARD',      price: 100, mp: 16, type: 'dmg',  color: '#60a5fa', radius: 28, mult: 1.60, desc: 'Kristal es menembus pertahanan musuh.' },
    { id: 'thunder',  school: 'black', name: 'THUNDER',       price: 120, mp: 22, type: 'bolt', color: '#facc15', radius: 20, mult: 2.25, desc: 'Sambaran petir instan ber-damage tinggi.' },
    // White Magic (Lv1 Cornelia Shop)
    { id: 'cure',     school: 'white', name: 'CURE (Party)',  price: 100, mp: 20, type: 'heal', color: '#34eb64', mult: 2.2,  desc: 'Memulihkan HP seluruh anggota Party.' },
    { id: 'dia',      school: 'white', name: 'DIA (Holy)',    price: 100, mp: 18, type: 'bolt', color: '#fef08a', radius: 26, mult: 1.9,  desc: 'Cahaya suci penghancur monster kegelapan.' },
    { id: 'protect',  school: 'white', name: 'PROTECT',       price: 110, mp: 18, type: 'buff', color: '#38bdf8', mult: 1.0,  desc: 'Pulihkan MP kecil & beri perisai (+DEF sementara).' }
];
