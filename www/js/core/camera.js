import { GameState } from './state.js';

export const Camera = {
    x: 240,
    y: 128,
    shakeDuration: 0,
    shakeIntensity: 0,

    update(dt) {
        const target = GameState.getActiveHero();
        if (!target) return;

        const desiredX = 240 + (target.x - 240) * 0.15;
        const desiredY = 128 + (target.y - 128) * 0.15;
        this.x += (desiredX - this.x) * Math.min(1, dt * 8);
        this.y += (desiredY - this.y) * Math.min(1, dt * 8);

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
