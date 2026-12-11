import { GameState } from '../core/state.js';
import { AudioEngine } from '../core/audio.js';
import { SaveManager } from '../core/save.js';
import { SHOP_ITEMS, SHOP_WEAPONS, SHOP_ARMORS, ALL_SPELLS } from '../data/items.js';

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
        const titles = {
            inn: 'CORNELIA INN',
            clinic: 'KLINIK / SANCTUARY',
            item: 'TOKO ITEM CORNELIA',
            weapon: 'TOKO SENJATA CORNELIA',
            armor: 'TOKO ZIRAH CORNELIA',
            white_magic: 'TOKO WHITE MAGIC (LV.1)',
            black_magic: 'TOKO BLACK MAGIC (LV.1)'
        };

        let bodyHtml = '';

        if (this.mode === 'inn') {
            bodyHtml = `
                <div class="ff-card">Istirahat semalam untuk pulihkan <b>100% HP & MP</b> seluruh Party dan otomatis menyimpan permainan (Auto-Save).</div>
                <button class="ff-item-btn" id="btnRestInn" ${GameState.gil >= 30 ? '' : 'disabled'}>
                    <span>MENGINAP & AUTO-SAVE</span><span class="ff-cost">30 GIL</span>
                </button>
            `;
        } else if (this.mode === 'clinic') {
            bodyHtml = `
                <div class="ff-card">Berkah Sanctuary menghidupkan kembali seluruh rekan yang KO dan membersihkan status buruk.</div>
                <button class="ff-item-btn" id="btnClinicHeal" ${GameState.gil >= 40 ? '' : 'disabled'}>
                    <span>BANGKITKAN & PULIHKAN PARTY</span><span class="ff-cost">40 GIL</span>
                </button>
            `;
        } else if (this.mode === 'item') {
            bodyHtml = SHOP_ITEMS.map(it => {
                const owned = GameState.inventory[it.id] || 0;
                return `<button class="ff-item-btn" data-buy-item="${it.id}" ${GameState.gil < it.price ? 'disabled' : ''}>
                    <div><div>${it.name} <span class="stat-eq">(Tas: ${owned})</span></div><span class="ff-sub">${it.desc}</span></div>
                    <span class="ff-cost">${it.price}G</span>
                </button>`;
            }).join('');
        } else if (this.mode === 'weapon' || this.mode === 'armor') {
            const catalog = this.mode === 'weapon' ? SHOP_WEAPONS : SHOP_ARMORS;
            bodyHtml = catalog.map(eq => {
                const hero = GameState.party.find(h => h.jobKey === eq.job);
                const owned = hero && hero.ownedEquip.includes(eq.id);
                return `<button class="ff-item-btn" data-buy-eq="${eq.id}" ${(owned || GameState.gil < eq.price) ? 'disabled' : ''}>
                    <div>
                        <div>${eq.name} ${owned ? '<span class="stat-eq">[TERPASANG]</span>' : '<span class="stat-up">▲ UPGRADE</span>'}</div>
                        <span class="ff-sub">${eq.desc}</span>
                    </div>
                    <span class="ff-cost">${owned ? 'MILIK' : eq.price + 'G'}</span>
                </button>`;
            }).join('');
        } else if (this.mode === 'white_magic' || this.mode === 'black_magic') {
            const school = this.mode === 'white_magic' ? 'white' : 'black';
            const spells = ALL_SPELLS.filter(s => s.school === school);
            bodyHtml = spells.map(sp => {
                const learned = GameState.learnedSpells.includes(sp.id);
                return `<button class="ff-item-btn" data-buy-spell="${sp.id}" ${(learned || GameState.gil < sp.price) ? 'disabled' : ''}>
                    <div>
                        <div>${sp.name} ${learned ? '<span class="stat-eq">[DIPELAJARI]</span>' : '<span class="stat-up">★ BARU</span>'}</div>
                        <span class="ff-sub">${sp.desc} (${sp.mp} MP)</span>
                    </div>
                    <span class="ff-cost">${learned ? 'MILIK' : sp.price + 'G'}</span>
                </button>`;
            }).join('');
        }

        this.overlay.innerHTML = `
            <div class="ff-window">
                <div class="ff-header">
                    <span>${titles[this.mode] || 'TOKO'} — ${GameState.gil} GIL</span>
                    <button class="ff-close" id="btnCloseShop">TUTUP</button>
                </div>
                <div class="ff-list">${bodyHtml}</div>
            </div>
        `;

        this.overlay.querySelector('#btnCloseShop').onclick = () => this.close();

        const restBtn = this.overlay.querySelector('#btnRestInn');
        if (restBtn) restBtn.onclick = () => {
            if (GameState.gil < 30) return;
            GameState.gil -= 30;
            GameState.party.forEach(h => { h.hp = h.maxHp; h.mp = h.maxMp; h.stasisTimer = 0; h.state = 'IDLE'; });
            SaveManager.save('auto', GameState);
            AudioEngine.play('heal');
            GameState.showToast('HP/MP Pulih Penuh & Auto-Save!');
            this.close();
        };

        const clinicBtn = this.overlay.querySelector('#btnClinicHeal');
        if (clinicBtn) clinicBtn.onclick = () => {
            if (GameState.gil < 40) return;
            GameState.gil -= 40;
            GameState.party.forEach(h => { if (h.state === 'KO' || h.state === 'DANGER') h.state = 'IDLE'; h.hp = h.maxHp; });
            AudioEngine.play('heal');
            GameState.showToast('Seluruh Party dibangkitkan & pulih!');
            this.close();
        };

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
                const eq = [...SHOP_WEAPONS, ...SHOP_ARMORS].find(x => x.id === btn.dataset.buyEq);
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

        this.overlay.querySelectorAll('[data-buy-spell]').forEach(btn => {
            btn.onclick = () => {
                const sp = ALL_SPELLS.find(x => x.id === btn.dataset.buySpell);
                if (!sp || GameState.learnedSpells.includes(sp.id) || GameState.gil < sp.price) return;
                GameState.gil -= sp.price;
                GameState.learnedSpells.push(sp.id);
                AudioEngine.play('levelup');
                GameState.showToast(`Sihir ${sp.name} dipelajari! (Cek menu CMD)`);
                this.render();
            };
        });
    }
};
