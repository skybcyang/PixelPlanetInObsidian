import { PlanetRenderer, PlanetParams } from '../core/PlanetRenderer';
import {
    Color, fbm, distance, dither, spherify, rotate, step, hexToColor, DEFAULT_PALETTES,
    circleNoise
} from '../core/ShaderUtils';

export class LavaWorldPlanet extends PlanetRenderer {
    constructor() {
        super();
        this.layerVisibility = [true, true, true]; // Land, Craters, LavaRivers
    }

    getDefaultParams(): PlanetParams {
        return {
            pixels: 100,
            seed: Math.random() * 10 + 1,
            colors: [
                ...DEFAULT_PALETTES.lava.slice(0, 3).map(hexToColor), // Land: 3 colors
                ...DEFAULT_PALETTES.lava.slice(1, 3).map(hexToColor), // Craters: 2 colors
                ...DEFAULT_PALETTES.lava.slice(2, 5).map(hexToColor) // LavaRivers: 3 colors
            ],
            rotation: 0,
            lightOrigin: [0.39, 0.39],
            time: 0,
            timeSpeed: 0.3,
            shouldDither: true,
            size: 50,
            octaves: 5,
            lightBorder1: 0.35,
            lightBorder2: 0.65,
            ditherSize: 2.0
        };
    }

    getDefaultColors(): string[] {
        return this.getColors();
    }

    getLayerNames(): string[] {
        return ['Land', 'Craters', 'LavaRivers'];
    }

    randomizeColors(): void {
        // Generate 2-4 seed colors
        const seedColors = this.generateColorScheme(Math.floor(Math.random() * 3) + 2, 
            0.6 + Math.random() * 0.4, 0.7 + Math.random() * 0.1);
        
        const landColors: Color[] = [];
        const lavaColors: Color[] = [];

        // Land colors (3)
        for (let i = 0; i < 3; i++) {
            const baseColor = seedColors[0];
            const darkened = this.darken(baseColor, i / 3.0);
            const hsv = this.rgbToHsv(darkened[0], darkened[1], darkened[2]);
            const rgb = this.hsvToRgb(hsv[0] + 0.2 * (i / 4.0), hsv[1], hsv[2]);
            landColors.push([rgb[0], rgb[1], rgb[2], 1]);
        }

        // Lava colors (3)
        for (let i = 0; i < 3; i++) {
            const baseColor = seedColors[1];
            const darkened = this.darken(baseColor, i / 3.0);
            const hsv = this.rgbToHsv(darkened[0], darkened[1], darkened[2]);
            const rgb = this.hsvToRgb(hsv[0] + 0.2 * (i / 3.0), hsv[1], hsv[2]);
            lavaColors.push([rgb[0], rgb[1], rgb[2], 1]);
        }

        // set_colors(land_colors + [land_colors[1], land_colors[2]] + lava_colors)
        // Total: 3 (land) + 2 (craters) + 3 (lava) = 8 colors
        this.params.colors = [...landColors, landColors[1], landColors[2], ...lavaColors];
    }

    private riverAlpha(uv: [number, number]): number {
        const { seed, size, octaves, time, timeSpeed } = this.params;
        let c_noise = 0.0;
        for (let i = 0; i < 6; i++) {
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

        // Use river-like flow for lava
        const lavaValue = this.riverAlpha([sphereUV[0] * size + time * timeSpeed, sphereUV[1] * size]);

        const ditherBorder = (1.0 / pixels) * (ditherSize || 2.0);

        // Color selection based on lava flow value
        let col = colors[0];
        if (lavaValue > 0.3) {
            col = colors[1];
        }
        if (lavaValue > 0.5) {
            col = colors[2];
        }
        if (lavaValue > 0.7) {
            col = colors[3];
        }
        if (d_light > (lightBorder2 || 0.65)) {
            col = colors[4];
            if (d_light < (lightBorder2 || 0.65) + ditherBorder && (dith || !shouldDither)) {
                col = colors[3];
            }
        }

        return [col[0], col[1], col[2], alpha * col[3]];
    }
}
