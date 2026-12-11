import { GameState } from '../core/state.js';

export const SOLID_TILES = new Set([3, 5, 7, 8, 11, 12, 13]);

export const MapManager = {
    tileset: new Image(),
    treeSprite: new Image(),
    lanternSprite: new Image(),
    npcSprite: new Image(),
    waterTimer: 0,
    waterFrame: 0,

    init() {
        this.tileset.src = 'assets/tileset.png';
        this.treeSprite.src = 'assets/prop_tree.png';
        this.lanternSprite.src = 'assets/prop_lantern.png';
        this.npcSprite.src = 'assets/npc_sprites.png';
    },

    update(dt) {
        this.waterTimer += dt;
        if (this.waterTimer >= 0.55) {
            this.waterTimer = 0;
            this.waterFrame = 1 - this.waterFrame;
        }
    },

    isSolid(x, y) {
        const data = GameState.mapData;
        if (!data) return false;

        const tx = Math.floor(x / 16);
        const ty = Math.floor(y / 16);
        if (tx < 0 || ty < 0 || tx >= data.cols || ty >= data.rows) return true;

        const tileIdx = data.ground[ty * data.cols + tx];
        if (SOLID_TILES.has(tileIdx)) return true;

        // Prop trunk collisions
        for (const p of (data.props || [])) {
            if (p.type === 'tree') {
                if (Math.hypot(x - p.x, y - p.y) < 9) return true;
            } else if (p.type === 'lantern') {
                if (Math.hypot(x - p.x, y - p.y) < 5) return true;
            }
        }
        return false;
    },

    render(ctx) {
        if (!this.tileset.complete) return;
        const data = GameState.mapData;
        if (!data) return;

        const cols = data.cols;
        const rows = data.rows;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                let idx = data.ground[r * cols + c];
                if (idx === 7 && this.waterFrame === 1) idx = 8; // Animated water
                ctx.drawImage(this.tileset, idx * 16, 0, 16, 16, c * 16, r * 16, 16, 16);
            }
        }

        // Subtle glowing portal markers
        const pulse = 0.45 + 0.35 * Math.sin(performance.now() * 0.005);
        ctx.save();
        for (const pt of (data.portals || [])) {
            const cx = (pt.x + pt.w / 2) * 16;
            const cy = (pt.y + pt.h / 2) * 16;
            ctx.fillStyle = `rgba(253, 224, 71, ${pulse * 0.35})`;
            ctx.fillRect(pt.x * 16, pt.y * 16, pt.w * 16, pt.h * 16);
            ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
            ctx.font = 'bold 6px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(pt.label, cx, cy + 2);
        }
        ctx.restore();
    },

    renderProp(ctx, prop) {
        if (prop.type === 'tree' && this.treeSprite.complete) {
            ctx.drawImage(this.treeSprite, Math.floor(prop.x - 16), Math.floor(prop.y - 34));
        } else if (prop.type === 'lantern' && this.lanternSprite.complete) {
            ctx.drawImage(this.lanternSprite, Math.floor(prop.x - 8), Math.floor(prop.y - 21));
        }
    },

    renderNpc(ctx, npc) {
        if (!this.npcSprite.complete) return;
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(npc.x, npc.y, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        const sx = (npc.spriteIdx || 0) * 16;
        ctx.drawImage(this.npcSprite, sx, 0, 16, 24, Math.floor(npc.x - 8), Math.floor(npc.y - 22), 16, 24);

        // Floating exclamation or chat cue if player nearby
        const hero = GameState.getActiveHero();
        if (hero && Math.hypot(hero.x - npc.x, hero.y - npc.y) < 34) {
            const bob = Math.sin(performance.now() * 0.008) * 1.5;
            ctx.fillStyle = '#0b1638';
            ctx.fillRect(npc.x - 14, npc.y - 34 + bob, 28, 9);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 0.8;
            ctx.strokeRect(npc.x - 14, npc.y - 34 + bob, 28, 9);
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 6px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('BICARA', npc.x, npc.y - 27.5 + bob);
        }
    }
};
