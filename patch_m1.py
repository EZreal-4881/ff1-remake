import os

FILES = {}

# 1. UPDATE PACKAGE.JSON (Capacitor 6 stabil untuk GitHub Actions)
FILES["package.json"] = r"""{
  "name": "ff1-remake-ffxv",
  "version": "0.2.0",
  "description": "Final Fantasy 1 Remake with FFXV Real-time Combat in WebView",
  "scripts": {
    "start": "python3 -m http.server 8080 --directory www",
    "cap:add": "npx cap add android",
    "cap:sync": "npx cap sync android"
  },
  "dependencies": {
    "@capacitor/android": "^6.1.0",
    "@capacitor/cli": "^6.1.0",
    "@capacitor/core": "^6.1.0"
  }
}
"""

# 2. FIX GITHUB ACTIONS WORKFLOW (v4 + cap add + auto landscape/fullscreen)
FILES[".github/workflows/build-apk.yml"] = r"""name: Build Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Setup Java JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'zulu'
          java-version: '17'

      - name: Install Dependencies
        run: npm install

      - name: Generate Android Project & Sync
        run: |
          if [ ! -d "android" ]; then
            npx cap add android
          fi
          npx cap sync android

      - name: Force Landscape & Fullscreen in Android Config
        run: |
          python3 - << 'EOF'
          import re

          manifest_path = "android/app/src/main/AndroidManifest.xml"
          with open(manifest_path, "r", encoding="utf-8") as f:
              manifest = f.read()
          if "screenOrientation" not in manifest:
              manifest = manifest.replace(
                  "<activity",
                  '<activity\n            android:screenOrientation="sensorLandscape"',
                  1
              )
          with open(manifest_path, "w", encoding="utf-8") as f:
              f.write(manifest)

          styles_path = "android/app/src/main/res/values/styles.xml"
          with open(styles_path, "r", encoding="utf-8") as f:
              styles = f.read()
          if "windowFullscreen" not in styles:
              styles = styles.replace(
                  "</style>",
                  '    <item name="android:windowFullscreen">true</item>\n    </style>',
                  1
              )
          with open(styles_path, "w", encoding="utf-8") as f:
              f.write(styles)
          print("Patched AndroidManifest.xml and styles.xml for Landscape Fullscreen.")
          EOF

      - name: Build Android Debug APK
        run: |
          cd android
          chmod +x gradlew
          ./gradlew assembleDebug

      - name: Upload APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: ff1-remake-m1-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
"""

