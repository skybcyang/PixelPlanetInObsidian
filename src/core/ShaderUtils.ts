// Shader utility functions ported from GLSL to TypeScript/JavaScript

export function fract(x: number): number {
    return x - Math.floor(x);
}

export function clamp(x: number, minVal: number, maxVal: number): number {
    return Math.min(Math.max(x, minVal), maxVal);
}

export function mix(x: number, y: number, a: number): number {
    return x * (1 - a) + y * a;
}

export function step(edge: number, x: number): number {
    return x < edge ? 0.0 : 1.0;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
    const t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
}

export function length(v: [number, number]): number {
    return Math.sqrt(v[0] * v[0] + v[1] * v[1]);
}

export function distance(a: [number, number], b: [number, number]): number {
    const dx = a[0] - b[0];
    const dy = a[1] - b[1];
    return Math.sqrt(dx * dx + dy * dy);
}

export function dot(a: [number, number], b: [number, number]): number {
    return a[0] * b[0] + a[1] * b[1];
}

export function floor(x: number): number {
    return Math.floor(x);
}

export function floor2(v: [number, number]): [number, number] {
    return [Math.floor(v[0]), Math.floor(v[1])];
}

export function mod(x: number, y: number): number {
    return x - y * Math.floor(x / y);
}

export function mod2(v: [number, number], y: [number, number]): [number, number] {
    return [mod(v[0], y[0]), mod(v[1], y[1])];
}

// Rotate a 2D vector
export function rotate(coord: [number, number], angle: number): [number, number] {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const cx = coord[0] - 0.5;
    const cy = coord[1] - 0.5;
    return [
        cx * c - cy * s + 0.5,
        cx * s + cy * c + 0.5
    ];
}

// Spherify UV coordinates
export function spherify(uv: [number, number]): [number, number] {
    const centeredX = uv[0] * 2.0 - 1.0;
    const centeredY = uv[1] * 2.0 - 1.0;
    const z = Math.sqrt(1.0 - (centeredX * centeredX + centeredY * centeredY));
    const sphereX = centeredX / (z + 1.0);
    const sphereY = centeredY / (z + 1.0);
    return [sphereX * 0.5 + 0.5, sphereY * 0.5 + 0.5];
}

// Dither function
export function dither(uvPixel: [number, number], uvReal: [number, number], pixels: number): boolean {
    return mod(uvPixel[0] + uvReal[1], 2.0 / pixels) <= 1.0 / pixels;
}

// Random function based on GLSL
export function rand(coord: [number, number], seed: number): number {
    const dot = coord[0] * 12.9898 + coord[1] * 78.233;
    return fract(Math.sin(dot) * 15.5453 * seed);
}

// Noise function with cubic interpolation
export function noise(coord: [number, number], seed: number): number {
    const i = floor2(coord);
    const f: [number, number] = [fract(coord[0]), fract(coord[1])];

    const a = rand(i, seed);
    const b = rand([i[0] + 1.0, i[1]], seed);
    const c = rand([i[0], i[1] + 1.0], seed);
    const d = rand([i[0] + 1.0, i[1] + 1.0], seed);

    const cubicX = f[0] * f[0] * (3.0 - 2.0 * f[0]);
    const cubicY = f[1] * f[1] * (3.0 - 2.0 * f[1]);

    return mix(
        mix(a, b, cubicX),
        mix(c, d, cubicX),
        cubicY
    );
}

// Fractal Brownian Motion
export function fbm(coord: [number, number], seed: number, octaves: number): number {
    let value = 0.0;
    let scale = 0.5;
    let x = coord[0];
    let y = coord[1];

    for (let i = 0; i < octaves; i++) {
        value += noise([x, y], seed) * scale;
        x *= 2.0;
        y *= 2.0;
        scale *= 0.5;
    }
    return value;
}

// Circle noise by Leukbaars from https://www.shadertoy.com/view/4tK3zR
export function circleNoise(uv: [number, number], seed: number, size: number): number {
    const uv_y = Math.floor(uv[1]);
    const uv_x = uv[0] + uv_y * 0.31;
    const f: [number, number] = [fract(uv_x), fract(uv[1])];
    const h = rand([Math.floor(uv_x), uv_y], seed);
    const m = length([f[0] - 0.25 - h * 0.5, f[1] - 0.25 - h * 0.5]);
    const r = h * 0.25;
    return smoothstep(0.0, r, m * 0.75);
}

// Cell noise for star shader
export function hash2(p: [number, number]): [number, number] {
    const r = 523.0 * Math.sin(p[0] * 53.3158 + p[1] * 43.6143);
    return [fract(15.32354 * r), fract(17.25865 * r)];
}

export function cells(p: [number, number], numCells: number, tiles: number, seed: number): number {
    const px = p[0] * numCells;
    const py = p[1] * numCells;
    let d = 1.0e10;

    for (let xo = -1; xo <= 1; xo++) {
        for (let yo = -1; yo <= 1; yo++) {
            const tpX = Math.floor(px) + xo;
            const tpY = Math.floor(py) + yo;
            const tp: [number, number] = [px - tpX, py - tpY];
            const hash = hash2([mod(tpX, numCells / tiles), mod(tpY, numCells / tiles)]);
            const tp2: [number, number] = [tp[0] - hash[0], tp[1] - hash[1]];
            d = Math.min(d, tp2[0] * tp2[0] + tp2[1] * tp2[1]);
        }
    }
    return Math.sqrt(d);
}

// Color utility
export type Color = [number, number, number, number];

export function hexToColor(hex: string): Color {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    return [r, g, b, 1.0];
}

export function colorToHex(color: Color): string {
    const r = Math.floor(color[0] * 255).toString(16).padStart(2, '0');
    const g = Math.floor(color[1] * 255).toString(16).padStart(2, '0');
    const b = Math.floor(color[2] * 255).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`;
}

// Default color palettes
export const DEFAULT_PALETTES: Record<string, string[]> = {
    terran: ['#4f6781', '#6f9e87', '#9bcfb6', '#f5f5f5'],
    rivers: ['#2d4a3e', '#3d6b54', '#5a8f6e', '#8fbc8f', '#4a7c59', '#87ceeb'],
    gas: ['#d4a574', '#c49a6c', '#8b7355', '#6b5344'],
    star: ['#ff4500', '#ff6347', '#ffa500', '#ffff00'],
    galaxy: ['#1a0a2e', '#4a1a6b', '#8b3a9c', '#ff6b9d', '#ffc7c7', '#ffe4e1'],
    asteroid: ['#8b7355', '#a0826d', '#6b5344'],
    blackhole: ['#000000', '#1a0a2e', '#4b0082'],
    lava: ['#2d1810', '#4a2511', '#8b3a1a', '#ff4500', '#ff6347'],
    ice: ['#e0ffff', '#b0e0e6', '#87ceeb', '#4682b4', '#191970'],
    dry: ['#d2b48c', '#c19a6b', '#a0522d', '#8b4513']
};
