import { GameState } from '../core/state.js';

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
