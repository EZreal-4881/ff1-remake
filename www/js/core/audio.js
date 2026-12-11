export const AudioEngine = {
    ctx: null,
    sfxEnabled: true,
    bgmEnabled: true,
    bgmMode: 'overworld',
    bgmTimer: null,
    bgmStep: 0,

    init() {
        const unlock = () => {
            this._startCtx();
            this.startBgmLoop();
        };
        window.addEventListener('pointerdown', unlock, { once: true });
        window.addEventListener('keydown', unlock, { once: true });
    },

    _startCtx() {
        if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
    },

    setBgmMode(mode) {
        if (this.bgmMode !== mode) {
            this.bgmMode = mode;
            this.bgmStep = 0;
        }
    },

    startBgmLoop() {
        if (this.bgmTimer) return;
        const melodies = {
            overworld: [261.6, 293.7, 329.6, 392.0, 440.0, 392.0, 329.6, 293.7],
            town:      [261.6, 329.6, 392.0, 523.3, 392.0, 329.6, 293.7, 392.0],
            castle:    [220.0, 261.6, 329.6, 293.7, 261.6, 246.9, 220.0, 196.0],
            battle:    [329.6, 329.6, 392.0, 440.0, 392.0, 349.2, 329.6, 293.7]
        };

        this.bgmTimer = setInterval(() => {
            if (!this.ctx || !this.bgmEnabled || this.ctx.state !== 'running') return;
            const seq = melodies[this.bgmMode] || melodies.town;
            const freq = seq[this.bgmStep % seq.length];
            this.bgmStep++;

            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = this.bgmMode === 'battle' ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(freq, now);
            const vol = this.bgmMode === 'battle' ? 0.032 : 0.024;
            gain.gain.setValueAtTime(vol, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.35);
        }, 420);
    },

    play(soundName) {
        if (!this.ctx || !this.sfxEnabled) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        const now = this.ctx.currentTime;

        const tones = {
            attack:  ['triangle', 420, 110,  0.10, 0.20],
            hit:     ['sawtooth', 160, 45,   0.09, 0.25],
            hurt:    ['square',   120, 60,   0.14, 0.20],
            dodge:   ['sine',     240, 620,  0.13, 0.15],
            warp:    ['sawtooth', 750, 1650, 0.16, 0.17],
            magic:   ['triangle', 320, 960,  0.22, 0.19],
            heal:    ['sine',     523, 1046, 0.28, 0.17],
            switch:  ['sine',     540, 720,  0.12, 0.14],
            menu:    ['square',   660, 880,  0.06, 0.09],
            coin:    ['sine',     880, 1320, 0.14, 0.16],
            levelup: ['triangle', 523, 1046, 0.40, 0.22],
            alert:   ['square',   780, 520,  0.14, 0.18]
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
