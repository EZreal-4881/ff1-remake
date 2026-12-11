import { jobs } from '../data/jobs.js';
import { MAPS } from '../data/chapters/ch1_maps.js';
import { AudioEngine } from './audio.js';
import { Camera } from './camera.js';
import { SaveManager } from './save.js';
import { Lighting } from '../world/lighting.js';
import { MapManager } from '../world/map.js';

export function calcDamage(atk, mult, def) {
    const raw = atk * mult * (100 / (100 + def));
    const variance = 0.9 + Math.random() * 0.2;
    return Math.max(1, Math.round(raw * variance));
}

class Hero {
    constructor(jobKey, x, y, index) {
        const d = jobs[jobKey];
        this.index = index;
        this.jobKey = jobKey;
        this.name = d.name;
        this.role = d.role;
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;

        this.level = 1;
        this.exp = 0;
        this.nextExp = 50;

        this.hp = d.maxHp;
        this.maxHp = d.maxHp;
        this.mp = d.maxMp;
        this.maxMp = d.maxMp;
        this.atk = d.atk;
        this.mag = d.mag;
        this.def = d.def;
        this.speed = d.speed;
        this.attackRange = d.attackRange;
        this.attackCooldownMax = d.attackCooldown;
        this.weapon = d.weapon;
        this.armor = d.armor;
        this.ownedEquip = [];

        this.dir = 'DOWN';
        this.animTimer = 0;
        this.animFrame = 0;
        this.state = 'IDLE';
        this.stateTimer = 0;
        this.attackCooldown = 0;
        this.invulnTimer = 0;
        this.stasisTimer = 0;
        this.dangerTimer = 0;
        this.hitFlash = 0;

        this.sprite = new Image();
        this.sprite.src = `assets/hero_${jobKey}.png`;
    }

    gainExp(amount) {
        if (this.state === 'KO') return;
        this.exp += amount;
        while (this.exp >= this.nextExp) {
            this.exp -= this.nextExp;
            this.level++;
            this.nextExp = Math.round(this.nextExp * 1.5);
            const g = jobs[this.jobKey].growth;
            this.maxHp += g.hp;
            this.maxMp += g.mp;
            this.atk += g.atk;
            this.mag += g.mag;
            this.def += g.def;
            this.hp = this.maxHp;
            this.mp = this.maxMp;
            GameState.spawnText(this.x, this.y - 30, `LEVEL UP! Lv${this.level}`, '#fde047');
            AudioEngine.play('levelup');
        }
    }

    spendMp(amount) {
        if (this.stasisTimer > 0 || this.mp < amount) return false;
        this.mp -= amount;
        if (this.mp <= 0) {
            this.mp = 0;
            this.stasisTimer = 2.5;
            GameState.spawnText(this.x, this.y - 26, 'STASIS!', '#d946ef');
        }
        return true;
    }

    takeDamage(rawAtk, mult = 1.0) {
        if (this.state === 'KO' || this.invulnTimer > 0) return;
        const isPlayer = (this.index === GameState.activeHeroIndex);
        let dmg = calcDamage(rawAtk, mult, this.def);
        if (!isPlayer) dmg = Math.max(1, Math.round(dmg * 0.4));

        this.hp = Math.max(0, this.hp - dmg);
        this.hitFlash = 0.16;
        this.invulnTimer = 0.35;
        GameState.spawnText(this.x, this.y - 22, `-${dmg}`, '#ff5555');
        AudioEngine.play('hurt');
        if (isPlayer) Camera.shake(0.14, 4);

        if (this.hp <= 0 && this.state !== 'DANGER') {
            this.state = 'DANGER';
            this.dangerTimer = 6.0;
            GameState.spawnText(this.x, this.y - 30, 'DANGER!', '#ffaa00');
        }
    }

    heal(amount, revive = false) {
        if (this.state === 'KO' && !revive) return false;
        if (this.state === 'KO' || this.state === 'DANGER') {
            this.state = 'IDLE';
            this.dangerTimer = 0;
        }
        const before = this.hp;
        this.hp = Math.min(this.maxHp, this.hp + amount);
        const gained = this.hp - before;
        GameState.spawnText(this.x, this.y - 24, `+${gained}`, '#34eb64');
        return true;
    }

