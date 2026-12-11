import { GameState } from '../core/state.js';
import { AudioEngine } from '../core/audio.js';
import { SaveManager } from '../core/save.js';
import { SHOP_ITEMS, SHOP_EQUIP } from '../data/items.js';

export const ShopUI = {
    overlay: null,
    mode: 'item',

    init() {
        const ui = document.getElementById('uiOverlay');
        this.overlay = document.createElement('div');
        this.overlay.className = 'modal-overlay';
        ui.appendChild(this.overlay);
    },

    open(mode = 'item') {
        this.mode = mode;
        GameState.modalOpen = true;
        AudioEngine.play('menu');
        this.render();
        this.overlay.classList.add('open');
    },

    close() {
        GameState.modalOpen = false;
        this.overlay.classList.remove('open');
    },

    render() {
        if (this.mode === 'inn') {
            const canAfford = GameState.gil >= 30;
            this.overlay.innerHTML = `
                <div class="ff-window">
                    <div class="ff-header">
                        <span>CORNELIA INN — ${GameState.gil} GIL</span>
                        <button class="ff-close" id="btnCloseShop">TUTUP</button>
                    </div>
                    <div class="ff-list">
                        <div class="ff-card">
                            Istirahat semalam untuk memulihkan <b>100% HP & MP</b> seluruh Party, membangkitkan rekan KO, dan otomatis menyimpan game (Auto-Save).
                        </div>
                        <button class="ff-item-btn" id="btnRestInn" ${canAfford ? '' : 'disabled'}>
                            <span>MENGINAP & SIMPAN GAME</span>
                            <span class="ff-cost">30 GIL</span>
                        </button>
                    </div>
                </div>
            `;
            this.overlay.querySelector('#btnCloseShop').onclick = () => this.close();
            const restBtn = this.overlay.querySelector('#btnRestInn');
            if (restBtn) {
                restBtn.onclick = () => {
                    if (GameState.gil < 30) return;
                    GameState.gil -= 30;
                    GameState.party.forEach(h => {
                        h.hp = h.maxHp; h.mp = h.maxMp; h.stasisTimer = 0; h.state = 'IDLE';
                    });
                    SaveManager.save('auto', GameState);
                    AudioEngine.play('heal');
                    GameState.showToast('HP/MP Pulih Penuh & Tersimpan!');
                    this.close();
                };
            }
            return;
        }

        const listHtml = this.mode === 'item'
            ? SHOP_ITEMS.map(it => {
                const owned = GameState.inventory[it.id] || 0;
                const dis = GameState.gil < it.price ? 'disabled' : '';
                return `<button class="ff-item-btn" data-buy-item="${it.id}" ${dis}>
                    <div>
                        <div>${it.name} <span class="stat-eq">(Tas: ${owned})</span></div>
                        <span class="ff-sub">${it.desc}</span>
                    </div>
                    <span class="ff-cost">${it.price}G</span>
                </button>`;
            }).join('')
            : SHOP_EQUIP.map(eq => {
                const hero = GameState.party.find(h => h.jobKey === eq.job);
                const owned = hero && hero.ownedEquip.includes(eq.id);
                const dis = (owned || GameState.gil < eq.price) ? 'disabled' : '';
                return `<button class="ff-item-btn" data-buy-eq="${eq.id}" ${dis}>
                    <div>
                        <div>${eq.name} ${owned ? '<span class="stat-eq">[TERPASANG]</span>' : '<span class="stat-up">▲ UPGRADE</span>'}</div>
                        <span class="ff-sub">${eq.desc}</span>
                    </div>
                    <span class="ff-cost">${owned ? 'MILIK' : eq.price + 'G'}</span>
                </button>`;
            }).join('');

        this.overlay.innerHTML = `
            <div class="ff-window">
                <div class="ff-header">
                    <span>TOKO CORNELIA — ${GameState.gil} GIL</span>
                    <button class="ff-close" id="btnCloseShop">TUTUP</button>
                </div>
                <div class="ff-tabs">
                    <button class="ff-tab ${this.mode === 'item' ? 'active' : ''}" data-tab="item">ITEM</button>
                    <button class="ff-tab ${this.mode === 'equip' ? 'active' : ''}" data-tab="equip">WEAPON & ARMOR</button>
                </div>
                <div class="ff-list">${listHtml}</div>
            </div>
        `;

        this.overlay.querySelector('#btnCloseShop').onclick = () => this.close();
        this.overlay.querySelectorAll('.ff-tab').forEach(btn => {
            btn.onclick = () => { this.mode = btn.dataset.tab; AudioEngine.play('menu'); this.render(); };
        });

        this.overlay.querySelectorAll('[data-buy-item]').forEach(btn => {
            btn.onclick = () => {
                const it = SHOP_ITEMS.find(x => x.id === btn.dataset.buyItem);
                if (!it || GameState.gil < it.price) return;
                GameState.gil -= it.price;
                GameState.inventory[it.id] = (GameState.inventory[it.id] || 0) + 1;
                AudioEngine.play('coin');
                GameState.showToast(`Membeli ${it.name}!`);
                this.render();
            };
        });

        this.overlay.querySelectorAll('[data-buy-eq]').forEach(btn => {
            btn.onclick = () => {
                const eq = SHOP_EQUIP.find(x => x.id === btn.dataset.buyEq);
                const hero = GameState.party.find(h => h.jobKey === eq?.job);
                if (!eq || !hero || hero.ownedEquip.includes(eq.id) || GameState.gil < eq.price) return;
                GameState.gil -= eq.price;
                hero.ownedEquip.push(eq.id);
                if (eq.slot === 'weapon') hero.weapon = eq.name;
                if (eq.slot === 'armor') hero.armor = eq.name;
                if (eq.bonus.atk) hero.atk += eq.bonus.atk;
                if (eq.bonus.mag) hero.mag += eq.bonus.mag;
                if (eq.bonus.def) hero.def += eq.bonus.def;
                if (eq.bonus.hp) { hero.maxHp += eq.bonus.hp; hero.hp += eq.bonus.hp; }
                if (eq.bonus.mp) { hero.maxMp += eq.bonus.mp; hero.mp += eq.bonus.mp; }
                AudioEngine.play('levelup');
                GameState.showToast(`${eq.name} terpasang ke ${hero.name}!`);
                this.render();
            };
        });
    }
};
