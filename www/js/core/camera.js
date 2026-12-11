import { GameState } from './state.js';

export const Camera = {
    x: 240,
    y: 135,
    shakeDuration: 0,
    shakeIntensity: 0,

    snapToHero() {
        const target = GameState.getActiveHero();
        if (!target) return;
        this.x = target.x;
        this.y = target.y;
        this.clamp();
    },

    clamp() {
        const map = GameState.mapData;
        if (!map) return;
        const mapW = map.cols * 16;
        const mapH = map.rows * 16;
        const halfW = 240;
        const halfH = 135;

        if (mapW <= 480) this.x = mapW / 2;
        else this.x = Math.max(halfW, Math.min(mapW - halfW, this.x));

        if (mapH <= 270) this.y = mapH / 2;
        else this.y = Math.max(halfH, Math.min(mapH - halfH, this.y));
    },

    update(dt) {
        const target = GameState.getActiveHero();
        if (!target) return;

        this.x += (target.x - this.x) * Math.min(1, dt * 8);
        this.y += (target.y - this.y) * Math.min(1, dt * 8);
        this.clamp();

        if (this.shakeDuration > 0) {
            this.shakeDuration -= dt;
            this.x += (Math.random() - 0.5) * this.shakeIntensity;
            this.y += (Math.random() - 0.5) * this.shakeIntensity;
        }
    },

    shake(duration, intensity) {
        this.shakeDuration = Math.max(this.shakeDuration, duration);
        this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }
};
