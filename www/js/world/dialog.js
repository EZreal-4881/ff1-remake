import { GameState } from '../core/state.js';
import { AudioEngine } from '../core/audio.js';

export const Dialog = {
    overlay: null,
    lines: [],
    speaker: '',
    index: 0,
    onDone: null,

    init() {
        const ui = document.getElementById('uiOverlay');
        this.overlay = document.createElement('div');
        this.overlay.id = 'dialogOverlay';
        this.overlay.innerHTML = `
            <div class="dialog-box">
                <div class="dialog-speaker" id="dlgSpeaker"></div>
                <div class="dialog-text" id="dlgText"></div>
                <div class="dialog-hint">Ketuk layar untuk lanjut ▼</div>
            </div>
        `;
        ui.appendChild(this.overlay);
        this.overlay.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            this.next();
        });
    },

    open(speaker, lines, onDone = null) {
        this.speaker = speaker;
        this.lines = Array.isArray(lines) ? lines : [lines];
        this.index = 0;
        this.onDone = onDone;
        GameState.modalOpen = true;
        AudioEngine.play('menu');
        this.render();
        this.overlay.classList.add('open');
    },

    render() {
        document.getElementById('dlgSpeaker').textContent = this.speaker;
        document.getElementById('dlgText').textContent = this.lines[this.index] || '';
    },

    next() {
        AudioEngine.play('menu');
        this.index++;
        if (this.index >= this.lines.length) {
            this.close();
        } else {
            this.render();
        }
    },

    close() {
        this.overlay.classList.remove('open');
        GameState.modalOpen = false;
        const cb = this.onDone;
        this.onDone = null;
        if (cb) cb();
    }
};
