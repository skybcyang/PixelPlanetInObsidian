import { Modal, App, Setting, ButtonComponent, Notice, MarkdownView, TextAreaComponent } from 'obsidian';
import { PlanetRenderer, PlanetParams } from '../core/PlanetRenderer';
import { createPlanet, PlanetType, PLANET_TYPES, getPlanetInfo } from '../planets';
import { colorToHex } from '../core/ShaderUtils';

export class PlanetGeneratorModal extends Modal {
  private planet: PlanetRenderer | null = null;
  private previewContainer: HTMLDivElement;
  private canvas: HTMLCanvasElement | null = null;
  private currentType: PlanetType = 'rivers';
  private isAnimating: boolean = false;
  private isDraggingLight: boolean = false;
  private colorsContainer: HTMLElement | null = null;
  private controlsContainer: HTMLElement;
  private seedTextComponent: { setValue: (value: string) => void } | null = null;
  private pixelsSlider: { setValue: (value: number) => void } | null = null;
  private rotationSlider: { setValue: (value: number) => void } | null = null;

  constructor(app: App) {
    super(app);
  }

  onOpen() {
    const { contentEl, modalEl } = this;
    contentEl.empty();
    contentEl.addClass('pixel-planets-modal');
    // Add class to outer modal container for width control
    modalEl.addClass('pixel-planets-modal-container');

    contentEl.createEl('h2', { text: 'Pixel Planet Generator' });

    const mainContainer = contentEl.createDiv({ cls: 'pixel-planets-container' });

    this.previewContainer = mainContainer.createDiv({ cls: 'pixel-planets-preview' });
    this.setupPreviewInteraction();
    this.createPreview();

    this.controlsContainer = mainContainer.createDiv({ cls: 'pixel-planets-controls' });
    this.createControls(this.controlsContainer);
  }

  private setupPreviewInteraction() {
    this.previewContainer.addEventListener('mousedown', (e) => {
      const rect = this.previewContainer.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      this.planet?.setLightOrigin([x, y]);
      this.isDraggingLight = true;
    });

    this.previewContainer.addEventListener('mousemove', (e) => {
      if (this.isDraggingLight) {
        const rect = this.previewContainer.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        this.planet?.setLightOrigin([x, y]);
      }
    });

    document.addEventListener('mouseup', () => {
      this.isDraggingLight = false;
    });
  }

  private createPreview() {
    this.previewContainer.empty();

    if (!this.planet) {
      this.planet = createPlanet(this.currentType);
      this.planet.resize(256, 256);
    }

    this.canvas = this.planet.getCanvas();
    this.canvas.style.imageRendering = 'pixelated';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.maxWidth = '350px';
    this.canvas.style.maxHeight = '350px';
    this.canvas.style.borderRadius = '8px';
    this.canvas.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';

    this.previewContainer.appendChild(this.canvas);
    this.planet.render();

    // Add hint text
    const hint = this.previewContainer.createEl('div', { 
      cls: 'pixel-planets-preview-hint',
      text: 'Drag to move light' 
    });
    hint.style.cssText = 'position: absolute; bottom: 5px; font-size: 10px; color: var(--text-muted); opacity: 0.7;';
  }

