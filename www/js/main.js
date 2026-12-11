import { GameState } from './core/state.js';
import { Input } from './core/input.js';
import { Camera } from './core/camera.js';
import { AudioEngine } from './core/audio.js';
import { MapManager } from './world/map.js';
import { Lighting } from './world/lighting.js';
import { Dialog } from './world/dialog.js';
import { Actions } from './combat/actions.js';
import { AI } from './combat/ai.js';
import { HUD } from './ui/hud.js';
import { TacticalMenu } from './ui/tacticalMenu.js';
import { ShopUI } from './ui/shop.js';
import { PauseMenu } from './ui/pauseMenu.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

let lastTime = 0, fpsTimer = 0, frameCount = 0;

function init() {
    MapManager.init();
    Input.init();
    AudioEngine.init();
    Dialog.init();
    TacticalMenu.init();
    ShopUI.init();
    PauseMenu.init();
    GameState.init();

    document.querySelectorAll('.party-member').forEach(el => {
        el.addEventListener('click', () => {
            const idx = parseInt(el.getAttribute('data-index'));
            GameState.switchHero(idx);
            AudioEngine.play('switch');
        });
    });

    requestAnimationFrame(gameLoop);
}

function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    let dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    if (dt > 0.1) dt = 0.1;

    update(dt);
    render();

    frameCount++;
    fpsTimer += dt;
    if (fpsTimer >= 1.0) {
        document.getElementById('fpsCounter').textContent = `${frameCount} FPS`;
        frameCount = 0;
        fpsTimer = 0;
    }

    requestAnimationFrame(gameLoop);
}

function update(dt) {
    Input.update();
    MapManager.update(dt);
    Lighting.update(dt);

    if (GameState.modalOpen) return;

    const scaledDt = dt * GameState.timeScale;
    if (!GameState.tacticalOpen) {
        Actions.update(scaledDt);
    }
    AI.update(scaledDt);
    GameState.update(scaledDt);
    Camera.update(dt);
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(Math.floor(canvas.width / 2 - Camera.x), Math.floor(canvas.height / 2 - Camera.y));

    // 1. Tilemap & portals
    MapManager.render(ctx);

    // 2. Red Roaming Combat Ring (ala FFXV)
    if (GameState.inCombat && !GameState.mapData?.waveMode) {
        ctx.save();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(GameState.battleCenter.x, GameState.battleCenter.y, GameState.battleRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // 3. Enemy Telegraphs
    for (const e of GameState.enemies) e.renderTelegraph(ctx);

    // 4. Y-Sorted Renderables (Props, NPCs, Heroes, Enemies)
    const renderList = [];
    for (const p of (GameState.mapData?.props || [])) {
        renderList.push({ y: p.y, draw: () => MapManager.renderProp(ctx, p) });
    }
    for (const npc of (GameState.mapData?.npcs || [])) {
        renderList.push({ y: npc.y, draw: () => MapManager.renderNpc(ctx, npc) });
    }
    for (const h of GameState.party) {
        renderList.push({ y: h.y, draw: () => h.render(ctx) });
    }
    for (const e of GameState.enemies) {
        if (e.state !== 'DEAD') renderList.push({ y: e.y, draw: () => e.render(ctx) });
    }
    renderList.sort((a, b) => a.y - b.y);
    for (const item of renderList) item.draw();

    // 5. Projectiles & Slash Particles
    for (const pr of GameState.projectiles) {
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
    }
    for (const pt of GameState.particles) pt.render(ctx);

    // 6. Stardew Ambient Petals & Lantern Radial Glow
    Lighting.renderWorldEffects(ctx);

    // 7. Floating Numbers
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    for (const ft of GameState.floatingTexts) {
        ctx.fillStyle = '#000';
        ctx.fillText(ft.text, ft.x + 0.8, ft.y + 0.8);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
    }

    ctx.restore();

    // 8. Screen-level warm/torch atmosphere tint
    Lighting.renderScreenTint(ctx, canvas.width, canvas.height);

    HUD.update();
}

window.addEventListener('load', init);
