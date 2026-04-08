import { PlanetRenderer, PlanetParams } from '../core/PlanetRenderer';
import {
    Color, distance, step, hexToColor, DEFAULT_PALETTES
} from '../core/ShaderUtils';

export class BlackHolePlanet extends PlanetRenderer {
    constructor() {
        super();
        this.layerVisibility = [true, true]; // BlackHole, Disk
    }

    getDefaultParams(): PlanetParams {
        return {
            pixels: 100,
            seed: Math.random() * 10 + 1,
            colors: [
                '#272736', // BlackHole color 0
                ...DEFAULT_PALETTES.blackhole.map(hexToColor), // BlackHole: 3 colors
                ...DEFAULT_PALETTES.blackhole.map(hexToColor), // Disk: 3 colors (repeated, will use 5)
                ...DEFAULT_PALETTES.blackhole.slice(1, 3).map(hexToColor) // Extra disk colors
            ].map(c => typeof c === 'string' ? hexToColor(c) : c),
            rotation: 0,
            lightOrigin: [0.39, 0.39],
            time: 0,
            timeSpeed: 0,
            shouldDither: true,
            size: 50,
            octaves: 3,
            radius: 0.5,
            lightWidth: 0.05
        };
    }

    getDefaultColors(): string[] {
        return this.getColors();
    }

    getLayerNames(): string[] {
        return ['BlackHole', 'Disk'];
    }

    randomizeColors(): void {
        // Generate 5-6 seed colors
        const seedColors = this.generateColorScheme(5 + Math.floor(Math.random() * 2), 
            0.3 + Math.random() * 0.2, 2.0);
        
        const cols: Color[] = [];
        for (let i = 0; i < 5; i++) {
            let newCol = this.darken(seedColors[i], (i / 5.0) * 0.7);
            newCol = this.lighten(newCol, (1.0 - (i / 5.0)) * 0.9);
            cols.push([newCol[0], newCol[1], newCol[2], 1]);
        }

        // set_colors([Color("272736")] + [cols[0], cols[3]] + cols)
        // BlackHole: 3 colors (fixed dark + cols[0], cols[3])
        // Disk: 5 colors (cols)
        // Total: 8 colors
        const darkColor: Color = [0x27/255, 0x27/255, 0x36/255, 1]; // #272736
        this.params.colors = [
            darkColor, cols[0], cols[3], // BlackHole
            ...cols // Disk
        ];
    }

    renderPixel(x: number, y: number, uv: [number, number], pixelUV: [number, number]): Color {
        const { colors, radius, lightWidth } = this.params;

        const d_to_center = distance(pixelUV, [0.5, 0.5]);
        const r = radius || 0.5;
        const lw = lightWidth || 0.05;

        let col = colors[0];
        if (d_to_center > r - lw) {
            col = colors[1];
        }
        if (d_to_center > r - lw * 0.5) {
            col = colors[2];
        }

        const alpha = step(d_to_center, r);
        return [col[0], col[1], col[2], alpha * col[3]];
    }
}