# 3. UPDATE CSS (Tambah gaya kotak biru klasik Tactical Menu & status HUD)
FILES["www/css/ui.css"] = r"""* {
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
    inset: 0;
    pointer-events: none;
}

/* HUD PORTRAITS */
#partyHUD {
    position: absolute;
    top: 8px;
    left: 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    pointer-events: auto;
}

.party-member {
    display: flex;
    align-items: center;
    background: rgba(12, 22, 51, 0.78);
    border: 1.5px solid #3b5087;
    border-radius: 4px;
    padding: 3px 6px;
    width: 138px;
    cursor: pointer;
    transition: transform 0.1s, border-color 0.2s;
}

.party-member.active {
    border-color: #f0c243;
    background: rgba(22, 45, 99, 0.92);
    transform: scale(1.04);
}

.party-member.danger {
    border-color: #ff4444;
    background: rgba(90, 15, 15, 0.85);
}

.party-member.ko {
    opacity: 0.45;
    filter: grayscale(1);
}

.party-member.stasis .bar-container.mp .fill {
    background: #d946ef;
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

.bars { flex: 1; display: flex; flex-direction: column; }

.name {
    font-size: 8px;
    color: #fff;
    display: flex;
    justify-content: space-between;
    margin-bottom: 2px;
}

.bar-container {
    width: 100%;
    height: 4px;
    background: #111;
    border-radius: 1px;
    overflow: hidden;
    margin-bottom: 1.5px;
}

.bar-container .fill { height: 100%; transition: width 0.1s linear; }
.bar-container.hp .fill { background: #24d13e; }
.bar-container.mp .fill { background: #248bd1; }

/* TOP BAR */
#topBar {
    position: absolute;
    top: 8px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
}

#objective {
    background: rgba(0, 0, 0, 0.72);
    color: #f0c243;
    padding: 3px 10px;
    font-size: 9px;
    border-radius: 10px;
    border: 1px solid #444;
    white-space: nowrap;
}

#fpsCounter { color: #aaa; font-size: 8px; margin-top: 2px; }

/* VIRTUAL JOYSTICK */
#joystickZone {
    position: absolute;
    bottom: 16px;
    left: 20px;
    width: 120px;
    height: 120px;
    pointer-events: auto;
    display: flex;
    align-items: center;
    justify-content: center;
}

#joystickBase {
    width: 82px;
    height: 82px;
    background: rgba(255, 255, 255, 0.14);
    border: 2px solid rgba(255, 255, 255, 0.35);
    border-radius: 50%;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
}

#joystickStick {
    width: 34px;
    height: 34px;
    background: rgba(255, 255, 255, 0.72);
    border-radius: 50%;
    box-shadow: 0 2px 5px rgba(0,0,0,0.5);
    position: absolute;
}

/* ACTION BUTTONS */
#actionButtons {
    position: absolute;
    bottom: 18px;
    right: 22px;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
    pointer-events: auto;
}

.row-lower { display: flex; gap: 12px; align-items: center; }

.action-btn {
    border-radius: 50%;
    border: 2px solid rgba(255,255,255,0.85);
    color: #fff;
    font-weight: bold;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 8px rgba(0,0,0,0.5);
    font-family: inherit;
    opacity: 0.9;
}

.action-btn:active { transform: scale(0.92); opacity: 1; }
.action-btn.attack { width: 66px; height: 66px; background: radial-gradient(circle, #d93636, #8a1616); font-size: 11px; }
.action-btn.dodge { width: 52px; height: 52px; background: radial-gradient(circle, #36a5d9, #185882); font-size: 9px; }
.action-btn.warp { width: 52px; height: 52px; background: radial-gradient(circle, #8336d9, #491685); font-size: 9px; }

#btnTactical {
    position: absolute;
    top: 10px;
    right: 14px;
    padding: 7px 14px;
    background: linear-gradient(180deg, #1d3c7a, #0e1e42);
    border: 2px solid #8cb4ff;
    color: #fff;
    font-size: 11px;
    font-weight: bold;
    border-radius: 4px;
    pointer-events: auto;
    font-family: inherit;
    box-shadow: 0 2px 6px rgba(0,0,0,0.6);
}

/* TACTICAL SLOW-MO CLASSIC BLUE MENU */
#tacticalOverlay {
    position: absolute;
    inset: 0;
    background: rgba(5, 10, 25, 0.45);
    display: none;
    justify-content: center;
    align-items: center;
    pointer-events: auto;
    z-index: 20;
}

#tacticalOverlay.open { display: flex; }

.ff-window {
    width: 280px;
    max-height: 82vh;
    background: linear-gradient(180deg, #1b3678 0%, #0b1638 100%);
    border: 2.5px solid #e6eefc;
    border-radius: 6px;
    box-shadow: 0 0 0 2px #091129, 0 10px 25px rgba(0,0,0,0.75);
    color: #fff;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.ff-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 10px;
    border-bottom: 1.5px solid rgba(255,255,255,0.35);
    font-size: 11px;
    font-weight: bold;
    color: #f0c243;
}

.ff-tabs {
    display: flex;
    border-bottom: 1.5px solid rgba(255,255,255,0.25);
}

.ff-tab {
    flex: 1;
    padding: 6px;
    background: transparent;
    border: none;
    color: #a9c0f0;
    font-family: inherit;
    font-size: 10px;
    font-weight: bold;
    cursor: pointer;
}

.ff-tab.active {
    background: rgba(255,255,255,0.16);
    color: #fff;
}

.ff-list {
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    overflow-y: auto;
}

.ff-item-btn {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 7px 9px;
    background: rgba(0, 0, 0, 0.28);
    border: 1px solid rgba(180, 205, 255, 0.35);
    border-radius: 4px;
    color: #fff;
    font-family: inherit;
    font-size: 10px;
    text-align: left;
    cursor: pointer;
}

.ff-item-btn:active { background: rgba(240, 194, 67, 0.3); border-color: #f0c243; }
.ff-item-btn:disabled { opacity: 0.4; }
.ff-cost { color: #7cc4ff; font-weight: bold; }
.ff-close {
    background: #8f2222;
    border: 1px solid #fff;
    color: #fff;
    font-family: inherit;
    font-size: 9px;
    padding: 2px 7px;
    border-radius: 3px;
}
"""

