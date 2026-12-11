import os
import sys

# 1. STRUKTUR FOLDER MODULAR
FOLDERS = [
    ".github/workflows",
    "www",
    "www/css",
    "www/assets",
    "www/js/core",
    "www/js/combat",
    "www/js/world",
    "www/js/ui",
    "www/js/data/chapters",
]

# 2. FILE DEFINITIONS
FILES = {}

# --- GitHub Actions Build APK Workflow ---
FILES[".github/workflows/build-apk.yml"] = """name: Build Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: 18

      - name: Setup Java JDK
        uses: actions/setup-java@v3
        with:
          distribution: 'zulu'
          java-version: '17'

      - name: Install Dependencies
        run: |
          npm install
          npm install @capacitor/core @capacitor/cli @capacitor/android

      - name: Sync Capacitor
        run: |
          npx cap sync android

      - name: Build Android Debug APK
        run: |
          cd android
          chmod +x gradlew
          ./gradlew assembleDebug

      - name: Upload APK Artifact
        uses: actions/upload-artifact@v3
        with:
          name: ff1-remake-milestone0-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
"""

# --- Capacitor Configuration ---
FILES["capacitor.config.json"] = """{
  "appId": "com.zaskia3d.ff1remake",
  "appName": "FF1 Remake FFXV",
  "webDir": "www",
  "bundledWebRuntime": false,
  "plugins": {
    "SplashScreen": {
      "launchShowDuration": 1000
    }
  },
  "android": {
    "allowMixedContent": true,
    "screenOrientation": "landscape",
    "immersiveMode": true
  }
}"""

FILES["package.json"] = """{
  "name": "ff1-remake-ffxv",
  "version": "0.1.0",
  "description": "Final Fantasy 1 Remake with FFXV Real-time Combat in WebView",
  "main": "index.js",
  "scripts": {
    "start": "python3 -m http.server 8080 --directory www",
    "cap:add": "npx cap add android",
    "cap:sync": "npx cap sync android",
    "cap:open": "npx cap open android"
  },
  "dependencies": {
    "@capacitor/android": "^5.0.0",
    "@capacitor/cli": "^5.0.0",
    "@capacitor/core": "^5.0.0"
  }
}"""