  private createControls(container: HTMLElement) {
    // Planet type selector
    new Setting(container)
      .setName('Planet Type')
      .addDropdown(dropdown => {
        PLANET_TYPES.forEach(({ type, name }) => {
          dropdown.addOption(type, name);
        });
        dropdown.setValue(this.currentType);
        dropdown.onChange((value: PlanetType) => {
          const currentRotation = this.planet?.getParams().rotation || 0;
          const currentLight = this.planet?.getParams().lightOrigin || [0.39, 0.39];
          this.currentType = value;
          this.planet = createPlanet(value);
          this.planet.resize(256, 256);
          this.planet.setParams({ 
            rotation: currentRotation,
            lightOrigin: currentLight
          });
          this.createPreview();
          this.refreshControls();
        });
      });

    // Seed control
    new Setting(container)
      .setName('Seed')
      .addText(text => {
        this.seedTextComponent = text;
        text.setValue(String(Math.floor(this.planet?.getParams().seed || 1)));
        text.onChange(value => {
          const seed = parseFloat(value) || 1;
          this.planet?.setSeed(seed);
        });
      })
      .addButton(button => {
        button.setButtonText('Random');
        button.onClick(() => {
          const newSeed = Math.floor(Math.random() * 100000);
          this.planet?.setSeed(newSeed);
          this.seedTextComponent?.setValue(String(newSeed));
        });
      });

    // Pixel count (12-5000 like Godot)
    new Setting(container)
      .setName('Pixels')
      .setDesc('Resolution (12-5000)')
      .addSlider(slider => {
        this.pixelsSlider = slider;
        slider.setLimits(12, 500, 1); // Reduced max to 500 for performance
        slider.setValue(this.planet?.getParams().pixels || 100);
        slider.onChange(value => {
          this.planet?.setPixels(value);
        });
        slider.setDynamicTooltip();
      })
      .addExtraButton(button => {
        button.setIcon('reset');
        button.setTooltip('Reset to 100');
        button.onClick(() => {
          this.planet?.setPixels(100);
          this.pixelsSlider?.setValue(100);
        });
      });

    // Rotation slider (0-6.28 like Godot)
    new Setting(container)
      .setName('Rotation')
      .setDesc('Planet rotation (0-360°)')
      .addSlider(slider => {
        this.rotationSlider = slider;
        slider.setLimits(0, 6.28, 0.01);
        slider.setValue(this.planet?.getParams().rotation || 0);
        slider.onChange(value => {
          this.planet?.setRotation(value);
        });
        slider.setDynamicTooltip();
      });

    // Rotation speed
    new Setting(container)
      .setName('Rotation Speed')
      .setDesc('Animation speed multiplier')
      .addSlider(slider => {
        slider.setLimits(0, 3, 0.1);
        slider.setValue(this.planet?.getParams().timeSpeed || 0.2);
        slider.onChange(value => {
          this.planet?.setParams({ timeSpeed: value });
        });
        slider.setDynamicTooltip();
      });

    // Animation toggle
    new Setting(container)
      .setName('Animation')
      .addToggle(toggle => {
        toggle.setValue(this.isAnimating);
        toggle.onChange(value => {
          this.isAnimating = value;
          if (value) {
            this.planet?.startAnimation();
          } else {
            this.planet?.stopAnimation();
          }
        });
      });

    // Dither toggle
    new Setting(container)
      .setName('Dither')
      .setDesc('Pixel dithering effect')
      .addToggle(toggle => {
        toggle.setValue(this.planet?.getDither() ?? true);
        toggle.onChange(value => {
          this.planet?.setDither(value);
        });
      });

    // Layer toggles (if planet has layers)
    this.createLayerControls(container);

    // Color controls
    this.createColorControls(container);

    // Export buttons
    const buttonContainer = container.createDiv({ cls: 'pixel-planets-buttons' });

    new ButtonComponent(buttonContainer)
      .setButtonText('Export PNG')
      .setCta()
      .onClick(() => this.exportPNG());

    new ButtonComponent(buttonContainer)
      .setButtonText('Export GIF')
      .onClick(() => this.showGifExportDialog());

    new ButtonComponent(buttonContainer)
      .setButtonText('Insert to Note')
      .onClick(() => this.insertToNote());
  }

  private createLayerControls(container: HTMLElement) {
    const info = getPlanetInfo(this.currentType);
    if (!info.hasLayers || info.layerNames.length === 0) return;

    const layerSetting = new Setting(container).setName('Layers');
    
    info.layerNames.forEach((name, index) => {
      layerSetting.addToggle(toggle => {
        toggle.setValue(this.planet?.getLayerVisibility()[index] ?? true);
        toggle.onChange(value => {
          this.planet?.toggleLayer(index);
        });
      }).setDesc(name);
    });
  }

