import { PlanetRenderer, PlanetParams } from '../core/PlanetRenderer';
import {
    Color, distance, rotate, step, hexToColor, DEFAULT_PALETTES,
    cells, dither
} from '../core/ShaderUtils';

export class StarPlanet extends PlanetRenderer {
    constructor() {
        super();
        this.layerVisibility = [true, true, true]; // Blob, Star, Flare
    }

    getDefaultParams(): PlanetParams {
        return {
            pixels: 100,
            seed: Math.random() * 10 + 1,
            colors: [
                ...DEFAULT_PALETTES.star.slice(0, 1).map(hexToColor), // Blob: 1 color
                ...DEFAULT_PALETTES.star.map(hexToColor), // Star: 4 colors (but uses 5 slots)
                ...DEFAULT_PALETTES.star.slice(0, 2).map(hexToColor).reverse() // Flare: 2 colors (but uses 4 slots)
            ],
            rotation: 0,
            lightOrigin: [0.39, 0.39],
            time: 0,
            timeSpeed: 0.05,
            shouldDither: true,
            size: 50,
            octaves: 5,
            nColors: 4,
            tiles: 3
        };
    }

    getDefaultColors(): string[] {
        return this.getColors();
    }

    getLayerNames(): string[] {
        return ['Blob', 'Star', 'Flare'];
    }

    randomizeColors(): void {
        // Generate 4 seed colors
        const seedColors = this.generateColorScheme(4, 
            0.2 + Math.random() * 0.2, 2.0);
        
        const cols: Color[] = [];
        for (let i = 0; i < 4; i++) {
            let newCol = this.darken(seedColors[i], (i / 4.0) * 0.9);
            newCol = this.lighten(newCol, (1.0 - (i / 4.0)) * 0.8);
            cols.push([newCol[0], newCol[1], newCol[2], 1]);
        }
        // Lighten the first color significantly
        const lightenedFirst = this.lighten(cols[0], 0.8);
        cols[0] = [lightenedFirst[0], lightenedFirst[1], lightenedFirst[2], 1];

        // set_colors([cols[0]] + cols + [cols[1], cols[0]])
        // Total: 1 (blob) + 5 (star) + 4 (flare) = 10 colors
        // Blob: cols[0], Star: cols[0], cols[1], cols[2], cols[3], Flare: cols[1], cols[0]
        this.params.colors = [
            cols[0], // blob
            cols[0], cols[1], cols[2], cols[3], // star (5 colors)
            cols[1], cols[0], cols[1], cols[0]  // flare (4 colors)
        ];
    }

    renderPixel(x: number, y: number, uv: [number, number], pixelUV: [number, number]): Color {
        const {
            pixels, seed, colors, rotation, time, timeSpeed,
            shouldDither, size, nColors, tiles
        } = this.params;

        const dith = dither(pixelUV, uv, pixels);
        const alpha = step(distance(pixelUV, [0.5, 0.5]), 0.49999);

        if (alpha === 0) {
            return [0, 0, 0, 0];
        }

        // Rotate
        let rotatedUV = rotate(pixelUV, rotation);

        // Spherify (after dither)
        // Note: spherify skipped for star to keep cellular pattern

        // Two different sized cells
        const n1 = cells([rotatedUV[0] - time * timeSpeed * 2.0, rotatedUV[1]], 10, tiles || 3, seed);
        const n2 = cells([rotatedUV[0] - time * timeSpeed * 1.0, rotatedUV[1]], 20, tiles || 3, seed);

        let n = n1 * n2 * 2.0;
        n = Math.max(0.0, Math.min(1.0, n));

        if (dith || !shouldDither) {
            n *= 1.3;
        }

        // Constrain values and select color
        const numColors = nColors || 4;
        const interpolate = Math.floor(n * (numColors - 1)) / (numColors - 1);
        const colIndex = Math.floor(interpolate * (numColors - 1));
        const col = colors[Math.min(colIndex, numColors - 1)];

        return [col[0], col[1], col[2], alpha * col[3]];
    }
}
