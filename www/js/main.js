import { GameState } from './core/state.js';
import { Input } from './core/input.js';
import { Camera } from './core/camera.js';
import { AudioEngine } from './core/audio.js';
import { MapManager } from './world/map.js';
import { Actions } from './combat/actions.js';
import { AI } from './combat/ai.js';
import { HUD } from './ui/hud.js';
import { TacticalMenu } from './ui/tacticalMenu.js';
import { ch0Arena } from './data/chapters/ch0_arena.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

let lastTime = 0, fpsTimer = 0, frameCount = 0;

function init() {
    Input.init();
    AudioEngine.init();
    TacticalMenu.init();
    GameState.init(ch0Arena);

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

    MapManager.render(ctx);

    for (const e of GameState.enemies) {
        e.renderTelegraph(ctx);
    }

    const entities = [...GameState.party, ...GameState.enemies];
    entities.sort((a, b) => a.y - b.y);
    for (const ent of entities) ent.render(ctx);

    for (const pr of GameState.projectiles) {
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
    }
    for (const pt of GameState.particles) pt.render(ctx);

    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    for (const ft of GameState.floatingTexts) {
        ctx.fillStyle = '#000';
        ctx.fillText(ft.text, ft.x + 0.8, ft.y + 0.8);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
    }

    ctx.restore();
    HUD.update();
}

window.addEventListener('load', init);
