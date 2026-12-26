// Colour themes. Scene colours are linear HDR multipliers (values above 1 feed the bloom).
// Palette slots used by the shaders:
//   0 gold      lantern caps, threads, branch light
//   1 goldDeep  inner wood / depth
//   2 leaf      foliage light
//   3 leafLite  foliage highlight
//   4 glint     silver sparkles (银花)
//   5 tassel    lantern tassels
// Two themes have a crown of many colours:
//   hues     six colours round a ring, in drifts over the crown and the floor (shaders.js hueAt)
//   hueMix   how much white is mixed in, and the gain
//   vivid    every firework shell deals itself new hues from `fireworks`
// lanTop / lanBot: silk colour at the top and bottom of each lantern colour group
//   0 橘 orange, 1 藕粉 pink, 2 黄绿 lime, 3 米白 cream, 4 月白 blue, 5 琥珀 amber
// (other themes reuse the six groups with their own colours).
//
// Fireworks and sky text (fireworks.js; a theme without them falls back to the gilded set):
//   fireworks     star colours of the shells, most used first (main hue and white up front;
//                 the show picks them by index, so keep seven)
//   fireworkTone  colours of the shells that have their own look (willow, brocade, palm, glitter
//                 residue, rockets, the strobe, the jellyfish's bell and tentacles), the white
//                 partner, the gold accent and how often a shell gets that gold accent
//                 (goldShare, 0..1)
//   textColors    [main, highlight] of the 三·二·一 countdown and the 新春快乐 text firework
//
// Page interface (main.js turns these into the --ui-* variables of style.css and music.css):
//   ui            main text and icons (also the star names)
//   uiTone.bright button labels, the slider knob, rings around the chosen swatch
//          line   rgb of borders, separators and selected fills (drawn at fixed alphas)
//          glow   rgb of halos
//          text   the letter's body
//          title  新春快乐 gradient, top to bottom; titleGlow its halo
//   Secondary and faint text are mixed from ui toward the panel's ink at fixed ratios, so every
//   theme keeps the same contrast.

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
    uiTone: {
      bright: '#f8e5c0',
      line: [242, 210, 155],
      glow: [255, 190, 110],
      text: '#f4e6cf',
      title: ['#fff6df', '#f4d595', '#cf9650'],
      titleGlow: [255, 180, 110],
    },
    // champagne gold, warm white, silver, soft amber, then pastel lantern hues (gold is the theme)
    fireworks: [
      [2.3, 1.62, 0.8],
      [2.25, 1.98, 1.62],
      [1.8, 1.9, 2.15],
      [2.45, 1.22, 0.42],
      [1.05, 2.05, 1.5],
      [2.4, 1.3, 0.86],
      [1.1, 1.62, 2.45],
    ],
    fireworkTone: {
      willowHead: [2.2, 1.28, 0.44],
      willowTrail: [2.05, 1.02, 0.3],
      brocadeHead: [2.5, 1.85, 0.95],
      brocadeTrail: [2.4, 1.5, 0.55],
      palmHead: [2.6, 1.9, 0.9],
      palmTrail: [2.35, 1.4, 0.5],
      residue: [2.3, 1.55, 0.72],
      rocketHead: [2.4, 1.75, 1.0],
      rocketDust: [2.2, 1.3, 0.5],
      strobe: [1.95, 2.05, 2.35],
      white: [2.4, 2.25, 2.0],
      jellyBell: [2.4, 2.2, 1.82],
      jellyTrail: [2.3, 1.48, 0.66],
      gold: [2.3, 1.52, 0.66],
      accent: [2.3, 1.52, 0.66],
      goldShare: 0,
    },
    textColors: [
      [2.35, 1.6, 0.74],
      [2.3, 2.02, 1.6],
    ],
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
    uiTone: {
      bright: '#fbe1e6',
      line: [240, 182, 196],
      glow: [250, 140, 172],
      text: '#f6e5e7',
      title: ['#fff2f4', '#f5c1cd', '#d07a95'],
      titleGlow: [250, 140, 170],
    },
    // rose and pearl white first, then blush, plum rose, pale pink, silver and coral rose
    fireworks: [
      [2.5, 0.8, 1.25],
      [2.35, 2.08, 2.05],
      [2.45, 1.1, 1.5],
      [2.25, 0.62, 1.05],
      [2.3, 1.75, 1.88],
      [2.05, 1.95, 2.3],
      [2.42, 1.22, 1.08],
    ],
    fireworkTone: {
      willowHead: [2.35, 1.1, 1.35],
      willowTrail: [1.95, 0.95, 1.08],
      brocadeHead: [2.5, 2.0, 2.0],
      brocadeTrail: [2.35, 1.45, 1.62],
      palmHead: [2.5, 1.3, 1.55],
      palmTrail: [2.3, 1.15, 1.32],
      residue: [2.3, 1.55, 1.65],
      rocketHead: [2.4, 1.9, 1.82],
      rocketDust: [2.1, 1.3, 1.25],
      strobe: [2.4, 2.12, 2.22],
      white: [2.4, 2.2, 2.2],
      jellyBell: [2.45, 2.15, 2.15],
      jellyTrail: [2.4, 1.05, 1.42],
      gold: [2.3, 1.55, 0.75],
      accent: [2.4, 1.45, 1.62],
      goldShare: 0.1,
    },
    textColors: [
      [2.5, 0.86, 1.3],
      [2.45, 1.58, 1.78],
    ],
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
    uiTone: {
      bright: '#effaf5',
      line: [184, 224, 210],
      glow: [128, 214, 190],
      text: '#e7f2ed',
      title: ['#f7fffb', '#cdeadf', '#7fbfaa'],
      titleGlow: [120, 210, 185],
    },
    // jade and moon white first, then aqua, pale jade, silver, teal and sky
    fireworks: [
      [0.85, 2.35, 1.6],
      [2.15, 2.35, 2.45],
      [0.8, 1.95, 2.45],
      [1.8, 2.42, 2.1],
      [2.25, 2.3, 2.4],
      [0.7, 2.15, 1.8],
      [1.5, 1.9, 2.5],
    ],
    fireworkTone: {
      willowHead: [1.3, 2.35, 1.9],
      willowTrail: [1.0, 1.6, 1.4],
      brocadeHead: [2.2, 2.45, 2.4],
      brocadeTrail: [1.5, 2.1, 1.9],
      palmHead: [1.4, 2.45, 2.05],
      palmTrail: [1.2, 1.9, 1.65],
      residue: [1.6, 2.15, 2.0],
      rocketHead: [2.1, 2.3, 2.2],
      rocketDust: [1.4, 1.9, 1.7],
      strobe: [2.1, 2.35, 2.45],
      white: [2.2, 2.35, 2.45],
      jellyBell: [2.2, 2.42, 2.45],
      jellyTrail: [0.95, 2.25, 1.75],
      gold: [2.2, 1.75, 0.9],
      accent: [1.6, 2.35, 2.05],
      goldShare: 0.08,
    },
    textColors: [
      [0.98, 2.4, 1.85],
      [1.75, 2.45, 2.25],
    ],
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
    uiTone: {
      bright: '#f2e9fc',
      line: [212, 192, 244],
      glow: [178, 140, 246],
      text: '#ede5f6',
      title: ['#fcf8ff', '#dfcdf6', '#a283d8'],
      titleGlow: [176, 136, 245],
    },
    // fireworks: lilac and moon white first, then orchid, periwinkle, pale lilac, rose champagne
    // and violet
    fireworks: [
      [1.55, 0.75, 2.5],
      [2.25, 2.1, 2.4],
      [2.3, 0.9, 1.95],
      [1.25, 1.3, 2.45],
      [2.0, 1.65, 2.45],
      [2.3, 1.72, 1.6],
      [1.2, 0.6, 2.5],
    ],
    fireworkTone: {
      willowHead: [1.75, 1.15, 2.45],
      willowTrail: [1.3, 0.85, 1.9],
      brocadeHead: [2.35, 2.1, 2.5],
      brocadeTrail: [1.85, 1.35, 2.35],
      palmHead: [1.95, 1.35, 2.5],
      palmTrail: [1.5, 1.0, 2.2],
      residue: [1.9, 1.6, 2.35],
      rocketHead: [2.3, 2.0, 2.4],
      rocketDust: [1.7, 1.2, 2.0],
      strobe: [2.2, 2.15, 2.5],
      white: [2.3, 2.2, 2.45],
      jellyBell: [2.3, 2.15, 2.5],
      jellyTrail: [1.68, 1.02, 2.45],
      gold: [2.3, 1.75, 1.0],
      accent: [1.95, 1.45, 2.45],
      goldShare: 0.08,
    },
    textColors: [
      [1.72, 0.95, 2.55],
      [2.15, 1.75, 2.55],
    ],
  },
  // 层林尽染: a tree in autumn. The wood stays gold; the crown runs from green through amber and
  // orange to maple red in drifts (hues), the floor is its light on the ground, and the lanterns
  // are red, persimmon, gold to green, cream, apricot and amber.
  autumn: {
    id: 'autumn',
    name: '层林尽染',
    vivid: true, // fireworks: every shell deals itself new hues
    // the stops start at 18%: a circle cuts the corners off, and with them went the green
    swatch: 'linear-gradient(135deg, #5a9f45 18%, #a3be4a 34%, #f3c94d 47%, #f0923f 64%, #d03c2c 84%)',
    palette: [
      [2.0, 1.3, 0.55],
      [0.8, 0.4, 0.16],
      [1.8, 0.8, 0.26],
      [2.0, 1.25, 0.5],
      [2.2, 2.0, 1.7],
      [0.9, 0.07, 0.045],
    ],
    // out and back, so the ring has no seam: green, amber, orange, maple red, orange, amber
    hues: [
      [0.5, 1.12, 0.1],
      [2.0, 1.08, 0.1],
      [2.3, 0.6, 0.05],
      [2.2, 0.14, 0.05],
      [2.3, 0.42, 0.04],
      [2.1, 0.88, 0.07],
    ],
    hueMix: [0.05, 1.45],
    lanTop: [
      [2.1, 0.4, 0.18],
      [2.1, 0.86, 0.36],
      [2.0, 1.6, 0.4],
      [2.05, 1.88, 1.5],
      [2.05, 1.66, 1.12],
      [2.05, 1.3, 0.34],
    ],
    lanBot: [
      [1.8, 0.22, 0.1],
      [1.9, 0.56, 0.18],
      [0.85, 1.45, 0.38],
      [1.85, 1.56, 1.18],
      [1.9, 1.3, 0.72],
      [1.85, 0.95, 0.2],
    ],
    lanLight: 0.14,
    flake: [1.9, 0.95, 0.35],
    skyTop: [0.0014, 0.0016, 0.0046],
    skyHorizon: [0.0044, 0.0042, 0.0098],
    horizonGlow: [0.0095, 0.0045, 0.0028],
    band: [0.0068, 0.0058, 0.0115],
    ui: '#f6c99a',
    uiTone: {
      bright: '#fde6cd',
      line: [245, 196, 148],
      glow: [255, 150, 84],
      text: '#f6e7d8',
      title: ['#ffeec4', '#f8b566', '#dd5b34'],
      titleGlow: [255, 140, 80],
    },
    // the colours of the leaves: maple red, amber, orange, green first, then tangerine, yellow and
    // a warm white
    fireworks: [
      [2.6, 0.34, 0.14],
      [2.5, 1.5, 0.28],
      [2.6, 0.82, 0.14],
      [1.12, 1.95, 0.08],
      [2.6, 1.12, 0.4],
      [2.3, 1.95, 0.42],
      [2.4, 2.1, 1.6],
    ],
    fireworkTone: {
      willowHead: [2.5, 1.5, 0.4],
      willowTrail: [2.3, 1.0, 0.24],
      brocadeHead: [2.6, 0.8, 0.3],
      brocadeTrail: [2.4, 1.3, 0.32],
      palmHead: [1.0, 2.1, 0.4],
      palmTrail: [2.3, 1.2, 0.3],
      residue: [2.3, 1.3, 0.4],
      rocketHead: [2.4, 1.75, 1.0],
      rocketDust: [2.2, 1.2, 0.4],
      strobe: [2.4, 2.05, 1.45],
      white: [2.4, 2.1, 1.6],
      jellyBell: [2.5, 1.5, 0.5],
      jellyTrail: [2.6, 0.6, 0.2],
      gold: [2.45, 1.5, 0.4],
      accent: [2.45, 1.4, 0.4],
      goldShare: 0.12,
    },
    textColors: [
      [2.6, 0.9, 0.34],
      [2.5, 1.7, 0.6],
    ],
  },
  // 花开千树 (florid; 「东风夜放花千树」): the wood stays gold; the crown and the floor run through six colours (hues), the
  // lanterns are vermilion, peach pink, gold to green, cream, lake blue and wisteria.
  florid: {
    id: 'florid',
    name: '花开千树',
    vivid: true, // fireworks: every shell deals itself new hues
    swatch: 'conic-gradient(from 210deg, #f4798f, #f7a35c, #f5d36b, #7fd6a2, #74b8f2, #b596f0, #f4798f)',
    palette: [
      [2.0, 1.32, 0.62],
      [0.8, 0.4, 0.2],
      [1.7, 0.9, 0.8],
      [2.0, 1.55, 1.3],
      [2.2, 2.2, 2.4],
      [0.95, 0.07, 0.05],
    ],
    // round the ring: rose, coral, gold, jade, azure, wisteria
    hues: [
      [2.05, 0.52, 0.86],
      [2.1, 0.8, 0.36],
      [1.9, 1.36, 0.38],
      [0.5, 1.62, 0.82],
      [0.42, 1.12, 2.2],
      [1.25, 0.66, 2.2],
    ],
    hueMix: [0.16, 1.32],
    sparks: [[2.6, 0.7, 1.1], [0.7, 1.5, 2.8]], // the sparklers of 人影: his, hers
    lanTop: [
      [2.1, 0.36, 0.2],
      [2.0, 0.66, 0.98],
      [2.05, 1.55, 0.36],
      [2.05, 1.85, 1.5],
      [0.5, 1.25, 2.2],
      [1.4, 0.78, 2.15],
    ],
    lanBot: [
      [1.8, 0.2, 0.12],
      [1.8, 0.44, 0.8],
      [0.4, 1.6, 0.6],
      [1.9, 1.5, 1.15],
      [0.3, 0.95, 2.05],
      [1.1, 0.52, 1.95],
    ],
    lanLight: 0.26,
    flake: [1.9, 1.3, 0.9],
    skyTop: [0.0014, 0.0014, 0.0054],
    skyHorizon: [0.0042, 0.0038, 0.0118],
    horizonGlow: [0.0085, 0.0038, 0.0072],
    band: [0.0076, 0.0058, 0.0138],
    ui: '#f9d3bd',
    uiTone: {
      bright: '#ffeade',
      line: [248, 200, 178],
      glow: [255, 150, 140],
      text: '#f8e9e1',
      title: ['#ffeec2', '#ffb488', '#f0709c'],
      titleGlow: [255, 140, 130],
    },
    // vermilion, gold, green, blue first, then violet, magenta and silver
    fireworks: [
      [2.6, 0.42, 0.3],
      [2.5, 1.65, 0.42],
      [0.45, 2.4, 0.85],
      [0.4, 1.2, 2.6],
      [1.55, 0.6, 2.6],
      [2.55, 0.55, 1.6],
      [2.1, 2.2, 2.45],
    ],
    fireworkTone: {
      willowHead: [2.4, 1.6, 0.6],
      willowTrail: [2.2, 1.15, 0.34],
      brocadeHead: [2.6, 0.7, 0.5],
      brocadeTrail: [2.4, 1.5, 0.5],
      palmHead: [0.8, 2.5, 1.1],
      palmTrail: [2.2, 1.6, 0.5],
      residue: [2.3, 1.7, 0.9],
      rocketHead: [2.4, 1.75, 1.0],
      rocketDust: [2.2, 1.3, 0.5],
      strobe: [2.1, 2.2, 2.45],
      white: [2.4, 2.3, 2.15],
      jellyBell: [0.7, 1.9, 2.5],
      jellyTrail: [1.75, 0.8, 2.5],
      gold: [2.45, 1.6, 0.5],
      accent: [2.45, 1.6, 0.5],
      goldShare: 0.12,
    },
    textColors: [
      [2.6, 0.72, 0.5],
      [2.5, 1.75, 0.7],
    ],
  },
};

export const THEME_ORDER = ['gilded', 'rouge', 'celadon', 'violet', 'autumn', 'florid'];

export const QUALITY = {
  low: { id: 'low', label: '流畅', density: 0.55, maxDpr: 1.0, sizeBoost: 1.25 },
  medium: { id: 'medium', label: '标准', density: 0.8, maxDpr: 1.5, sizeBoost: 1.1 },
  high: { id: 'high', label: '精细', density: 1.0, maxDpr: 2.0, sizeBoost: 1.0 },
};