# --- Assets Generator (generate_assets.py) ---
FILES["generate_assets.py"] = """import os
from PIL import Image, ImageDraw

def create_tileset():
    # 16x16 tileset: 128x16 (8 tiles)
    # 0: Grass, 1: Dark Grass, 2: Stone Floor, 3: Wall/Brick, 4: Dirt, 5: Fence, 6: Flower, 7: Water
    img = Image.new("RGBA", (128, 16), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Tile 0: Warm Grass (Stardew style)
    draw.rectangle([0, 0, 15, 15], fill=(114, 161, 74))
    for x, y in [(2,3), (5,12), (12,4), (9,9), (3,10), (14,13)]:
        draw.point((x, y), fill=(84, 126, 50))
    for x, y in [(4,2), (10,3), (7,11), (13,8)]:
        draw.point((x, y), fill=(145, 196, 92))

    # Tile 1: Dark Grass/Detail
    draw.rectangle([16, 0, 31, 15], fill=(94, 141, 54))
    for x, y in [(18,4), (25,2), (28,10), (20,12)]:
        draw.point((x, y), fill=(64, 100, 35))

    # Tile 2: Stone Floor
    draw.rectangle([32, 0, 47, 15], fill=(140, 142, 145))
    draw.rectangle([33, 1, 46, 14], fill=(160, 162, 165))
    draw.line([(32, 0), (47, 0)], fill=(110, 112, 115))
    draw.line([(32, 0), (32, 15)], fill=(110, 112, 115))
    for x, y in [(35,4), (42,5), (38,10), (44,12)]:
        draw.point((x, y), fill=(120, 122, 125))

    # Tile 3: Brick Wall
    draw.rectangle([48, 0, 63, 15], fill=(102, 57, 49))
    draw.line([(48, 5), (63, 5)], fill=(71, 37, 32))
    draw.line([(48, 10), (63, 10)], fill=(71, 37, 32))
    for x in [54, 60]: draw.line([(x, 0), (x, 4)], fill=(71, 37, 32))
    for x in [51, 57]: draw.line([(x, 5), (x, 9)], fill=(71, 37, 32))
    for x in [55, 61]: draw.line([(x, 10), (x, 15)], fill=(71, 37, 32))

    # Tile 4: Dirt Path
    draw.rectangle([64, 0, 79, 15], fill=(155, 118, 83))
    for x, y in [(66,3), (74,5), (71,11), (77,10), (68,13)]:
        draw.point((x, y), fill=(120, 88, 56))

    # Tile 5: Wooden Fence
    draw.rectangle([80, 0, 95, 15], fill=(0, 0, 0, 0))
    draw.rectangle([82, 4, 85, 15], fill=(139, 90, 43))
    draw.rectangle([90, 4, 93, 15], fill=(139, 90, 43))
    draw.line([(80, 6), (95, 6)], fill=(110, 70, 30))
    draw.line([(80, 11), (95, 11)], fill=(110, 70, 30))

    # Tile 6: Flowers
    draw.rectangle([96, 0, 111, 15], fill=(114, 161, 74))
    for px, py, c in [(99,5, (230,70,70)), (106,4, (240,220,60)), (102,11, (240,220,60)), (108,10, (230,70,70))]:
        draw.rectangle([px, py, px+1, py+1], fill=c)

    # Tile 7: Water
    draw.rectangle([112, 0, 127, 15], fill=(54, 115, 186))
    draw.line([(114, 4), (119, 4)], fill=(86, 155, 222))
    draw.line([(120, 11), (125, 11)], fill=(86, 155, 222))

    img.save("www/assets/tileset.png")
    print("Generated www/assets/tileset.png")

def create_hero_spritesheet(filename, primary_col, accent_col, hat_col=None):
    # 16x24 per frame. 4 directions (Down, Up, Left, Right) x 4 frames (Idle, Walk1, Idle2, Walk2) = 64x96
    img = Image.new("RGBA", (64, 96), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    for row, dir_name in enumerate(["DOWN", "UP", "LEFT", "RIGHT"]):
        for col in range(4):
            x0 = col * 16
            y0 = row * 24
            is_step = (col % 2 == 1)
            step_alt = (col == 3)

            # Shadow
            draw.ellipse([x0+3, y0+20, x0+12, y0+23], fill=(0, 0, 0, 60))

            # Body / Tunic
            body_y = y0 + 11
            draw.rectangle([x0+4, body_y, x0+11, y0+19], fill=primary_col)
            
            # Head / Hair
            head_y = y0 + 4
            draw.rectangle([x0+4, head_y, x0+11, head_y+6], fill=(242, 197, 145)) # Skin

            # Face / Details based on direction
            if dir_name == "DOWN":
                draw.rectangle([x0+4, head_y, x0+11, head_y+2], fill=accent_col) # Hair/Helm
                draw.point((x0+5, head_y+4), fill=(60, 40, 20)) # Eye L
                draw.point((x0+10, head_y+4), fill=(60, 40, 20)) # Eye R
                draw.rectangle([x0+4, y0+11, x0+11, y0+13], fill=accent_col) # Collar
            elif dir_name == "UP":
                draw.rectangle([x0+4, head_y, x0+11, head_y+6], fill=accent_col) # Back hair/helm
            elif dir_name == "LEFT":
                draw.rectangle([x0+4, head_y, x0+7, head_y+3], fill=accent_col) # Side hair
                draw.point((x0+5, head_y+4), fill=(60, 40, 20)) # Eye
                draw.rectangle([x0+4, y0+11, x0+7, y0+18], fill=accent_col)
            elif dir_name == "RIGHT":
                draw.rectangle([x0+8, head_y, x0+11, head_y+3], fill=accent_col) # Side hair
                draw.point((x0+10, head_y+4), fill=(60, 40, 20)) # Eye
                draw.rectangle([x0+8, y0+11, x0+11, y0+18], fill=accent_col)

            # Hat / Special feature
            if hat_col:
                draw.polygon([(x0+7, y0+1), (x0+3, y0+6), (x0+12, y0+6)], fill=hat_col)
                draw.line([(x0+2, y0+6), (x0+13, y0+6)], fill=(220, 180, 50))

            # Feet / Legs
            leg_y = y0 + 20
            if is_step:
                if step_alt:
                    draw.rectangle([x0+4, leg_y, x0+6, leg_y+2], fill=(40, 30, 20))
                    draw.rectangle([x0+9, leg_y-1, x0+11, leg_y+1], fill=(40, 30, 20))
                else:
                    draw.rectangle([x0+4, leg_y-1, x0+6, leg_y+1], fill=(40, 30, 20))
                    draw.rectangle([x0+9, leg_y, x0+11, leg_y+2], fill=(40, 30, 20))
            else:
                draw.rectangle([x0+4, leg_y, x0+6, leg_y+2], fill=(40, 30, 20))
                draw.rectangle([x0+9, leg_y, x0+11, leg_y+2], fill=(40, 30, 20))

    img.save(f"www/assets/{filename}")
    print(f"Generated www/assets/{filename}")

def create_enemy_sprite():
    # Goblin dummy enemy: 16x24, 4 directions x 2 frames = 32x96
    img = Image.new("RGBA", (32, 96), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    for row, dir_name in enumerate(["DOWN", "UP", "LEFT", "RIGHT"]):
        for col in range(2):
            x0 = col * 16
            y0 = row * 24
            # Shadow
            draw.ellipse([x0+4, y0+20, x0+11, y0+23], fill=(0, 0, 0, 50))
            # Green skin
            draw.rectangle([x0+5, y0+6, x0+10, y0+11], fill=(74, 138, 50))
            # Eyes
            if dir_name == "DOWN":
                draw.point((x0+6, y0+8), fill=(240, 210, 30))
                draw.point((x0+9, y0+8), fill=(240, 210, 30))
            # Ragged clothes
            draw.rectangle([x0+4, y0+12, x0+11, y0+19], fill=(112, 70, 36))
            # Tiny club/weapon
            draw.rectangle([x0+12, y0+10, x0+14, y0+16], fill=(150, 110, 60))
            # Legs
            draw.rectangle([x0+5, y0+20, x0+6, y0+22], fill=(74, 138, 50))
            draw.rectangle([x0+9, y0+20, x0+10, y0+22], fill=(74, 138, 50))

    img.save("www/assets/enemy_goblin.png")
    print("Generated www/assets/enemy_goblin.png")

if __name__ == "__main__":
    os.makedirs("www/assets", exist_ok=True)
    create_tileset()
    create_hero_spritesheet("hero_warrior.png", (186, 45, 45), (150, 155, 165))   # Red, Silver armor
    create_hero_spritesheet("hero_thief.png", (50, 135, 75), (200, 130, 50))      # Green, Brown bandana
    create_hero_spritesheet("hero_black_mage.png", (35, 75, 160), (45, 45, 45), hat_col=(30, 60, 140)) # Blue robe, hat
    create_hero_spritesheet("hero_white_mage.png", (230, 225, 220), (186, 45, 45)) # White, Red triangles
    create_enemy_sprite()
"""

