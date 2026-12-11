import { GameState } from '../core/state.js';

export const Lighting = {
    ambientParticles: [],

    initParticles() {
        this.ambientParticles = [];
        const map = GameState.mapData;
        if (!map) return;
        const w = map.cols * 16;
        const h = map.rows * 16;
        const count = 20;
        for (let i = 0; i < count; i++) {
            this.ambientParticles.push({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: 6 + Math.random() * 10,
                vy: 4 + Math.random() * 8,
                phase: Math.random() * Math.PI * 2,
                size: Math.random() > 0.5 ? 2 : 1.5,
                color: map.particles === 'dust' ? 'rgba(255,235,175,0.45)' : (i % 2 === 0 ? 'rgba(255,240,180,0.65)' : 'rgba(255,190,200,0.6)')
            });
        }
    },

    update(dt) {
        const map = GameState.mapData;
        if (!map) return;
        const w = map.cols * 16;
        const h = map.rows * 16;

        for (const p of this.ambientParticles) {
            p.phase += dt * 2.5;
            p.x += (p.vx + Math.sin(p.phase) * 5) * dt;
            p.y += p.vy * dt;
            if (p.x > w) p.x = 0;
            if (p.y > h) p.y = 0;
        }
    },

    renderWorldEffects(ctx) {
        const map = GameState.mapData;
        if (!map) return;

        // Floating ambient petals / dust
        for (const p of this.ambientParticles) {
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
        }

        // Lantern & torch radial glow (additive blending)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const flicker = 0.92 + Math.sin(performance.now() * 0.012) * 0.08;
        for (const prop of (map.props || [])) {
            if (prop.type !== 'lantern') continue;
            const lx = prop.x;
            const ly = prop.y - 14;
            const radius = (map.ambient === 'castle_torch' ? 46 : 32) * flicker;
            const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, radius);
            grad.addColorStop(0, 'rgba(255, 210, 110, 0.34)');
            grad.addColorStop(1, 'rgba(255, 160, 40, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(lx, ly, radius, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    },

    renderScreenTint(ctx, width, height) {
        const map = GameState.mapData;
        if (!map) return;
        ctx.save();
        if (map.ambient === 'castle_torch') {
            ctx.fillStyle = 'rgba(18, 20, 48, 0.24)';
            ctx.fillRect(0, 0, width, height);
        } else {
            // Warm golden Stardew sunlit atmosphere
            ctx.fillStyle = 'rgba(255, 214, 130, 0.07)';
            ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
    }
};