# 4. UPDATE DATA JOBS (Stat seimbang Chapter 1 awal)
FILES["www/js/data/jobs.js"] = r"""export const jobs = {
    warrior: {
        name: 'WARRIOR',
        role: 'TANK',
        maxHp: 220,
        maxMp: 50,
        atk: 26,
        mag: 8,
        def: 28,
        speed: 78,
        attackRange: 22,
        attackCooldown: 0.36
    },
    thief: {
        name: 'THIEF',
        role: 'FLANK',
        maxHp: 170,
        maxMp: 65,
        atk: 21,
        mag: 10,
        def: 16,
        speed: 98,
        attackRange: 18,
        attackCooldown: 0.24
    },
    black_mage: {
        name: 'B. MAGE',
        role: 'RANGED_DPS',
        maxHp: 130,
        maxMp: 140,
        atk: 10,
        mag: 32,
        def: 12,
        speed: 70,
        attackRange: 95,
        attackCooldown: 0.48
    },
    white_mage: {
        name: 'W. MAGE',
        role: 'HEALER',
        maxHp: 150,
        maxMp: 130,
        atk: 11,
        mag: 28,
        def: 15,
        speed: 72,
        attackRange: 80,
        attackCooldown: 0.50
    }
};
"""

# 5. UPDATE CORE AUDIO (Tambah efek magic, heal, hurt, menu)
FILES["www/js/core/audio.js"] = r"""export const AudioEngine = {
    ctx: null,

    init() {
        const unlock = () => this._startCtx();
        window.addEventListener('pointerdown', unlock, { once: true });
        window.addEventListener('keydown', unlock, { once: true });
    },

    _startCtx() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
    },

    play(soundName) {
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        const now = this.ctx.currentTime;

        const tones = {
            attack: ['triangle', 420, 110, 0.10, 0.22],
            hit:    ['sawtooth', 160, 45,  0.09, 0.28],
            hurt:   ['square',   120, 60,  0.14, 0.22],
            dodge:  ['sine',     240, 620, 0.13, 0.16],
            warp:   ['sawtooth', 750, 1650,0.16, 0.18],
            magic:  ['triangle', 320, 960, 0.22, 0.20],
            heal:   ['sine',     523, 1046,0.28, 0.18],
            switch: ['sine',     540, 720, 0.12, 0.14],
            menu:   ['square',   660, 880, 0.06, 0.10]
        };

        const cfg = tones[soundName];
        if (!cfg) return;
        osc.type = cfg[0];
        osc.frequency.setValueAtTime(cfg[1], now);
        osc.frequency.exponentialRampToValueAtTime(cfg[2], now + cfg[3]);
        gain.gain.setValueAtTime(cfg[4], now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + cfg[3]);
        osc.start(now);
        osc.stop(now + cfg[3]);
    }
};
"""

# 6. UPDATE CORE CAMERA (Center arena 480x256 + smooth follow + shake)
FILES["www/js/core/camera.js"] = r"""import { GameState } from './state.js';

export const Camera = {
    x: 240,
    y: 128,
    shakeDuration: 0,
    shakeIntensity: 0,

    update(dt) {
        const target = GameState.getActiveHero();
        if (!target) return;

        // Subtle follow within 480x256 arena
        const desiredX = 240 + (target.x - 240) * 0.15;
        const desiredY = 128 + (target.y - 128) * 0.15;
        this.x += (desiredX - this.x) * Math.min(1, dt * 8);
        this.y += (desiredY - this.y) * Math.min(1, dt * 8);

        if (this.shakeDuration > 0) {
            this.shakeDuration -= dt;
            this.x += (Math.random() - 0.5) * this.shakeIntensity;
            this.y += (Math.random() - 0.5) * this.shakeIntensity;
        }
    },

    shake(duration, intensity) {
        this.shakeDuration = Math.max(this.shakeDuration, duration);
        this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }
};
"""