# --- index.html ---
FILES["www/index.html"] = """<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
    <title>FF1 FFXV Remake - Milestone 0</title>
    <link rel="stylesheet" href="css/ui.css">
</head>
<body>
    <!-- Game Canvas (480x270 Virtual Pixel Resolution) -->
    <div id="gameContainer">
        <canvas id="gameCanvas" width="480" height="270"></canvas>

        <!-- UI OVERLAY -->
        <div id="uiOverlay">
            <!-- Top Left: Party Portraits & HUD -->
            <div id="partyHUD">
                <div class="party-member active" data-index="0" id="hud-0">
                    <div class="avatar warrior">W</div>
                    <div class="bars">
                        <div class="name">WARRIOR</div>
                        <div class="bar-container hp"><div class="fill" id="hp-0" style="width: 100%"></div></div>
                        <div class="bar-container mp"><div class="fill" id="mp-0" style="width: 100%"></div></div>
                    </div>
                </div>
                <div class="party-member" data-index="1" id="hud-1">
                    <div class="avatar thief">T</div>
                    <div class="bars">
                        <div class="name">THIEF</div>
                        <div class="bar-container hp"><div class="fill" id="hp-1" style="width: 100%"></div></div>
                        <div class="bar-container mp"><div class="fill" id="mp-1" style="width: 100%"></div></div>
                    </div>
                </div>
                <div class="party-member" data-index="2" id="hud-2">
                    <div class="avatar black">BM</div>
                    <div class="bars">
                        <div class="name">B. MAGE</div>
                        <div class="bar-container hp"><div class="fill" id="hp-2" style="width: 100%"></div></div>
                        <div class="bar-container mp"><div class="fill" id="mp-2" style="width: 100%"></div></div>
                    </div>
                </div>
                <div class="party-member" data-index="3" id="hud-3">
                    <div class="avatar white">WM</div>
                    <div class="bars">
                        <div class="name">W. MAGE</div>
                        <div class="bar-container hp"><div class="fill" id="hp-3" style="width: 100%"></div></div>
                        <div class="bar-container mp"><div class="fill" id="mp-3" style="width: 100%"></div></div>
                    </div>
                </div>
            </div>

            <!-- Top Center: Objective & FPS -->
            <div id="topBar">
                <div id="objective">CH. 0: ARENA LATIHAN - KONTROL & COMBAT</div>
                <div id="fpsCounter">60 FPS</div>
            </div>

            <!-- Left: Virtual Joystick Zone -->
            <div id="joystickZone">
                <div id="joystickBase">
                    <div id="joystickStick"></div>
                </div>
            </div>

            <!-- Right: Action Buttons (Attack, Dodge, Warp) -->
            <div id="actionButtons">
                <button id="btnWarp" class="action-btn warp">WARP</button>
                <div class="row-lower">
                    <button id="btnDodge" class="action-btn dodge">DODGE</button>
                    <button id="btnAttack" class="action-btn attack">ATTACK</button>
                </div>
            </div>

            <!-- Tactical Slow-Mo Toggle -->
            <button id="btnTactical">CMD</button>
        </div>
    </div>

    <script type="module" src="js/main.js"></script>
</body>
</html>
"""

# --- CSS (ui.css) ---
FILES["www/css/ui.css"] = """* {
    box-sizing: border-box;
    user-select: none;
    -webkit-user-select: none;
    touch-action: none;
    -webkit-tap-highlight-color: transparent;
    margin: 0;
    padding: 0;
}

body, html {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000;
    font-family: 'Courier New', Courier, monospace;
}

#gameContainer {
    position: relative;
    width: 100vw;
    height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;
}

canvas {
    width: 100%;
    height: 100%;
    object-fit: contain;
    image-rendering: pixelated;
    background: #111;
}

#uiOverlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
}

/* HUD PORTRAITS */
#partyHUD {
    position: absolute;
    top: 10px;
    left: 10px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    pointer-events: auto;
}

.party-member {
    display: flex;
    align-items: center;
    background: rgba(12, 22, 51, 0.75);
    border: 1px solid #3b5087;
    border-radius: 4px;
    padding: 3px 6px;
    width: 130px;
    cursor: pointer;
    transition: transform 0.1s, border-color 0.2s;
}

.party-member.active {
    border-color: #f0c243;
    background: rgba(22, 45, 99, 0.9);
    transform: scale(1.05);
}

.avatar {
    width: 22px;
    height: 22px;
    border-radius: 2px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: bold;
    font-size: 10px;
    color: #fff;
    margin-right: 6px;
}
.avatar.warrior { background: #b02323; }
.avatar.thief { background: #28803a; }
.avatar.black { background: #1e3d99; }
.avatar.white { background: #992e8d; border: 1px solid #fff; }

.bars {
    flex: 1;
    display: flex;
    flex-direction: column;
}

.name {
    font-size: 8px;
    color: #fff;
    margin-bottom: 2px;
}

.bar-container {
    width: 100%;
    height: 4px;
    background: #111;
    border-radius: 1px;
    overflow: hidden;
    margin-bottom: 1px;
}

.bar-container .fill {
    height: 100%;
    transition: width 0.15s ease-out;
}

.bar-container.hp .fill { background: #24d13e; }
.bar-container.mp .fill { background: #248bd1; }

/* TOP BAR */
#topBar {
    position: absolute;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    pointer-events: none;
}

#objective {
    background: rgba(0, 0, 0, 0.7);
    color: #f0c243;
    padding: 3px 10px;
    font-size: 9px;
    border-radius: 10px;
    border: 1px solid #444;
}

#fpsCounter {
    color: #888;
    font-size: 8px;
    margin-top: 2px;
}

/* VIRTUAL JOYSTICK */
#joystickZone {
    position: absolute;
    bottom: 20px;
    left: 25px;
    width: 120px;
    height: 120px;
    pointer-events: auto;
    display: flex;
    align-items: center;
    justify-content: center;
}

#joystickBase {
    width: 80px;
    height: 80px;
    background: rgba(255, 255, 255, 0.15);
    border: 2px solid rgba(255, 255, 255, 0.4);
    border-radius: 50%;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
}

#joystickStick {
    width: 34px;
    height: 34px;
    background: rgba(255, 255, 255, 0.7);
    border-radius: 50%;
    box-shadow: 0 2px 5px rgba(0,0,0,0.5);
    position: absolute;
}

/* ACTION BUTTONS */
#actionButtons {
    position: absolute;
    bottom: 20px;
    right: 25px;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
    pointer-events: auto;
}

.row-lower {
    display: flex;
    gap: 10px;
    align-items: center;
}

.action-btn {
    border-radius: 50%;
    border: 2px solid #fff;
    color: #fff;
    font-weight: bold;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 8px rgba(0,0,0,0.5);
    font-family: inherit;
}

.action-btn.attack {
    width: 64px;
    height: 64px;
    background: radial-gradient(circle, #d93636, #941c1c);
    font-size: 11px;
}

.action-btn.dodge {
    width: 50px;
    height: 50px;
    background: radial-gradient(circle, #36a5d9, #1c6494);
    font-size: 9px;
}

.action-btn.warp {
    width: 50px;
    height: 50px;
    background: radial-gradient(circle, #8336d9, #501c94);
    font-size: 9px;
}

#btnTactical {
    position: absolute;
    top: 10px;
    right: 15px;
    padding: 5px 10px;
    background: #142852;
    border: 1px solid #4275d1;
    color: #fff;
    font-size: 9px;
    border-radius: 3px;
    pointer-events: auto;
    font-family: inherit;
}
"""