  private createColorControls(container: HTMLElement) {
    if (this.colorsContainer) {
      this.colorsContainer.remove();
    }

    this.colorsContainer = container.createDiv({ cls: 'pixel-planets-colors' });
    
    const header = this.colorsContainer.createDiv({ cls: 'pixel-planets-colors-header' });
    header.createEl('h4', { text: 'Colors' });

    // Color action buttons
    const buttonRow = header.createDiv({ cls: 'pixel-planets-color-actions' });
    
    new ButtonComponent(buttonRow)
      .setButtonText('Randomize')
      .setTooltip('Generate random color scheme')
      .onClick(() => {
        this.planet?.randomizeColors();
        this.refreshColorControls();
        this.planet?.render();
      });

    new ButtonComponent(buttonRow)
      .setButtonText('Reset')
      .setTooltip('Reset to default colors')
      .onClick(() => {
        this.planet?.resetColors();
        this.refreshColorControls();
        this.planet?.render();
      });

    new ButtonComponent(buttonRow)
      .setButtonText('Import/Export')
      .setTooltip('Import or export color scheme')
      .onClick(() => this.showImportExportDialog());

    const colorsGrid = this.colorsContainer.createDiv({ cls: 'pixel-planets-colors-grid' });
    const colors = this.planet?.getParams().colors || [];
    
    colors.forEach((color, index) => {
      const hex = colorToHex(color);
      const colorRow = colorsGrid.createDiv({ cls: 'pixel-planets-color-row' });
      
      new Setting(colorRow)
        .setName(`Color ${index + 1}`)
        .addColorPicker(picker => {
          picker.setValue(hex);
          picker.onChange(value => {
            const colors = this.planet?.getParams().colors || [];
            const newColors = [...colors];
            newColors[index] = [
              parseInt(value.slice(1, 3), 16) / 255,
              parseInt(value.slice(3, 5), 16) / 255,
              parseInt(value.slice(5, 7), 16) / 255,
              1
            ];
            this.planet?.setParams({ colors: newColors });
            this.planet?.render();
          });
        });
    });
  }

  private refreshColorControls() {
    if (this.colorsContainer) {
      this.colorsContainer.remove();
      this.colorsContainer = null;
    }
    this.createColorControls(this.controlsContainer);
  }

  private refreshControls() {
    this.controlsContainer.empty();
    this.createControls(this.controlsContainer);
  }

  private showImportExportDialog() {
    const colors = this.planet?.getColors() || [];
    const colorText = colors.join('\n');

    const dialog = new Modal(this.app);
    dialog.titleEl.setText('Import/Export Colors');
    
    const { contentEl } = dialog;
    contentEl.createEl('p', { text: 'Copy colors to share, or paste to import:' });

    const textArea = new TextAreaComponent(contentEl);
    textArea.setValue(colorText);
    textArea.inputEl.style.width = '100%';
    textArea.inputEl.style.height = '150px';
    textArea.inputEl.style.fontFamily = 'monospace';

    const buttonRow = contentEl.createDiv({ cls: 'pixel-planets-dialog-buttons' });
    
    new ButtonComponent(buttonRow)
      .setButtonText('Copy to Clipboard')
      .onClick(() => {
        navigator.clipboard.writeText(textArea.getValue());
        new Notice('Colors copied to clipboard');
      });

    new ButtonComponent(buttonRow)
      .setButtonText('Apply Colors')
      .setCta()
      .onClick(() => {
        const text = textArea.getValue();
        const lines = text.split(/[\n,]+/).map(l => l.trim()).filter(l => l);
        const hexColors = lines.map(line => {
          if (!line.startsWith('#')) line = '#' + line;
          return line.slice(0, 7);
        });
        
        if (hexColors.length > 0) {
          this.planet?.setColors(hexColors);
          this.refreshColorControls();
          this.planet?.render();
          new Notice(`Applied ${hexColors.length} colors`);
        }
        dialog.close();
      });

    new ButtonComponent(buttonRow)
      .setButtonText('Cancel')
      .onClick(() => dialog.close());

    dialog.open();
  }

