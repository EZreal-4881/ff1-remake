import { jobs } from '../data/jobs.js';
import { AudioEngine } from './audio.js';
import { Camera } from './camera.js';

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
        this.aiTimer = Math.random() * 0.2;

        this.sprite = new Image();
        this.sprite.src = `assets/hero_${jobKey}.png`;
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

        if (this.state === 'KO') {
            ctx.globalAlpha = 0.4;
        } else if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 20) % 2 === 0) {
            ctx.globalAlpha = 0.55;
        }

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
        ctx.drawImage(
            this.sprite,
            this.animFrame * 16, row * 24, 16, 24,
            Math.floor(x - 8), Math.floor(y - 22), 16, 24
        );
    }
}

class Enemy {
    constructor(id, x, y, wave = 1) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.maxHp = 85 + (wave - 1) * 25;
        this.hp = this.maxHp;
        this.atk = 18 + (wave - 1) * 3;
        this.def = 10 + (wave - 1) * 2;
        this.speed = 38;

        this.dir = 'DOWN';
        this.animFrame = 0;
        this.animTimer = 0;
        this.hitFlash = 0;
        this.state = 'CHASE';
        this.stateTimer = 0;
        this.telegraphX = x;
        this.telegraphY = y;
        this.telegraphRadius = 22;
        this.telegraphMax = 0.75;