# --- JS MAIN (main.js) ---
FILES["www/js/main.js"] = """import { GameState } from './core/state.js';
import { Input } from './core/input.js';
import { Camera } from './core/camera.js';
import { AudioEngine } from './core/audio.js';
import { MapManager } from './world/map.js';
import { Actions } from './combat/actions.js';
import { AI } from './combat/ai.js';
import { HUD } from './ui/hud.js';
import { ch0Arena } from './data/chapters/ch0_arena.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

let lastTime = 0;
let fps = 0;
let fpsTimer = 0;
let frameCount = 0;

async function init() {
    // 1. Initialize input & audio
    Input.init(canvas);
    AudioEngine.init();

    // 2. Load chapter 0 data into GameState
    GameState.init(ch0Arena);

    // 3. Set up event listeners for HUD portrait clicking
    document.querySelectorAll('.party-member').forEach(el => {
        el.addEventListener('click', (e) => {
            const idx = parseInt(el.getAttribute('data-index'));
            GameState.switchHero(idx);
            AudioEngine.play('switch');
        });
    });

    // 4. Start loop
    requestAnimationFrame(gameLoop);
}

function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    let dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    if (dt > 0.1) dt = 0.1; // clamp lag spikes

    update(dt);
    render();

    // FPS Counter
    frameCount++;
    fpsTimer += dt;
    if (fpsTimer >= 1.0) {
        fps = frameCount;
        frameCount = 0;
        fpsTimer = 0;
        document.getElementById('fpsCounter').textContent = `${fps} FPS`;
    }

    requestAnimationFrame(gameLoop);
}

function update(dt) {
    Input.update();
    
    // Core updates
    Actions.update(dt);
    AI.update(dt);
    Camera.update(dt);

    // Update state particles / entities
    GameState.update(dt);
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    // Apply camera transform
    ctx.translate(Math.floor(canvas.width / 2 - Camera.x), Math.floor(canvas.height / 2 - Camera.y));

    // Render world map ground & barriers
    MapManager.render(ctx);

    // Y-Sorting entities
    const entities = [...GameState.party, ...GameState.enemies, ...GameState.particles];
    entities.sort((a, b) => (a.y || 0) - (b.y || 0));

    // Draw entities
    for (const ent of entities) {
        ent.render(ctx);
    }

    ctx.restore();

    // Render screen overlay UI
    HUD.update();
}

window.addEventListener('load', init);
"""

