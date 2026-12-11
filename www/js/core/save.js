export const SaveManager = {
    KEY_PREFIX: 'ff1_remake_save_',

    serialize(GameState) {
        return {
            version: 2,
            savedAt: new Date().toLocaleString('id-ID'),
            mapId: GameState.currentMapId,
            activeHeroIndex: GameState.activeHeroIndex,
            gil: GameState.gil,
            inventory: { ...GameState.inventory },
            storyFlags: { ...GameState.storyFlags },
            unlockedZones: [...GameState.unlockedZones],
            party: GameState.party.map(h => ({
                jobKey: h.jobKey,
                x: Math.round(h.x),
                y: Math.round(h.y),
                level: h.level,
                exp: h.exp,
                nextExp: h.nextExp,
                hp: Math.round(h.hp),
                maxHp: h.maxHp,
                mp: Math.round(h.mp),
                maxMp: h.maxMp,
                atk: h.atk,
                mag: h.mag,
                def: h.def,
                weapon: h.weapon,
                armor: h.armor,
                ownedEquip: [...h.ownedEquip]
            }))
        };
    },

    save(slotId, GameState) {
        try {
            const payload = this.serialize(GameState);
            localStorage.setItem(this.KEY_PREFIX + slotId, JSON.stringify(payload));
            return true;
        } catch (err) {
            console.error('Save failed:', err);
            return false;
        }
    },

    getMeta(slotId) {
        try {
            const raw = localStorage.getItem(this.KEY_PREFIX + slotId);
            if (!raw) return null;
            return JSON.parse(raw);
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
