import { PlanetRenderer, PlanetParams } from '../core/PlanetRenderer';
import {
    Color, fbm, distance, dither, spherify, rotate, step, hexToColor, DEFAULT_PALETTES
} from '../core/ShaderUtils';

export class IceWorldPlanet extends PlanetRenderer {
    constructor() {
        super();
        this.layerVisibility = [true, true, true]; // Land, Lakes, Clouds
    }

    getDefaultParams(): PlanetParams {
        return {
            pixels: 100,
            seed: Math.random() * 10 + 1,
            colors: [
                ...DEFAULT_PALETTES.ice.slice(0, 3).map(hexToColor), // Land: 3 colors
                ...DEFAULT_PALETTES.ice.slice(2, 5).map(hexToColor), // Lakes: 3 colors
                ...['#ffffff', '#eeeeee', '#dddddd', '#cccccc'].map(hexToColor) // Clouds: 4 colors
            ],
            rotation: 0,
            lightOrigin: [0.39, 0.39],
            time: 0,
            timeSpeed: 0.2,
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
        return ['Land', 'Lakes', 'Clouds'];
    }

    randomizeColors(): void {
        // Generate 3-4 seed colors
        const seedColors = this.generateColorScheme(Math.floor(Math.random() * 2) + 3, 
            0.7 + Math.random() * 0.3, 0.45 + Math.random() * 0.1);
        
        const landColors: Color[] = [];
        const lakeColors: Color[] = [];
        const cloudColors: Color[] = [];

        // Land colors (3)
        for (let i = 0; i < 3; i++) {
            const baseColor = seedColors[0];
            const darkened = this.darken(baseColor, i / 3.0);
            const hsv = this.rgbToHsv(darkened[0], darkened[1], darkened[2]);
            const rgb = this.hsvToRgb(hsv[0] + 0.2 * (i / 4.0), hsv[1], hsv[2]);
            landColors.push([rgb[0], rgb[1], rgb[2], 1]);
        }

        // Lake colors (3)
        for (let i = 0; i < 3; i++) {
            const baseColor = seedColors[1];
            const darkened = this.darken(baseColor, i / 3.0);
            const hsv = this.rgbToHsv(darkened[0], darkened[1], darkened[2]);
            const rgb = this.hsvToRgb(hsv[0] + 0.2 * (i / 3.0), hsv[1], hsv[2]);
            lakeColors.push([rgb[0], rgb[1], rgb[2], 1]);
        }

        // Cloud colors (4)
        for (let i = 0; i < 4; i++) {
            const baseColor = seedColors[2];
            const lightened = this.lighten(baseColor, (1.0 - i / 4.0) * 0.8);
            const hsv = this.rgbToHsv(lightened[0], lightened[1], lightened[2]);
            const rgb = this.hsvToRgb(hsv[0] + 0.2 * (i / 4.0), hsv[1], hsv[2]);
            cloudColors.push([rgb[0], rgb[1], rgb[2], 1]);
        }

        this.params.colors = [...landColors, ...lakeColors, ...cloudColors];
    }

    renderPixel(x: number, y: number, uv: [number, number], pixelUV: [number, number]): Color {
        const {
            pixels, seed, colors, rotation, lightOrigin, time, timeSpeed,
            shouldDither, size, octaves, lightBorder1, lightBorder2, ditherSize
        } = this.params;

        const dith = dither(pixelUV, uv, pixels);
        const d_light = distance(pixelUV, lightOrigin);
        const alpha = step(distance(pixelUV, [0.5, 0.5]), 0.49999);

        if (alpha === 0) {
            return [0, 0, 0, 0];
        }

        let sphereUV = spherify(pixelUV);
        sphereUV = rotate(sphereUV, rotation);

        const n = fbm([sphereUV[0] * size + time * timeSpeed, sphereUV[1] * size], seed, octaves);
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
