import { GameState, calcDamage } from '../core/state.js';
import { AudioEngine } from '../core/audio.js';
import { MapManager } from '../world/map.js';

export const AI = {
    update(dt) {
        const activeIdx = GameState.activeHeroIndex;
        const leader = GameState.getActiveHero();
        if (!leader) return;

        const isSafe = GameState.mapData?.safeZone;

        for (let i = 0; i < GameState.party.length; i++) {
            if (i === activeIdx) continue;
            const m = GameState.party[i];
            if (m.state === 'KO' || m.state === 'DANGER') continue;

            // Safe Zone or out of combat: relaxed follow formation
            if (isSafe || !GameState.inCombat) {
                const offsetIdx = i < activeIdx ? i + 1 : i;
                const tx = leader.x + (offsetIdx - 2) * 14;
                const ty = leader.y + 14;
                this.moveToward(m, tx, ty, 16, dt);
                continue;
            }

            // Combat mode: only attack alerted enemies
            const enemy = GameState.getNearestEnemy(m.x, m.y, 260, true);

            if (m.role === 'HEALER' && m.attackCooldown <= 0 && m.mp >= 18 && m.stasisTimer <= 0) {
                const injured = GameState.party.find(
                    h => h.state !== 'KO' && (h.state === 'DANGER' || h.hp / h.maxHp < 0.6)
                );
                if (injured) {
                    m.spendMp(18);
                    m.attackCooldown = 1.8;
                    const healVal = Math.round(m.mag * 2.4);
                    injured.heal(healVal);
                    GameState.spawnSlashEffect(injured.x, injured.y - 8, '#34eb64', 15);
                    AudioEngine.play('heal');
                    continue;
                }
            }

            if (!enemy) {
                this.moveToward(m, leader.x + (i - 1.5) * 16, leader.y + 14, 20, dt);
                continue;
            }

            const dist = Math.hypot(enemy.x - m.x, enemy.y - m.y);
            if (m.role === 'RANGED_DPS' || m.role === 'HEALER') {
                if (dist < 50) {
                    this.moveAway(m, enemy.x, enemy.y, dt);
                } else if (dist > m.attackRange) {
                    this.moveToward(m, enemy.x, enemy.y, m.attackRange - 10, dt);
                } else {
                    m.state = 'IDLE';
                    if (m.attackCooldown <= 0) {
                        m.attackCooldown = m.attackCooldownMax + 0.35;
                        const isSpell = (m.role === 'RANGED_DPS' && m.mp >= 20 && m.stasisTimer <= 0);
                        if (isSpell) {
                            m.spendMp(16);
                            const dmg = calcDamage(m.mag, 1.35, enemy.def);
                            GameState.spawnProjectile(m.x, m.y - 10, enemy, 165, '#ff6622', dmg, 24);
                        } else {
                            const dmg = calcDamage(m.mag, 0.65, enemy.def);
                            GameState.spawnProjectile(m.x, m.y - 10, enemy, 150, '#7dd3fc', dmg, 0);
                        }
                    }
                }
            } else {
                if (dist > m.attackRange - 2) {
                    this.moveToward(m, enemy.x, enemy.y, m.attackRange - 4, dt);
                } else {
                    m.state = 'IDLE';
                    if (m.attackCooldown <= 0) {
                        m.attackCooldown = m.attackCooldownMax + 0.25;
                        const dmg = calcDamage(m.atk, 0.85, enemy.def);
                        enemy.takeDamage(dmg);
                        GameState.spawnSlashEffect(enemy.x, enemy.y - 8, '#e2e8f0', 10);
                    }
                }
            }
        }
    },

    moveToward(m, tx, ty, stopDist, dt) {
        const dx = tx - m.x;
        const dy = ty - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 140) {
            // Catch-up warp if stuck behind building
            m.x = tx; m.y = ty;
            return;
        }
        if (dist > stopDist) {
            m.state = 'WALK';
            const spd = m.speed * 0.94;
            const nx = m.x + (dx / dist) * spd * dt;
            const ny = m.y + (dy / dist) * spd * dt;
            if (!MapManager.isSolid(nx, m.y)) m.x = nx;
            if (!MapManager.isSolid(m.x, ny)) m.y = ny;
            m.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');
        } else {
            m.state = 'IDLE';
        }
    },

    moveAway(m, ex, ey, dt) {
        const dx = m.x - ex;
        const dy = m.y - ey;
        const dist = Math.hypot(dx, dy) || 1;
        m.state = 'WALK';
        const spd = m.speed * 0.85;
        const nx = m.x + (dx / dist) * spd * dt;
        const ny = m.y + (dy / dist) * spd * dt;
        if (!MapManager.isSolid(nx, m.y)) m.x = nx;
        if (!MapManager.isSolid(m.x, ny)) m.y = ny;
    }
};
