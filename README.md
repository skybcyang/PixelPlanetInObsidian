# Pixel Planets for Obsidian

基于 [PixelPlanets](https://github.com/Deep-Fold/PixelPlanets) Godot 项目移植的 Obsidian 插件，用于生成像素艺术风格的星球。

![Pixel Planets](https://github.com/user-attachments/assets/pixel-planets-preview.png)

## 功能特性

- **12种星球类型**：
  - 🌍 Terran Wet（河流星球）
  - 🏜️ Terran Dry（干旱星球）
  - 🏝️ Islands（岛屿星球）
  - 🌑 No Atmosphere（无大气层星球）
  - 🪐 Gas Giant 1（气态巨行星 1）
  - 🌟 Gas Giant 2（气态巨行星 2）
  - ❄️ Ice World（冰世界）
  - 🔥 Lava World（熔岩世界）
  - ☄️ Asteroid（小行星）
  - ⚫ Black Hole（黑洞）
  - 🌌 Galaxy（星系）
  - ☀️ Star（恒星）

- **自定义选项**：
  - 随机种子生成
  - 像素分辨率调节（12-500）
  - 星球旋转角度调节
  - 动画速度控制
  - 颜色自定义（支持导入/导出）
  - 图层开关
  - Dither 效果开关
  - 拖拽调整光源位置

- **导出功能**：
  - 导出 PNG 到 Vault
  - 导出 GIF 动画
  - 直接插入当前笔记

## 安装方法

### 方法1：通过 BRAT 安装（推荐）

1. 安装 [BRAT](https://github.com/TfTHacker/obsidian42-brat) 插件
2. 打开命令面板，运行 "BRAT: Add a beta plugin for testing"
3. 输入仓库地址：`https://github.com/skybcyang/PixelPlanetInObsidian`
4. 点击 "Add Plugin"
5. 在第三方插件中启用 Pixel Planets

### 方法2：手动安装

1. 下载 [最新 Release](https://github.com/skybcyang/PixelPlanetInObsidian/releases/latest) 中的 `pixel-planets.zip`
2. 解压到 Vault 的 `.obsidian/plugins/pixel-planets/` 目录
3. 在 Obsidian 设置中启用插件

## 使用方法

1. 点击左侧边栏的 🌐 地球图标，或按 `Cmd/Ctrl + P` 运行命令 "Generate Pixel Planet"
2. 在弹出的窗口中选择星球类型
3. 调整参数：
   - **Seed**: 随机种子，点击 Random 生成新星球
   - **Pixels**: 分辨率，数值越高越清晰
   - **Rotation**: 旋转角度
   - **Rotation Speed**: 动画速度
   - **Animation**: 开启动画
   - **Dither**: 像素抖动效果
   - **Colors**: 自定义颜色方案
4. 点击 **"Insert to Note"** 将星球插入当前笔记
5. 或点击 **"Export PNG"** / **"Export GIF"** 导出文件

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| 拖拽星球 | 调整光源方向 |

## 设置选项

在设置中可以配置：
- 默认星球类型
- 默认像素数
- 默认动画开关
- 保存位置

## 技术实现

- 使用 TypeScript 将 GLSL 着色器逻辑移植到 JavaScript
- 实现 Simplex/Perlin 噪声算法（FBM - 分形布朗运动）
- WebGL/Canvas 2D 渲染

## 文件结构

```
PixelPlanetsInObsidian/
├── manifest.json           # 插件清单
├── main.ts                 # 插件入口
├── styles.css              # UI 样式
├── esbuild.config.mjs      # 构建配置
├── src/
│   ├── core/
│   │   ├── ShaderUtils.ts      # 着色器工具函数
│   │   └── PlanetRenderer.ts   # 渲染基类
│   ├── planets/                # 各星球类型实现
│   │   ├── RiversPlanet.ts
│   │   ├── GasPlanet.ts
│   │   ├── BlackHolePlanet.ts
│   │   └── ...
│   └── ui/
│       └── PlanetGeneratorModal.ts  # UI 弹窗
```

## 开发

```bash
# 克隆仓库
git clone https://github.com/skybcyang/PixelPlanetInObsidian.git
cd PixelPlanetInObsidian

# 安装依赖
npm install

# 开发构建
npm run build

# 或 watch 模式
npm run dev
```

## 致谢

- 原始项目：[Deep-Fold/PixelPlanets](https://github.com/Deep-Fold/PixelPlanets)
- 在线版本：[itch.io](https://deep-fold.itch.io/pixel-planet-generator)

## 许可证

MIT License
