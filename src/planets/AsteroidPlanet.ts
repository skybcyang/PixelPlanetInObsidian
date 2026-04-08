import { PlanetRenderer, PlanetParams } from '../core/PlanetRenderer';
import {
    Color, fbm, distance, dither, rotate, step, hexToColor, DEFAULT_PALETTES,
    circleNoise
} from '../core/ShaderUtils';

export class AsteroidPlanet extends PlanetRenderer {
    constructor() {
        super();
        this.layerVisibility = [true]; // Asteroid
    }

    getDefaultParams(): PlanetParams {
        return {
            pixels: 100,
            seed: Math.random() * 10 + 1,
            colors: DEFAULT_PALETTES.asteroid.map(hexToColor),
            rotation: 0,
            lightOrigin: [0.39, 0.39],
            time: 0,
            timeSpeed: 0,
            shouldDither: true,
            size: 50,
            octaves: 4
        };
    }

    getDefaultColors(): string[] {
        return this.getColors();
    }

    getLayerNames(): string[] {
        return ['Asteroid'];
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

        this.params.colors = cols;
    }

    private crater(uv: [number, number]): number {
        const { seed, size } = this.params;
        let c = 1.0;
        for (let i = 0; i < 2; i++) {
            c *= circleNoise([uv[0] * size, uv[1] * size + i + 10], seed, size);
        }
        return 1.0 - c;
    }

    renderPixel(x: number, y: number, uv: [number, number], pixelUV: [number, number]): Color {
        const {
            pixels, seed, colors, rotation, lightOrigin, shouldDither, size, octaves
        } = this.params;

        const dith = dither(pixelUV, uv, pixels);
        const d = distance(pixelUV, [0.5, 0.5]);

        let rotatedUV = rotate(pixelUV, rotation);

        const n = fbm([rotatedUV[0] * size, rotatedUV[1] * size], seed, octaves);
        const rotatedLight = rotate(lightOrigin, rotation);
        const n2 = fbm([
            rotatedUV[0] * size + (rotatedLight[0] - 0.5) * 0.5,
            rotatedUV[1] * size + (rotatedLight[1] - 0.5) * 0.5
        ], seed, octaves);

        const n_step = step(0.2, n - d);
        const n2_step = step(0.2, n2 - d);
        const noise_rel = (n2_step + n2) - (n_step + n);

        const c1 = this.crater(rotatedUV);
        const c2 = this.crater([
            rotatedUV[0] + (lightOrigin[0] - 0.5) * 0.03,
            rotatedUV[1] + (lightOrigin[1] - 0.5) * 0.03
        ]);

        let col = colors[1];

        if (noise_rel < -0.06 || (noise_rel < -0.04 && (dith || !shouldDither))) {
            col = colors[0];
        }
        if (noise_rel > 0.05 || (noise_rel > 0.03 && (dith || !shouldDither))) {
            col = colors[2];
        }

        if (c1 > 0.4) {
            col = colors[1];
        }
        if (c2 < c1) {
            col = colors[2];
        }

        return [col[0], col[1], col[2], n_step * col[3]];
    }
}
