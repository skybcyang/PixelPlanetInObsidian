import { Plugin, PluginSettingTab, App, Setting, Notice } from 'obsidian';
import { PlanetGeneratorModal } from './src/ui/PlanetGeneratorModal';
import { PLANET_TYPES } from './src/planets';

interface PixelPlanetsSettings {
  defaultType: string;
  defaultPixels: number;
  defaultAnimate: boolean;
  saveLocation: string;
}

const DEFAULT_SETTINGS: PixelPlanetsSettings = {
  defaultType: 'rivers',
  defaultPixels: 100,
  defaultAnimate: false,
  saveLocation: 'attachments/',
};

export default class PixelPlanetsPlugin extends Plugin {
  settings: PixelPlanetsSettings;

  async onload() {
    await this.loadSettings();

    // Add command to open generator
    this.addCommand({
      id: 'generate-pixel-planet',
      name: 'Generate Pixel Planet',
      callback: () => {
        new PlanetGeneratorModal(this.app).open();
      },
    });

    // Add ribbon icon
    this.addRibbonIcon('globe', 'Generate Pixel Planet', () => {
      new PlanetGeneratorModal(this.app).open();
    });

    // Add settings tab
    this.addSettingTab(new PixelPlanetsSettingTab(this.app, this));

    console.log('Pixel Planets plugin loaded');
  }

  onunload() {
    console.log('Pixel Planets plugin unloaded');
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}

class PixelPlanetsSettingTab extends PluginSettingTab {
  plugin: PixelPlanetsPlugin;

  constructor(app: App, plugin: PixelPlanetsPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'Pixel Planets Settings' });

    new Setting(containerEl)
      .setName('Default Planet Type')
      .setDesc('The default planet type when opening the generator')
      .addDropdown(dropdown => {
        PLANET_TYPES.forEach(({ type, name }) => {
          dropdown.addOption(type, name);
        });
        dropdown.setValue(this.plugin.settings.defaultType);
        dropdown.onChange(async (value) => {
          this.plugin.settings.defaultType = value;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName('Default Pixels')
      .setDesc('Default resolution for generated planets')
      .addSlider(slider => {
        slider.setLimits(20, 150, 5);
        slider.setValue(this.plugin.settings.defaultPixels);
        slider.setDynamicTooltip();
        slider.onChange(async (value) => {
          this.plugin.settings.defaultPixels = value;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName('Animate by Default')
      .setDesc('Whether planets should animate by default')
      .addToggle(toggle => {
        toggle.setValue(this.plugin.settings.defaultAnimate);
        toggle.onChange(async (value) => {
          this.plugin.settings.defaultAnimate = value;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName('Save Location')
      .setDesc('Folder path where generated planets are saved (relative to vault root)')
      .addText(text => {
        text.setPlaceholder('attachments/');
        text.setValue(this.plugin.settings.saveLocation);
        text.onChange(async (value) => {
          this.plugin.settings.saveLocation = value;
          await this.plugin.saveSettings();
        });
      });
  }
}