# 7. UPDATE CORE INPUT (Pointer events untuk sentuh & mouse + Gamepad API dasar)
FILES["www/js/core/input.js"] = r"""export const Input = {
    axisX: 0,
    axisY: 0,
    btnAttack: false,
    btnDodge: false,
    btnWarp: false,

    touchId: null,
    touchStart: { x: 0, y: 0 },
    joystickRadius: 38,
    keys: {},

    init() {
        window.addEventListener('keydown', (e) => { this.keys[e.code] = true; });
        window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

        const jZone = document.getElementById('joystickZone');
        const stick = document.getElementById('joystickStick');

        jZone.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.changedTouches[0];
            if (this.touchId === null) {
                this.touchId = touch.identifier;
                const rect = jZone.getBoundingClientRect();
                this.touchStart.x = rect.left + rect.width / 2;
                this.touchStart.y = rect.top + rect.height / 2;
            }
        }, { passive: false });

        jZone.addEventListener('touchmove', (e) => {
            e.preventDefault();
            for (let i = 0; i < e.touches.length; i++) {
                if (e.touches[i].identifier === this.touchId) {
                    const touch = e.touches[i];
                    const dx = touch.clientX - this.touchStart.x;
                    const dy = touch.clientY - this.touchStart.y;
                    const dist = Math.hypot(dx, dy);
                    const angle = Math.atan2(dy, dx);
                    const moveDist = Math.min(dist, this.joystickRadius);

                    this.axisX = (moveDist / this.joystickRadius) * Math.cos(angle);
                    this.axisY = (moveDist / this.joystickRadius) * Math.sin(angle);
                    stick.style.transform = `translate(${Math.cos(angle) * moveDist}px, ${Math.sin(angle) * moveDist}px)`;
                }
            }
        }, { passive: false });

        const resetJoystick = () => {
            this.touchId = null;
            this.axisX = 0;
            this.axisY = 0;
            stick.style.transform = 'translate(0px, 0px)';
        };

        jZone.addEventListener('touchend', resetJoystick);
        jZone.addEventListener('touchcancel', resetJoystick);

        // Pointer events bekerja lancar untuk layar sentuh maupun klik mouse
        const setupBtn = (id, prop) => {
            const btn = document.getElementById(id);
            if (!btn) return;
            btn.addEventListener('pointerdown', (e) => { e.preventDefault(); this[prop] = true; });
            const release = (e) => { e.preventDefault(); this[prop] = false; };
            btn.addEventListener('pointerup', release);
            btn.addEventListener('pointercancel', release);
            btn.addEventListener('pointerleave', release);
        };

        setupBtn('btnAttack', 'btnAttack');
        setupBtn('btnDodge', 'btnDodge');
        setupBtn('btnWarp', 'btnWarp');
    },

    update() {
        // Keyboard fallback (jika tidak sedang menyentuh joystick)
        if (this.touchId === null) {
            let kX = 0, kY = 0;
            if (this.keys['KeyA'] || this.keys['ArrowLeft']) kX -= 1;
            if (this.keys['KeyD'] || this.keys['ArrowRight']) kX += 1;
            if (this.keys['KeyW'] || this.keys['ArrowUp']) kY -= 1;
            if (this.keys['KeyS'] || this.keys['ArrowDown']) kY += 1;
            if (kX !== 0 && kY !== 0) { kX *= 0.7071; kY *= 0.7071; }

            // Gamepad Bluetooth opsional
            const gp = navigator.getGamepads ? navigator.getGamepads()[0] : null;
            if (gp) {
                if (Math.abs(gp.axes[0]) > 0.2) kX = gp.axes[0];
                if (Math.abs(gp.axes[1]) > 0.2) kY = gp.axes[1];
                this.btnAttack = gp.buttons[0]?.pressed || this.btnAttack;
                this.btnDodge  = gp.buttons[1]?.pressed || this.btnDodge;
                this.btnWarp   = gp.buttons[2]?.pressed || this.btnWarp;
            }

            this.axisX = kX;
            this.axisY = kY;

            if (this.keys['KeyJ']) this.btnAttack = true;
            else if (!gp && !document.querySelector('#btnAttack:active')) this.btnAttack = false;
            if (this.keys['KeyK']) this.btnDodge = true;
            else if (!gp && !document.querySelector('#btnDodge:active')) this.btnDodge = false;
            if (this.keys['KeyL']) this.btnWarp = true;
            else if (!gp && !document.querySelector('#btnWarp:active')) this.btnWarp = false;
        }
    }
};
"""