# --- JS CORE STATE (state.js) ---
FILES["www/js/core/state.js"] = """import { jobs } from '../data/jobs.js';

class Hero {
    constructor(jobKey, x, y, index) {
        const data = jobs[jobKey];
        this.index = index;
        this.jobKey = jobKey;
        this.name = data.name;
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.speed = data.speed;
        this.hp = data.maxHp;
        this.maxHp = data.maxHp;
        this.mp = data.maxMp;
        this.maxMp = data.maxMp;

        this.dir = 'DOWN';
        this.animTimer = 0;
        this.animFrame = 0;
        this.state = 'IDLE'; // IDLE, WALK, ATTACK, DODGE, WARP
        this.stateTimer = 0;

        // Visual / Spritesheet
        this.sprite = new Image();
        this.sprite.src = `assets/hero_${jobKey}.png`;
        this.width = 16;
        this.height = 24;
    }

    render(ctx) {
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Afterimage for Warp/Dodge
        if (this.state === 'WARP' || this.state === 'DODGE') {
            ctx.globalAlpha = 0.4;
            this.drawSprite(ctx, this.x - this.vx * 0.08, this.y - this.vy * 0.08);
            ctx.globalAlpha = 1.0;
        }

        this.drawSprite(ctx, this.x, this.y);
    }

    drawSprite(ctx, x, y) {
        const col = this.animFrame;
        const rowMap = { 'DOWN': 0, 'UP': 1, 'LEFT': 2, 'RIGHT': 3 };
        const row = rowMap[this.dir] || 0;

        ctx.drawImage(
            this.sprite,
            col * 16, row * 24, 16, 24,
            Math.floor(x - 8), Math.floor(y - 22), 16, 24
        );
    }
}

class Enemy {
    constructor(id, x, y, type) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.hp = 100;
        this.maxHp = 100;
        this.dir = 'DOWN';
        this.animFrame = 0;
        this.animTimer = 0;
        this.sprite = new Image();
        this.sprite.src = 'assets/enemy_goblin.png';
        this.hitFlash = 0;
    }

    render(ctx) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (this.hitFlash > 0) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.floor(this.x - 8), Math.floor(this.y - 22), 16, 24);
        } else {
            const rowMap = { 'DOWN': 0, 'UP': 1, 'LEFT': 2, 'RIGHT': 3 };
            const row = rowMap[this.dir] || 0;
            ctx.drawImage(
                this.sprite,
                this.animFrame * 16, row * 24, 16, 24,
                Math.floor(this.x - 8), Math.floor(this.y - 22), 16, 24
            );
        }

        // HP bar above enemy
        if (this.hp < this.maxHp) {
            ctx.fillStyle = '#222';
            ctx.fillRect(this.x - 10, this.y - 27, 20, 2);
            ctx.fillStyle = '#d93636';
            ctx.fillRect(this.x - 10, this.y - 27, Math.max(0, (this.hp / this.maxHp) * 20), 2);
        }
    }
}

export const GameState = {
    party: [],
    activeHeroIndex: 0,
    enemies: [],
    particles: [],
    mapData: null,

    init(chapterData) {
        this.mapData = chapterData;
        this.party = [
            new Hero('warrior', 240, 135, 0),
            new Hero('thief', 225, 150, 1),
            new Hero('black_mage', 255, 150, 2),
            new Hero('white_mage', 240, 165, 3),
        ];
        this.activeHeroIndex = 0;

        // Spawn test enemies
        this.enemies = [
            new Enemy('goblin_1', 180, 100, 'goblin'),
            new Enemy('goblin_2', 300, 100, 'goblin'),
            new Enemy('goblin_3', 240, 70, 'goblin'),
        ];
        this.particles = [];
    },

    getActiveHero() {
        return this.party[this.activeHeroIndex];
    },

    switchHero(index) {
        if (index < 0 || index >= this.party.length) return;
        this.activeHeroIndex = index;
    },

    update(dt) {
        for (const p of this.party) {
            if (p.state === 'WALK') {
                p.animTimer += dt;
                if (p.animTimer > 0.15) {
                    p.animTimer = 0;
                    p.animFrame = (p.animFrame + 1) % 4;
                }
            } else if (p.state === 'IDLE') {
                p.animFrame = 0;
            }
        }

        // Enemy animation & hitflash decay
        for (const e of this.enemies) {
            if (e.hitFlash > 0) e.hitFlash -= dt;
            e.animTimer += dt;
            if (e.animTimer > 0.25) {
                e.animTimer = 0;
                e.animFrame = (e.animFrame + 1) % 2;
            }
        }

        // Particle update
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const pt = this.particles[i];
            pt.life -= dt;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            if (pt.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    },

    spawnSlashEffect(x, y) {
        this.particles.push({
            x, y, life: 0.15,
            vx: 0, vy: 0,
            render(ctx) {
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(this.x, this.y, 10, 0, Math.PI * 2);
                ctx.stroke();
            }
        });
    }
};
"""

# --- JS CORE INPUT (input.js) ---
FILES["www/js/core/input.js"] = """export const Input = {
    // Movement axes (-1 to 1)
    axisX: 0,
    axisY: 0,

    // Button flags
    btnAttack: false,
    btnDodge: false,
    btnWarp: false,
    
    // Touch tracking
    touchId: null,
    touchStart: { x: 0, y: 0 },
    joystickRadius: 40,

    keys: {},

    init(canvas) {
        // Keyboard Support
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        // Touch Virtual Joystick
        const jZone = document.getElementById('joystickZone');
        const stick = document.getElementById('joystickStick');

        jZone.addEventListener('touchstart', (e) => {
            const touch = e.changedTouches[0];
            if (this.touchId === null) {
                this.touchId = touch.identifier;
                const rect = jZone.getBoundingClientRect();
                this.touchStart.x = rect.left + rect.width / 2;
                this.touchStart.y = rect.top + rect.height / 2;
            }
        });

        jZone.addEventListener('touchmove', (e) => {
            for (let i = 0; i < e.touches.length; i++) {
                if (e.touches[i].identifier === this.touchId) {
                    const touch = e.touches[i];
                    const dx = touch.clientX - this.touchStart.x;
                    const dy = touch.clientY - this.touchStart.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    const maxDist = this.joystickRadius;
                    const angle = Math.atan2(dy, dx);
                    const moveDist = Math.min(dist, maxDist);

                    this.axisX = (moveDist / maxDist) * Math.cos(angle);
                    this.axisY = (moveDist / maxDist) * Math.sin(angle);

                    stick.style.transform = `translate(${Math.cos(angle) * moveDist}px, ${Math.sin(angle) * moveDist}px)`;
                }
            }
        });

        const resetJoystick = () => {
            this.touchId = null;
            this.axisX = 0;
            this.axisY = 0;
            stick.style.transform = 'translate(0px, 0px)';
        };

        jZone.addEventListener('touchend', resetJoystick);
        jZone.addEventListener('touchcancel', resetJoystick);

        // Action Buttons Touch Events
        const setupBtn = (id, key) => {
            const btn = document.getElementById(id);
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this[key] = true;
            });
            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                this[key] = false;
            });
        };

        setupBtn('btnAttack', 'btnAttack');
        setupBtn('btnDodge', 'btnDodge');
        setupBtn('btnWarp', 'btnWarp');
    },

    update() {
        // Keyboard Fallback
        if (this.touchId === null) {
            let kX = 0;
            let kY = 0;
            if (this.keys['KeyA'] || this.keys['ArrowLeft']) kX -= 1;
            if (this.keys['KeyD'] || this.keys['ArrowRight']) kX += 1;
            if (this.keys['KeyW'] || this.keys['ArrowUp']) kY -= 1;
            if (this.keys['KeyS'] || this.keys['ArrowDown']) kY += 1;

            if (kX !== 0 && kY !== 0) {
                kX *= 0.7071;
                kY *= 0.7071;
            }
            this.axisX = kX;
            this.axisY = kY;

            this.btnAttack = this.keys['KeyJ'] || false;
            this.btnDodge = this.keys['KeyK'] || false;
            this.btnWarp = this.keys['KeyL'] || false;
        }
    }
};
"""

