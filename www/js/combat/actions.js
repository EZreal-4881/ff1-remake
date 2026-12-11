import { GameState, calcDamage } from '../core/state.js';
import { Input } from '../core/input.js';
import { AudioEngine } from '../core/audio.js';
import { Camera } from '../core/camera.js';
import { MapManager } from '../world/map.js';
import { Dialog } from '../world/dialog.js';
import { ShopUI } from '../ui/shop.js';

export const Actions = {
    update(dt) {
        const hero = GameState.getActiveHero();
        if (!hero || hero.state === 'KO' || hero.state === 'DANGER') return;

        if (Input.consumeInteract()) {
            this.handleInteract(hero);
            return;
        }

        const isSafe = GameState.mapData?.safeZone;

        if (hero.stateTimer > 0) {
            hero.stateTimer -= dt;
            if (hero.stateTimer <= 0) {
                if (hero.state === 'WARP') {
                    const target = GameState.getNearestEnemy(hero.x, hero.y, 28);
                    if (target) {
                        const dmg = calcDamage(hero.atk, 1.5, target.def);
                        target.takeDamage(dmg);
                        GameState.spawnSlashEffect(target.x, target.y - 10, '#a855f7', 16);
                        AudioEngine.play('hit');
                        Camera.shake(0.15, 5);
                    }
                }
                hero.state = 'IDLE';
            }
        }

        if (hero.state === 'IDLE' || hero.state === 'WALK') {
            if (!isSafe && Input.btnWarp && hero.spendMp(18)) this.executeWarp(hero);
            else if (!isSafe && Input.btnDodge && hero.spendMp(8)) this.executeDodge(hero);
            else if (!isSafe && Input.btnAttack && hero.attackCooldown <= 0) this.executeAttack(hero);
            else this.handleMovement(hero, dt);
        } else if (hero.state === 'DODGE' || hero.state === 'WARP') {
            this.moveWithCollision(hero, hero.vx * dt, hero.vy * dt);
        }
    },

    handleInteract(hero) {
        const dangerAlly = GameState.party.find(
            p => p !== hero && p.state === 'DANGER' && Math.hypot(p.x - hero.x, p.y - hero.y) < 30
        );
        if (dangerAlly) {
            dangerAlly.heal(Math.round(dangerAlly.maxHp * 0.35), true);
            AudioEngine.play('heal');
            return;
        }

        const npc = GameState.getNearestNpc(hero.x, hero.y, 34);
        if (!npc) return;

        if (npc.action.startsWith('shop_')) {
            const shopMode = npc.action.replace('shop_', '');
            Dialog.open(npc.name, npc.lines, () => ShopUI.open(shopMode));
        } else if (npc.action === 'king_quest') {
            if (!GameState.storyFlags.metKing) {
                Dialog.open('Raja Cornelia', [
                    'Kalianlah para Warriors of Light dari ramalan Lukahn! Aku melihat cahaya dari empat Kristal kalian.',
                    'Garland, ksatria terkuat kami, telah berkhianat dan menculik Putri Sarah! Ia membawanya ke Kuil Chaos di sebelah BARAT LAUT.',
                    'Jika kalian menyelamatkan Sarah, aku akan membangun kembali Jembatan Utara di timur laut. Terimalah 150 Gil untuk bekal!'
                ], () => {
                    GameState.storyFlags.metKing = true;
                    GameState.gil += 150;
                    AudioEngine.play('coin');
                    GameState.updateObjectiveUI();
                    GameState.showToast('Misi Utama diterima! +150 Gil');
                    GameState.showBanter('B. MAGE: Kuil Chaos ada di Barat Laut (lihat titik ungu di minimap Overworld).');
                });
            } else {
                Dialog.open('Raja Cornelia', [
                    'Keluarlah ke Overworld lalu ikuti jalan ke Barat dan ke Barat Laut menembus hutan menuju Kuil Chaos.',
                    'Jangan lupa membeli sihir Putih/Hitam serta zirah di Kota Cornelia terlebih dahulu!'
                ]);
            }
        } else if (npc.action === 'broken_bridge') {
            Dialog.open('Jembatan Utara (Rusak)', [
                'Jembatan penyeberangan menuju Gua Matoya & Kota Pelabuhan Pravoka hancur terputus.',
                'Hanya Raja Cornelia yang bisa memerintahkan pembangunan ulang setelah Putri Sarah diselamatkan.'
            ]);
        } else if (npc.action === 'shrine_teaser') {
            if (!GameState.storyFlags.metKing) {
                Dialog.open('Kuil Chaos (Barat Laut)', [
                    'Reruntuhan kuno ini memancarkan hawa gelap yang mencekam.',
                    'Temui Raja Cornelia di Kastil Lt. 2 terlebih dahulu sebelum masuk!'
                ]);
            } else {
                Dialog.open('Kuil Chaos (Barat Laut)', [
                    'Di dalam reruntuhan inilah Garland menyekap Putri Sarah!',
                    '(Dungeon Kuil Chaos & Pertarungan Boss Garland akan dibuka di Milestone 3!)'
                ]);
            }
        } else {
            Dialog.open(npc.name, npc.lines);
        }
    },

    moveWithCollision(hero, dx, dy) {
        const nx = hero.x + dx, ny = hero.y + dy;
        if (!MapManager.isSolid(nx, hero.y)) hero.x = nx;
        if (!MapManager.isSolid(hero.x, ny)) hero.y = ny;
    },

    handleMovement(hero, dt) {
        if (Input.axisX !== 0 || Input.axisY !== 0) {
            hero.state = 'WALK';
            hero.vx = Input.axisX * hero.speed;
            hero.vy = Input.axisY * hero.speed;
            this.moveWithCollision(hero, hero.vx * dt, hero.vy * dt);
            hero.dir = Math.abs(Input.axisX) > Math.abs(Input.axisY)
                ? (Input.axisX > 0 ? 'RIGHT' : 'LEFT')
                : (Input.axisY > 0 ? 'DOWN' : 'UP');
        } else {
            hero.state = 'IDLE'; hero.vx = 0; hero.vy = 0;
        }
    },

    executeAttack(hero) {
        hero.state = 'ATTACK';
        hero.stateTimer = 0.16;
        hero.attackCooldown = hero.attackCooldownMax;
        hero.animFrame = 3;

        const nearest = GameState.getNearestEnemy(hero.x, hero.y, hero.attackRange + 35);
        if (nearest) {
            const dx = nearest.x - hero.x, dy = nearest.y - hero.y;
            hero.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');
        }

        if (hero.role === 'RANGED_DPS' || hero.role === 'HEALER') {
            AudioEngine.play('magic');
            const target = nearest || { x: hero.x + (hero.dir === 'RIGHT' ? 60 : hero.dir === 'LEFT' ? -60 : 0), y: hero.y + (hero.dir === 'DOWN' ? 60 : hero.dir === 'UP' ? -60 : 0) };
            const col = hero.jobKey === 'black_mage' ? '#ff9933' : '#a8e6ff';
            GameState.spawnProjectile(hero.x, hero.y - 10, target, 175, col, calcDamage(hero.mag, 0.78, 10), 0);
            hero.mp = Math.min(hero.maxMp, hero.mp + 4);
            return;
        }

        AudioEngine.play('attack');
        let hx = hero.x, hy = hero.y - 8;
        if (hero.dir === 'LEFT') hx -= 15;
        if (hero.dir === 'RIGHT') hx += 15;
        if (hero.dir === 'UP') hy -= 14;
        if (hero.dir === 'DOWN') hy += 14;

        GameState.spawnSlashEffect(hx, hy, '#ffffff', 12);
        for (const e of GameState.enemies) {
            if (e.state === 'DEAD') continue;
            if (Math.hypot(e.x - hx, e.y - hy) < hero.attackRange) {
                const dmg = calcDamage(hero.atk, 1.0, e.def);
                const angle = Math.atan2(e.y - hero.y, e.x - hero.x);
                e.takeDamage(dmg, Math.cos(angle) * 6, Math.sin(angle) * 6);
                if (hero.stasisTimer <= 0) hero.mp = Math.min(hero.maxMp, hero.mp + 6);
                AudioEngine.play('hit');
                Camera.shake(0.08, 3);
            }
        }
    },

    executeDodge(hero) {
        hero.state = 'DODGE'; hero.stateTimer = 0.22; hero.invulnTimer = 0.26;
        AudioEngine.play('dodge');
        let dx = Input.axisX, dy = Input.axisY;
        if (dx === 0 && dy === 0) {
            if (hero.dir === 'LEFT') dx = -1;
            if (hero.dir === 'RIGHT') dx = 1;
            if (hero.dir === 'UP') dy = -1;
            if (hero.dir === 'DOWN') dy = 1;
        }
        hero.vx = dx * hero.speed * 2.4;
        hero.vy = dy * hero.speed * 2.4;
    },

    executeWarp(hero) {
        hero.state = 'WARP'; hero.stateTimer = 0.20; hero.invulnTimer = 0.24;
        AudioEngine.play('warp');
        const target = GameState.getNearestEnemy(hero.x, hero.y, 175);
        if (target) {
            const dist = Math.hypot(target.x - hero.x, target.y - hero.y);
            const angle = Math.atan2(target.y - hero.y, target.x - hero.x);
            const warpDist = Math.max(0, dist - 14);
            hero.vx = (Math.cos(angle) * warpDist) / 0.20;
            hero.vy = (Math.sin(angle) * warpDist) / 0.20;
            hero.dir = Math.cos(angle) > 0 ? 'RIGHT' : 'LEFT';
        } else {
            let dx = 0, dy = 0;
            if (hero.dir === 'LEFT') dx = -1;
            if (hero.dir === 'RIGHT') dx = 1;
            if (hero.dir === 'UP') dy = -1;
            if (hero.dir === 'DOWN') dy = 1;
            hero.vx = dx * 250; hero.vy = dy * 250;
        }
    }
};