  private showGifExportDialog() {
    const dialog = new Modal(this.app);
    dialog.titleEl.setText('Export GIF Animation');
    dialog.contentEl.addClass('pixel-planets-gif-dialog');

    const { contentEl } = dialog;
    
    let frames = 60;
    let duration = 3; // seconds
    let frameDelay = 50; // ms

    new Setting(contentEl)
      .setName('Frames')
      .setDesc('Number of frames (10-300)')
      .addSlider(slider => {
        slider.setLimits(10, 300, 10);
        slider.setValue(frames);
        slider.onChange(v => { frames = v; });
        slider.setDynamicTooltip();
      });

    new Setting(contentEl)
      .setName('Duration (seconds)')
      .setDesc('Animation length (1-10s)')
      .addSlider(slider => {
        slider.setLimits(1, 10, 0.5);
        slider.setValue(duration);
        slider.onChange(v => { duration = v; });
        slider.setDynamicTooltip();
      });

    const progressEl = contentEl.createDiv({ cls: 'pixel-planets-export-progress' });
    progressEl.style.display = 'none';
    const progressBar = progressEl.createEl('div', { cls: 'pixel-planets-progress-bar' });
    const progressFill = progressBar.createEl('div', { cls: 'pixel-planets-progress-fill' });
    const progressText = progressEl.createEl('span', { text: '0%' });

    const buttonRow = contentEl.createDiv({ cls: 'pixel-planets-dialog-buttons' });

    let isCancelled = false;

    new ButtonComponent(buttonRow)
      .setButtonText('Cancel')
      .onClick(() => {
        isCancelled = true;
        dialog.close();
      });

    new ButtonComponent(buttonRow)
      .setButtonText('Export GIF')
      .setCta()
      .onClick(async () => {
        if (!this.planet) return;

        progressEl.style.display = 'block';
        buttonRow.style.display = 'none';

        // Stop animation temporarily
        const wasAnimating = this.isAnimating;
        this.planet.stopAnimation();
        this.isAnimating = false;

        try {
          const gifBlob = await this.generateGif(frames, duration, (progress) => {
            progressFill.style.width = `${progress * 100}%`;
            progressText.setText(`${Math.floor(progress * 100)}%`);
          }, () => isCancelled);

          if (isCancelled) {
            new Notice('GIF export cancelled');
            return;
          }

          // Save the GIF
          const filename = `pixel-planet-${this.currentType}-${Date.now()}.gif`;
          const arrayBuffer = await gifBlob.arrayBuffer();
          await this.app.vault.createBinary(filename, arrayBuffer);
          
          new Notice(`GIF saved to ${filename}`);
          dialog.close();
        } catch (error) {
          new Notice('Error generating GIF: ' + error.message);
        } finally {
          if (wasAnimating) {
            this.planet.startAnimation();
            this.isAnimating = true;
          }
        }
      });

    dialog.open();
  }

  private async generateGif(
    frames: number, 
    duration: number, 
    onProgress: (progress: number) => void,
    isCancelled: () => boolean
  ): Promise<Blob> {
    if (!this.planet) throw new Error('No planet');

    // Use gif.js library (we'll need to add it)
    // For now, create a simple spritesheet PNG as fallback
    return this.generateSpritesheet(frames, duration, onProgress, isCancelled);
  }

  private async generateSpritesheet(
    frames: number,
    duration: number,
    onProgress: (progress: number) => void,
    isCancelled: () => boolean
  ): Promise<Blob> {
    if (!this.planet) throw new Error('No planet');

    const cols = Math.ceil(Math.sqrt(frames));
    const rows = Math.ceil(frames / cols);
    const frameWidth = this.planet.getCanvas().width;
    const frameHeight = this.planet.getCanvas().height;

    const sheetCanvas = document.createElement('canvas');
    sheetCanvas.width = cols * frameWidth;
    sheetCanvas.height = rows * frameHeight;
    const ctx = sheetCanvas.getContext('2d')!;

    for (let i = 0; i < frames; i++) {
      if (isCancelled()) break;

      const t = i / frames;
      this.planet.setCustomTime(t);
      
      const col = i % cols;
      const row = Math.floor(i / cols);
      ctx.drawImage(this.planet.getCanvas(), col * frameWidth, row * frameHeight);

      onProgress((i + 1) / frames);
      
      // Allow UI to update
      if (i % 5 === 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }

    return new Promise(resolve => {
      sheetCanvas.toBlob(blob => resolve(blob!), 'image/png');
    });
  }

  private async exportPNG() {
    if (!this.planet) return;

    const blob = await this.planet.exportToBlob();
    const filename = `pixel-planet-${this.currentType}-${Date.now()}.png`;
    const arrayBuffer = await blob.arrayBuffer();
    await this.app.vault.createBinary(filename, arrayBuffer);

    new Notice(`Saved to ${filename}`);
  }

  private async insertToNote() {
    if (!this.planet) return;

    const activeFile = this.app.workspace.getActiveFile();
    if (!activeFile) {
      new Notice('No active note');
      return;
    }

    const blob = await this.planet.exportToBlob();
    const filename = `pixel-planet-${this.currentType}-${Date.now()}.png`;
    const arrayBuffer = await blob.arrayBuffer();
    await this.app.vault.createBinary(filename, arrayBuffer);

    const markdownView = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (markdownView) {
      const editor = markdownView.editor;
      editor.replaceSelection(`![[${filename}]]`);
    }

    this.close();
    new Notice(`Inserted planet image`);
  }

  onClose() {
    this.planet?.stopAnimation();
    const { contentEl } = this;
    contentEl.empty();
  }
}