# --- JS CORE CAMERA (camera.js) ---
FILES["www/js/core/camera.js"] = """import { GameState } from './state.js';

export const Camera = {
    x: 240,
    y: 135,
    shakeDuration: 0,
    shakeIntensity: 0,

    update(dt) {
        const target = GameState.getActiveHero();
        if (!target) return;

        // Smooth lerp
        this.x += (target.x - this.x) * 0.1;
        this.y += (target.y - this.y) * 0.1;

        // Camera boundaries (Chapter 0 arena)
        this.x = Math.max(120, Math.min(360, this.x));
        this.y = Math.max(80, Math.min(190, this.y));

        // Screen Shake
        if (this.shakeDuration > 0) {
            this.shakeDuration -= dt;
            const sx = (Math.random() - 0.5) * this.shakeIntensity;
            const sy = (Math.random() - 0.5) * this.shakeIntensity;
            this.x += sx;
            this.y += sy;
        }
    },

    shake(duration, intensity) {
        this.shakeDuration = duration;
        this.shakeIntensity = intensity;
    }
};
"""

# --- JS CORE AUDIO (audio.js) ---
FILES["www/js/core/audio.js"] = """export const AudioEngine = {
    ctx: null,

    init() {
        // Deferred until user interaction (iOS/Android requirement)
        window.addEventListener('click', () => this._startCtx(), { once: true });
        window.addEventListener('touchstart', () => this._startCtx(), { once: true });
    },

    _startCtx() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    },

    play(soundName) {
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        const now = this.ctx.currentTime;

        if (soundName === 'attack') {
            // High swish sound
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(400, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.12);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
            osc.start(now);
            osc.stop(now + 0.12);
        } else if (soundName === 'hit') {
            // Impact noise
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(40, now + 0.08);
            gain.gain.setValueAtTime(0.4, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        } else if (soundName === 'dodge') {
            // Soft woosh
            osc.type = 'sine';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
            osc.start(now);
            osc.stop(now + 0.15);
        } else if (soundName === 'warp') {
            // High cyber warp
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(800, now);
            osc.frequency.exponentialRampToValueAtTime(1600, now + 0.18);
            gain.gain.setValueAtTime(0.25, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
            osc.start(now);
            osc.stop(now + 0.18);
        } else if (soundName === 'switch') {
            // Pleasant chime
            osc.type = 'sine';
            osc.frequency.setValueAtTime(523.25, now); // C5
            osc.frequency.setValueAtTime(659.25, now + 0.05); // E5
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        }
    }
};
"""

