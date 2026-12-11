import { GameState } from '../core/state.js';
import { AudioEngine } from '../core/audio.js';
import { SaveManager } from '../core/save.js';
import { MAPS } from '../data/chapters/ch1_maps.js';

export const PauseMenu = {
    overlay: null,
    tab: 'party',

    init() {
        const ui = document.getElementById('uiOverlay');
        this.overlay = document.createElement('div');
        this.overlay.className = 'modal-overlay';
        ui.appendChild(this.overlay);

        const btn = document.getElementById('btnPause');
        if (btn) btn.addEventListener('click', () => this.open());
    },

    open() {
        if (GameState.modalOpen) return;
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
        let bodyHtml = '';

        if (this.tab === 'party') {
            bodyHtml = GameState.party.map(h => `
                <div class="ff-card">
                    <b>${h.name}</b> — Lv.${h.level} (EXP ${h.exp}/${h.nextExp})<br>
                    HP ${Math.round(h.hp)}/${h.maxHp} | MP ${Math.round(h.mp)}/${h.maxMp}<br>
                    ATK ${h.atk} | MAG ${h.mag} | DEF ${h.def}<br>
                    <span class="ff-sub">Weapon: ${h.weapon} | Armor: ${h.armor}</span>
                </div>
            `).join('');
        } else if (this.tab === 'save') {
            const slots = ['auto', 'slot1', 'slot2', 'slot3'];
            bodyHtml = slots.map(sl => {
                const meta = SaveManager.getMeta(sl);
                const label = sl === 'auto' ? 'AUTO-SAVE' : `SLOT ${sl.slice(-1)}`;
                const info = meta ? `${MAPS[meta.mapId]?.name || meta.mapId} • ${meta.gil}G (${meta.savedAt})` : 'Kosong';
                return `<div class="ff-card" style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <div><b>${label}</b><span class="ff-sub">${info}</span></div>
                    <div style="display:flex;gap:4px;">
                        ${sl !== 'auto' ? `<button class="ff-close" style="background:#1d4ed8;" data-save="${sl}">SAVE</button>` : ''}
                        ${meta ? `<button class="ff-close" style="background:#15803d;" data-load="${sl}">LOAD</button>` : ''}
                    </div>
                </div>`;
            }).join('');
        } else if (this.tab === 'travel') {
            bodyHtml = GameState.unlockedZones.map(zId => {
                const m = MAPS[zId];
                if (!m) return '';
                const cur = zId === GameState.currentMapId;
                return `<button class="ff-item-btn" data-travel="${zId}" ${cur ? 'disabled' : ''}>
                    <span>${m.name}</span>
                    <span class="ff-cost">${cur ? 'DI SINI' : 'PINDAH ▶'}</span>
                </button>`;
            }).join('');
        } else if (this.tab === 'settings') {
            bodyHtml = `
                <button class="ff-item-btn" id="btnTogBgm">
                    <span>Musik Latar (BGM)</span>
                    <span class="ff-cost">${AudioEngine.bgmEnabled ? 'ON' : 'OFF'}</span>
                </button>
                <button class="ff-item-btn" id="btnTogSfx">
                    <span>Efek Suara (SFX)</span>
                    <span class="ff-cost">${AudioEngine.sfxEnabled ? 'ON' : 'OFF'}</span>
                </button>
                <div class="ff-card">
                    <b>FF1 Remake (Milestone 2)</b><br>
                    Kontrol: Joystick kiri, tap potret kiri atas untuk switch 4 hero, tombol CMD untuk Tactical Slow-Mo saat bertarung.
                </div>
            `;
        }

        this.overlay.innerHTML = `
            <div class="ff-window">
                <div class="ff-header">
                    <span>MENU — ${GameState.gil} GIL</span>
                    <button class="ff-close" id="btnClosePause">TUTUP</button>
                </div>
                <div class="ff-tabs">
                    <button class="ff-tab ${this.tab === 'party' ? 'active' : ''}" data-tab="party">PARTY</button>
                    <button class="ff-tab ${this.tab === 'save' ? 'active' : ''}" data-tab="save">SAVE</button>
                    <button class="ff-tab ${this.tab === 'travel' ? 'active' : ''}" data-tab="travel">TRAVEL</button>
                    <button class="ff-tab ${this.tab === 'settings' ? 'active' : ''}" data-tab="settings">AUDIO</button>
                </div>
                <div class="ff-list">${bodyHtml}</div>
            </div>
        `;

        this.overlay.querySelector('#btnClosePause').onclick = () => this.close();
        this.overlay.querySelectorAll('.ff-tab').forEach(btn => {
            btn.onclick = () => { this.tab = btn.dataset.tab; AudioEngine.play('menu'); this.render(); };
        });

        this.overlay.querySelectorAll('[data-save]').forEach(btn => {
            btn.onclick = () => {
                SaveManager.save(btn.dataset.save, GameState);
                AudioEngine.play('coin');
                GameState.showToast('Game berhasil disimpan!');
                this.render();
            };
        });
        this.overlay.querySelectorAll('[data-load]').forEach(btn => {
            btn.onclick = () => {
                SaveManager.load(btn.dataset.load, GameState);
                AudioEngine.play('switch');
                GameState.showToast('Save game dimuat!');
                this.close();
            };
        });
        this.overlay.querySelectorAll('[data-travel]').forEach(btn => {
            btn.onclick = () => {
                AudioEngine.play('warp');
                GameState.loadMap(btn.dataset.travel);
                this.close();
            };
        });

        const bgmBtn = this.overlay.querySelector('#btnTogBgm');
        if (bgmBtn) bgmBtn.onclick = () => { AudioEngine.bgmEnabled = !AudioEngine.bgmEnabled; this.render(); };
        const sfxBtn = this.overlay.querySelector('#btnTogSfx');
        if (sfxBtn) sfxBtn.onclick = () => { AudioEngine.sfxEnabled = !AudioEngine.sfxEnabled; this.render(); };
    }
};
