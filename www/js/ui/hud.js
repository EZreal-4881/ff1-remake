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

            const lvEl = document.getElementById(`lv-${i}`);
            if (lvEl) lvEl.textContent = `Lv${m.level}`;

            const hpFill = document.getElementById(`hp-${i}`);
            const mpFill = document.getElementById(`mp-${i}`);
            if (hpFill) hpFill.style.width = `${(m.hp / m.maxHp) * 100}%`;
            if (mpFill) mpFill.style.width = `${(m.mp / m.maxMp) * 100}%`;
        }

        const gilEl = document.getElementById('gilCounter');
        if (gilEl) gilEl.textContent = `${GameState.gil} GIL`;

        const isSafe = GameState.mapData?.safeZone;
        const actBtns = document.getElementById('actionButtons');
        const btnCmd = document.getElementById('btnTactical');
        const btnInt = document.getElementById('btnInteract');
        const hero = GameState.getActiveHero();

        if (actBtns) actBtns.style.display = isSafe ? 'none' : 'flex';
        if (btnCmd) btnCmd.style.display = isSafe ? 'none' : 'inline-block';

        if (btnInt && hero) {
            const nearNpc = GameState.getNearestNpc(hero.x, hero.y, 34);
            const nearDanger = GameState.party.find(
                p => p !== hero && p.state === 'DANGER' && Math.hypot(p.x - hero.x, p.y - hero.y) < 30
            );
            const showInteract = isSafe || Boolean(nearNpc) || Boolean(nearDanger);
            btnInt.classList.toggle('visible', showInteract);
            if (!isSafe && showInteract) {
                btnInt.style.right = '148px';
                btnInt.style.bottom = '20px';
                btnInt.textContent = nearDanger ? 'TOLONG' : 'CEK';
            } else {
                btnInt.style.right = '28px';
                btnInt.style.bottom = '24px';
                btnInt.textContent = nearNpc ? 'BICARA' : 'CEK';
            }
        }
    }
};
