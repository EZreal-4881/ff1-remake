import { GameState, calcDamage } from '../core/state.js';
import { AudioEngine } from '../core/audio.js';
import { Camera } from '../core/camera.js';

const SPELLS = [
    { id: 'fire',     name: 'FIRE (AoE)',    mp: 18, type: 'dmg',  color: '#ff6622', radius: 34, mult: 1.8 },
    { id: 'blizzard', name: 'BLIZZARD',      mp: 16, type: 'dmg',  color: '#60a5fa', radius: 28, mult: 1.5 },
    { id: 'thunder',  name: 'THUNDER',       mp: 22, type: 'bolt', color: '#facc15', radius: 20, mult: 2.2 },
    { id: 'cure',     name: 'CURE (Party)',  mp: 20, type: 'heal', color: '#34eb64', mult: 2.2 }
];

const ITEMS = [
    { id: 'potion',       name: 'POTION (+100 HP)' },
    { id: 'ether',        name: 'ETHER (+50 MP)' },
    { id: 'phoenix_down', name: 'PHOENIX DOWN (Revive)' }
];

export const TacticalMenu = {
    tab: 'magic',
    overlay: null,

    init() {
        const ui = document.getElementById('uiOverlay');
        this.overlay = document.createElement('div');
        this.overlay.id = 'tacticalOverlay';
        ui.appendChild(this.overlay);

        const btnCmd = document.getElementById('btnTactical');
        if (btnCmd) {
            btnCmd.addEventListener('click', () => this.toggle());
        }
    },

    toggle() {
        if (GameState.tacticalOpen) this.close();
        else this.open();
    },

    open() {
        GameState.tacticalOpen = true;
        GameState.timeScale = 0.08;
        AudioEngine.play('menu');
        this.render();
        this.overlay.classList.add('open');
    },

    close() {
        GameState.tacticalOpen = false;
        GameState.timeScale = 1.0;
        this.overlay.classList.remove('open');
    },

    render() {
        const hero = GameState.getActiveHero();
        const listHtml = this.tab === 'magic'
            ? SPELLS.map(s => {
                const disabled = hero.mp < s.mp || hero.stasisTimer > 0;
                return `<button class="ff-item-btn" data-action="spell" data-id="${s.id}" ${disabled ? 'disabled' : ''}>
                    <span>${s.name}</span><span class="ff-cost">${s.mp} MP</span>
                </button>`;
            }).join('')
            : ITEMS.map(it => {
                const qty = GameState.inventory[it.id] || 0;
                return `<button class="ff-item-btn" data-action="item" data-id="${it.id}" ${qty <= 0 ? 'disabled' : ''}>
                    <span>${it.name}</span><span class="ff-cost">x${qty}</span>
                </button>`;
            }).join('');

        this.overlay.innerHTML = `
            <div class="ff-window">
                <div class="ff-header">
                    <span>TACTICAL CMD — ${hero.name}</span>
                    <button class="ff-close" id="btnCloseTac">TUTUP</button>
                </div>
                <div class="ff-tabs">
                    <button class="ff-tab ${this.tab === 'magic' ? 'active' : ''}" data-tab="magic">MAGIC</button>
                    <button class="ff-tab ${this.tab === 'item' ? 'active' : ''}" data-tab="item">ITEM</button>
                </div>
                <div class="ff-list">${listHtml}</div>
            </div>
        `;

        this.overlay.querySelector('#btnCloseTac').onclick = () => this.close();
        this.overlay.querySelectorAll('.ff-tab').forEach(btn => {
            btn.onclick = () => { this.tab = btn.dataset.tab; AudioEngine.play('menu'); this.render(); };
        });
        this.overlay.querySelectorAll('.ff-item-btn').forEach(btn => {
            btn.onclick = () => this.execute(btn.dataset.action, btn.dataset.id);
        });
    },

    execute(action, id) {
        const hero = GameState.getActiveHero();

        if (action === 'spell') {
            const sp = SPELLS.find(s => s.id === id);
            if (!sp || !hero.spendMp(sp.mp)) return;

            if (sp.type === 'heal') {
                const amt = Math.round((hero.mag + 15) * sp.mult);
                GameState.party.forEach(p => {
                    if (p.state !== 'KO') {
                        p.heal(amt);
                        GameState.spawnSlashEffect(p.x, p.y - 8, sp.color, 16);
                    }
                });
                AudioEngine.play('heal');
            } else if (sp.type === 'bolt') {
                const target = GameState.getNearestEnemy(hero.x, hero.y, 260);
                if (target) {
                    const dmg = calcDamage(hero.mag + 14, sp.mult, target.def);
                    target.takeDamage(dmg);
                    GameState.spawnSlashEffect(target.x, target.y - 10, sp.color, 22);
                    AudioEngine.play('magic');
                    Camera.shake(0.15, 5);
                }
            } else {
                const target = GameState.getNearestEnemy(hero.x, hero.y, 260);
                if (target) {
                    const dmg = calcDamage(hero.mag + 12, sp.mult, target.def);
                    GameState.spawnProjectile(hero.x, hero.y - 10, target, 190, sp.color, dmg, sp.radius);
                    AudioEngine.play('magic');
                }
            }
        } else if (action === 'item') {
            if ((GameState.inventory[id] || 0) <= 0) return;
            if (id === 'potion') {
                hero.heal(100);
                GameState.inventory.potion--;
                AudioEngine.play('heal');
            } else if (id === 'ether') {
                hero.stasisTimer = 0;
                hero.mp = Math.min(hero.maxMp, hero.mp + 50);
                GameState.spawnText(hero.x, hero.y - 24, '+50 MP', '#38bdf8');
                GameState.inventory.ether--;
                AudioEngine.play('heal');
            } else if (id === 'phoenix_down') {
                const fallen = GameState.party.find(p => p.state === 'KO' || p.state === 'DANGER');
                if (fallen) {
                    fallen.heal(Math.round(fallen.maxHp * 0.5), true);
                    GameState.inventory.phoenix_down--;
                    AudioEngine.play('heal');
                }
            }
        }
        this.close();
    }
};