# 8. UPDATE CORE STATE (Hero stats, MP Stasis, Danger/KO, Enemy Telegraph AI, Projectiles, Floating Text)
FILES["www/js/core/state.js"] = r"""import { jobs } from '../data/jobs.js';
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
        this.state = 'IDLE'; // IDLE, WALK, ATTACK, DODGE, WARP, DANGER, KO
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

        // Rekan AI mendapat pengurangan damage 60% agar tidak mudah mati konyol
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
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Active Hero Ring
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

        // Indikator DANGER timer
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
        this.state = 'CHASE'; // CHASE, TELEGRAPH, RECOVER, DEAD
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

        // Cari hero hidup terdekat (prioritas Warrior jika cukup dekat)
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
                // Mulai aba-aba serangan (Telegraph)
                this.state = 'TELEGRAPH';
                this.stateTimer = this.telegraphMax;
                this.telegraphX = target.x;
                this.telegraphY = target.y;
            }
        } else if (this.state === 'TELEGRAPH') {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0) {
                // Eksekusi pukulan area telegraph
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

        // Lingkaran pengisi di dalam sebagai timer visual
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

        // HP bar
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
        // Update party timers, MP regen, Danger countdown
        for (const p of this.party) {
            if (p.hitFlash > 0) p.hitFlash -= dt;
            if (p.invulnTimer > 0) p.invulnTimer -= dt;
            if (p.attackCooldown > 0) p.attackCooldown -= dt;

            if (p.stasisTimer > 0) {
                p.stasisTimer -= dt;
                if (p.stasisTimer <= 0) p.mp = Math.min(p.maxMp, p.maxMp * 0.25);
            } else if (p.state !== 'KO' && p.state !== 'DANGER') {
                // Regenerasi MP pasif
                p.mp = Math.min(p.maxMp, p.mp + 4.5 * dt);
            }

            if (p.state === 'DANGER') {
                p.dangerTimer -= dt;
                if (p.dangerTimer <= 0) {
                    p.state = 'KO';
                    this.spawnText(p.x, p.y - 24, 'K.O.', '#ff2222');
                    // Auto switch jika hero aktif tumbang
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

        // Update enemies & cek wave selesai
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

        // Update projectiles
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

        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].life -= dt;
            if (this.particles[i].life <= 0) this.particles.splice(i, 1);
        }

        // Update floating damage texts
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.life -= dt;
            ft.y -= 18 * dt;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }
    }
};
"""