# --- JS COMBAT ACTIONS (actions.js) ---
FILES["www/js/combat/actions.js"] = """import { GameState } from '../core/state.js';
import { Input } from '../core/input.js';
import { AudioEngine } from '../core/audio.js';
import { Camera } from '../core/camera.js';

export const Actions = {
    update(dt) {
        const hero = GameState.getActiveHero();
        if (!hero) return;

        // Decrease state timer
        if (hero.stateTimer > 0) {
            hero.stateTimer -= dt;
            if (hero.stateTimer <= 0) {
                hero.state = 'IDLE';
            }
        }

        // Action routing based on state
        if (hero.state === 'IDLE' || hero.state === 'WALK') {
            // 1. Warp Strike
            if (Input.btnWarp && hero.mp >= 20) {
                this.executeWarp(hero);
            }
            // 2. Dodge Roll
            else if (Input.btnDodge && hero.mp >= 10) {
                this.executeDodge(hero);
            }
            // 3. Normal Attack
            else if (Input.btnAttack) {
                this.executeAttack(hero);
            }
            // 4. Standard Movement
            else {
                this.handleMovement(hero, dt);
            }
        } else if (hero.state === 'DODGE') {
            hero.x += hero.vx * dt;
            hero.y += hero.vy * dt;
            this.clampToArena(hero);
        } else if (hero.state === 'WARP') {
            hero.x += hero.vx * dt;
            hero.y += hero.vy * dt;
            this.clampToArena(hero);
        }
    },

    handleMovement(hero, dt) {
        if (Input.axisX !== 0 || Input.axisY !== 0) {
            hero.state = 'WALK';
            hero.vx = Input.axisX * hero.speed;
            hero.vy = Input.axisY * hero.speed;

            hero.x += hero.vx * dt;
            hero.y += hero.vy * dt;

            // Determine direction
            if (Math.abs(Input.axisX) > Math.abs(Input.axisY)) {
                hero.dir = Input.axisX > 0 ? 'RIGHT' : 'LEFT';
            } else {
                hero.dir = Input.axisY > 0 ? 'DOWN' : 'UP';
            }

            this.clampToArena(hero);
        } else {
            hero.state = 'IDLE';
            hero.vx = 0;
            hero.vy = 0;
        }
    },

    executeAttack(hero) {
        hero.state = 'ATTACK';
        hero.stateTimer = 0.25; // 250ms duration
        hero.animFrame = 3; // swing frame
        AudioEngine.play('attack');

        // Check Hitbox based on direction
        let hx = hero.x;
        let hy = hero.y - 10;
        const reach = 16;

        if (hero.dir === 'LEFT') hx -= reach;
        if (hero.dir === 'RIGHT') hx += reach;
        if (hero.dir === 'UP') hy -= reach;
        if (hero.dir === 'DOWN') hy += reach;

        for (const e of GameState.enemies) {
            const dist = Math.sqrt((e.x - hx) ** 2 + (e.y - hy) ** 2);
            if (dist < 18) {
                e.hp = Math.max(0, e.hp - 20);
                e.hitFlash = 0.15;
                GameState.spawnSlashEffect(e.x, e.y - 10);
                AudioEngine.play('hit');
                Camera.shake(0.12, 4);
            }
        }
    },

    executeDodge(hero) {
        hero.state = 'DODGE';
        hero.stateTimer = 0.25;
        hero.mp -= 10;
        AudioEngine.play('dodge');

        // Dodge in direction of input or facing direction
        let dx = Input.axisX;
        let dy = Input.axisY;
        if (dx === 0 && dy === 0) {
            if (hero.dir === 'LEFT') dx = -1;
            if (hero.dir === 'RIGHT') dx = 1;
            if (hero.dir === 'UP') dy = -1;
            if (hero.dir === 'DOWN') dy = 1;
        }

        const dodgeSpeed = hero.speed * 2.2;
        hero.vx = dx * dodgeSpeed;
        hero.vy = dy * dodgeSpeed;
    },

    executeWarp(hero) {
        hero.state = 'WARP';
        hero.stateTimer = 0.3;
        hero.mp -= 20;
        AudioEngine.play('warp');

        // Check nearest enemy to warp strike
        let target = null;
        let closestDist = 120; // warp lock radius

        for (const e of GameState.enemies) {
            const d = Math.sqrt((e.x - hero.x) ** 2 + (e.y - hero.y) ** 2);
            if (d < closestDist) {
                closestDist = d;
                target = e;
            }
        }

        if (target) {
            // Warp directly toward enemy
            const angle = Math.atan2(target.y - hero.y, target.x - hero.x);
            const warpDist = Math.max(0, closestDist - 12);
            hero.vx = (Math.cos(angle) * warpDist) / 0.3;
            hero.vy = (Math.sin(angle) * warpDist) / 0.3;
            hero.dir = Math.cos(angle) > 0 ? 'RIGHT' : 'LEFT';
        } else {
            // Blind warp forward
            let dx = 0, dy = 0;
            if (hero.dir === 'LEFT') dx = -1;
            if (hero.dir === 'RIGHT') dx = 1;
            if (hero.dir === 'UP') dy = -1;
            if (hero.dir === 'DOWN') dy = 1;

            hero.vx = dx * 280;
            hero.vy = dy * 280;
        }
    },

    clampToArena(hero) {
        // Chapter 0 limits: map bounds 80 to 400 x, 60 to 210 y
        hero.x = Math.max(80, Math.min(400, hero.x));
        hero.y = Math.max(60, Math.min(210, hero.y));
    }
};
"""

# --- JS COMBAT AI (ai.js) ---
FILES["www/js/combat/ai.js"] = """import { GameState } from '../core/state.js';

export const AI = {
    update(dt) {
        const activeIdx = GameState.activeHeroIndex;
        const leader = GameState.getActiveHero();
        if (!leader) return;

        // Simple follow logic for inactive party members
        for (let i = 0; i < GameState.party.length; i++) {
            if (i === activeIdx) continue;

            const member = GameState.party[i];
            const targetX = leader.x - (i - activeIdx) * 12;
            const targetY = leader.y + 10;

            const dx = targetX - member.x;
            const dy = targetY - member.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > 25) {
                member.state = 'WALK';
                const speed = member.speed * 0.9;
                member.vx = (dx / dist) * speed;
                member.vy = (dy / dist) * speed;

                member.x += member.vx * dt;
                member.y += member.vy * dt;

                if (Math.abs(dx) > Math.abs(dy)) {
                    member.dir = dx > 0 ? 'RIGHT' : 'LEFT';
                } else {
                    member.dir = dy > 0 ? 'DOWN' : 'UP';
                }
            } else {
                member.state = 'IDLE';
                member.vx = 0;
                member.vy = 0;
            }
        }
    }
};
"""

# --- JS WORLD MAP (map.js) ---
FILES["www/js/world/map.js"] = """import { GameState } from '../core/state.js';

export const MapManager = {
    tileset: new Image(),

    init() {
        this.tileset.src = 'assets/tileset.png';
    },

    render(ctx) {
        if (!this.tileset.complete) {
            this.init();
        }

        const data = GameState.mapData;
        if (!data) return;

        const cols = data.cols;
        const rows = data.rows;
        const tileSize = 16;

        // Draw ground tiles
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const idx = data.ground[r * cols + c];
                ctx.drawImage(
                    this.tileset,
                    idx * 16, 0, 16, 16,
                    c * tileSize, r * tileSize, tileSize, tileSize
                );
            }
        }

        // Draw barrier/fence tile overlays
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const idx = data.overlay[r * cols + c];
                if (idx !== -1) {
                    ctx.drawImage(
                        this.tileset,
                        idx * 16, 0, 16, 16,
                        c * tileSize, r * tileSize, tileSize, tileSize
                    );
                }
            }
        }
    }
};
"""

