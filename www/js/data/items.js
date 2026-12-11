export const SHOP_ITEMS = [
    { id: 'potion',       name: 'Potion',       price: 40,  desc: 'Pulihkan +100 HP hero aktif.' },
    { id: 'ether',        name: 'Ether',        price: 80,  desc: 'Pulihkan +50 MP & hapus Stasis.' },
    { id: 'phoenix_down', name: 'Phoenix Down', price: 120, desc: 'Bangkitkan rekan yang KO/Danger.' },
    { id: 'antidote',     name: 'Antidote',     price: 30,  desc: 'Sembuhkan status Poison.' }
];

export const SHOP_EQUIP = [
    { id: 'broadsword',  name: 'Broadsword',     slot: 'weapon', job: 'warrior',    price: 140, bonus: { atk: 10 }, desc: 'Pedang baja Cornelia (Warrior +10 ATK)' },
    { id: 'scimitar',    name: 'Scimitar',       slot: 'weapon', job: 'thief',      price: 130, bonus: { atk: 9  }, desc: 'Bilahan ringan cepat (Thief +9 ATK)' },
    { id: 'oak_staff',   name: 'Flame Staff',    slot: 'weapon', job: 'black_mage', price: 150, bonus: { mag: 11 }, desc: 'Memperkuat sihir api (B. Mage +11 MAG)' },
    { id: 'healing_rod', name: 'Blessed Staff',  slot: 'weapon', job: 'white_mage', price: 140, bonus: { mag: 10 }, desc: 'Meningkatkan daya Cure (W. Mage +10 MAG)' },
    { id: 'chain_mail',  name: 'Chain Mail',     slot: 'armor',  job: 'warrior',    price: 160, bonus: { def: 10, hp: 35 }, desc: 'Zirah rantai (Warrior +10 DEF, +35 HP)' },
    { id: 'travel_cloak',name: 'Ranger Cloak',   slot: 'armor',  job: 'thief',      price: 120, bonus: { def: 7,  hp: 20 }, desc: 'Jubah ringan (Thief +7 DEF, +20 HP)' },
    { id: 'silk_robe',   name: 'Arcane Robe',    slot: 'armor',  job: 'black_mage', price: 130, bonus: { def: 6,  mp: 25 }, desc: 'Jubah tenun mana (B. Mage +6 DEF, +25 MP)' },
    { id: 'cleric_robe', name: 'Cleric Robe',    slot: 'armor',  job: 'white_mage', price: 130, bonus: { def: 7,  mp: 25 }, desc: 'Jubah berkah (W. Mage +7 DEF, +25 MP)' }
];
