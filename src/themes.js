// Colour themes. Scene colours are linear HDR multipliers (values above 1 feed the bloom).
// Palette slots used by the shaders:
//   0 gold      lantern caps, threads, branch light
//   1 goldDeep  inner wood / depth
//   2 leaf      foliage light
//   3 leafLite  foliage highlight
//   4 glint     silver sparkles (银花)
//   5 tassel    lantern tassels
// lanTop / lanBot: silk colour at the top and bottom of each lantern colour group
//   0 橘 orange, 1 藕粉 pink, 2 黄绿 lime, 3 米白 cream, 4 月白 blue, 5 琥珀 amber
// (other themes reuse the six groups with their own colours).

export const THEMES = {
  gilded: {
    id: 'gilded',
    name: '鎏金灯火',
    swatch: 'linear-gradient(135deg, #f3cf8a 0%, #f39a63 100%)',
    palette: [
      [1.9, 1.3, 0.56],
      [0.85, 0.46, 0.18],
      [1.5, 0.98, 0.4],
      [1.95, 1.6, 1.0],
      [2.1, 2.2, 2.45],
      [0.75, 0.07, 0.045],
    ],
    lanTop: [
      [2.0, 0.66, 0.17],
      [1.85, 0.9, 0.92],
      [1.95, 1.75, 0.5],
      [2.05, 1.9, 1.55],
      [1.55, 1.68, 2.15],
      [2.05, 1.3, 0.34],
    ],
    lanBot: [
      [1.7, 0.42, 0.1],
      [1.7, 0.62, 0.78],
      [0.95, 1.6, 0.55],
      [1.85, 1.6, 1.25],
      [1.2, 1.38, 2.05],
      [1.85, 1.0, 0.22],
    ],
    lanLight: 0.32,
    flake: [1.7, 1.15, 0.5],
    skyTop: [0.0012, 0.0018, 0.0048],
    skyHorizon: [0.0032, 0.0046, 0.011],
    horizonGlow: [0.007, 0.0045, 0.003],
    band: [0.006, 0.0058, 0.012],
    ui: '#f2d29b',
  },
  rouge: {
    id: 'rouge',
    name: '胭脂梅影',
    swatch: 'linear-gradient(135deg, #f6c7cf 0%, #d96a86 100%)',
    palette: [
      [1.9, 1.2, 0.85],
      [0.7, 0.3, 0.32],
      [1.9, 0.62, 0.85],
      [2.2, 1.45, 1.55],
      [2.2, 2.0, 2.2],
      [0.8, 0.08, 0.06],
    ],
    lanTop: [
      [2.1, 0.55, 0.35],
      [1.95, 0.75, 0.95],
      [2.0, 1.25, 0.85],
      [2.05, 1.85, 1.65],
      [1.5, 0.78, 1.6],
      [1.9, 0.38, 0.24],
    ],
    lanBot: [
      [1.8, 0.36, 0.25],
      [1.7, 0.5, 0.78],
      [1.85, 0.9, 0.62],
      [1.85, 1.55, 1.4],
      [1.2, 0.55, 1.4],
      [1.6, 0.24, 0.16],
    ],
    lanLight: 0.3,
    flake: [1.6, 0.62, 0.8],
    skyTop: [0.0018, 0.0012, 0.0042],
    skyHorizon: [0.0048, 0.003, 0.0085],
    horizonGlow: [0.008, 0.0035, 0.0045],
    band: [0.007, 0.005, 0.011],
    ui: '#f3c2cc',
  },
  celadon: {
    id: 'celadon',
    name: '月白青瓷',
    swatch: 'linear-gradient(135deg, #eef3f0 0%, #8fcdbd 100%)',
    palette: [
      [1.8, 1.6, 1.15],
      [0.55, 0.66, 0.62],
      [1.35, 1.6, 1.5],
      [2.1, 2.2, 2.2],
      [2.3, 2.4, 2.6],
      [0.7, 0.1, 0.07],
    ],
    lanTop: [
      [2.0, 1.95, 1.75],
      [1.3, 1.85, 1.55],
      [1.45, 1.7, 2.15],
      [2.05, 1.8, 1.35],
      [2.0, 1.55, 0.6],
      [1.1, 1.75, 1.45],
    ],
    lanBot: [
      [1.8, 1.75, 1.6],
      [1.0, 1.6, 1.3],
      [1.15, 1.4, 2.0],
      [1.85, 1.55, 1.1],
      [1.8, 1.2, 0.42],
      [0.85, 1.5, 1.25],
    ],
    lanLight: 0.28,
    flake: [1.9, 2.0, 2.1],
    skyTop: [0.001, 0.0022, 0.0042],
    skyHorizon: [0.0028, 0.0055, 0.0085],
    horizonGlow: [0.004, 0.006, 0.006],
    band: [0.005, 0.007, 0.011],
    ui: '#d9ece4',
  },
  // 紫气东来: amethyst foliage on rose-champagne branches under a violet night (gold looked harsh
  // beside the purple), lanterns in lilac, peach rose, champagne and moon white.
  violet: {
    id: 'violet',
    name: '紫气东来',
    swatch: 'linear-gradient(135deg, #e6d6f7 0%, #8f6bd3 100%)',
    palette: [
      [1.98, 1.52, 1.45],
      [0.64, 0.38, 0.6],
      [1.12, 0.6, 2.05],
      [1.78, 1.32, 2.4],
      [2.15, 2.1, 2.5],
      [0.7, 0.06, 0.24],
    ],
    lanTop: [
      [2.05, 1.08, 1.0],
      [1.95, 0.85, 1.7],
      [2.05, 1.72, 1.3],
      [2.05, 1.92, 2.15],
      [1.4, 1.38, 2.25],
      [1.55, 0.85, 2.2],
    ],
    lanBot: [
      [1.8, 0.76, 0.78],
      [1.6, 0.58, 1.5],
      [1.85, 1.42, 1.0],
      [1.8, 1.62, 1.98],
      [1.05, 1.0, 2.05],
      [1.2, 0.55, 1.95],
    ],
    lanLight: 0.3,
    flake: [1.55, 1.15, 2.05],
    skyTop: [0.0021, 0.0011, 0.0062],
    skyHorizon: [0.0058, 0.0028, 0.0125],
    horizonGlow: [0.0085, 0.0042, 0.0098],
    band: [0.0085, 0.0055, 0.0155],
    ui: '#e2d0f6',
    // fireworks: rose champagne and warm white, joined by lilac, orchid and periwinkle
    fireworks: [
      [2.3, 1.72, 1.5],
      [2.25, 1.98, 1.85],
      [1.85, 1.85, 2.35],
      [1.7, 0.95, 2.45],
      [2.35, 1.1, 1.8],
      [1.25, 1.3, 2.45],
      [2.4, 1.45, 1.25],
    ],
  },
};

export const THEME_ORDER = ['gilded', 'rouge', 'celadon', 'violet'];

export const QUALITY = {
  low: { id: 'low', label: '流畅', density: 0.55, maxDpr: 1.0, sizeBoost: 1.25 },
  medium: { id: 'medium', label: '标准', density: 0.8, maxDpr: 1.5, sizeBoost: 1.1 },
  high: { id: 'high', label: '精细', density: 1.0, maxDpr: 2.0, sizeBoost: 1.0 },
};
