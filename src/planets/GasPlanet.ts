import { PlanetRenderer, PlanetParams } from '../core/PlanetRenderer';
import {
    Color, fbm, distance, spherify, rotate, step,
    hexToColor, DEFAULT_PALETTES, circleNoise
} from '../core/ShaderUtils';

export class GasPlanet extends PlanetRenderer {
    constructor() {
        super();
        this.layerVisibility = [true, true]; // Cloud, Cloud2
    }

    getDefaultParams(): PlanetParams {
        return {
            pixels: 100,
            seed: Math.random() * 10 + 1,
            colors: [
                ...DEFAULT_PALETTES.gas.map(hexToColor), // Cloud: 4 colors
                ...DEFAULT_PALETTES.gas.map(c => hexToColor(c)).reverse() // Cloud2: 4 colors reversed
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
            lightBorder2: 0.62
        };
    }

    getDefaultColors(): string[] {
        return this.getColors();
    }

    getLayerNames(): string[] {
        return ['Cloud', 'Cloud2'];
    }

    randomizeColors(): void {
        const seedColors = this.generateColorScheme(8 + Math.floor(Math.random() * 4), 
            0.3 + Math.random() * 0.5, 1.0);
        
        const cols1: Color[] = [];
        const cols2: Color[] = [];

        for (let i = 0; i < 4; i++) {
            const newCol = this.darken(seedColors[i], i / 6.0);
            const darker = this.darken(newCol, 0.7);
            cols1.push([darker[0], darker[1], darker[2], 1]);
        }

        for (let i = 0; i < 4; i++) {
            let newCol = this.darken(seedColors[i + 4], i / 4.0);
            newCol = this.lighten(newCol, (1.0 - i / 4.0) * 0.5);
            cols2.push([newCol[0], newCol[1], newCol[2], 1]);
        }

        this.params.colors = [...cols1, ...cols2];
    }

    private cloudAlpha(uv: [number, number]): number {
        const { seed, size, octaves, time, timeSpeed } = this.params;

        let c_noise = 0.0;
        for (let i = 0; i < 9; i++) {
            c_noise += circleNoise(
                [uv[0] * size * 0.3 + time * timeSpeed + i + 10, uv[1] * size * 0.3],
                seed, size
            );
        }

        return fbm([uv[0] * size + time * timeSpeed + c_noise, uv[1] * size], seed, octaves);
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

        const c = this.cloudAlpha([sphereUV[0], sphereUV[1] * (stretch || 2.0)]);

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
