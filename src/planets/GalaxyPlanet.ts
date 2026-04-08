import { PlanetRenderer, PlanetParams } from '../core/PlanetRenderer';
import {
    Color, fbm, rotate, step, hexToColor, DEFAULT_PALETTES,
    dither
} from '../core/ShaderUtils';

export class GalaxyPlanet extends PlanetRenderer {
    constructor() {
        super();
        this.layerVisibility = [true]; // Galaxy
    }

    getDefaultParams(): PlanetParams {
        return {
            pixels: 100,
            seed: Math.random() * 10 + 1,
            colors: DEFAULT_PALETTES.galaxy.map(hexToColor),
            rotation: 0,
            lightOrigin: [0.39, 0.39],
            time: 0,
            timeSpeed: 0.2,
            shouldDither: true,
            size: 50,
            octaves: 5,
            nColors: 6,
            tilt: 4.0,
            nLayers: 4.0,
            layerHeight: 0.4,
            zoom: 2.0,
            swirl: -9.0
        };
    }

    getDefaultColors(): string[] {
        return this.getColors();
    }

    getLayerNames(): string[] {
        return ['Galaxy'];
    }

    randomizeColors(): void {
        // Generate 6 seed colors
        const seedColors = this.generateColorScheme(6, 
            0.5 + Math.random() * 0.3, 1.4);
        
        const cols: Color[] = [];
        for (let i = 0; i < 6; i++) {
            let newCol = this.darken(seedColors[i], i / 7.0);
            newCol = this.lighten(newCol, (1.0 - (i / 6.0)) * 0.6);
            cols.push([newCol[0], newCol[1], newCol[2], 1]);
        }

        this.params.colors = cols;
    }

    renderPixel(x: number, y: number, uv: [number, number], pixelUV: [number, number]): Color {
        const {
            pixels, seed, colors, rotation, time, timeSpeed,
            shouldDither, size, octaves, nColors, tilt, nLayers, layerHeight, zoom, swirl
        } = this.params;

        const dith = dither(pixelUV, uv, pixels);

        // Apply zoom
        let zoomedUV: [number, number] = [
            pixelUV[0] * (zoom || 2.0) - ((zoom || 2.0) - 1.0) / 2.0,
            pixelUV[1] * (zoom || 2.0) - ((zoom || 2.0) - 1.0) / 2.0
        ];

        // Overall rotation
        zoomedUV = rotate(zoomedUV, rotation);
        const uv2: [number, number] = [...zoomedUV];

        // Tilt UV for layer determination
        const tiltedUV: [number, number] = [
            zoomedUV[0],
            zoomedUV[1] * (tilt || 4.0) - ((tilt || 4.0) - 1.0) / 2.0
        ];

        const d_to_center = Math.sqrt(
            Math.pow(tiltedUV[0] - 0.5, 2) + Math.pow(tiltedUV[1] - 0.5, 2)
        );

        // Swirl rotation
        const rot = (swirl || -9.0) * Math.pow(d_to_center, 0.4);
        const rotatedUV = rotate(tiltedUV, rot + time * timeSpeed);

        // FBM for layer determination
        let f1 = fbm([rotatedUV[0] * size, rotatedUV[1] * size], seed, octaves);
        f1 = Math.floor(f1 * (nLayers || 4.0)) / (nLayers || 4.0);

        // Second tilted UV for actual galaxy
        const tiltedUV2: [number, number] = [
            uv2[0],
            uv2[1] * (tilt || 4.0) - ((tilt || 4.0) - 1.0) / 2.0 - f1 * (layerHeight || 0.4)
        ];

        const d_to_center2 = Math.sqrt(
            Math.pow(tiltedUV2[0] - 0.5, 2) + Math.pow(tiltedUV2[1] - 0.5, 2)
        );
        const rot2 = (swirl || -9.0) * Math.pow(d_to_center2, 0.4);
        const rotatedUV2 = rotate(tiltedUV2, rot2 + time * timeSpeed);

        let f2 = fbm([rotatedUV2[0] * size + f1 * 10.0, rotatedUV2[1] * size], seed, octaves);

        // Alpha
        const alpha = step(f2 + d_to_center2, 0.7);

        // Final color selection
        f2 *= 2.3;
        if (shouldDither && dith) {
            f2 *= 0.94;
        }

        const numColors = nColors || 6;
        f2 = Math.floor(f2 * numColors);
        f2 = Math.min(f2, numColors - 1);
        const col = colors[Math.floor(f2)];

        return [col[0], col[1], col[2], alpha * col[3]];
    }
}
