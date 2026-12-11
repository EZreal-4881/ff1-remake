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

        // Interact button (NPC / Revive Danger Ally)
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
            if (!isSafe && Input.btnWarp && hero.spendMp(18)) {
                this.executeWarp(hero);
            } else if (!isSafe && Input.btnDodge && hero.spendMp(8)) {
                this.executeDodge(hero);
            } else if (!isSafe && Input.btnAttack && hero.attackCooldown <= 0) {
                this.executeAttack(hero);
            } else {
                this.handleMovement(hero, dt);
            }
        } else if (hero.state === 'DODGE' || hero.state === 'WARP') {
            this.moveWithCollision(hero, hero.vx * dt, hero.vy * dt);
        }
    },

    handleInteract(hero) {
        // 1. Revive nearby DANGER ally
        const dangerAlly = GameState.party.find(
            p => p !== hero && p.state === 'DANGER' && Math.hypot(p.x - hero.x, p.y - hero.y) < 30
        );
        if (dangerAlly) {
            dangerAlly.heal(Math.round(dangerAlly.maxHp * 0.35), true);
            AudioEngine.play('heal');
            return;
        }

        // 2. Talk to nearest NPC
        const npc = GameState.getNearestNpc(hero.x, hero.y, 34);
        if (!npc) return;

        if (npc.action === 'inn') {
            Dialog.open(npc.name, npc.lines, () => ShopUI.open('inn'));
        } else if (npc.action === 'shop') {
            Dialog.open(npc.name, npc.lines, () => ShopUI.open('item'));
        } else if (npc.action === 'king_quest') {
            if (!GameState.storyFlags.metKing) {
                Dialog.open('Raja Cornelia', [
                    'Akhirnya kalian datang, para Warriors of Light! Empat Kristal di tangan kalian adalah bukti ramalan Lukahn.',
                    'Putriku Sarah telah diculik oleh Garland, mantan ksatria terbaik kami. Ia membawanya ke Kuil Chaos di sebelah utara!',
                    'Terimalah bekal 150 Gil ini untuk membeli senjata dan Potion di kota. Tolong selamatkan Putri Sarah!'
                ], () => {
                    GameState.storyFlags.metKing = true;
                    GameState.gil += 150;
                    AudioEngine.play('coin');
                    GameState.updateObjectiveUI();
                    GameState.showToast('Misi Utama diterima! +150 Gil');
                    GameState.showBanter('B. MAGE: Garland di Kuil Chaos Utara... Ayo siapkan perlengkapan di toko kota dulu.');
                });
            } else {
                Dialog.open('Raja Cornelia', [
                    'Kuil Chaos berada di ujung Dataran Utara, di seberang jembatan sungai.',
                    'Berhati-hatilah menghadapi Goblin di perjalanan. Harapan Cornelia ada di tangan kalian!'
                ]);
            }
        } else if (npc.action === 'shrine_teaser') {
            if (!GameState.storyFlags.metKing) {
                Dialog.open('Gerbang Kuil Chaos', [
                    'Aura gelap menyelimuti reruntuhan di balik gerbang ini.',
                    'Sebaiknya kita menemui Raja Cornelia di Kastil terlebih dahulu sebelum masuk!'
                ]);
            } else {
                Dialog.open('Gerbang Kuil Chaos', [
                    'Di balik gerbang batu ini adalah ruang tempat Garland menyekap Putri Sarah.',
                    '(Dungeon Kuil Chaos & Pertarungan Boss Garland akan dibuka di Milestone 3/4!)'
                ]);
            }
        } else {
            Dialog.open(npc.name, npc.lines);
        }
    },

    moveWithCollision(hero, dx, dy) {
        const nx = hero.x + dx;
        const ny = hero.y + dy;
        if (!MapManager.isSolid(nx, hero.y)) hero.x = nx;
        if (!MapManager.isSolid(hero.x, ny)) hero.y = ny;
    },

    handleMovement(hero, dt) {
        if (Input.axisX !== 0 || Input.axisY !== 0) {
            hero.state = 'WALK';
            hero.vx = Input.axisX * hero.speed;
            hero.vy = Input.axisY * hero.speed;
            this.moveWithCollision(hero, hero.vx * dt, hero.vy * dt);

            if (Math.abs(Input.axisX) > Math.abs(Input.axisY)) {
                hero.dir = Input.axisX > 0 ? 'RIGHT' : 'LEFT';
            } else {
                hero.dir = Input.axisY > 0 ? 'DOWN' : 'UP';
            }
        } else {
            hero.state = 'IDLE';
            hero.vx = 0;
            hero.vy = 0;
        }
    },

    executeAttack(hero) {
        hero.state = 'ATTACK';
        hero.stateTimer = 0.16;
        hero.attackCooldown = hero.attackCooldownMax;
        hero.animFrame = 3;

        const nearest = GameState.getNearestEnemy(hero.x, hero.y, hero.attackRange + 35);
        if (nearest) {
            const dx = nearest.x - hero.x;
            const dy = nearest.y - hero.y;
            hero.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');
        }

        if (hero.role === 'RANGED_DPS' || hero.role === 'HEALER') {
            AudioEngine.play('magic');
            const target = nearest || { x: hero.x + (hero.dir === 'RIGHT' ? 60 : hero.dir === 'LEFT' ? -60 : 0), y: hero.y + (hero.dir === 'DOWN' ? 60 : hero.dir === 'UP' ? -60 : 0) };
            const col = hero.jobKey === 'black_mage' ? '#ff9933' : '#a8e6ff';
            const dmg = calcDamage(hero.mag, 0.78, 10);
            GameState.spawnProjectile(hero.x, hero.y - 10, target, 175, col, dmg, 0);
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
        hero.state = 'DODGE';
        hero.stateTimer = 0.22;
        hero.invulnTimer = 0.26;
        AudioEngine.play('dodge');

        let dx = Input.axisX, dy = Input.axisY;
        if (dx === 0 && dy === 0) {
            if (hero.dir === 'LEFT') dx = -1;
            if (hero.dir === 'RIGHT') dx = 1;
            if (hero.dir === 'UP') dy = -1;
            if (hero.dir === 'DOWN') dy = 1;
        }
        const dodgeSpeed = hero.speed * 2.4;
        hero.vx = dx * dodgeSpeed;
        hero.vy = dy * dodgeSpeed;
    },

    executeWarp(hero) {
        hero.state = 'WARP';
        hero.stateTimer = 0.20;
        hero.invulnTimer = 0.24;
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
            hero.vx = dx * 250;
            hero.vy = dy * 250;
        }
    }
};