        this.sprite = new Image();
        this.sprite.src = 'assets/enemy_goblin.png';
    }

    takeDamage(amount, kbX = 0, kbY = 0) {
        if (this.state === 'DEAD') return;
        this.hp = Math.max(0, this.hp - amount);
        this.hitFlash = 0.14;
        this.x = Math.max(24, Math.min(456, this.x + kbX));
        this.y = Math.max(28, Math.min(236, this.y + kbY));
        GameState.spawnText(this.x, this.y - 24, `${amount}`, '#ffffff');

        if (this.hp <= 0) {
            this.state = 'DEAD';
            GameState.spawnSlashEffect(this.x, this.y - 8, '#f0c243');
        }
    }

    update(dt) {
        if (this.state === 'DEAD') return;
        if (this.hitFlash > 0) this.hitFlash -= dt;

        this.animTimer += dt;
        if (this.animTimer > 0.25) {
            this.animTimer = 0;
            this.animFrame = (this.animFrame + 1) % 2;
        }

        let target = null;
        let bestScore = Infinity;
        for (const h of GameState.party) {
            if (h.state === 'KO' || h.state === 'DANGER') continue;
            const d = Math.hypot(h.x - this.x, h.y - this.y);
            const aggroBias = (h.jobKey === 'warrior') ? 0.75 : 1.0;
            if (d * aggroBias < bestScore) {
                bestScore = d * aggroBias;
                target = h;
            }
        }
        if (!target) return;

        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const dist = Math.hypot(dx, dy);

        if (this.state === 'CHASE') {
            if (dist > 20) {
                this.x += (dx / dist) * this.speed * dt;
                this.y += (dy / dist) * this.speed * dt;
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
                GameState.spawnSlashEffect(this.telegraphX, this.telegraphY, '#ff4444');
                for (const h of GameState.party) {
                    const hd = Math.hypot(h.x - this.telegraphX, h.y - this.telegraphY);
                    if (hd <= this.telegraphRadius + 6) {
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
        if (this.state !== 'TELEGRAPH') return;
        const progress = 1 - (this.stateTimer / this.telegraphMax);
        ctx.save();
        ctx.fillStyle = 'rgba(255, 40, 40, 0.22)';
        ctx.strokeStyle = 'rgba(255, 70, 70, 0.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(this.telegraphX, this.telegraphY, this.telegraphRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 50, 50, 0.35)';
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
            ctx.drawImage(
                this.sprite,
                this.animFrame * 16, row * 24, 16, 24,
                Math.floor(this.x - 8), Math.floor(this.y - 22), 16, 24
            );
        }

        ctx.fillStyle = '#222';
        ctx.fillRect(this.x - 10, this.y - 26, 20, 2.5);
        ctx.fillStyle = '#e03a3a';
        ctx.fillRect(this.x - 10, this.y - 26, (this.hp / this.maxHp) * 20, 2.5);
    }
}

export const GameState = {
    party: [],
    activeHeroIndex: 0,
    enemies: [],
    projectiles: [],
    particles: [],
    floatingTexts: [],
    mapData: null,

    timeScale: 1.0,
    tacticalOpen: false,
    wave: 1,
    waveRespawnTimer: 0,
    inventory: {
        potion: 6,
        ether: 4,
        phoenix_down: 2
    },

    init(chapterData) {
        this.mapData = chapterData;
        this.party = [
            new Hero('warrior', 240, 165, 0),
            new Hero('thief', 210, 175, 1),
            new Hero('black_mage', 270, 175, 2),
            new Hero('white_mage', 240, 195, 3),
        ];
        this.activeHeroIndex = 0;
        this.wave = 1;
        this.spawnWave();
    },

    spawnWave() {
        this.enemies = [
            new Enemy(`g_${this.wave}_1`, 140, 75, this.wave),
            new Enemy(`g_${this.wave}_2`, 240, 65, this.wave),
            new Enemy(`g_${this.wave}_3`, 340, 75, this.wave),
        ];
        const obj = document.getElementById('objective');
        if (obj) obj.textContent = `CH. 0 ARENA - WAVE ${this.wave} (TAHAN ATTACK / TEKAN CMD)`;
    },

    getActiveHero() {
        return this.party[this.activeHeroIndex];
    },

    getNearestEnemy(x, y, maxDist = 999) {
        let best = null;
        let minD = maxDist;
        for (const e of this.enemies) {
            if (e.state === 'DEAD') continue;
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
        this.projectiles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color, damage, onHitRadius,
            life: 1.5
        });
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
        this.floatingTexts.push({ x, y, text, color, life: 0.75 });
    },

    update(dt) {
        for (const p of this.party) {
            if (p.hitFlash > 0) p.hitFlash -= dt;
            if (p.invulnTimer > 0) p.invulnTimer -= dt;
            if (p.attackCooldown > 0) p.attackCooldown -= dt;

            if (p.stasisTimer > 0) {
                p.stasisTimer -= dt;
                if (p.stasisTimer <= 0) p.mp = Math.min(p.maxMp, p.maxMp * 0.25);
            } else if (p.state !== 'KO' && p.state !== 'DANGER') {
                p.mp = Math.min(p.maxMp, p.mp + 4.5 * dt);
            }

            if (p.state === 'DANGER') {
                p.dangerTimer -= dt;
                if (p.dangerTimer <= 0) {
                    p.state = 'KO';
                    this.spawnText(p.x, p.y - 24, 'K.O.', '#ff2222');
                    if (p.index === this.activeHeroIndex) {
                        const alive = this.party.find(h => h.state !== 'KO');
                        if (alive) this.activeHeroIndex = alive.index;
                    }
                }
            }

            if (p.state === 'WALK') {
                p.animTimer += dt;
                if (p.animTimer > 0.14) {
                    p.animTimer = 0;
                    p.animFrame = (p.animFrame + 1) % 4;
                }
            } else if (p.state === 'IDLE') {
                p.animFrame = 0;
            }
        }

        let aliveEnemies = 0;
        for (const e of this.enemies) {
            if (e.state !== 'DEAD') {
                aliveEnemies++;
                e.update(dt);
            }
        }

        if (aliveEnemies === 0) {
            if (this.waveRespawnTimer <= 0) {
                this.waveRespawnTimer = 2.5;
                this.spawnText(240, 120, `WAVE ${this.wave} CLEAR!`, '#f0c243');
            } else {
                this.waveRespawnTimer -= dt;
                if (this.waveRespawnTimer <= 0) {
                    this.wave++;
                    this.spawnWave();
                }
            }
        }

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
                        for (const aoeTarget of this.enemies) {
                            if (aoeTarget.state !== 'DEAD' && Math.hypot(aoeTarget.x - pr.x, aoeTarget.y - pr.y) <= pr.onHitRadius) {
                                aoeTarget.takeDamage(pr.damage);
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
            const ft = this.floatingTexts[i];
            ft.life -= dt;
            ft.y -= 18 * dt;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }
    }
};
