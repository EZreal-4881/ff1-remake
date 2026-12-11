export const AudioEngine = {
    ctx: null,

    init() {
        const unlock = () => this._startCtx();
        window.addEventListener('pointerdown', unlock, { once: true });
        window.addEventListener('keydown', unlock, { once: true });
    },

    _startCtx() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
    },

    play(soundName) {
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        const now = this.ctx.currentTime;

        const tones = {
            attack: ['triangle', 420, 110, 0.10, 0.22],
            hit:    ['sawtooth', 160, 45,  0.09, 0.28],
            hurt:   ['square',   120, 60,  0.14, 0.22],
            dodge:  ['sine',     240, 620, 0.13, 0.16],
            warp:   ['sawtooth', 750, 1650,0.16, 0.18],
            magic:  ['triangle', 320, 960, 0.22, 0.20],
            heal:   ['sine',     523, 1046,0.28, 0.18],
            switch: ['sine',     540, 720, 0.12, 0.14],
            menu:   ['square',   660, 880, 0.06, 0.10]
        };

        const cfg = tones[soundName];
        if (!cfg) return;
        osc.type = cfg[0];
        osc.frequency.setValueAtTime(cfg[1], now);
        osc.frequency.exponentialRampToValueAtTime(cfg[2], now + cfg[3]);
        gain.gain.setValueAtTime(cfg[4], now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + cfg[3]);
        osc.start(now);
        osc.stop(now + cfg[3]);
    }
};
