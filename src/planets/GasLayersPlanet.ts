import { PlanetRenderer, PlanetParams } from '../core/PlanetRenderer';
import {
    Color, fbm, distance, spherify, rotate, step, hexToColor, DEFAULT_PALETTES,
    circleNoise
} from '../core/ShaderUtils';

export class GasLayersPlanet extends PlanetRenderer {
    constructor() {
        super();
        this.layerVisibility = [true, true]; // GasLayers, Ring
    }

    getDefaultParams(): PlanetParams {
        return {
            pixels: 100,
            seed: Math.random() * 10 + 1,
            colors: [
                ...DEFAULT_PALETTES.gas.slice(0, 3).map(hexToColor), // GasLayers main: 3 colors
                ...DEFAULT_PALETTES.gas.slice(1, 4).map(hexToColor), // GasLayers dark: 3 colors
                ...DEFAULT_PALETTES.gas.slice(0, 3).map(hexToColor), // Ring main: 3 colors  
                ...DEFAULT_PALETTES.gas.slice(1, 4).map(hexToColor)  // Ring dark: 3 colors
            ],
            rotation: 0,
            lightOrigin: [0.39, 0.39],
            time: 0,
            timeSpeed: 0.2,
            shouldDither: true,
            size: 50,
            octaves: 5,
            cloudCover: 0.5,
            stretch: 2.0,
            cloudCurve: 1.3,
            lightBorder1: 0.52,
            lightBorder2: 0.62,
            nLayers: 5.0
        };
    }

    getDefaultColors(): string[] {
        return this.getColors();
    }

    getLayerNames(): string[] {
        return ['GasLayers', 'Ring'];
    }

    randomizeColors(): void {
        // Generate 6-9 seed colors
        const seedColors = this.generateColorScheme(6 + Math.floor(Math.random() * 4), 
            0.3 + Math.random() * 0.25, 1.4);
        
        const cols: Color[] = [];
        for (let i = 0; i < 6; i++) {
            let newCol = this.darken(seedColors[i], i / 7.0);
            newCol = this.lighten(newCol, (1.0 - (i / 6.0)) * 0.3);
            cols.push([newCol[0], newCol[1], newCol[2], 1]);
        }

        // set_colors(cols)
        // cols1 = cols.slice(0, 3), cols2 = cols.slice(3, 6)
        // Both GasLayers and Ring share the same colors
        // Total: 6 colors (3 main + 3 dark, shared between layers)
        this.params.colors = cols;
    }

    private layerNoise(uv: [number, number]): number {
        const { seed, size, octaves, time, timeSpeed, nLayers } = this.params;
        let c_noise = 0.0;
        for (let i = 0; i < 9; i++) {
            c_noise += circleNoise(
                [uv[0] * size * 0.3 + time * timeSpeed + i + 10, uv[1] * size * 0.3],
                seed, size
            );
        }
        let f = fbm([uv[0] * size + time * timeSpeed + c_noise, uv[1] * size], seed, octaves);
        // Quantize to create distinct layers
        f = Math.floor(f * (nLayers || 5.0)) / (nLayers || 5.0);
        return f;
    }

    renderPixel(x: number, y: number, uv: [number, number], pixelUV: [number, number]): Color {
        const {
            pixels, seed, colors, rotation, lightOrigin, time, timeSpeed,
            stretch, cloudCurve, lightBorder1, lightBorder2, cloudCover
        } = this.params;

        const d_light = distance(pixelUV, lightOrigin);
        const d_circle = distance(pixelUV, [0.5, 0.5]);
        const alpha = step(d_circle, 0.49999);

        if (alpha === 0) {
            return [0, 0, 0, 0];
        }

        let sphereUV = rotate(pixelUV, rotation);
        sphereUV = spherify(sphereUV);
        sphereUV[1] += Math.pow(Math.abs(sphereUV[0] - 0.4), cloudCurve || 1.3);

        const c = this.layerNoise([sphereUV[0], sphereUV[1] * (stretch || 2.0)]);

        let col = colors[0];
        if (c < (cloudCover || 0.5) + 0.03) {
            col = colors[1];
        }
        if (d_light + c * 0.2 > (lightBorder1 || 0.52)) {
            col = colors[2];
        }
        if (d_light + c * 0.2 > (lightBorder2 || 0.62)) {
            col = colors[3];
        }

        const finalAlpha = step(cloudCover || 0.5, c) * alpha * col[3];
        return [col[0], col[1], col[2], finalAlpha];
    }
}