    render(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (this.index === GameState.activeHeroIndex && this.state !== 'KO') {
            ctx.strokeStyle = '#f0c243';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(this.x, this.y, 8, 3.5, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        if (this.state === 'WARP' || this.state === 'DODGE') {
            ctx.globalAlpha = 0.35;
            this.drawSprite(ctx, this.x - this.vx * 0.05, this.y - this.vy * 0.05);
            ctx.globalAlpha = 1.0;
        }

        if (this.state === 'KO') ctx.globalAlpha = 0.4;
        else if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 20) % 2 === 0) ctx.globalAlpha = 0.55;

        this.drawSprite(ctx, this.x, this.y);
        ctx.globalAlpha = 1.0;

        if (this.state === 'DANGER') {
            ctx.fillStyle = '#ff3333';
            ctx.font = 'bold 7px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`HELP ${this.dangerTimer.toFixed(1)}s`, this.x, this.y - 25);
        }
    }

    drawSprite(ctx, x, y) {
        if (!this.sprite.complete) return;
        const rowMap = { DOWN: 0, UP: 1, LEFT: 2, RIGHT: 3 };
        const row = rowMap[this.dir] || 0;
        ctx.drawImage(this.sprite, this.animFrame * 16, row * 24, 16, 24, Math.floor(x - 8), Math.floor(y - 22), 16, 24);
    }
}

class Enemy {
    constructor(id, x, y, level = 1, packId = 'arena') {
        this.id = id;
        this.packId = packId;
        this.homeX = x;
        this.homeY = y;
        this.x = x;
        this.y = y;
        this.level = level;
        this.maxHp = 75 + (level - 1) * 28;
        this.hp = this.maxHp;
        this.atk = 16 + (level - 1) * 4;
        this.def = 8 + (level - 1) * 2;
        this.speed = 40;
        this.gilReward = 18 + level * 8;
        this.expReward = 22 + level * 10;

        this.dir = 'DOWN';
        this.animFrame = 0;
        this.animTimer = 0;
        this.hitFlash = 0;
        this.alerted = (packId === 'arena');
        this.alertIconTimer = 0;
        this.wanderTimer = Math.random() * 2;
        this.wanderVx = 0;
        this.wanderVy = 0;

        this.state = this.alerted ? 'CHASE' : 'PATROL';
        this.stateTimer = 0;
        this.telegraphX = x;
        this.telegraphY = y;
        this.telegraphRadius = 21;
        this.telegraphMax = 0.78;

        this.sprite = new Image();
        this.sprite.src = 'assets/enemy_goblin.png';
    }

    takeDamage(amount, kbX = 0, kbY = 0) {
        if (this.state === 'DEAD') return;
        if (!this.alerted) {
            GameState.triggerPackAggro(this.packId, this.x, this.y, true);
        }
        this.hp = Math.max(0, this.hp - amount);
        this.hitFlash = 0.14;
        const nx = this.x + kbX;
        const ny = this.y + kbY;
        if (!MapManager.isSolid(nx, ny)) { this.x = nx; this.y = ny; }
        GameState.spawnText(this.x, this.y - 24, `${amount}`, '#ffffff');

        if (this.hp <= 0) {
            this.state = 'DEAD';
            GameState.spawnSlashEffect(this.x, this.y - 8, '#f0c243', 14);
            GameState.onEnemyDefeated(this);
        }
    }

    resetHome() {
        this.alerted = false;
        this.state = 'PATROL';
        this.hp = this.maxHp;
        this.x = this.homeX;
        this.y = this.homeY;
    }

