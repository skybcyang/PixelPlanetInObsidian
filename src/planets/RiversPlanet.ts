import { PlanetRenderer, PlanetParams } from '../core/PlanetRenderer';
import {
    Color, fbm, distance, dither, spherify, rotate,
    step, hexToColor, DEFAULT_PALETTES
} from '../core/ShaderUtils';

export class RiversPlanet extends PlanetRenderer {
    constructor() {
        super();
        this.layerVisibility = [true, true]; // Land, Cloud
    }

    getDefaultParams(): PlanetParams {
        return {
            pixels: 100,
            seed: Math.random() * 10 + 1,
            colors: [
                ...DEFAULT_PALETTES.rivers.slice(0, 4).map(hexToColor), // Land: 4 colors
                ...DEFAULT_PALETTES.rivers.slice(4, 6).map(hexToColor), // River: 2 colors
                ...['#ffffff', '#eeeeee', '#dddddd', '#cccccc'].map(hexToColor) // Cloud: 4 colors
            ],
            rotation: 0,
            lightOrigin: [0.39, 0.39],
            time: 0,
            timeSpeed: 0.2,
            shouldDither: true,
            size: 50,
            octaves: 5,
            lightBorder1: 0.4,
            lightBorder2: 0.5,
            ditherSize: 2.0,
            riverCutoff: 0.5
        };
    }

    getDefaultColors(): string[] {
        return this.getColors();
    }

    getLayerNames(): string[] {
        return ['Land', 'Cloud'];
    }

    randomizeColors(): void {
        const seedColors = this.generateColorScheme(Math.floor(Math.random() * 2) + 3, 
            0.7 + Math.random() * 0.3, 0.45 + Math.random() * 0.1);
        
        const landColors: Color[] = [];
        const riverColors: Color[] = [];
        const cloudColors: Color[] = [];

        // Land colors (4)
        for (let i = 0; i < 4; i++) {
            const baseColor = seedColors[0];
            const darkened = this.darken(baseColor, i / 4.0);
            const hsv = this.rgbToHsv(darkened[0], darkened[1], darkened[2]);
            const rgb = this.hsvToRgb(hsv[0] + 0.2 * (i / 4.0), hsv[1], hsv[2]);
            landColors.push([rgb[0], rgb[1], rgb[2], 1]);
        }

        // River colors (2)
        for (let i = 0; i < 2; i++) {
            const baseColor = seedColors[1];
            const darkened = this.darken(baseColor, i / 2.0);
            const hsv = this.rgbToHsv(darkened[0], darkened[1], darkened[2]);
            const rgb = this.hsvToRgb(hsv[0] + 0.2 * (i / 2.0), hsv[1], hsv[2]);
            riverColors.push([rgb[0], rgb[1], rgb[2], 1]);
        }

        // Cloud colors (4)
        for (let i = 0; i < 4; i++) {
            const baseColor = seedColors[2];
            const lightened = this.lighten(baseColor, (1.0 - i / 4.0) * 0.8);
            const hsv = this.rgbToHsv(lightened[0], lightened[1], lightened[2]);
            const rgb = this.hsvToRgb(hsv[0] + 0.2 * (i / 4.0), hsv[1], hsv[2]);
            cloudColors.push([rgb[0], rgb[1], rgb[2], 1]);
        }

        this.params.colors = [...landColors, ...riverColors, ...cloudColors];
    }

    renderPixel(x: number, y: number, uv: [number, number], pixelUV: [number, number]): Color {
        const {
            pixels, seed, colors, rotation, lightOrigin, time, timeSpeed,
            shouldDither, size, octaves, lightBorder1, lightBorder2, ditherSize, riverCutoff
        } = this.params;

        const dith = dither(pixelUV, uv, pixels);
        const alpha = step(distance(pixelUV, [0.5, 0.5]), 0.49999);
        
        if (alpha === 0) {
            return [0, 0, 0, 0];
        }

        let sphereUV = spherify(pixelUV);
        const d_light = distance(sphereUV, lightOrigin);
        sphereUV = rotate(sphereUV, rotation);

        const baseFbmUV: [number, number] = [
            sphereUV[0] * size + time * timeSpeed,
            sphereUV[1] * size
        ];

        const fbm1 = fbm(baseFbmUV, seed, octaves);
        const fbm2 = fbm([baseFbmUV[0] - lightOrigin[0] * fbm1, baseFbmUV[1] - lightOrigin[1] * fbm1], seed, octaves);
        const fbm3 = fbm([baseFbmUV[0] - lightOrigin[0] * 1.5 * fbm1, baseFbmUV[1] - lightOrigin[1] * 1.5 * fbm1], seed, octaves);
        const fbm4 = fbm([baseFbmUV[0] - lightOrigin[0] * 2 * fbm1, baseFbmUV[1] - lightOrigin[1] * 2 * fbm1], seed, octaves);

        const riverFbmUV: [number, number] = [baseFbmUV[0] + fbm1 * 6, baseFbmUV[1]];
        let riverFBM = fbm(riverFbmUV, seed, octaves);
        riverFBM = step(riverCutoff || 0.5, riverFBM);

        const ditherBorder = (1.0 / pixels) * (ditherSize || 2.0);

        let n1 = fbm1, n2 = fbm2, n3 = fbm3, n4 = fbm4;
        
        if (d_light < (lightBorder1 || 0.4)) {
            n4 *= 0.9;
        }
        if (d_light > (lightBorder1 || 0.4)) {
            n2 *= 1.05;
            n3 *= 1.05;
            n4 *= 1.05;
        }
        if (d_light > (lightBorder2 || 0.5)) {
            n2 *= 1.3;
            n3 *= 1.4;
            n4 *= 1.8;
            if (d_light < (lightBorder2 || 0.5) + ditherBorder && (dith || !shouldDither)) {
                n4 *= 0.5;
            }
        }

        const adjLight = Math.pow(d_light, 2) * 0.4;
        
        // Use first 6 colors (land + river)
        let col = colors[3];
        if (n4 + adjLight < n1 * 1.5) {
            col = colors[2];
        }
        if (n3 + adjLight < n1 * 1.0) {
            col = colors[1];
        }
        if (n2 + adjLight < n1) {
            col = colors[0];
        }
        if (riverFBM < n1 * 0.5) {
            col = colors[5]; // river color
            if (n4 + adjLight < n1 * 1.5) {
                col = colors[4]; // darker river
            }
        }

        return [col[0], col[1], col[2], alpha * col[3]];
    }
}