# 9. UPDATE COMBAT ACTIONS (Hold-Attack, Soft Auto-Aim, MP Bonus on Hit, Warp Strike damage)
FILES["www/js/combat/actions.js"] = r"""import { GameState, calcDamage } from '../core/state.js';
import { Input } from '../core/input.js';
import { AudioEngine } from '../core/audio.js';
import { Camera } from '../core/camera.js';

export const Actions = {
    update(dt) {
        const hero = GameState.getActiveHero();
        if (!hero || hero.state === 'KO' || hero.state === 'DANGER') return;

        if (hero.stateTimer > 0) {
            hero.stateTimer -= dt;
            if (hero.stateTimer <= 0) {
                // Warp selesai -> langsung beri Warp-Strike hit jika dekat musuh
                if (hero.state === 'WARP') {
                    const target = GameState.getNearestEnemy(hero.x, hero.y, 26);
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
            if (Input.btnWarp && hero.spendMp(18)) {
                this.executeWarp(hero);
            } else if (Input.btnDodge && hero.spendMp(8)) {
                this.executeDodge(hero);
            } else if (Input.btnAttack && hero.attackCooldown <= 0) {
                this.executeAttack(hero);
            } else {
                this.handleMovement(hero, dt);
            }
        } else if (hero.state === 'DODGE' || hero.state === 'WARP') {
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
        hero.stateTimer = 0.16;
        hero.attackCooldown = hero.attackCooldownMax;
        hero.animFrame = 3;

        // Soft Auto-Aim ke musuh terdekat
        const nearest = GameState.getNearestEnemy(hero.x, hero.y, hero.attackRange + 35);
        if (nearest) {
            const dx = nearest.x - hero.x;
            const dy = nearest.y - hero.y;
            hero.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');
        }

        // Mage menembakkan proyektil sihir dasar, Melee menebas area depan
        if (hero.role === 'RANGED_DPS' || hero.role === 'HEALER') {
            AudioEngine.play('magic');
            const target = nearest || { x: hero.x + (hero.dir === 'RIGHT' ? 60 : hero.dir === 'LEFT' ? -60 : 0), y: hero.y + (hero.dir === 'DOWN' ? 60 : hero.dir === 'UP' ? -60 : 0) };
            const col = hero.jobKey === 'black_mage' ? '#ff9933' : '#a8e6ff';
            const dmg = calcDamage(hero.mag, 0.75, 10);
            GameState.spawnProjectile(hero.x, hero.y - 10, target, 170, col, dmg, 0);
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
            const dist = Math.hypot(e.x - hx, e.y - hy);
            if (dist < hero.attackRange) {
                const dmg = calcDamage(hero.atk, 1.0, e.def);
                const angle = Math.atan2(e.y - hero.y, e.x - hero.x);
                e.takeDamage(dmg, Math.cos(angle) * 6, Math.sin(angle) * 6);
                // Regenerasi MP aktif tiap pukulan masuk
                if (hero.stasisTimer <= 0) hero.mp = Math.min(hero.maxMp, hero.mp + 6);
                AudioEngine.play('hit');
                Camera.shake(0.08, 3);
            }
        }
    },

    executeDodge(hero) {
        hero.state = 'DODGE';
        hero.stateTimer = 0.22;
        hero.invulnTimer = 0.26; // i-frames saat dodge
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

        const target = GameState.getNearestEnemy(hero.x, hero.y, 180);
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
            hero.vx = dx * 260;
            hero.vy = dy * 260;
        }
    },

    clampToArena(hero) {
        hero.x = Math.max(24, Math.min(456, hero.x));
        hero.y = Math.max(28, Math.min(236, hero.y));
    }
};
"""

# 10. UPDATE COMBAT AI (Peran spesifik tiap Job: Tank, Flank, Ranged DPS, Healer)
FILES["www/js/combat/ai.js"] = r"""import { GameState, calcDamage } from '../core/state.js';
import { AudioEngine } from '../core/audio.js';

export const AI = {
    update(dt) {
        const activeIdx = GameState.activeHeroIndex;
        const leader = GameState.getActiveHero();

        for (let i = 0; i < GameState.party.length; i++) {
            if (i === activeIdx) continue;
            const m = GameState.party[i];
            if (m.state === 'KO' || m.state === 'DANGER') continue;

            // Cek target musuh terdekat
            const enemy = GameState.getNearestEnemy(m.x, m.y, 260);

            // 1. PRIORITAS WHITE MAGE: Heal rekan dengan HP < 60% atau DANGER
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
                // Tidak ada musuh: ikuti leader
                this.moveToward(m, leader.x + (i - 1.5) * 18, leader.y + 16, 22, dt);
                continue;
            }

            const dist = Math.hypot(enemy.x - m.x, enemy.y - m.y);

            // 2. MAGE (Jaga jarak aman / Kiting)
            if (m.role === 'RANGED_DPS' || m.role === 'HEALER') {
                if (dist < 52) {
                    // Menjauh dari musuh terlalu dekat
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
                // 3. WARRIOR & THIEF (Melee)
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
        if (dist > stopDist) {
            m.state = 'WALK';
            const spd = m.speed * 0.92;
            m.x = Math.max(24, Math.min(456, m.x + (dx / dist) * spd * dt));
            m.y = Math.max(28, Math.min(236, m.y + (dy / dist) * spd * dt));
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
        m.x = Math.max(24, Math.min(456, m.x + (dx / dist) * spd * dt));
        m.y = Math.max(28, Math.min(236, m.y + (dy / dist) * spd * dt));
    }
};
"""

