export const SaveManager = {
    KEY_PREFIX: 'ff1_remake_v3_save_',

    serialize(GameState) {
        return {
            version: 3,
            savedAt: new Date().toLocaleString('id-ID'),
            mapId: GameState.currentMapId,
            activeHeroIndex: GameState.activeHeroIndex,
            gil: GameState.gil,
            inventory: { ...GameState.inventory },
            learnedSpells: [...GameState.learnedSpells],
            storyFlags: { ...GameState.storyFlags },
            unlockedZones: [...GameState.unlockedZones],
            party: GameState.party.map(h => ({
                jobKey: h.jobKey,
                x: Math.round(h.x), y: Math.round(h.y),
                level: h.level, exp: h.exp, nextExp: h.nextExp,
                hp: Math.round(h.hp), maxHp: h.maxHp,
                mp: Math.round(h.mp), maxMp: h.maxMp,
                atk: h.atk, mag: h.mag, def: h.def,
                weapon: h.weapon, armor: h.armor,
                ownedEquip: [...h.ownedEquip]
            }))
        };
    },

    save(slotId, GameState) {
        try {
            localStorage.setItem(this.KEY_PREFIX + slotId, JSON.stringify(this.serialize(GameState)));
            return true;
        } catch (err) {
            console.error('Save failed:', err);
            return false;
        }
    },

    getMeta(slotId) {
        try {
            const raw = localStorage.getItem(this.KEY_PREFIX + slotId);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    },

    load(slotId, GameState) {
        const data = this.getMeta(slotId);
        if (!data) return false;
        GameState.applySaveData(data);
        return true;
    }
};
