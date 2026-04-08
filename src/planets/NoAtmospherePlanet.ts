import { PlanetRenderer, PlanetParams } from '../core/PlanetRenderer';
import {
    Color, fbm, distance, dither, spherify, rotate, step, hexToColor, DEFAULT_PALETTES
} from '../core/ShaderUtils';

export class NoAtmospherePlanet extends PlanetRenderer {
    constructor() {
        super();
        this.layerVisibility = [true, true]; // Ground, Craters
    }

    getDefaultParams(): PlanetParams {
        return {
            pixels: 100,
            seed: Math.random() * 10 + 1,
            colors: [
                ...DEFAULT_PALETTES.asteroid.map(hexToColor), // Ground: 3 colors
                ...DEFAULT_PALETTES.asteroid.slice(1, 3).map(hexToColor) // Craters: 2 colors
            ],
            rotation: 0,
            lightOrigin: [0.39, 0.39],
            time: 0,
            timeSpeed: 0,
            shouldDither: true,
            size: 50,
            octaves: 5,
            lightBorder1: 0.4,
            lightBorder2: 0.6,
            ditherSize: 2.0
        };
    }

    getDefaultColors(): string[] {
        return this.getColors();
    }

    getLayerNames(): string[] {
        return ['Ground', 'Craters'];
    }

    randomizeColors(): void {
        // Generate 3-4 seed colors
        const seedColors = this.generateColorScheme(Math.floor(Math.random() * 2) + 3, 
            0.3 + Math.random() * 0.3, 0.7);
        
        const cols: Color[] = [];
        for (let i = 0; i < 3; i++) {
            let newCol = this.darken(seedColors[i], i / 3.0);
            newCol = this.lighten(newCol, (1.0 - (i / 3.0)) * 0.2);
            cols.push([newCol[0], newCol[1], newCol[2], 1]);
        }

        // set_colors(cols + [cols[1], cols[2]])
        // Total: 3 (ground) + 2 (craters) = 5 colors
        this.params.colors = [...cols, cols[1], cols[2]];
    }

    renderPixel(x: number, y: number, uv: [number, number], pixelUV: [number, number]): Color {
        const {
            pixels, seed, colors, rotation, lightOrigin, shouldDither, size, octaves,
            lightBorder1, lightBorder2, ditherSize
        } = this.params;

        const dith = dither(pixelUV, uv, pixels);
        const d_light = distance(pixelUV, lightOrigin);
        const alpha = step(distance(pixelUV, [0.5, 0.5]), 0.49999);

        if (alpha === 0) {
            return [0, 0, 0, 0];
        }

        let sphereUV = spherify(pixelUV);
        sphereUV = rotate(sphereUV, rotation);

        const n = fbm([sphereUV[0] * size, sphereUV[1] * size], seed, octaves);
        const adjustedLight = d_light + n * 0.3;

        const ditherBorder = (1.0 / pixels) * (ditherSize || 2.0);

        let col = colors[0];
        if (adjustedLight > (lightBorder1 || 0.4)) {
            col = colors[1];
            if (adjustedLight < (lightBorder1 || 0.4) + ditherBorder && (dith || !shouldDither)) {
                col = colors[0];
            }
        }
        if (adjustedLight > (lightBorder2 || 0.6)) {
            col = colors[2];
            if (adjustedLight < (lightBorder2 || 0.6) + ditherBorder && (dith || !shouldDither)) {
                col = colors[1];
            }
        }

        return [col[0], col[1], col[2], alpha * col[3]];
    }
}
