import { GameState } from '../core/state.js';

export const SOLID_TILES = new Set([3, 5, 7, 8, 11, 12, 13, 16, 18, 20, 21, 22, 23]);

export const MapManager = {
    tileset: new Image(),
    treeSprite: new Image(),
    lanternSprite: new Image(),
    fountainSprite: new Image(),
    landmarksSprite: new Image(),
    npcSprite: new Image(),
    waterTimer: 0,
    waterFrame: 0,

    init() {
        this.tileset.src = 'assets/tileset.png';
        this.treeSprite.src = 'assets/prop_tree.png';
        this.lanternSprite.src = 'assets/prop_lantern.png';
        this.fountainSprite.src = 'assets/prop_fountain.png';
        this.landmarksSprite.src = 'assets/landmarks.png';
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

        for (const p of (data.props || [])) {
            if (p.type === 'tree' && Math.hypot(x - p.x, y - p.y) < 9) return true;
            if (p.type === 'lantern' && Math.hypot(x - p.x, y - p.y) < 5) return true;
            if (p.type === 'fountain' && Math.hypot(x - p.x, y - p.y) < 13) return true;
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
                if (idx === 7 && this.waterFrame === 1) idx = 8;
                ctx.drawImage(this.tileset, idx * 16, 0, 16, 16, c * 16, r * 16, 16, 16);
            }
        }

        // Overworld Landmarks (Town of Cornelia, Castle Cornelia, Chaos Shrine)
        if (data.landmarks && this.landmarksSprite.complete) {
            for (const lm of data.landmarks) {
                ctx.drawImage(this.landmarksSprite, lm.idx * 48, 0, 48, 48, Math.floor(lm.x - 24), Math.floor(lm.y - 26));
                ctx.fillStyle = 'rgba(10, 20, 48, 0.82)';
                ctx.fillRect(lm.x - 30, lm.y - 34, 60, 9);
                ctx.fillStyle = '#fde047';
                ctx.font = 'bold 6px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(lm.label, lm.x, lm.y - 27.5);
            }
        }

        // Portal glow markers (only on indoor/town exits, landmarks already show overworld entrances)
        const pulse = 0.45 + 0.35 * Math.sin(performance.now() * 0.005);
        ctx.save();
        for (const pt of (data.portals || [])) {
            if (!data.isOverworld) {
                const cx = (pt.x + pt.w / 2) * 16;
                const cy = (pt.y + pt.h / 2) * 16;
                ctx.fillStyle = `rgba(253, 224, 71, ${pulse * 0.32})`;
                ctx.fillRect(pt.x * 16, pt.y * 16, pt.w * 16, pt.h * 16);
                ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
                ctx.font = 'bold 6px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(pt.label, cx, cy + 2);
            }
        }
        ctx.restore();
    },

    renderProp(ctx, prop) {
        if (prop.type === 'tree' && this.treeSprite.complete) {
            ctx.drawImage(this.treeSprite, Math.floor(prop.x - 16), Math.floor(prop.y - 34));
        } else if (prop.type === 'lantern' && this.lanternSprite.complete) {
            ctx.drawImage(this.lanternSprite, Math.floor(prop.x - 8), Math.floor(prop.y - 21));
        } else if (prop.type === 'fountain' && this.fountainSprite.complete) {
            ctx.drawImage(this.fountainSprite, Math.floor(prop.x - 16), Math.floor(prop.y - 22));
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

        const hero = GameState.getActiveHero();
        if (hero && Math.hypot(hero.x - npc.x, hero.y - npc.y) < 34) {
            const bob = Math.sin(performance.now() * 0.008) * 1.5;
            ctx.fillStyle = '#0b1638';
            ctx.fillRect(npc.x - 15, npc.y - 34 + bob, 30, 9);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 0.8;
            ctx.strokeRect(npc.x - 15, npc.y - 34 + bob, 30, 9);
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 6px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('BICARA', npc.x, npc.y - 27.5 + bob);
        }
    },

    renderMiniMap() {
        const mm = document.getElementById('miniMap');
        if (!mm) return;
        const data = GameState.mapData;
        if (!data || !data.isOverworld) {
            mm.classList.remove('visible');
            return;
        }
        mm.classList.add('visible');
        const mctx = mm.getContext('2d');
        const scaleX = mm.width / data.cols;
        const scaleY = mm.height / data.rows;

        const colorMap = {
            0: '#7cae4e', 1: '#6ca042', 4: '#c49a68', 6: '#8cc256',
            7: '#408acc', 8: '#408acc', 15: '#a47040', 16: '#7e624e',
            17: '#3e7232', 18: '#22589e'
        };

        for (let r = 0; r < data.rows; r++) {
            for (let c = 0; c < data.cols; c++) {
                const t = data.ground[r * data.cols + c];
                mctx.fillStyle = colorMap[t] || '#7cae4e';
                mctx.fillRect(c * scaleX, r * scaleY, Math.ceil(scaleX), Math.ceil(scaleY));
            }
        }

        // Landmarks dots: Town (yellow), Castle (white), Chaos Shrine (purple)
        const lmColors = ['#fde047', '#ffffff', '#c084fc'];
        for (const lm of (data.landmarks || [])) {
            mctx.fillStyle = lmColors[lm.idx] || '#fff';
            mctx.fillRect((lm.x / 16) * scaleX - 2, (lm.y / 16) * scaleY - 2, 5, 5);
        }

        // Active Hero blinking red/white dot
        const hero = GameState.getActiveHero();
        if (hero) {
            mctx.fillStyle = (Math.floor(performance.now() / 250) % 2 === 0) ? '#ef4444' : '#ffffff';
            mctx.fillRect((hero.x / 16) * scaleX - 1.5, (hero.y / 16) * scaleY - 1.5, 4, 4);
        }
    }
};
