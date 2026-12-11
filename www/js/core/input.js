export const Input = {
    axisX: 0,
    axisY: 0,
    btnAttack: false,
    btnDodge: false,
    btnWarp: false,
    interactPressed: false,

    touchId: null,
    touchStart: { x: 0, y: 0 },
    joystickRadius: 38,
    keys: {},

    init() {
        window.addEventListener('keydown', (e) => {
            if (!this.keys[e.code] && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) {
                this.interactPressed = true;
            }
            this.keys[e.code] = true;
        });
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

        const btnInt = document.getElementById('btnInteract');
        if (btnInt) {
            btnInt.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                this.interactPressed = true;
            });
        }
    },

    consumeInteract() {
        if (this.interactPressed) {
            this.interactPressed = false;
            return true;
        }
        return false;
    },

    update() {
        if (this.touchId === null) {
            let kX = 0, kY = 0;
            if (this.keys['KeyA'] || this.keys['ArrowLeft']) kX -= 1;
            if (this.keys['KeyD'] || this.keys['ArrowRight']) kX += 1;
            if (this.keys['KeyW'] || this.keys['ArrowUp']) kY -= 1;
            if (this.keys['KeyS'] || this.keys['ArrowDown']) kY += 1;
            if (kX !== 0 && kY !== 0) { kX *= 0.7071; kY *= 0.7071; }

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
