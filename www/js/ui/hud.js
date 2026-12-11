import { GameState } from '../core/state.js';

export const HUD = {
    update() {
        for (let i = 0; i < GameState.party.length; i++) {
            const m = GameState.party[i];
            const el = document.getElementById(`hud-${i}`);
            if (!el) continue;

            el.classList.toggle('active', i === GameState.activeHeroIndex);
            el.classList.toggle('danger', m.state === 'DANGER');
            el.classList.toggle('ko', m.state === 'KO');
            el.classList.toggle('stasis', m.stasisTimer > 0);

            const hpFill = document.getElementById(`hp-${i}`);
            const mpFill = document.getElementById(`mp-${i}`);
            if (hpFill) hpFill.style.width = `${(m.hp / m.maxHp) * 100}%`;
            if (mpFill) mpFill.style.width = `${(m.mp / m.maxMp) * 100}%`;
        }
    }
};