# 11. UPDATE UI HUD (Tampilkan status DANGER / KO / STASIS)
FILES["www/js/ui/hud.js"] = r"""import { GameState } from '../core/state.js';

export const HUD = {
    update() {
        for (let i = 0; i < GameState.party.length; i++) {
            const m = GameState.party[i];
            const el = document.getElementById(`hud-${i}`);
            if (!el) continue;

            el.classList.toggle('active', i === GameState.activeHeroIndex);
            el.classList.toggle('danger', m.state === 'DANGER');
            el.classList.toggle('ko', m.state === 'KO');
            el.classList.toggle('stasis', m.stasisTimer > 0);

            const hpFill = document.getElementById(`hp-${i}`);
            const mpFill = document.getElementById(`mp-${i}`);
            if (hpFill) hpFill.style.width = `${(m.hp / m.maxHp) * 100}%`;
            if (mpFill) mpFill.style.width = `${(m.mp / m.maxMp) * 100}%`;
        }
    }
};
"""

# 12. MODUL BARU: UI TACTICAL MENU (Slow-Mo 10% + Magic & Item klasik)
FILES["www/js/ui/tacticalMenu.js"] = r"""import { GameState, calcDamage } from '../core/state.js';
import { AudioEngine } from '../core/audio.js';
import { Camera } from '../core/camera.js';

const SPELLS = [
    { id: 'fire',     name: 'FIRE (AoE)',    mp: 18, type: 'dmg',  color: '#ff6622', radius: 34, mult: 1.8 },
    { id: 'blizzard', name: 'BLIZZARD',      mp: 16, type: 'dmg',  color: '#60a5fa', radius: 28, mult: 1.5 },
    { id: 'thunder',  name: 'THUNDER',       mp: 22, type: 'bolt', color: '#facc15', radius: 20, mult: 2.2 },
    { id: 'cure',     name: 'CURE (Party)',  mp: 20, type: 'heal', color: '#34eb64', mult: 2.2 }
];

const ITEMS = [
    { id: 'potion',       name: 'POTION (+100 HP)' },
    { id: 'ether',        name: 'ETHER (+50 MP)' },
    { id: 'phoenix_down', name: 'PHOENIX DOWN (Revive)' }
];

export const TacticalMenu = {
    tab: 'magic',
    overlay: null,

    init() {
        const ui = document.getElementById('uiOverlay');
        this.overlay = document.createElement('div');
        this.overlay.id = 'tacticalOverlay';
        ui.appendChild(this.overlay);

        const btnCmd = document.getElementById('btnTactical');
        if (btnCmd) {
            btnCmd.addEventListener('click', () => this.toggle());
        }
    },

    toggle() {
        if (GameState.tacticalOpen) this.close();
        else this.open();
    },

    open() {
        GameState.tacticalOpen = true;
        GameState.timeScale = 0.08; // Tactical Slow-Mo ala FF7R / FFXV Wait Mode
        AudioEngine.play('menu');
        this.render();
        this.overlay.classList.add('open');
    },

    close() {
        GameState.tacticalOpen = false;
        GameState.timeScale = 1.0;
        this.overlay.classList.remove('open');
    },

    render() {
        const hero = GameState.getActiveHero();
        const listHtml = this.tab === 'magic'
            ? SPELLS.map(s => {
                const disabled = hero.mp < s.mp || hero.stasisTimer > 0;
                return `<button class="ff-item-btn" data-action="spell" data-id="${s.id}" ${disabled ? 'disabled' : ''}>
                    <span>${s.name}</span><span class="ff-cost">${s.mp} MP</span>
                </button>`;
            }).join('')
            : ITEMS.map(it => {
                const qty = GameState.inventory[it.id] || 0;
                return `<button class="ff-item-btn" data-action="item" data-id="${it.id}" ${qty <= 0 ? 'disabled' : ''}>
                    <span>${it.name}</span><span class="ff-cost">x${qty}</span>
                </button>`;
            }).join('');

        this.overlay.innerHTML = `
            <div class="ff-window">
                <div class="ff-header">
                    <span>TACTICAL CMD — ${hero.name}</span>
                    <button class="ff-close" id="btnCloseTac">TUTUP</button>
                </div>
                <div class="ff-tabs">
                    <button class="ff-tab ${this.tab === 'magic' ? 'active' : ''}" data-tab="magic">MAGIC</button>
                    <button class="ff-tab ${this.tab === 'item' ? 'active' : ''}" data-tab="item">ITEM</button>
                </div>
                <div class="ff-list">${listHtml}</div>
            </div>
        `;

        this.overlay.querySelector('#btnCloseTac').onclick = () => this.close();
        this.overlay.querySelectorAll('.ff-tab').forEach(btn => {
            btn.onclick = () => { this.tab = btn.dataset.tab; AudioEngine.play('menu'); this.render(); };
        });
        this.overlay.querySelectorAll('.ff-item-btn').forEach(btn => {
            btn.onclick = () => this.execute(btn.dataset.action, btn.dataset.id);
        });
    },

    execute(action, id) {
        const hero = GameState.getActiveHero();

        if (action === 'spell') {
            const sp = SPELLS.find(s => s.id === id);
            if (!sp || !hero.spendMp(sp.mp)) return;

            if (sp.type === 'heal') {
                const amt = Math.round((hero.mag + 15) * sp.mult);
                GameState.party.forEach(p => {
                    if (p.state !== 'KO') {
                        p.heal(amt);
                        GameState.spawnSlashEffect(p.x, p.y - 8, sp.color, 16);
                    }
                });
                AudioEngine.play('heal');
            } else if (sp.type === 'bolt') {
                const target = GameState.getNearestEnemy(hero.x, hero.y, 260);
                if (target) {
                    const dmg = calcDamage(hero.mag + 14, sp.mult, target.def);
                    target.takeDamage(dmg);
                    GameState.spawnSlashEffect(target.x, target.y - 10, sp.color, 22);
                    AudioEngine.play('magic');
                    Camera.shake(0.15, 5);
                }
            } else {
                const target = GameState.getNearestEnemy(hero.x, hero.y, 260);
                if (target) {
                    const dmg = calcDamage(hero.mag + 12, sp.mult, target.def);
                    GameState.spawnProjectile(hero.x, hero.y - 10, target, 190, sp.color, dmg, sp.radius);
                    AudioEngine.play('magic');
                }
            }
        } else if (action === 'item') {
            if ((GameState.inventory[id] || 0) <= 0) return;
            if (id === 'potion') {
                hero.heal(100);
                GameState.inventory.potion--;
                AudioEngine.play('heal');
            } else if (id === 'ether') {
                hero.stasisTimer = 0;
                hero.mp = Math.min(hero.maxMp, hero.mp + 50);
                GameState.spawnText(hero.x, hero.y - 24, '+50 MP', '#38bdf8');
                GameState.inventory.ether--;
                AudioEngine.play('heal');
            } else if (id === 'phoenix_down') {
                const fallen = GameState.party.find(p => p.state === 'KO' || p.state === 'DANGER');
                if (fallen) {
                    fallen.heal(Math.round(fallen.maxHp * 0.5), true);
                    GameState.inventory.phoenix_down--;
                    AudioEngine.play('heal');
                }
            }
        }
        this.close();
    }
};
"""

