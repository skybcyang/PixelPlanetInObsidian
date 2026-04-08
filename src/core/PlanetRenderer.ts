import { hexToColor, colorToHex, Color } from './ShaderUtils';

export interface PlanetParams {
  pixels: number;
  seed: number;
  colors: Color[];
  rotation: number;
  lightOrigin: [number, number];
  time: number;
  timeSpeed: number;
  shouldDither: boolean;
  [key: string]: any;
}

export abstract class PlanetRenderer {
  protected canvas: HTMLCanvasElement;
  protected ctx: CanvasRenderingContext2D;
  protected params: PlanetParams;
  protected animationId: number | null = null;
  protected originalColors: Color[] = [];

  constructor(width = 256, height = 256) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })!;
    this.params = this.getDefaultParams();
    this.originalColors = JSON.parse(JSON.stringify(this.params.colors));
  }

  abstract getDefaultParams(): PlanetParams;
  abstract renderPixel(x: number, y: number, uv: [number, number], pixelUV: [number, number]): Color;
  abstract getDefaultColors(): string[];
  
  // Override these for specific planet types
  abstract randomizeColors(): void;
  abstract getLayerNames(): string[];
  
  // Layer visibility (for planets with layers)
  protected layerVisibility: boolean[] = [];
  
  getLayerVisibility(): boolean[] {
    return this.layerVisibility;
  }
  
  toggleLayer(index: number): void {
    if (index >= 0 && index < this.layerVisibility.length) {
      this.layerVisibility[index] = !this.layerVisibility[index];
      this.render();
    }
  }

  setParams(params: Partial<PlanetParams>) {
    this.params = { ...this.params, ...params };
  }

  getParams(): PlanetParams {
    return this.params;
  }

  setColors(hexColors: string[]) {
    this.params.colors = hexColors.map(hex => hexToColor(hex));
  }

  getColors(): string[] {
    return this.params.colors.map(c => colorToHex(c));
  }

  getOriginalColors(): string[] {
    return this.originalColors.map(c => colorToHex(c));
  }

  resetColors() {
    this.params.colors = JSON.parse(JSON.stringify(this.originalColors));
  }

  setDither(value: boolean) {
    this.params.shouldDither = value;
    this.render();
  }

  getDither(): boolean {
    return this.params.shouldDither;
  }

  setLightOrigin(pos: [number, number]) {
    this.params.lightOrigin = pos;
    this.render();
  }

  setRotation(rotation: number) {
    this.params.rotation = rotation;
    this.render();
  }

  setSeed(seed: number) {
    this.params.seed = seed;
    this.render();
  }

  setPixels(pixels: number) {
    this.params.pixels = pixels;
    this.render();
  }

  render() {
    const { pixels } = this.params;
    const width = this.canvas.width;
    const height = this.canvas.height;
    const pixelSize = width / pixels;

    this.ctx.clearRect(0, 0, width, height);

    for (let py = 0; py < pixels; py++) {
      for (let px = 0; px < pixels; px++) {
        const pixelUV: [number, number] = [
          (px + 0.5) / pixels,
          (py + 0.5) / pixels
        ];
        const uv: [number, number] = [
          px / pixels,
          py / pixels
        ];

        const color = this.renderPixel(px, py, uv, pixelUV);
        
        if (color[3] > 0) {
          this.ctx.fillStyle = `rgba(${Math.floor(color[0] * 255)}, ${Math.floor(color[1] * 255)}, ${Math.floor(color[2] * 255)}, ${color[3]})`;
          this.ctx.fillRect(
            px * pixelSize,
            py * pixelSize,
            pixelSize + 0.5,
            pixelSize + 0.5
          );
        }
      }
    }

    return this.canvas;
  }

  startAnimation(onFrame?: (canvas: HTMLCanvasElement) => void) {
    if (this.animationId !== null) return;
    
    const animate = () => {
      this.params.time += 0.016 * this.params.timeSpeed;
      this.params.rotation += 0.016 * this.params.timeSpeed * 0.5;
      if (this.params.rotation > Math.PI * 2) {
        this.params.rotation -= Math.PI * 2;
      }
      this.render();
      onFrame?.(this.canvas);
      this.animationId = requestAnimationFrame(animate);
    };
    
    this.animationId = requestAnimationFrame(animate);
  }

  stopAnimation() {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  // Export a specific frame (for GIF/spritesheet)
  exportFrame(): ImageData {
    return this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
  }

  // Set custom time for animation export
  setCustomTime(t: number) {
    const oldTime = this.params.time;
    const oldRotation = this.params.rotation;
    this.params.time = t * 10;
    this.params.rotation = t * Math.PI * 2;
    this.render();
    this.params.time = oldTime;
    this.params.rotation = oldRotation;
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  exportToBlob(): Promise<Blob> {
    return new Promise((resolve) => {
      this.canvas.toBlob((blob) => {
        resolve(blob!);
      }, 'image/png');
    });
  }

  exportToDataURL(): string {
    return this.canvas.toDataURL('image/png');
  }

  resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
  }

  // Helper for generating random colors (from Godot's _generate_new_colorscheme)
  protected generateColorScheme(nColors: number, hueDiff: number = 0.9, saturation: number = 0.5): Color[] {
    const a = [0.5, 0.5, 0.5];
    const b = [0.5 * saturation, 0.5 * saturation, 0.5 * saturation];
    const c = [
      (Math.random() + 0.5) * hueDiff,
      (Math.random() + 0.5) * hueDiff,
      (Math.random() + 0.5) * hueDiff
    ];
    const d = [
      Math.random() * (Math.random() * 2 + 1),
      Math.random() * (Math.random() * 2 + 1),
      Math.random() * (Math.random() * 2 + 1)
    ];

    const colors: Color[] = [];
    const n = Math.max(1, nColors - 1);
    
    for (let i = 0; i < nColors; i++) {
      const t = i / n;
      const r = a[0] + b[0] * Math.cos(6.28318 * (c[0] * t + d[0]));
      const g = a[1] + b[1] * Math.cos(6.28318 * (c[1] * t + d[1]));
      const b_ = a[2] + b[2] * Math.cos(6.28318 * (c[2] * t + d[2]));
      colors.push([Math.max(0, Math.min(1, r)), Math.max(0, Math.min(1, g)), Math.max(0, Math.min(1, b_)), 1]);
    }
    
    return colors;
  }

  // HSV color helpers
  protected rgbToHsv(r: number, g: number, b: number): [number, number, number] {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    const s = max === 0 ? 0 : d / max;
    const v = max;

    if (max !== min) {
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }

    return [h, s, v];
  }

  protected hsvToRgb(h: number, s: number, v: number): [number, number, number] {
    let r = 0, g = 0, b = 0;
    const i = Math.floor(h * 6);
    const f = h * 6 - i;
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);

    switch (i % 6) {
      case 0: r = v; g = t; b = p; break;
      case 1: r = q; g = v; b = p; break;
      case 2: r = p; g = v; b = t; break;
      case 3: r = p; g = q; b = v; break;
      case 4: r = t; g = p; b = v; break;
      case 5: r = v; g = p; b = q; break;
    }

    return [r, g, b];
  }

  protected darken(color: Color, amount: number): Color {
    return [color[0] * (1 - amount), color[1] * (1 - amount), color[2] * (1 - amount), color[3]];
  }

  protected lighten(color: Color, amount: number): Color {
    return [
      color[0] + (1 - color[0]) * amount,
      color[1] + (1 - color[1]) * amount,
      color[2] + (1 - color[2]) * amount,
      color[3]
    ];
  }
}