    update(dt) {
        if (this.state === 'DEAD') return;
        if (this.hitFlash > 0) this.hitFlash -= dt;
        if (this.alertIconTimer > 0) this.alertIconTimer -= dt;

        this.animTimer += dt;
        if (this.animTimer > 0.25) {
            this.animTimer = 0;
            this.animFrame = (this.animFrame + 1) % 2;
        }

        // Active radius optimization (skip distant enemies)
        const leader = GameState.getActiveHero();
        if (!leader) return;
        const distLeader = Math.hypot(leader.x - this.x, leader.y - this.y);
        if (distLeader > 380 && !this.alerted) return;

        if (!this.alerted) {
            // Roaming patrol
            if (distLeader < 62) {
                GameState.triggerPackAggro(this.packId, this.x, this.y, false);
                return;
            }
            this.wanderTimer -= dt;
            if (this.wanderTimer <= 0) {
                this.wanderTimer = 1.2 + Math.random() * 1.8;
                const ang = Math.random() * Math.PI * 2;
                const move = Math.random() > 0.35 ? 16 : 0;
                this.wanderVx = Math.cos(ang) * move;
                this.wanderVy = Math.sin(ang) * move;
            }
            const nx = this.x + this.wanderVx * dt;
            const ny = this.y + this.wanderVy * dt;
            if (!MapManager.isSolid(nx, ny) && Math.hypot(nx - this.homeX, ny - this.homeY) < 34) {
                this.x = nx; this.y = ny;
            }
            return;
        }

        // Combat Chase & Telegraph
        let target = null;
        let bestScore = Infinity;
        for (const h of GameState.party) {
            if (h.state === 'KO' || h.state === 'DANGER') continue;
            const d = Math.hypot(h.x - this.x, h.y - this.y);
            const aggroBias = (h.jobKey === 'warrior') ? 0.75 : 1.0;
            if (d * aggroBias < bestScore) { bestScore = d * aggroBias; target = h; }
        }
        if (!target) return;

        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const dist = Math.hypot(dx, dy);

        if (this.state === 'CHASE' || this.state === 'PATROL') {
            if (dist > 20) {
                const nx = this.x + (dx / dist) * this.speed * dt;
                const ny = this.y + (dy / dist) * this.speed * dt;
                if (!MapManager.isSolid(nx, this.y)) this.x = nx;
                if (!MapManager.isSolid(this.x, ny)) this.y = ny;
                this.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');
            } else {
                this.state = 'TELEGRAPH';
                this.stateTimer = this.telegraphMax;
                this.telegraphX = target.x;
                this.telegraphY = target.y;
            }
        } else if (this.state === 'TELEGRAPH') {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0) {
                GameState.spawnSlashEffect(this.telegraphX, this.telegraphY, '#ff4444', 12);
                for (const h of GameState.party) {
                    if (Math.hypot(h.x - this.telegraphX, h.y - this.telegraphY) <= this.telegraphRadius + 6) {
                        h.takeDamage(this.atk, 1.1);
                    }
                }
                this.state = 'RECOVER';
                this.stateTimer = 0.85;
            }
        } else if (this.state === 'RECOVER') {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0) this.state = 'CHASE';
        }
    }

    renderTelegraph(ctx) {
        if (this.state !== 'TELEGRAPH' || !this.alerted) return;
        const progress = 1 - (this.stateTimer / this.telegraphMax);
        ctx.save();
        ctx.fillStyle = 'rgba(255, 40, 40, 0.22)';
        ctx.strokeStyle = 'rgba(255, 70, 70, 0.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(this.telegraphX, this.telegraphY, this.telegraphRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 50, 50, 0.36)';
        ctx.beginPath();
        ctx.arc(this.telegraphX, this.telegraphY, this.telegraphRadius * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    render(ctx) {
        if (this.state === 'DEAD') return;
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (this.hitFlash > 0) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.floor(this.x - 6), Math.floor(this.y - 20), 12, 20);
        } else if (this.sprite.complete) {
            const rowMap = { DOWN: 0, UP: 1, LEFT: 2, RIGHT: 3 };
            const row = rowMap[this.dir] || 0;
            ctx.drawImage(this.sprite, this.animFrame * 16, row * 24, 16, 24, Math.floor(this.x - 8), Math.floor(this.y - 22), 16, 24);
        }

        if (this.alertIconTimer > 0) {
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('!', this.x, this.y - 27);
        }

        if (this.alerted || this.hp < this.maxHp) {
            ctx.fillStyle = '#222';
            ctx.fillRect(this.x - 10, this.y - 26, 20, 2.5);
            ctx.fillStyle = '#e03a3a';
            ctx.fillRect(this.x - 10, this.y - 26, (this.hp / this.maxHp) * 20, 2.5);
        }
    }
}