# 13. UPDATE MAIN.JS (Integrasi timeScale, Telegraph layer, Projectiles, Floating Text, TacticalMenu)
FILES["www/js/main.js"] = r"""import { GameState } from './core/state.js';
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

    // 1. Tilemap
    MapManager.render(ctx);

    // 2. Floor Telegraphs (di bawah karakter)
    for (const e of GameState.enemies) {
        e.renderTelegraph(ctx);
    }

    // 3. Y-Sorted Entities
    const entities = [...GameState.party, ...GameState.enemies];
    entities.sort((a, b) => a.y - b.y);
    for (const ent of entities) ent.render(ctx);

    // 4. Projectiles & Particles
    for (const pr of GameState.projectiles) {
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
    }
    for (const pt of GameState.particles) pt.render(ctx);

    // 5. Floating Damage Texts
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
"""

def main():
    print("=== APPLYING MILESTONE 1 PATCH ===")
    for path, content in FILES.items():
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(content.strip() + "\n")
        print(f"Updated: {path}")
    print("\nSelesai! Jalankan ulang server lokal untuk tes:")
    print("  python3 -m http.server 8080 --directory www")
    print("Lalu buka http://localhost:8080 (refresh keras jika cache lama masih nyangkut).")

if __name__ == "__main__":
    main()