# --- JS UI HUD (hud.js) ---
FILES["www/js/ui/hud.js"] = """import { GameState } from '../core/state.js';

export const HUD = {
    update() {
        for (let i = 0; i < GameState.party.length; i++) {
            const member = GameState.party[i];
            const el = document.getElementById(`hud-${i}`);
            if (!el) continue;

            // Active class toggle
            if (i === GameState.activeHeroIndex) {
                el.classList.add('active');
            } else {
                el.classList.remove('active');
            }

            // Fill bars
            const hpFill = document.getElementById(`hp-${i}`);
            const mpFill = document.getElementById(`mp-${i}`);

            if (hpFill) hpFill.style.width = `${(member.hp / member.maxHp) * 100}%`;
            if (mpFill) mpFill.style.width = `${(member.mp / member.maxMp) * 100}%`;
        }
    }
};
"""

# --- JS DATA JOBS (jobs.js) ---
FILES["www/js/data/jobs.js"] = """export const jobs = {
    warrior: {
        name: 'WARRIOR',
        maxHp: 240,
        maxMp: 60,
        speed: 75,
        attackPower: 22,
        techName: 'SHIELD BASH'
    },
    thief: {
        name: 'THIEF',
        maxHp: 180,
        maxMp: 80,
        speed: 95,
        attackPower: 16,
        techName: 'TRICKSTRIKE'
    },
    black_mage: {
        name: 'BLACK MAGE',
        maxHp: 140,
        maxMp: 160,
        speed: 68,
        attackPower: 10,
        techName: 'FIRAGA'
    },
    white_mage: {
        name: 'WHITE MAGE',
        maxHp: 160,
        maxMp: 140,
        speed: 70,
        attackPower: 8,
        techName: 'CURAGA'
    }
};
"""

# --- JS DATA CHAPTERS CH0 ARENA (ch0_arena.js) ---
# Create a 30x16 map (480x256 pixels)
ground_layer = [0] * (30 * 16)
for r in range(16):
    for c in range(30):
        if r == 0 or r == 15 or c == 0 or c == 29:
            ground_layer[r * 30 + c] = 2 # Stone border
        else:
            ground_layer[r * 30 + c] = 0 # Grass

overlay_layer = [-1] * (30 * 16)
for c in range(30):
    overlay_layer[0 * 30 + c] = 5 # Wooden fence top
    overlay_layer[15 * 30 + c] = 5 # Wooden fence bottom
for r in range(16):
    overlay_layer[r * 30 + 0] = 5
    overlay_layer[r * 30 + 29] = 5

FILES["www/js/data/chapters/ch0_arena.js"] = f"""export const ch0Arena = {{
    id: 'ch0_arena',
    name: 'Arena Latihan - Milestone 0',
    cols: 30,
    rows: 16,
    ground: {repr(ground_layer)},
    overlay: {repr(overlay_layer)}
}};
"""


# 3. SETUP SCRIPT EXECUTION
def main():
    print("=== STARTING FF1 REMAKE MILESTONE 0 SETUP ===")

    # Create directories
    for f in FOLDERS:
        os.makedirs(f, exist_ok=True)
        print(f"Created directory: {f}")

    # Create files
    for path, content in FILES.items():
        with open(path, "w", encoding="utf-8") as file:
            file.write(content.strip())
        print(f"Created file: {path}")

    # Attempt to run generate_assets.py
    print("\\nGenerating pixel art assets...")
    try:
        import generate_assets
        generate_assets.create_tileset()
        generate_assets.create_hero_spritesheet("hero_warrior.png", (186, 45, 45), (150, 155, 165))
        generate_assets.create_hero_spritesheet("hero_thief.png", (50, 135, 75), (200, 130, 50))
        generate_assets.create_hero_spritesheet("hero_black_mage.png", (35, 75, 160), (45, 45, 45), hat_col=(30, 60, 140))
        generate_assets.create_hero_spritesheet("hero_white_mage.png", (230, 225, 220), (186, 45, 45))
        generate_assets.create_enemy_sprite()
        print("Success: Generated all assets in www/assets/")
    except ImportError:
        print("Note: Pillow (PIL) is not installed. Please run:")
        print("  pip install Pillow")
        print("  python generate_assets.py")
    except Exception as e:
        print(f"Asset generation error: {e}")

    print("\\n=== SETUP COMPLETE ===")
    print("Untuk mencoba Milestone 0 langsung di browser HP / PC:")
    print("1. Jalankan server lokal:")
    print("   python3 -m http.server 8080 --directory www")
    print("2. Buka browser ke alamat IP HP / komputer: http://localhost:8080")
    print("3. Di PC: Gunakan WASD/Arrow untuk bergerak, J=Attack, K=Dodge, L=Warp Strike.")
    print("4. Di HP: Gunakan virtual joystick & tombol Attack/Dodge/Warp, tap portrait di kiri atas untuk switch hero!")
    print("\\nUntuk Build APK via GitHub Actions:")
    print("1. Push folder ini ke repositori GitHub")
    print("2. Masuk ke tab 'Actions' -> 'Build Android APK' -> Unduh file APK dari Artifacts.")


if __name__ == "__main__":
    main()