export const GameState = {
    party: [],
    activeHeroIndex: 0,
    currentMapId: 'cornelia_town',
    mapData: null,
    enemies: [],
    projectiles: [],
    particles: [],
    floatingTexts: [],

    timeScale: 1.0,
    tacticalOpen: false,
    modalOpen: false,
    portalCooldown: 0,

    // Roaming Combat Ring
    inCombat: false,
    battleCenter: { x: 0, y: 0 },
    battleRadius: 118,

    // Wave Arena
    wave: 1,
    waveRespawnTimer: 0,

    // RPG Progression
    gil: 120,
    inventory: { potion: 5, ether: 3, phoenix_down: 2, antidote: 2 },
    storyFlags: { metKing: false },
    unlockedZones: ['cornelia_town'],

    banterTimer: 0,
    toastTimer: 0,

    init() {
        this.party = [
            new Hero('warrior', 288, 224, 0),
            new Hero('thief', 268, 232, 1),
            new Hero('black_mage', 308, 232, 2),
            new Hero('white_mage', 288, 244, 3),
        ];
        this.activeHeroIndex = 0;

        // Auto-load last autosave if exists
        const auto = SaveManager.getMeta('auto');
        if (auto) {
            this.applySaveData(auto);
            this.showToast('Auto-Save dimuat!');
        } else {
            this.loadMap('cornelia_town');
            this.showBanter('WARRIOR: Kita tiba di Kota Cornelia. Mari menghadap Raja di Kastil Utara!');
        }
    },

    applySaveData(data) {
        this.gil = data.gil ?? 120;
        this.inventory = { potion: 5, ether: 3, phoenix_down: 2, antidote: 2, ...(data.inventory || {}) };
        this.storyFlags = { metKing: false, ...(data.storyFlags || {}) };
        this.unlockedZones = Array.isArray(data.unlockedZones) ? [...data.unlockedZones] : ['cornelia_town'];
        this.activeHeroIndex = data.activeHeroIndex || 0;

        if (Array.isArray(data.party)) {
            data.party.forEach((pd, idx) => {
                const h = this.party[idx];
                if (!h) return;
                Object.assign(h, {
                    level: pd.level, exp: pd.exp, nextExp: pd.nextExp,
                    hp: Math.max(1, pd.hp), maxHp: pd.maxHp,
                    mp: pd.mp, maxMp: pd.maxMp,
                    atk: pd.atk, mag: pd.mag, def: pd.def,
                    weapon: pd.weapon, armor: pd.armor,
                    ownedEquip: pd.ownedEquip || []
                });
            });
        }
        const mapId = MAPS[data.mapId] ? data.mapId : 'cornelia_town';
        const px = data.party?.[this.activeHeroIndex]?.x;
        const py = data.party?.[this.activeHeroIndex]?.y;
        this.loadMap(mapId, px, py, false);
    },

    loadMap(mapId, spawnX = null, spawnY = null, doAutoSave = true) {
        const map = MAPS[mapId];
        if (!map) return;

        this.currentMapId = mapId;
        this.mapData = map;
        this.projectiles = [];
        this.particles = [];
        this.floatingTexts = [];
        this.inCombat = false;
        this.portalCooldown = 0.65;

        if (!this.unlockedZones.includes(mapId)) {
            this.unlockedZones.push(mapId);
        }

        const sx = spawnX ?? map.spawn.x;
        const sy = spawnY ?? map.spawn.y;

        this.party.forEach((h, i) => {
            h.x = sx + (i === 0 ? 0 : (i - 2) * 12);
            h.y = sy + (i === 0 ? 0 : 8);
            h.state = h.hp > 0 ? 'IDLE' : 'KO';
        });

        // Spawn Enemies
        this.enemies = [];
        if (map.waveMode) {
            this.wave = 1;
            this.spawnArenaWave();
            this.inCombat = true;
            AudioEngine.setBgmMode('battle');
        } else {
            for (const pack of (map.roamingPacks || [])) {
                pack.enemies.forEach((ed, idx) => {
                    this.enemies.push(new Enemy(`${pack.packId}_${idx}`, ed.x, ed.y, ed.level, pack.packId));
                });
            }
            AudioEngine.setBgmMode(mapId === 'cornelia_castle' ? 'castle' : 'town');
        }

        Lighting.initParticles();
        Camera.snapToHero();
        this.updateObjectiveUI();

        if (doAutoSave && map.safeZone) {
            SaveManager.save('auto', this);
        }
    },

    spawnArenaWave() {
        this.enemies = [
            new Enemy(`w_${this.wave}_1`, 140, 75, this.wave, 'arena'),
            new Enemy(`w_${this.wave}_2`, 240, 65, this.wave, 'arena'),
            new Enemy(`w_${this.wave}_3`, 340, 75, this.wave, 'arena'),
        ];
    },

    triggerPackAggro(packId, cx, cy, isPreemptive) {
        this.inCombat = true;
        this.battleCenter = { x: cx, y: cy };
        AudioEngine.setBgmMode('battle');
        AudioEngine.play('alert');

        for (const e of this.enemies) {
            if (e.state !== 'DEAD' && e.packId === packId) {
                e.alerted = true;
                e.alertIconTimer = 1.0;
                e.state = isPreemptive ? 'RECOVER' : 'CHASE';
                e.stateTimer = isPreemptive ? 1.0 : 0;
            }
        }
        if (isPreemptive) {
            this.spawnText(cx, cy - 30, 'PRE-EMPTIVE!', '#fde047');
        }
    },

    onEnemyDefeated(enemy) {
        this.gil += enemy.gilReward;
        this.spawnText(enemy.x, enemy.y - 34, `+${enemy.gilReward}G`, '#fde047');
        this.party.forEach(h => h.gainExp(enemy.expReward));
        AudioEngine.play('coin');

        // Check if active combat pack is cleared
        if (!this.mapData.waveMode) {
            const anyAlerted = this.enemies.some(e => e.state !== 'DEAD' && e.alerted);
            if (!anyAlerted && this.inCombat) {
                this.inCombat = false;
                AudioEngine.setBgmMode('town');
                this.showToast('Pertarungan Menang!');
            }
        }
    },

    updateObjectiveUI() {
        const zb = document.getElementById('zoneBanner');
        const ob = document.getElementById('objective');
        if (zb) zb.textContent = this.mapData.name;
        if (ob) {
            if (this.mapData.waveMode) {
                ob.textContent = `ARENA WAVE ${this.wave} — Kalahkan Goblin atau keluar lewat barat`;
            } else if (!this.storyFlags.metKing) {
                ob.textContent = 'Temui Raja Cornelia di Kastil Utara';
            } else {
                ob.textContent = 'Jelajahi Dataran Utara menuju Kuil Chaos & latih Party';
            }
        }
    },

    showBanter(text) {
        const el = document.getElementById('banterBox');
        if (!el) return;
        el.textContent = text;
        el.classList.add('show');
        this.banterTimer = 4.2;
    },

    showToast(text) {
        const el = document.getElementById('toastBox');
        if (!el) return;
        el.textContent = text;
        el.classList.add('show');
        this.toastTimer = 2.6;
    },

    getActiveHero() {
        return this.party[this.activeHeroIndex];
    },

    getNearestNpc(x, y, maxDist = 32) {
        let best = null, minD = maxDist;
        for (const npc of (this.mapData?.npcs || [])) {
            const d = Math.hypot(npc.x - x, npc.y - y);
            if (d < minD) { minD = d; best = npc; }
        }
        return best;
    },

    getNearestEnemy(x, y, maxDist = 999, alertedOnly = false) {
        let best = null, minD = maxDist;
        for (const e of this.enemies) {
            if (e.state === 'DEAD') continue;
            if (alertedOnly && !e.alerted) continue;
            const d = Math.hypot(e.x - x, e.y - y);
            if (d < minD) { minD = d; best = e; }
        }
        return best;
    },

    switchHero(index) {
        if (index < 0 || index >= this.party.length) return;
        if (this.party[index].state === 'KO') return;
        this.activeHeroIndex = index;
    },

    spawnProjectile(x, y, target, speed, color, damage, onHitRadius = 0) {
        const angle = Math.atan2(target.y - y, target.x - x);
        this.projectiles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color, damage, onHitRadius, life: 1.4 });
    },

    spawnSlashEffect(x, y, color = '#ffffff', radius = 11) {
        this.particles.push({
            x, y, color, radius, life: 0.18, maxLife: 0.18,
            render(ctx) {
                ctx.save();
                ctx.globalAlpha = this.life / this.maxLife;
                ctx.strokeStyle = this.color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius * (1.3 - this.life / this.maxLife), 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
        });
    },

    spawnText(x, y, text, color = '#ffffff') {
        this.floatingTexts.push({ x, y, text, color, life: 0.8 });
    },

    checkPortals() {
        if (this.portalCooldown > 0 || this.inCombat) return;
        const hero = this.getActiveHero();
        if (!hero) return;
        const tx = Math.floor(hero.x / 16);
        const ty = Math.floor(hero.y / 16);
        for (const pt of (this.mapData?.portals || [])) {
            if (tx >= pt.x && tx < pt.x + pt.w && ty >= pt.y && ty < pt.y + pt.h) {
                AudioEngine.play('switch');
                this.loadMap(pt.targetMap, pt.targetX, pt.targetY);
                return;
            }
        }
    },

    update(dt) {
        if (this.portalCooldown > 0) this.portalCooldown -= dt;

        if (this.banterTimer > 0) {
            this.banterTimer -= dt;
            if (this.banterTimer <= 0) document.getElementById('banterBox')?.classList.remove('show');
        }
        if (this.toastTimer > 0) {
            this.toastTimer -= dt;
            if (this.toastTimer <= 0) document.getElementById('toastBox')?.classList.remove('show');
        }

        // Update party
        for (const p of this.party) {
            if (p.hitFlash > 0) p.hitFlash -= dt;
            if (p.invulnTimer > 0) p.invulnTimer -= dt;
            if (p.attackCooldown > 0) p.attackCooldown -= dt;

            if (p.stasisTimer > 0) {
                p.stasisTimer -= dt;
                if (p.stasisTimer <= 0) p.mp = Math.min(p.maxMp, p.maxMp * 0.25);
            } else if (p.state !== 'KO' && p.state !== 'DANGER') {
                p.mp = Math.min(p.maxMp, p.mp + 5.0 * dt);
            }

            if (p.state === 'DANGER') {
                p.dangerTimer -= dt;
                if (p.dangerTimer <= 0) {
                    p.state = 'KO';
                    this.spawnText(p.x, p.y - 24, 'K.O.', '#ff2222');
                    if (p.index === this.activeHeroIndex) {
                        const alive = this.party.find(h => h.state !== 'KO');
                        if (alive) this.activeHeroIndex = alive.index;
                        else {
                            // Party wipe -> return safely to Cornelia Inn
                            this.party.forEach(h => { h.hp = Math.round(h.maxHp * 0.5); h.mp = h.maxMp; h.state = 'IDLE'; });
                            this.loadMap('cornelia_town');
                            this.showToast('Party tumbang — Kembali ke Cornelia!');
                            return;
                        }
                    }
                }
            }

            if (p.state === 'WALK') {
                p.animTimer += dt;
                if (p.animTimer > 0.14) { p.animTimer = 0; p.animFrame = (p.animFrame + 1) % 4; }
            } else if (p.state === 'IDLE') {
                p.animFrame = 0;
            }
        }

        // Check Flee from Roaming Battle Ring
        if (this.inCombat && !this.mapData.waveMode) {
            const hero = this.getActiveHero();
            const dRing = Math.hypot(hero.x - this.battleCenter.x, hero.y - this.battleCenter.y);
            if (dRing > this.battleRadius + 14) {
                this.inCombat = false;
                this.enemies.forEach(e => { if (e.state !== 'DEAD' && e.alerted) e.resetHome(); });
                AudioEngine.setBgmMode('town');
                this.spawnText(hero.x, hero.y - 26, 'KABUR!', '#93c5fd');
            }
        }

        // Update enemies
        let aliveEnemies = 0;
        for (const e of this.enemies) {
            if (e.state !== 'DEAD') {
                aliveEnemies++;
                e.update(dt);
            }
        }

        if (this.mapData.waveMode && aliveEnemies === 0) {
            if (this.waveRespawnTimer <= 0) {
                this.waveRespawnTimer = 2.4;
                this.spawnText(240, 120, `WAVE ${this.wave} CLEAR!`, '#fde047');
            } else {
                this.waveRespawnTimer -= dt;
                if (this.waveRespawnTimer <= 0) {
                    this.wave++;
                    this.spawnArenaWave();
                    this.updateObjectiveUI();
                }
            }
        }

        // Projectiles
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const pr = this.projectiles[i];
            pr.life -= dt;
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;

            let hit = false;
            for (const e of this.enemies) {
                if (e.state === 'DEAD') continue;
                if (Math.hypot(e.x - pr.x, e.y - pr.y) < 13) {
                    hit = true;
                    if (pr.onHitRadius > 0) {
                        this.spawnSlashEffect(pr.x, pr.y, pr.color, pr.onHitRadius);
                        for (const aoe of this.enemies) {
                            if (aoe.state !== 'DEAD' && Math.hypot(aoe.x - pr.x, aoe.y - pr.y) <= pr.onHitRadius) {
                                aoe.takeDamage(pr.damage);
                            }
                        }
                    } else {
                        e.takeDamage(pr.damage);
                        this.spawnSlashEffect(pr.x, pr.y, pr.color, 8);
                    }
                    AudioEngine.play('hit');
                    break;
                }
            }
            if (hit || pr.life <= 0) this.projectiles.splice(i, 1);
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].life -= dt;
            if (this.particles[i].life <= 0) this.particles.splice(i, 1);
        }
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            this.floatingTexts[i].life -= dt;
            this.floatingTexts[i].y -= 18 * dt;
            if (this.floatingTexts[i].life <= 0) this.floatingTexts.splice(i, 1);
        }

        this.checkPortals();
    }
};
