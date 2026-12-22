/**
 * Production Scene Engine: "Pines + Santa & Jumbo Argyle"
 * Pure Canvas 2D procedural colored ASCII art cashmere sweater renderer. Zero dependencies.
 *
 * Exposes:
 *   window.SWEATERTABS_SCENES.santaArgyle = { create(canvas) }
 *   window.WINTER_SCENES.santaArgyle      = window.SWEATERTABS_SCENES.santaArgyle
 *
 * Modes    : 'santa-night'   (Mixed Big Plush Christmas Pines + Upgraded Snowman + Starry Night Sky +
 *                             Silky Meteor Shower <-> Slim 3-Char Santa + Hover Tree Wobble & Snow!)
 *            'jumbo-argyle'  (Jumbo Plush Argyle 18x14 two-tone cashmere diamonds, zero Santa/meteors)
 * Palettes : 'santa-night'  -> 'frost' (Frost Blue, default) | 'nordic' (Nordic Blue)
 *                              (any 'pink' request safely clamps to 'frost')
 *            'jumbo-argyle' -> 'nordic' | 'frost' | 'pink' (Blush Pink)
 */
(function () {
  'use strict';

  var root = typeof window !== 'undefined' ? window : globalThis;
  root.SWEATERTABS_SCENES = root.SWEATERTABS_SCENES || {};
  root.WINTER_SCENES = root.WINTER_SCENES || {};

  // Chunky cashmere sweater stitch gauge (1:1.4 aspect)
  var CELL_W = 10;
  var CELL_H = 14;
  var FONT_SPEC = '500 12px ui-monospace, "SF Mono", Menlo, Monaco, Consolas, "Courier New", monospace';

  // Quantized center-oval dimming levels for full-page Argyle mode (0%, 10%, 19%, 28% toward bg)
  var DIM_LEVELS = [0.0, 0.10, 0.19, 0.28];

  // =========================================================================
  // Math, Color & Deterministic Hash Helpers
  // =========================================================================
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function rgbStr(r, g, b) {
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }

  function rgbaStr(r, g, b, a) {
    return 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + a.toFixed(3) + ')';
  }

  function hexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function mixRgb(a, b, t) {
    return [
      Math.round(lerp(a[0], b[0], t)),
      Math.round(lerp(a[1], b[1], t)),
      Math.round(lerp(a[2], b[2], t))
    ];
  }

  function mixRgbStr(a, b, t) {
    return rgbStr(
      Math.round(lerp(a[0], b[0], t)),
      Math.round(lerp(a[1], b[1], t)),
      Math.round(lerp(a[2], b[2], t))
    );
  }

  function buildRampPair(rgbA, rgbB, steps) {
    var str = new Array(steps);
    var rgb = new Array(steps);
    var denom = steps > 1 ? steps - 1 : 1;
    for (var i = 0; i < steps; i++) {
      var t = i / denom;
      var c = [
        Math.round(lerp(rgbA[0], rgbB[0], t)),
        Math.round(lerp(rgbA[1], rgbB[1], t)),
        Math.round(lerp(rgbA[2], rgbB[2], t))
      ];
      rgb[i] = c;
      str[i] = rgbStr(c[0], c[1], c[2]);
    }
    return { str: str, rgb: rgb };
  }

  function buildDimmedRamps(rgbA, rgbB, bgRgb, steps) {
    var strTiers = new Array(DIM_LEVELS.length);
    var rgbTiers = new Array(DIM_LEVELS.length);
    for (var d = 0; d < DIM_LEVELS.length; d++) {
      var amt = DIM_LEVELS[d];
      var a = amt > 0 ? mixRgb(rgbA, bgRgb, amt) : rgbA;
      var b = amt > 0 ? mixRgb(rgbB, bgRgb, amt) : rgbB;
      var pair = buildRampPair(a, b, steps);
      strTiers[d] = pair.str;
      rgbTiers[d] = pair.rgb;
    }
    return { str: strTiers, rgb: rgbTiers };
  }

  function cellHash(c, r) {
    var h = (c * 374761393 + r * 668265263) ^ 0x5bf03635;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  // =========================================================================
  // Curated Sweater Palettes
  // - 'santa-night'  : 'frost' (Frost Blue) & 'nordic' (Nordic Blue) ONLY
  // - 'jumbo-argyle' : 'nordic', 'frost', and 'pink' (Blush Pink)
  // =========================================================================
  var VIVID_JEWELS_BLUE = ['#47c774', '#ffd447', '#ff9452', '#ff4d5a', '#c98aff', '#5ed6ff'];
  var VIVID_JEWELS_PINK = ['#4ee088', '#ffd84d', '#ff9e66', '#ff4757', '#d8b4ff', '#5ee0ff'];

  // 4 holiday tree light hues: ruby, gold, sky blue, coral
  var TREE_LIGHTS_BASE = ['#ff4d5a', '#ffd447', '#5ed6ff', '#ff8066'];
  var TREE_LIGHTS_PEAK = ['#ffb8c0', '#fff7bd', '#ccf4ff', '#ffd2c4'];

  // Silky Meteor Shower luminous palette (white-gold head -> golden mid -> icy-blue/gold sparks)
  var METEOR_HEAD_RGB = hexToRgb('#fff9d6');
  var METEOR_MID_RGB = hexToRgb('#ffd859');
  var METEOR_GOLD_TAIL_RGB = hexToRgb('#f0b43c');
  var METEOR_ICE_TAIL_RGB = hexToRgb('#9be2ff');

  // Warm Golden Shooting-Star Mouse Drag Trail colors
  var SHOOTING_STAR_HEAD = hexToRgb('#fff9d6');
  var SHOOTING_STAR_MID = hexToRgb('#ffd84d');
  var SHOOTING_STAR_TAIL = hexToRgb('#f0a830');

  // Powdery hover-shaken tree snow colors (crisp snow-white & icy snow)
  var FALLING_SNOW_BRIGHT = hexToRgb('#f4fbff');
  var FALLING_SNOW_SOFT = hexToRgb('#d8efff');

  var RAW_PALETTES = {
    frost: {
      bg: '#2d6488',
      theme: {
        bg: '#2d6488',
        textColor: '#d9e8f3',
        textShadow: '0 1px 14px rgba(14, 38, 56, 0.54), 0 1px 3px rgba(14, 38, 56, 0.34)',
        isLight: false
      },
      argyleTheme: {
        bg: '#2d6488',
        textColor: '#cfe2f0',
        textShadow: '0 1px 12px rgba(14, 38, 56, 0.44), 0 1px 2px rgba(14, 38, 56, 0.28)',
        isLight: false
      },
      woolGroove: '#1b445f',
      grooveRgba: 'rgba(12, 34, 52, 0.24)',
      woolShadow: '#306a91',
      woolMid: '#3c7ca6',
      woolSheen: '#4f92bb',
      woolTouch: '#80c2ea',
      rippleTint: '#9bd2f5',
      argyleAltBg: '#39759d',
      argyleAltAlpha: 0.56,
      argyleAltDark: '#4182ad',
      argyleAltLight: '#5d9ec7',
      tilePlyLight: '#3e7ea8',
      tilePlyMid: '#326c94',
      tileFuzz: '#d6efff',
      ribDark: '#3f80ab',
      ribLight: '#7cbbe2',
      cream: '#ffffff',
      creamDim: '#e3f1fa',
      frost: '#a8e3ff',
      frostDim: '#6cb9e6',
      ice: '#f2faff',
      // Lush emerald Plush Christmas knit pines (pure colored glyphs on wool — zero box bg!)
      pineDeep: '#24b058',
      pineBright: '#54e388',
      // Dedicated warm wood/bark brown for tree trunks (# — NOT gold!)
      trunkDim: '#9e6234',
      trunkBright: '#c98b52',
      // Dedicated soft blush pink button for snowman (#ff8cb8 -> #ffb8d4)
      pinkBtn: '#ff8cb8',
      pinkBtnBright: '#ffb8d4',
      gold: '#ffd447',
      goldDim: '#deb026',
      ruby: '#ff4d5a',
      rubyDim: '#d63342',
      sky: '#5ed6ff',
      skyDim: '#3ab4e0',
      carrot: '#ff8a33',
      carrotBright: '#ffb366',
      lurexGold: '#ffeca3',
      lurexIce: '#dff5ff',
      lurexRose: '#f7c8eb',
      mac: VIVID_JEWELS_BLUE,
      macLift: '#ffffff',
      macLiftAmt: 0.30,
      flashWhite: '#ffffff',
      sparklePeak: '#fff8d4',
      // Santa, Presents & Reindeer hues
      sleighRed: '#ff4252',
      sleighBright: '#ff6978',
      santaBrown: '#b87640',
      rudolphNose: '#ff263d',
      reindeerBody: '#e8ae6e',
      reindeerAntler: '#f7dba6',
      presentYellow: '#ffd644',
      presentPink: '#ff80b8',
      // Bold high-contrast solid 11x11 click charm colors
      charmHeartOuter: '#ff364e',
      charmHeartInner: '#ff6b7a',
      charmHeartGlint: '#ffd699',
      charmGoldDeep: '#ffba1a',
      charmGoldBright: '#ffe052',
      charmGoldCore: '#fff6b3',
      charmPineDeep: '#1fb559',
      charmPineBright: '#52e688',
      charmPineTrunk: '#b87640',
      charmBowSky: '#42d4ff',
      charmBowSkyHi: '#9cebff',
      charmBowGold: '#ffd43b',
      charmGiftRed: '#e8253f',
      charmGiftRedHi: '#ff5268',
      charmGiftGold: '#ffd644'
    },
    nordic: {
      bg: '#193957',
      theme: {
        bg: '#193957',
        textColor: '#d7e6f2',
        textShadow: '0 1px 16px rgba(9, 24, 40, 0.58), 0 1px 3px rgba(9, 24, 40, 0.38)',
        isLight: false
      },
      argyleTheme: {
        bg: '#193957',
        textColor: '#cadced',
        textShadow: '0 1px 13px rgba(9, 24, 40, 0.48), 0 1px 2px rgba(9, 24, 40, 0.30)',
        isLight: false
      },
      woolGroove: '#0e2438',
      grooveRgba: 'rgba(6, 16, 28, 0.26)',
      woolShadow: '#1d4366',
      woolMid: '#285782',
      woolSheen: '#386fa1',
      woolTouch: '#6aa9de',
      rippleTint: '#8ac4f2',
      argyleAltBg: '#234d73',
      argyleAltAlpha: 0.68,
      argyleAltDark: '#2c5f8c',
      argyleAltLight: '#4782b5',
      tilePlyLight: '#244e75',
      tilePlyMid: '#1c4061',
      tileFuzz: '#c8e4fa',
      ribDark: '#295985',
      ribLight: '#69a2d4',
      cream: '#ffffff',
      creamDim: '#d8eaf7',
      frost: '#9edbff',
      frostDim: '#62a9d9',
      ice: '#eef8ff',
      pineDeep: '#24b058',
      pineBright: '#54e388',
      trunkDim: '#a86e3d',
      trunkBright: '#d4965b',
      pinkBtn: '#ff8cb8',
      pinkBtnBright: '#ffb8d4',
      gold: '#ffd447',
      goldDim: '#d9a426',
      ruby: '#ff4d5a',
      rubyDim: '#cf3444',
      sky: '#5ed6ff',
      skyDim: '#3ab0db',
      carrot: '#ff8a33',
      carrotBright: '#ffb366',
      lurexGold: '#ffe99e',
      lurexIce: '#d4f0ff',
      lurexRose: '#f2c2e8',
      mac: VIVID_JEWELS_BLUE,
      macLift: '#ffffff',
      macLiftAmt: 0.30,
      flashWhite: '#ffffff',
      sparklePeak: '#fff7cf',
      sleighRed: '#ff4252',
      sleighBright: '#ff6978',
      santaBrown: '#c48149',
      rudolphNose: '#ff263d',
      reindeerBody: '#e6aa6a',
      reindeerAntler: '#f5d79f',
      presentYellow: '#ffd644',
      presentPink: '#ff80b8',
      charmHeartOuter: '#ff364e',
      charmHeartInner: '#ff6e7e',
      charmHeartGlint: '#ffe0a3',
      charmGoldDeep: '#ffba1a',
      charmGoldBright: '#ffe052',
      charmGoldCore: '#fff6b3',
      charmPineDeep: '#1fb559',
      charmPineBright: '#52e688',
      charmPineTrunk: '#c48149',
      charmBowSky: '#47d6ff',
      charmBowSkyHi: '#a3edff',
      charmBowGold: '#ffd43b',
      charmGiftRed: '#eb2842',
      charmGiftRedHi: '#ff576d',
      charmGiftGold: '#ffd644'
    },
    pink: {
      bg: '#8a3558',
      theme: {
        bg: '#8a3558',
        textColor: '#f7e4ec',
        textShadow: '0 1px 14px rgba(66, 18, 39, 0.52), 0 1px 3px rgba(66, 18, 39, 0.34)',
        isLight: false
      },
      argyleTheme: {
        bg: '#8a3558',
        textColor: '#f2dae5',
        textShadow: '0 1px 12px rgba(66, 18, 39, 0.42), 0 1px 2px rgba(66, 18, 39, 0.28)',
        isLight: false
      },
      woolGroove: '#611f3b',
      grooveRgba: 'rgba(56, 14, 33, 0.24)',
      woolShadow: '#963c61',
      woolMid: '#a84970',
      woolSheen: '#c4628b',
      woolTouch: '#e8a3c0',
      rippleTint: '#f5c4da',
      argyleAltBg: '#a3446c',
      argyleAltAlpha: 0.66,
      argyleAltDark: '#b8547e',
      argyleAltLight: '#e8a3c0',
      tilePlyLight: '#a6486f',
      tilePlyMid: '#91385d',
      tileFuzz: '#ffe0ee',
      ribDark: '#ad4e76',
      ribLight: '#e8a3c0',
      cream: '#ffffff',
      creamDim: '#ffedf5',
      frost: '#e8a3c0',
      frostDim: '#d17ea2',
      ice: '#ffffff',
      pineDeep: '#24bd60',
      pineBright: '#5ae88d',
      trunkDim: '#a86b3a',
      trunkBright: '#d9985b',
      pinkBtn: '#ff8cb8',
      pinkBtnBright: '#ffb8d4',
      gold: '#ffd94a',
      goldDim: '#deaf2e',
      ruby: '#ff4252',
      rubyDim: '#d12438',
      sky: '#66deff',
      skyDim: '#3ec0eb',
      carrot: '#ff9033',
      carrotBright: '#ffbc6b',
      lurexGold: '#fff0b8',
      lurexIce: '#fff0f7',
      lurexRose: '#f7cfff',
      mac: VIVID_JEWELS_PINK,
      macLift: '#ffffff',
      macLiftAmt: 0.28,
      flashWhite: '#ffffff',
      sparklePeak: '#fff6d1',
      sleighRed: '#ff3648',
      sleighBright: '#ff6b7a',
      santaBrown: '#c4834b',
      rudolphNose: '#ff1f38',
      reindeerBody: '#f2bd80',
      reindeerAntler: '#fce4b6',
      presentYellow: '#ffe052',
      presentPink: '#ff96c8',
      charmHeartOuter: '#ff4f42',
      charmHeartInner: '#d41236',
      charmHeartGlint: '#ffd866',
      charmGoldDeep: '#ffbd1f',
      charmGoldBright: '#ffe45c',
      charmGoldCore: '#fff9c4',
      charmPineDeep: '#1ec460',
      charmPineBright: '#61f096',
      charmPineTrunk: '#c4834b',
      charmBowSky: '#42dcff',
      charmBowSkyHi: '#adf2ff',
      charmBowGold: '#ffdb47',
      charmGiftRed: '#d91130',
      charmGiftRedHi: '#ff473d',
      charmGiftGold: '#ffe04d'
    }
  };

  function compilePalette(raw) {
    var bgRgb = hexToRgb(raw.bg);
    var shadow = hexToRgb(raw.woolShadow);
    var mid = hexToRgb(raw.woolMid);
    var sheen = hexToRgb(raw.woolSheen);
    var touch = hexToRgb(raw.woolTouch);
    var rippleTintRgb = hexToRgb(raw.rippleTint);

    // 24-step stockinette wool ramp
    var woolRamp = new Array(24);
    var woolRampRgb = new Array(24);
    for (var i = 0; i < 24; i++) {
      var u = i / 23;
      var r, g, b;
      if (u < 0.45) {
        var t1 = u / 0.45;
        r = lerp(shadow[0], mid[0], t1);
        g = lerp(shadow[1], mid[1], t1);
        b = lerp(shadow[2], mid[2], t1);
      } else {
        var t2 = (u - 0.45) / 0.55;
        r = lerp(mid[0], sheen[0], t2);
        g = lerp(mid[1], sheen[1], t2);
        b = lerp(mid[2], sheen[2], t2);
      }
      var wr = Math.round(r);
      var wg = Math.round(g);
      var wb = Math.round(b);
      woolRampRgb[i] = [wr, wg, wb];
      woolRamp[i] = rgbStr(wr, wg, wb);
    }

    var touchPair = buildRampPair(mid, touch, 12);

    // Secondary argyle diamond background tint (ONLY used in jumbo-argyle!)
    var altBgRgb = hexToRgb(raw.argyleAltBg);
    var argyleAltSwatches = new Array(DIM_LEVELS.length);
    for (var ad = 0; ad < DIM_LEVELS.length; ad++) {
      var aFade = raw.argyleAltAlpha * (1 - DIM_LEVELS[ad] * 1.15);
      argyleAltSwatches[ad] = rgbaStr(altBgRgb[0], altBgRgb[1], altBgRgb[2], Math.max(0.18, aFade));
    }

    // 4-tier dimmed pattern yarn ramps
    var argyleAlt = buildDimmedRamps(hexToRgb(raw.argyleAltDark), hexToRgb(raw.argyleAltLight), bgRgb, 8);
    var cream = buildDimmedRamps(hexToRgb(raw.creamDim), hexToRgb(raw.cream), bgRgb, 8);
    var frost = buildDimmedRamps(hexToRgb(raw.frostDim), hexToRgb(raw.frost), bgRgb, 8);
    var ice = buildDimmedRamps(hexToRgb(raw.frost), hexToRgb(raw.ice), bgRgb, 8);
    var rib = buildDimmedRamps(hexToRgb(raw.ribDark), hexToRgb(raw.ribLight), bgRgb, 8);
    var pineDeep = buildDimmedRamps(hexToRgb(raw.pineDeep), hexToRgb(raw.pineBright), bgRgb, 8);
    var pineBright = buildDimmedRamps(hexToRgb(raw.pineBright), mixRgb(hexToRgb(raw.pineBright), hexToRgb(raw.cream), 0.22), bgRgb, 8);
    var trunk = buildDimmedRamps(hexToRgb(raw.trunkDim), hexToRgb(raw.trunkBright), bgRgb, 8);
    var pinkBtn = buildDimmedRamps(hexToRgb(raw.pinkBtn), hexToRgb(raw.pinkBtnBright), bgRgb, 8);
    var gold = buildDimmedRamps(hexToRgb(raw.goldDim), hexToRgb(raw.gold), bgRgb, 8);
    var ruby = buildDimmedRamps(hexToRgb(raw.rubyDim), hexToRgb(raw.ruby), bgRgb, 8);
    var sky = buildDimmedRamps(hexToRgb(raw.skyDim), hexToRgb(raw.sky), bgRgb, 8);
    var carrot = buildDimmedRamps(hexToRgb(raw.carrot), hexToRgb(raw.carrotBright), bgRgb, 8);

    // 4 shimmering holiday tree light ramps (ruby, gold, sky blue, coral)
    var treeLightStr = new Array(4);
    var treeLightRgb = new Array(4);
    for (var tl = 0; tl < 4; tl++) {
      var tlBase = hexToRgb(TREE_LIGHTS_BASE[tl]);
      var tlPeak = hexToRgb(TREE_LIGHTS_PEAK[tl]);
      var tlDim = mixRgb(tlBase, bgRgb, 0.22);
      var tlPair = buildRampPair(tlDim, tlPeak, 8);
      treeLightStr[tl] = tlPair.str;
      treeLightRgb[tl] = tlPair.rgb;
    }

    // 16-step smooth warm gold -> starlight cream fairy-light sparkle ramp for pine '*' cells
    var goldDimRgb = hexToRgb(raw.goldDim);
    var goldRgb = hexToRgb(raw.gold);
    var sparkleRgb = hexToRgb(raw.sparklePeak);
    var flashRgb = hexToRgb(raw.flashWhite);
    var treeStarRamp = new Array(16);
    var treeStarRampRgb = new Array(16);
    for (var ts = 0; ts < 16; ts++) {
      var tu = ts / 15;
      var tc;
      if (tu < 0.35) {
        tc = mixRgb(goldDimRgb, goldRgb, tu / 0.35);
      } else if (tu < 0.82) {
        tc = mixRgb(goldRgb, sparkleRgb, (tu - 0.35) / 0.47);
      } else {
        tc = mixRgb(sparkleRgb, flashRgb, ((tu - 0.82) / 0.18) * 0.72);
      }
      treeStarRampRgb[ts] = tc;
      treeStarRamp[ts] = rgbStr(tc[0], tc[1], tc[2]);
    }

    // Snowman gleaming icy-white/gold wink ramp (sky eye -> bright icy-white/gold '*' peak)
    var iceRgb = hexToRgb(raw.ice);
    var skyRgb = hexToRgb(raw.sky);
    var winkPeakRgb = mixRgb(iceRgb, sparkleRgb, 0.48);
    var winkPair = buildRampPair(skyRgb, mixRgb(winkPeakRgb, flashRgb, 0.45), 10);

    // 3 soft cashmere lurex shimmer ramps
    var lurexRamps = [
      buildRampPair(mid, hexToRgb(raw.lurexGold), 10).str,
      buildRampPair(mid, hexToRgb(raw.lurexIce), 10).str,
      buildRampPair(mid, hexToRgb(raw.lurexRose), 10).str
    ];

    var nightStarRgb = [
      hexToRgb('#fff4bf'), // warm starlight gold
      hexToRgb('#eef8ff'), // crisp winter white
      hexToRgb('#a8e6ff')  // soft icy sky star
    ];

    // 6 vivid jewel yarn ramps x 4 dim tiers
    var liftRgb = hexToRgb(raw.macLift);
    var macStrByDim = new Array(DIM_LEVELS.length);
    var macRgbByDim = new Array(DIM_LEVELS.length);
    for (var d = 0; d < DIM_LEVELS.length; d++) {
      var dimAmt = DIM_LEVELS[d];
      var setStr = new Array(6);
      var setRgb = new Array(6);
      for (var m = 0; m < 6; m++) {
        var baseRaw = hexToRgb(raw.mac[m]);
        var base = dimAmt > 0 ? mixRgb(baseRaw, bgRgb, dimAmt) : baseRaw;
        var liftTarget = dimAmt > 0 ? mixRgb(liftRgb, bgRgb, dimAmt * 0.85) : liftRgb;
        var rampS = new Array(10);
        var rampR = new Array(10);
        for (var s = 0; s <= 5; s++) {
          var f = s / 5;
          var cr = Math.round(lerp(bgRgb[0], base[0], f));
          var cg = Math.round(lerp(bgRgb[1], base[1], f));
          var cb = Math.round(lerp(bgRgb[2], base[2], f));
          rampR[s] = [cr, cg, cb];
          rampS[s] = rgbStr(cr, cg, cb);
        }
        for (var k = 6; k < 10; k++) {
          var l = ((k - 5) / 4) * raw.macLiftAmt;
          var lr = Math.round(lerp(base[0], liftTarget[0], l));
          var lg = Math.round(lerp(base[1], liftTarget[1], l));
          var lb = Math.round(lerp(base[2], liftTarget[2], l));
          rampR[k] = [lr, lg, lb];
          rampS[k] = rgbStr(lr, lg, lb);
        }
        setStr[m] = rampS;
        setRgb[m] = rampR;
      }
      macStrByDim[d] = setStr;
      macRgbByDim[d] = setRgb;
    }

    var sleighRedRgb = hexToRgb(raw.sleighRed);
    var sleighBrightRgb = hexToRgb(raw.sleighBright);
    var santaBrownRgb = hexToRgb(raw.santaBrown);
    var rudolphNoseRgb = hexToRgb(raw.rudolphNose);
    var rudolphNosePeakRgb = mixRgb(rudolphNoseRgb, hexToRgb('#ff94a0'), 0.45);
    var reindeerBodyRgb = hexToRgb(raw.reindeerBody);
    var reindeerAntlerRgb = hexToRgb(raw.reindeerAntler);
    var presentYellowRgb = hexToRgb(raw.presentYellow);
    var presentPinkRgb = hexToRgb(raw.presentPink);

    // Bold high-contrast solid 11x11 click charm RGB palette
    var charmRgb = {
      heartOuter: hexToRgb(raw.charmHeartOuter),
      heartInner: hexToRgb(raw.charmHeartInner),
      heartGlint: hexToRgb(raw.charmHeartGlint),
      goldDeep: hexToRgb(raw.charmGoldDeep),
      goldBright: hexToRgb(raw.charmGoldBright),
      goldCore: hexToRgb(raw.charmGoldCore),
      pineDeep: hexToRgb(raw.charmPineDeep),
      pineBright: hexToRgb(raw.charmPineBright),
      pineTrunk: hexToRgb(raw.charmPineTrunk),
      bowSky: hexToRgb(raw.charmBowSky),
      bowSkyHi: hexToRgb(raw.charmBowSkyHi),
      bowGold: hexToRgb(raw.charmBowGold),
      giftRed: hexToRgb(raw.charmGiftRed),
      giftRedHi: hexToRgb(raw.charmGiftRedHi),
      giftGold: hexToRgb(raw.charmGiftGold)
    };

    return {
      raw: raw,
      bg: raw.bg,
      bgRgb: bgRgb,
      woolGroove: raw.woolGroove,
      theme: raw.theme,
      argyleTheme: raw.argyleTheme,
      woolRamp: woolRamp,
      woolRampRgb: woolRampRgb,
      touchRamp: touchPair.str,
      touchRampRgb: touchPair.rgb,
      rippleTintRgb: rippleTintRgb,
      argyleAltSwatches: argyleAltSwatches,
      argyleAltRamps: argyleAlt.str,
      argyleAltRampsRgb: argyleAlt.rgb,
      creamRamps: cream.str,
      creamRampsRgb: cream.rgb,
      frostRamps: frost.str,
      frostRampsRgb: frost.rgb,
      iceRamps: ice.str,
      iceRampsRgb: ice.rgb,
      ribRamps: rib.str,
      ribRampsRgb: rib.rgb,
      pineDeepRamps: pineDeep.str,
      pineDeepRampsRgb: pineDeep.rgb,
      pineBrightRamps: pineBright.str,
      pineBrightRampsRgb: pineBright.rgb,
      trunkRamps: trunk.str,
      trunkRampsRgb: trunk.rgb,
      pinkBtnRamps: pinkBtn.str,
      pinkBtnRampsRgb: pinkBtn.rgb,
      goldRamps: gold.str,
      goldRampsRgb: gold.rgb,
      rubyRamps: ruby.str,
      rubyRampsRgb: ruby.rgb,
      skyRamps: sky.str,
      skyRampsRgb: sky.rgb,
      carrotRamps: carrot.str,
      carrotRampsRgb: carrot.rgb,
      treeLightRamps: treeLightStr,
      treeLightRampsRgb: treeLightRgb,
      treeStarRamp: treeStarRamp,
      treeStarRampRgb: treeStarRampRgb,
      winkRamp: winkPair.str,
      winkRampRgb: winkPair.rgb,
      lurexRamps: lurexRamps,
      nightStarRgb: nightStarRgb,
      macRamps: macStrByDim[0],
      macRampsRgb: macRgbByDim[0],
      macRampsByDim: macStrByDim,
      macRampsByDimRgb: macRgbByDim,
      creamRgb: hexToRgb(raw.cream),
      frostRgb: hexToRgb(raw.frost),
      iceRgb: iceRgb,
      evergreenRgb: hexToRgb(raw.pineBright),
      goldRgb: goldRgb,
      rubyRgb: hexToRgb(raw.ruby),
      skyRgb: skyRgb,
      flashRgb: flashRgb,
      sparkleRgb: sparkleRgb,
      flashWhite: raw.flashWhite,
      sleighRedRgb: sleighRedRgb,
      sleighBrightRgb: sleighBrightRgb,
      santaBrownRgb: santaBrownRgb,
      rudolphNoseRgb: rudolphNoseRgb,
      rudolphNosePeakRgb: rudolphNosePeakRgb,
      reindeerBodyRgb: reindeerBodyRgb,
      reindeerAntlerRgb: reindeerAntlerRgb,
      presentYellowRgb: presentYellowRgb,
      presentPinkRgb: presentPinkRgb,
      charmRgb: charmRgb
    };
  }

  var COMPILED_PALETTES = {
    frost: compilePalette(RAW_PALETTES.frost),
    nordic: compilePalette(RAW_PALETTES.nordic),
    pink: compilePalette(RAW_PALETTES.pink)
  };

  var VALID_MODES = {
    'santa-night': true,
    'jumbo-argyle': true
  };

  var VALID_TREE_SIZES = {
    regular: true,
    big: true
  };

  function normalizePaletteForMode(mode, targetMode) {
    var normalized = mode === 'royal' ? 'nordic' : (mode === 'rose' || mode === 'berry') ? 'pink' : mode;
    if (!COMPILED_PALETTES[normalized]) normalized = 'frost';
    // Blush Pink is removed from 'santa-night' (Pines & Santa) — safely clamp to 'frost'
    if (targetMode === 'santa-night' && normalized === 'pink') {
      normalized = 'frost';
    }
    return normalized;
  }

  // Soft Whisper click ripple preset
  var RIPPLE_WHISPER = {
    maxRadius: 130,
    maxAge: 1.65,
    tint: 0.15,
    nudge: 1.15,
    sigmaStart: 18,
    sigmaGrow: 15
  };

  // =========================================================================
  // Offscreen Repeatable Interlocking Woven Yarn Tile (Fluffy Cashmere Wool)
  // =========================================================================
  function buildWovenYarnTile(pal, scale) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return null;
    }
    var tileW = CELL_W * 2;
    var tileH = CELL_H * 2;
    var off = document.createElement('canvas');
    off.width = tileW * scale;
    off.height = tileH * scale;
    var tctx = off.getContext && off.getContext('2d');
    if (!tctx) return null;

    tctx.scale(scale, scale);

    // 1. Deep crisp ground
    tctx.fillStyle = pal.bg;
    tctx.fillRect(0, 0, tileW, tileH);

    var plyLightRgb = hexToRgb(pal.raw.tilePlyLight);
    var plyMidRgb = hexToRgb(pal.raw.tilePlyMid);
    var fuzzRgb = hexToRgb(pal.raw.tileFuzz);

    var grooveStroke = pal.raw.grooveRgba || 'rgba(0, 0, 0, 0.24)';
    var plyLeftStroke = rgbaStr(plyLightRgb[0], plyLightRgb[1], plyLightRgb[2], 0.52);
    var plyRightStroke = rgbaStr(plyMidRgb[0], plyMidRgb[1], plyMidRgb[2], 0.56);
    var plyCrestStroke = rgbaStr(fuzzRgb[0], fuzzRgb[1], fuzzRgb[2], 0.088);

    tctx.lineCap = 'round';
    tctx.lineJoin = 'round';

    // 2. Interlocking two-tone diagonal knit stitch plies in 2x2 cell grid
    for (var gy = -1; gy <= 2; gy++) {
      for (var gx = 0; gx < 2; gx++) {
        var ox = gx * CELL_W;
        var oy = gy * CELL_H;
        var cx = ox + CELL_W * 0.5;
        var topY = oy + 1.4;
        var botY = oy + CELL_H - 1.2;
        var stagger = ((gx + gy) & 1) === 0 ? 0.25 : -0.25;

        // Subtle stitch groove shadow underneath V-legs
        tctx.strokeStyle = grooveStroke;
        tctx.lineWidth = 2.4;
        tctx.beginPath();
        tctx.moveTo(ox + 2.3, topY + 0.8);
        tctx.quadraticCurveTo(ox + 3.2, oy + CELL_H * 0.55, cx + 0.3, botY + 0.7);
        tctx.moveTo(ox + CELL_W - 1.7, topY + 0.8);
        tctx.quadraticCurveTo(ox + CELL_W - 2.6, oy + CELL_H * 0.55, cx + 0.3, botY + 0.7);
        tctx.stroke();

        // Left diagonal wool ply (\)
        tctx.strokeStyle = plyLeftStroke;
        tctx.lineWidth = 1.65;
        tctx.beginPath();
        tctx.moveTo(ox + 1.9, topY);
        tctx.quadraticCurveTo(ox + 2.9 + stagger, oy + CELL_H * 0.52, cx - 0.1, botY);
        tctx.stroke();

        // Right diagonal wool ply (/)
        tctx.strokeStyle = plyRightStroke;
        tctx.lineWidth = 1.55;
        tctx.beginPath();
        tctx.moveTo(ox + CELL_W - 1.9, topY);
        tctx.quadraticCurveTo(ox + CELL_W - 2.9 - stagger, oy + CELL_H * 0.52, cx + 0.1, botY);
        tctx.stroke();

        // Crisp subtle yarn ply highlight ridge
        tctx.strokeStyle = plyCrestStroke;
        tctx.lineWidth = 0.85;
        tctx.beginPath();
        tctx.moveTo(ox + 1.8, topY + 0.3);
        tctx.lineTo(cx - 0.8, oy + CELL_H * 0.62);
        tctx.moveTo(ox + CELL_W - 2.0, topY + 1.1);
        tctx.lineTo(cx + 0.7, oy + CELL_H * 0.68);
        tctx.stroke();

        // Soft interlocking horizontal yarn bridge at loop valley
        tctx.strokeStyle = rgbaStr(plyLightRgb[0], plyLightRgb[1], plyLightRgb[2], 0.30);
        tctx.lineWidth = 1.0;
        tctx.beginPath();
        tctx.moveTo(cx - 2.0, botY - 0.4);
        tctx.lineTo(cx + 2.0, botY - 0.4);
        tctx.stroke();
      }
    }

    // 3. Delicate micro cashmere fuzz fibers
    tctx.lineWidth = 0.65;
    for (var fi = 0; fi < 22; fi++) {
      var h1 = cellHash(fi + 11, 37);
      var h2 = cellHash(fi + 53, 91);
      var h3 = cellHash(fi + 97, 17);
      var fx = h1 * tileW;
      var fy = h2 * tileH;
      var ang = (h3 - 0.5) * Math.PI * 1.4;
      var len = 1.6 + (fi % 3) * 0.75;
      tctx.strokeStyle = rgbaStr(fuzzRgb[0], fuzzRgb[1], fuzzRgb[2], 0.065 + (fi % 3) * 0.015);
      tctx.beginPath();
      tctx.moveTo(fx, fy);
      tctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
      tctx.stroke();
    }

    return off;
  }

  // =========================================================================
  // Stitch Roles, Cell Swatches, Overlay Tags & Embroidery Glyphs
  // =========================================================================
  var ROLE_WOOL = 0;
  var ROLE_ARGYLE_ALT = 1;
  var ROLE_RIB_B = 2;
  var ROLE_CREAM = 3;
  var ROLE_FROST = 4;
  var ROLE_ICE = 5;
  var ROLE_PINE_DEEP = 6;
  var ROLE_PINE_BRIGHT = 7;
  var ROLE_GOLD = 8;
  var ROLE_RUBY = 9;
  var ROLE_SKY = 10;
  var ROLE_MAC_JEWEL = 11;
  var ROLE_TREE_LIGHT = 12;
  var ROLE_CARROT = 13;
  var ROLE_TRUNK = 14;    // Dedicated warm wood/bark brown trunk role
  var ROLE_PINK_BTN = 15; // Dedicated soft blush pink button role (#ff8cb8 -> #ffb8d4)

  // Swatch ONLY for jumbo-argyle two-tone cashmere diamonds — ZERO tree background fillRects!
  var SWATCH_NONE = 0;
  var SWATCH_ARGYLE_ALT = 1;

  // Overlay layer tags
  var OV_NONE = 0;
  var OV_SHIMMER = 1;
  var OV_STAR = 2;
  var OV_FG = 3; // Meteors, shooting stars, Santa, charms, sparks

  var EMB_GLYPHS = ['', 'o', '*', '~', 'w'];
  var EMB_FADE_GLYPHS = ['', '·', '·', 'u', 'u'];

  // =========================================================================
  // Strictly Monotonic Outside-In Stitch-by-Stitch Unknit Timing (11x11 Plush)
  // =========================================================================
  var RING_ENTER = [0.0, 0.042, 0.076, 0.104, 0.126, 0.144];
  var CELL_ENTER_DUR = 0.072;

  var CELL_UNKNIT_DUR = 0.140;
  var MAX_STITCH_JITTER = 0.055;
  var RING_UNKNIT_STEP = CELL_UNKNIT_DUR + MAX_STITCH_JITTER; // 0.195s strictly non-overlapping

  var RING_EXIT_BIG = [
    RING_UNKNIT_STEP * 4, // ring 0 (center — LAST!)
    RING_UNKNIT_STEP * 3, // ring 1
    RING_UNKNIT_STEP * 2, // ring 2
    RING_UNKNIT_STEP * 1, // ring 3
    0.0,                  // ring 4 (outer — FIRST!)
    0.0
  ];

  // Solid high-contrast charm color codes
  var CHARM_CODE_TO_KIND = {
    A: 20, // Heart outer (vivid ruby/coral-scarlet)
    B: 21, // Heart inner (rich deep berry/crimson)
    H: 22, // Heart warm glint
    D: 23, // Gold deep
    Y: 24, // Gold bright
    C: 25, // Gold bright core
    E: 26, // Emerald pine deep
    G: 27, // Emerald pine bright
    T: 28, // Pine warm brown trunk
    K: 29, // Bow electric sky
    L: 30, // Bow sky highlight
    M: 31, // Bow rich gold knot/trim
    R: 32, // Gift solid crimson
    X: 33, // Gift bright crimson highlight
    Z: 34, // Gift vivid gold ribbon/bow
    S: 8   // Outer twinkle sparkle
  };

  function compileCharmGrid(chRows, colRows, maxBodyRing, sparkles, forceWarmGold) {
    var rows = chRows.length;
    var cols = chRows[0].length;
    var midR = Math.floor(rows / 2);
    var midC = Math.floor(cols / 2);
    var items = [];
    var sparkleRing = maxBodyRing + 1;

    for (var r = 0; r < rows; r++) {
      var chLine = chRows[r];
      var colLine = colRows[r];
      for (var c = 0; c < cols; c++) {
        var colCode = colLine.charAt(c);
        if (colCode === '.' || colCode === ' ') continue;
        var ch = chLine.charAt(c);
        var kind = CHARM_CODE_TO_KIND[colCode];
        if (kind === undefined) continue;

        var dc = c - midC;
        var dr = r - midR;
        var ring;
        if (dc === 0 && dr === 0) {
          ring = 0;
        } else {
          var dist = Math.hypot(dc, dr);
          if (dist <= 1.65) ring = 1;
          else if (dist <= 2.90) ring = 2;
          else if (dist <= 4.15) ring = 3;
          else ring = 4;
        }
        var jitter = ring === 0 ? 0 : cellHash(dc + 37, dr + 71) * MAX_STITCH_JITTER;
        items.push({ dc: dc, dr: dr, ring: ring, ch: ch, kind: kind, jitter: jitter });
      }
    }

    for (var s = 0; s < sparkles.length; s++) {
      var sp = sparkles[s];
      items.push({ dc: sp[0], dr: sp[1], ring: sparkleRing, ch: sp[2], kind: 8, jitter: 0 });
    }

    return {
      items: items,
      maxBodyRing: maxBodyRing,
      sparkleRing: sparkleRing,
      forceWarmGold: !!forceWarmGold
    };
  }

  // -------------------------------------------------------------------------
  // 5 PERFECTED HIGH-CONTRAST SOLID-COLOR 11x11 CLICK CHARMS (WITH GLISTENING '*')
  // 1) Solid Ruby/Coral Heart with single-'v' tip & glistening '*' highlights
  // 2) Pure Warm-Gold 5-Point Star (1-char narrower pointy legs, ZERO blue!)
  // 3) Lush 2-Tier Emerald Pine Tree (1-row warm brown trunk |#| + '*' ornaments)
  // 4) Centered Middle-Knot Loop-Hole Ribbon Bow
  // 5) Solid Crimson & Gold Gift Box (single cross ribbon + 3-char V-bow)
  // -------------------------------------------------------------------------
  var CHARM_HEART_BIG = compileCharmGrid(
    [
      '..oOO.OOo..',
      '.O@@@O@@@O.',
      'O@@*@@@*@@O',
      'O@@@@@@@@@O',
      'O@@@*@*@@@O',
      '.O@@@@@@@O.',
      '..O@@@@@O..',
      '...O@@@O...',
      '....O@O....',
      '.....v.....',
      '...........'
    ],
    [
      '..AAA.AAA..',
      '.ABBBAABBA.',
      'ABBHBBBHABA',
      'ABBBBBBBBBA',
      'ABBBHBHBBBA',
      '.ABBBBBBBA.',
      '..ABBBBBA..',
      '...ABBBA...',
      '....ABA....',
      '.....A.....',
      '...........'
    ],
    4,
    [[-6, -4, '·'], [6, -4, '·'], [-6, 0, '*'], [6, 0, '*'], [-4, 4, '*'], [4, 4, '*']],
    false
  );

  var CHARM_STAR5_BIG = compileCharmGrid(
    [
      '...........',
      '.....*.....',
      '....o@o....',
      '...o@*@o...',
      '*o@@@@@@@o*',
      '.o@@@*@@@o.',
      '..o@@@@@o..',
      '..@@@*@@@..',
      '..@@...@@..',
      '.*.......*.',
      '...........'
    ],
    [
      '...........',
      '.....Y.....',
      '....DYD....',
      '...DYYYD...',
      'DYYCCCCCYYD',
      '.DYCCYCCYD.',
      '..DYCCCYD..',
      '..DYYCYYD..',
      '..DY...YD..',
      '.Y.......Y.',
      '...........'
    ],
    4,
    [[-6, -2, '*'], [6, -2, '*'], [0, -5, '*'], [-6, 4, '·'], [6, 4, '·'], [0, 5, '*']],
    true
  );

  var CHARM_PINE_BIG = compileCharmGrid(
    [
      '...........',
      '.....*.....',
      '..../^\\....',
      '.../@o@\\...',
      '../@@*@@\\..',
      '.../@@@\\...',
      '../@@o@@\\..',
      './@@*@*@@\\.',
      '/@@o@@@o@@\\',
      '....|#|....',
      '...........'
    ],
    [
      '...........',
      '.....Y.....',
      '....GGG....',
      '...GGRGG...',
      '..EGGYGGE..',
      '...EGEGE...',
      '..EGGRGGE..',
      '.EGGYGYGGE.',
      'EGGRGGGRGGE',
      '....TTT....',
      '...........'
    ],
    4,
    [[-4, -4, '*'], [4, -4, '*'], [-6, 2, '*'], [6, 2, '*'], [-5, -1, '·'], [5, -1, '·']],
    false
  );

  var CHARM_BOW_BIG = compileCharmGrid(
    [
      '...........',
      '.ooo...ooo.',
      'o@*o...o*@o',
      'o@.oo.oo.@o',
      'o@*oo*oo*@o',
      '.oooo*oooo.',
      '..o@...@o..',
      '.o@.....@o.',
      '.o*.....*o.',
      '.v.......v.',
      '...........'
    ],
    [
      '...........',
      '.KKK...KKK.',
      'KLLK...KLLK',
      'KL.KK.KK.LK',
      'KLLKKMKKLLK',
      '.KKKKMKKKK.',
      '..KL...LK..',
      '.KL.....LK.',
      '.KM.....MK.',
      '.M.......M.',
      '...........'
    ],
    4,
    [[-6, -3, '*'], [6, -3, '*'], [-6, 2, '·'], [6, 2, '·'], [0, -4, '*'], [0, 5, '·']],
    false
  );

  var CHARM_GIFT_BIG = compileCharmGrid(
    [
      '...........',
      '....\\*/....',
      '.O@@@*@@@O.',
      '.O@*@*@*@O.',
      '.O@@@*@@@O.',
      '.====@====.',
      '.O@@@*@@@O.',
      '.O@*@*@*@O.',
      '.O@@@*@@@O.',
      '.oOOO*OOOo.',
      '...........'
    ],
    [
      '...........',
      '....ZZZ....',
      '.XRRRZRRRX.',
      '.XRXRZRXRX.',
      '.XRRRZRRRX.',
      '.ZZZZZZZZZ.',
      '.XRRRZRRRX.',
      '.XRXRZRXRX.',
      '.XRRRZRRRX.',
      '.RRRRZRRRR.',
      '...........'
    ],
    4,
    [[-6, -3, '*'], [6, -3, '*'], [-6, 3, '*'], [6, 3, '*'], [0, -5, '·'], [0, 5, '·']],
    false
  );

  var CHARMS_BIG = [
    CHARM_HEART_BIG,
    CHARM_STAR5_BIG,
    CHARM_PINE_BIG,
    CHARM_BOW_BIG,
    CHARM_GIFT_BIG
  ];

  // =========================================================================
  // REDESIGNED SLIMMER 3-CHAR SANTA FACE ('·u·' without wide brackets!)
  // 36 cols x 6 rows:
  // - Dead-center 3-char Santa stack aligned over col 10 (cols 9..11):
  //     Row 0 (pom-pom):    '*'   (col 10, pure white)
  //     Row 1 (hat/antler): '/^\' (cols 9..11, crimson) + gold 'Y' antlers (cols 23 & 32)
  //     Row 2 (face/head):  '[=][=]' (cols 2..7) + '·u·' (cols 9..11, pure white) +
  //                         waving arm '/'<->'-' at col 13 + '(o>' (22..24) & '(o>@' (31..34)
  //     Row 3 (coat/reins): '[+][+]' (cols 2..7) + '/=\' (cols 9..11, crimson+brown) +
  //                         gold reins '~~~~~~~~' (cols 12..19) + '(====)~~~(====)' (20..25 & 29..34)
  //     Row 4 (sleigh/leg): '{=========}' (LAYER 1: pure crimson hull cols 1..11, ZERO white) +
  //                         4-phase galloping legs directly beneath cols 20..25 & 29..34
  //     Row 5 (runner):     '\=======/'   (LAYER 2: symmetrical warm gold runner cols 2..10, ZERO white)
  // =========================================================================
  var SANTA_W = 36;
  var SANTA_H = 6;
  var SANTA_WAVE_COL = 13;
  var SANTA_WAVE_ROW = 2;
  var RUDOLPH_NOSE_COL = 34;
  var RUDOLPH_NOSE_ROW = 2;

  var SANTA_BASE_CHARS = [
    '          *                         ',
    '         /^\\           Y        Y   ',
    '  [=][=] ·u·          (o>      (o>@ ',
    '  [+][+] /=\\~~~~~~~~(====)~~~(====) ',
    ' {=========}                        ',
    '  \\=======/                         '
  ];
  var SANTA_BASE_COLS = [
    '..........W.........................',
    '.........RRR...........A........A...',
    '..YYYPPP.WWW..........DDD......DDDN.',
    '..PYPYPY.RTRYYYYYYYYDDDDDDYYYDDDDDD.',
    '.RBRRRRRRRBR........................',
    '..YYYYYYYYY.........................'
  ];

  // Row 4 galloping legs for Reindeer 1 (cols 20..25) & Rudolph (cols 29..34)
  var SANTA_LEG_PHASES_CHARS = [
    '/....\\....|..|.', // P0: R1 extended (/ \) | Rudolph tucked   (| |)
    '.|..|.....\\../.', // P1: R1 tucked   (| |) | Rudolph crossed  (\ /)
    '.\\../..../...\\.', // P2: R1 crossed  (\ /) | Rudolph leaping  (/ \)
    '/...\\..../....\\' // P3: R1 leaping  (/ \) | Rudolph extended (/ \)
  ];
  var SANTA_LEG_PHASES_COLS = [
    'D....D....D..D.',
    '.D..D.....D..D.',
    '.D..D....D...D.',
    'D...D....D....D'
  ];
  var SANTA_LEGS_COL_START = 20;
  var SANTA_LEGS_ROW = 4;

  // =========================================================================
  // PLUSH CHRISTMAS STEPPED ZIG-ZAG PINE TREES + UPGRADED SNOWMAN
  // Role codes:
  //   'd' = ROLE_PINE_DEEP, 'b' = ROLE_PINE_BRIGHT, 't' = ROLE_TRUNK (warm bark brown),
  //   'w' = ROLE_CREAM (snow/body), 'y' = ROLE_GOLD, 'r' = ROLE_RUBY (scarf/button),
  //   'k' = ROLE_SKY (eyes), 'c' = ROLE_CARROT, 'p' = ROLE_PINK_BTN (blush pink button!),
  //   '1' = shimmering ruby light, '2' = shimmering gold light,
  //   '3' = shimmering sky blue light, '4' = shimmering coral light,
  //   '.' = transparent wool
  // =========================================================================

  // --- REGULAR 9-ROW PLUSH CHRISTMAS ZIG-ZAG PINES (vr = 0..8) ---
  var REG_TALL_PINE_CH = [
    '.....*.....',
    '....^w^....',
    '...vowwv...',
    '....vwv....',
    '..vw*wwov..',
    '...vwwwv...',
    '.vwowww*wv.',
    'vwwwwwwwwwv',
    '....###....'
  ];
  var REG_TALL_PINE_RO = [
    '.....2.....',
    '....dbd....',
    '...d1bbd...',
    '....dbd....',
    '..db2bb3d..',
    '...dbbbd...',
    '.db1bbb4bd.',
    'dbbdbdbdbbd',
    '....ttt....'
  ];

  var REG_MED_PINE_CH = [
    '.........',
    '....*....',
    '...^w^...',
    '..vowwv..',
    '...vwv...',
    '.vw*ww*v.',
    '..vwwwv..',
    'vwwwwwwwv',
    '...###...'
  ];
  var REG_MED_PINE_RO = [
    '.........',
    '....2....',
    '...dbd...',
    '..d3bbd..',
    '...dbd...',
    '.db2bb1d.',
    '..dbbbd..',
    'dbdbdbdbd',
    '...ttt...'
  ];

  var REG_SNOWY_PINE_CH = [
    '.....*.....',
    '....^w^....',
    '...vwwov...',
    '....vwv....',
    '..vowww*v..',
    '...vwwwv...',
    '.vw*wwwowv.',
    'vwwwwwwwwwv',
    '....###....'
  ];
  var REG_SNOWY_PINE_RO = [
    '.....2.....',
    '....wbd....',
    '...dbb4w...',
    '....dbd....',
    '..w1bbb2d..',
    '...dbbbd...',
    '.db3bbb1bw.',
    'dbbdbdbdbbd',
    '....ttt....'
  ];

  // --- UPGRADED PLUSH SNOWMAN (11 cols x 9 rows):
  //     - Warm brown 'v' mouth (row 2 col 5, 't')
  //     - Fluttering bright red '~' scarf tail on right end (row 4 col 8, 'r')
  //     - Soft blush pink 'o' bottom button (row 7 col 5, 'p' -> ROLE_PINK_BTN)
  //     - Right eye (row 1 col 6) gently winks 'o' -> gleaming '*' every ~5.5-7.5s! ---
  var SNOWMAN_CH = [
    '....vwv....',
    '...vowov...',
    'v..vwvwv..v',
    '.v.vwwwv.v.',
    '..vwwwww~..',
    '..vwwowwv..',
    '..vwwwwwv..',
    '..vwwowwv..',
    '...vwwwv...'
  ];
  var SNOWMAN_RO = [
    '....www....',
    '...wkwkw...',
    't..wwtww..t',
    '.t.wwwww.t.',
    '..trrrrrr..',
    '..wwwrwww..',
    '..wwwwwww..',
    '..wwwpwww..',
    '...wwwww...'
  ];

  // --- MEDIUM 11-ROW PLUSH CHRISTMAS ZIG-ZAG PINES (for organic mixed-height Big Pines!) ---
  var MID_PLUSH_PINE_CH = [
    '......*......',
    '.....^w^.....',
    '....vwowv....',
    '...vww*wwv...',
    '....vwwwv....',
    '..vww*wwwov..',
    '.vwowwww*wwv.',
    '...vwwwwwv...',
    '.vww*wwwowwv.',
    'vwwwwwwwwwwwv',
    '.....###.....'
  ];
  var MID_PLUSH_PINE_RO = [
    '......2......',
    '.....dbd.....',
    '....db1bd....',
    '...dbb2bbd...',
    '....dbbbd....',
    '..dbb2bbb3d..',
    '.db4bbbb2bbd.',
    '...dbdbdbd...',
    '.dbb2bbb1bbd.',
    'dbbdbdbdbdbbd',
    '.....ttt.....'
  ];

  var MID_SNOWY_PINE_CH = [
    '......*......',
    '.....^w^.....',
    '....vwwov....',
    '...vw*wwwv...',
    '....vwwwv....',
    '..vowww*wwv..',
    '.vwww*wwwowv.',
    '...vwwwwwv...',
    '.vw*wwwwwowv.',
    'vwwwwwwwwwwwv',
    '.....###.....'
  ];
  var MID_SNOWY_PINE_RO = [
    '......2......',
    '.....wbd.....',
    '....dbb3w....',
    '...wb2bbbd...',
    '....dbbbd....',
    '..w1bbb2bbw..',
    '.dbbb2bbb4bd.',
    '...dbdbdbd...',
    '.wb2bbbbb3bw.',
    'dbbdbdbdbdbbd',
    '.....ttt.....'
  ];

  // --- BIG 13-ROW SCALED-UP PLUSH CHRISTMAS ZIG-ZAG PINES (vr = 0..12) ---
  var BIG_TALL_PINE_CH = [
    '.......*.......',
    '......^w^......',
    '.....vwwwv.....',
    '....vwowwwv....',
    '.....vwwwv.....',
    '...vwww*wwwv...',
    '..vwowwwwwowv..',
    '....vwwwwwv....',
    '..vwww*w*wwwv..',
    '.vwowwwwwwwowv.',
    'vwwwwww*wwwwwwv',
    '......###......',
    '......###......'
  ];
  var BIG_TALL_PINE_RO = [
    '.......2.......',
    '......dbd......',
    '.....dbbbd.....',
    '....db1bbbd....',
    '.....dbbbd.....',
    '...dbbb2bbbd...',
    '..db3bbbbb4bd..',
    '....dbdbdbd....',
    '..dbbb4b2bbbd..',
    '.db1bbbbbbb3bd.',
    'dbbdbdb2bdbdbbd',
    '......ttt......',
    '......ttt......'
  ];

  var BIG_MED_PINE_CH = [
    '.............',
    '......*......',
    '.....^w^.....',
    '....vwowv....',
    '...vww*wwv...',
    '....vwwwv....',
    '..vwwwowwwv..',
    '.vw*wwwww*wv.',
    '...vwwwwwv...',
    '.vwww*wwowwv.',
    'vwwwwwwwwwwwv',
    '.....###.....',
    '.....###.....'
  ];
  var BIG_MED_PINE_RO = [
    '.............',
    '......2......',
    '.....dbd.....',
    '....db3bd....',
    '...dbb2bbd...',
    '....dbbbd....',
    '..dbbb1bbbd..',
    '.db2bbbbb3bd.',
    '...dbdbdbd...',
    '.dbbb2bb1bbd.',
    'dbbdbdbdbdbbd',
    '.....ttt.....',
    '.....ttt.....'
  ];

  var BIG_SNOWY_PINE_CH = [
    '.......*.......',
    '......^w^......',
    '.....vwwwv.....',
    '....vwwowwv....',
    '.....vwwwv.....',
    '...vw*www*wv...',
    '..vwwwowwowwv..',
    '....vwwwwwv....',
    '..vw*wwwww*wv..',
    '.vwwwowwwowwwv.',
    'vwwwwww*wwwwwwv',
    '......###......',
    '......###......'
  ];
  var BIG_SNOWY_PINE_RO = [
    '.......2.......',
    '......wbd......',
    '.....dbbbw.....',
    '....dbb4bbd....',
    '.....dbbbd.....',
    '...wb2bbb1bd...',
    '..dbbb3bb4bbw..',
    '....dbdbdbd....',
    '..wb1bbbbb2bd..',
    '.dbbb4bbb3bbbw.',
    'dbbdbdb2bdbdbbd',
    '......ttt......',
    '......ttt......'
  ];

  // Anchors & organic mixed-height interior pools (full tall pines ALWAYS anchor both ends!)
  var REG_LEFT_ANCHOR = { kind: 'pine', ch: REG_TALL_PINE_CH, ro: REG_TALL_PINE_RO, w: 11, yOff: 0, h: 9 };
  var REG_RIGHT_ANCHOR = { kind: 'pine', ch: REG_SNOWY_PINE_CH, ro: REG_SNOWY_PINE_RO, w: 11, yOff: 0, h: 9 };
  var REG_INTERIOR_CYCLE = [
    { kind: 'pine', ch: REG_MED_PINE_CH, ro: REG_MED_PINE_RO, w: 9, yOff: 0, h: 9 },
    { kind: 'snowman', ch: SNOWMAN_CH, ro: SNOWMAN_RO, w: 11, yOff: 0, h: 9 },
    { kind: 'pine', ch: REG_SNOWY_PINE_CH, ro: REG_SNOWY_PINE_RO, w: 11, yOff: 0, h: 9 },
    { kind: 'pine', ch: REG_TALL_PINE_CH, ro: REG_TALL_PINE_RO, w: 11, yOff: 0, h: 9 },
    { kind: 'pine', ch: REG_MED_PINE_CH, ro: REG_MED_PINE_RO, w: 9, yOff: 0, h: 9 },
    { kind: 'snowman', ch: SNOWMAN_CH, ro: SNOWMAN_RO, w: 11, yOff: 0, h: 9 },
    { kind: 'pine', ch: REG_TALL_PINE_CH, ro: REG_TALL_PINE_RO, w: 11, yOff: 0, h: 9 },
    { kind: 'pine', ch: REG_SNOWY_PINE_CH, ro: REG_SNOWY_PINE_RO, w: 11, yOff: 0, h: 9 },
    { kind: 'pine', ch: REG_MED_PINE_CH, ro: REG_MED_PINE_RO, w: 9, yOff: 0, h: 9 }
  ];

  var BIG_LEFT_ANCHOR = { kind: 'pine', ch: BIG_TALL_PINE_CH, ro: BIG_TALL_PINE_RO, w: 15, yOff: 0, h: 13 };
  var BIG_RIGHT_ANCHOR = { kind: 'pine', ch: BIG_SNOWY_PINE_CH, ro: BIG_SNOWY_PINE_RO, w: 15, yOff: 0, h: 13 };
  var BIG_INTERIOR_CYCLE = [
    { kind: 'pine', ch: REG_MED_PINE_CH, ro: REG_MED_PINE_RO, w: 9, yOff: 4, h: 9 },
    { kind: 'snowman', ch: SNOWMAN_CH, ro: SNOWMAN_RO, w: 11, yOff: 4, h: 9 },
    { kind: 'pine', ch: MID_PLUSH_PINE_CH, ro: MID_PLUSH_PINE_RO, w: 13, yOff: 2, h: 11 },
    { kind: 'pine', ch: REG_SNOWY_PINE_CH, ro: REG_SNOWY_PINE_RO, w: 11, yOff: 4, h: 9 },
    { kind: 'pine', ch: BIG_MED_PINE_CH, ro: BIG_MED_PINE_RO, w: 13, yOff: 0, h: 13 },
    { kind: 'snowman', ch: SNOWMAN_CH, ro: SNOWMAN_RO, w: 11, yOff: 4, h: 9 },
    { kind: 'pine', ch: MID_SNOWY_PINE_CH, ro: MID_SNOWY_PINE_RO, w: 13, yOff: 2, h: 11 },
    { kind: 'pine', ch: REG_TALL_PINE_CH, ro: REG_TALL_PINE_RO, w: 11, yOff: 4, h: 9 },
    { kind: 'pine', ch: BIG_TALL_PINE_CH, ro: BIG_TALL_PINE_RO, w: 15, yOff: 0, h: 13 },
    { kind: 'pine', ch: MID_PLUSH_PINE_CH, ro: MID_PLUSH_PINE_RO, w: 13, yOff: 2, h: 11 }
  ];

  function decodeForestCell(ch, code) {
    if (code === '.' || code === ' ') return null;
    if (code === 'd') return { ch: ch, role: ROLE_PINE_DEEP, mac: 0, swatch: SWATCH_NONE };
    if (code === 'b') return { ch: ch, role: ROLE_PINE_BRIGHT, mac: 0, swatch: SWATCH_NONE };
    if (code === 't') return { ch: ch, role: ROLE_TRUNK, mac: 0, swatch: SWATCH_NONE };
    if (code === 'w') return { ch: ch, role: ROLE_CREAM, mac: 0, swatch: SWATCH_NONE };
    if (code === 'y') return { ch: ch, role: ROLE_GOLD, mac: 0, swatch: SWATCH_NONE };
    if (code === 'r') return { ch: ch, role: ROLE_RUBY, mac: 0, swatch: SWATCH_NONE };
    if (code === 'k') return { ch: ch, role: ROLE_SKY, mac: 0, swatch: SWATCH_NONE };
    if (code === 'c') return { ch: ch, role: ROLE_CARROT, mac: 0, swatch: SWATCH_NONE };
    if (code === 'p') return { ch: ch, role: ROLE_PINK_BTN, mac: 0, swatch: SWATCH_NONE };
    if (code === '1') return { ch: ch, role: ROLE_TREE_LIGHT, mac: 0, swatch: SWATCH_NONE }; // ruby
    if (code === '2') return { ch: ch, role: ROLE_TREE_LIGHT, mac: 1, swatch: SWATCH_NONE }; // gold
    if (code === '3') return { ch: ch, role: ROLE_TREE_LIGHT, mac: 2, swatch: SWATCH_NONE }; // sky blue
    if (code === '4') return { ch: ch, role: ROLE_TREE_LIGHT, mac: 3, swatch: SWATCH_NONE }; // coral
    return null;
  }

  // Dynamic Zero-Clipping Organic Forest Placement inside [margin .. cols - margin] (margin = 2):
  // - Guarantees full Plush Christmas pines anchor BOTH the far-left AND far-right ends!
  // - Mixes 13-row, 11-row, and 9-row Plush stepped pines organically alongside 1-2 snowmen.
  // - Strict zero edge clipping: sumW + (chosen.length - 1) * minGap <= availW!
  function buildForestLayout(cols, isBig) {
    var margin = 2;
    var availW = Math.max(0, cols - margin * 2);
    var leftAnchor = isBig ? BIG_LEFT_ANCHOR : REG_LEFT_ANCHOR;
    var rightAnchor = isBig ? BIG_RIGHT_ANCHOR : REG_RIGHT_ANCHOR;
    var interiorCycle = isBig ? BIG_INTERIOR_CYCLE : REG_INTERIOR_CYCLE;
    var minGap = 3;
    var maxGap = 7;

    var chosen = [];
    var sumW = 0;

    if (leftAnchor.w + minGap + rightAnchor.w <= availW) {
      var interior = [];
      var baseEndsW = leftAnchor.w + rightAnchor.w;
      var intSumW = 0;
      var idx = 0;
      while (interior.length < 28) {
        var cand = interiorCycle[idx % interiorCycle.length];
        var needed = baseEndsW + intSumW + cand.w + (interior.length + 2) * minGap;
        if (needed > availW) break;
        interior.push(cand);
        intSumW += cand.w;
        idx++;
      }

      chosen.push(leftAnchor);
      for (var ii = 0; ii < interior.length; ii++) {
        chosen.push(interior[ii]);
      }
      chosen.push(rightAnchor);
      sumW = baseEndsW + intSumW;
    } else if (leftAnchor.w <= availW) {
      chosen.push(leftAnchor);
      sumW = leftAnchor.w;
    } else if (REG_MED_PINE_CH[0].length <= availW) {
      chosen.push({ kind: 'pine', ch: REG_MED_PINE_CH, ro: REG_MED_PINE_RO, w: 9, yOff: isBig ? 4 : 0, h: 9 });
      sumW = 9;
    }

    var placed = [];
    var colLookup = new Array(cols);
    for (var c0 = 0; c0 < cols; c0++) colLookup[c0] = null;

    var n = chosen.length;
    if (n === 0) {
      return { placed: placed, colLookup: colLookup };
    }

    var gap = 0;
    var startX;
    if (n === 1) {
      startX = clamp(Math.floor((cols - sumW) * 0.5), margin, Math.max(margin, cols - margin - sumW));
    } else {
      var slack = availW - sumW;
      gap = clamp(Math.floor(slack / (n - 1)), minGap, maxGap);
      var totalRowW = sumW + gap * (n - 1);
      startX = Math.floor((cols - totalRowW) * 0.5);
      if (startX < margin) startX = margin;
      if (startX + totalRowW > cols - margin) {
        startX = Math.max(margin, cols - margin - totalRowW);
      }
    }

    var curX = startX;
    for (var i = 0; i < n; i++) {
      var m = chosen[i];
      var entry = {
        x: curX,
        w: m.w,
        h: m.h,
        kind: m.kind,
        ch: m.ch,
        ro: m.ro,
        yOff: m.yOff
      };
      placed.push(entry);
      for (var lx = 0; lx < m.w; lx++) {
        var gc = curX + lx;
        if (gc >= margin && gc < cols - margin) {
          colLookup[gc] = { entry: entry, lx: lx };
        }
      }
      curX += m.w + gap;
    }

    return { placed: placed, colLookup: colLookup };
  }

  function sampleForestAt(col, vr, forestLayout) {
    if (!forestLayout || col < 0 || col >= forestLayout.colLookup.length) return null;
    var slot = forestLayout.colLookup[col];
    if (!slot) return null;
    var entry = slot.entry;
    var localR = vr - entry.yOff;
    if (localR < 0 || localR >= entry.ch.length) return null;
    return decodeForestCell(entry.ch[localR].charAt(slot.lx), entry.ro[localR].charAt(slot.lx));
  }

  // =========================================================================
  // Pattern 1: 'santa-night' — Mixed Big Plush Pines + Upgraded Snowman
  //            + Clean 3-Row Snowy Knit Bottom Hem + Starry Night Sky
  // =========================================================================
  function sampleSantaNight(col, row, rows, treeSize, forestLayout) {
    var hemTopRow = rows - 3;

    // Clean, neat 3-row snowy knit bottom hem (rows - 3 .. rows - 1)
    if (row >= hemTopRow) {
      var hemR = row - hemTopRow; // 0, 1, 2
      var hillWave = Math.sin(col * 0.24 + 0.5) + 0.35 * Math.cos(col * 0.51);
      var beadHash = cellHash(col * 7 + 13, row * 19 + 5);

      if (hemR === 0) {
        if (hillWave > -0.15) {
          var crestCh = (col % 3 === 0) ? '~' : (hillWave > 0.65 ? '·' : '~');
          return {
            ch: crestCh,
            role: (col % 4 === 0) ? ROLE_ICE : ROLE_CREAM,
            mac: 0,
            swatch: SWATCH_NONE
          };
        }
        if (beadHash > 0.84) {
          return { ch: '·', role: ROLE_FROST, mac: 0, swatch: SWATCH_NONE };
        }
        return { ch: 'v', role: ROLE_WOOL, mac: 0, swatch: SWATCH_NONE };
      }

      if (hemR === 1) {
        if (beadHash > 0.91) {
          return { ch: '*', role: ROLE_TREE_LIGHT, mac: (col % 4), swatch: SWATCH_NONE };
        }
        if (beadHash > 0.78) {
          return { ch: '·', role: ROLE_CREAM, mac: 0, swatch: SWATCH_NONE };
        }
        return {
          ch: ((col + row) & 1) === 0 ? '~' : 'u',
          role: (col % 3 === 0) ? ROLE_ICE : ROLE_FROST,
          mac: 0,
          swatch: SWATCH_NONE
        };
      }

      // hemR === 2: Neat subtle ribbed winter hem along very bottom edge
      if (beadHash > 0.90) {
        return { ch: '·', role: ROLE_GOLD, mac: 0, swatch: SWATCH_NONE };
      }
      return {
        ch: (col & 1) === 0 ? '~' : '·',
        role: (col % 4 === 0) ? ROLE_CREAM : ROLE_FROST,
        mac: 0,
        swatch: SWATCH_NONE
      };
    }

    // Forest standing directly above the 3-row snowy knit hem
    var isBig = (treeSize === 'big');
    var treeHeight = isBig ? 13 : 9;
    var forestBaseRow = hemTopRow - 1;
    var forestTopRow = forestBaseRow - (treeHeight - 1);

    if (row >= forestTopRow && row <= forestBaseRow) {
      var vr = row - forestTopRow;
      var hit = sampleForestAt(col, vr, forestLayout);
      if (hit) return hit;

      // Subtle snow wisps on the forest floor between trees & snowmen
      if (row === forestBaseRow && Math.sin(col * 0.34) > 0.58 && (col % 3 === 0)) {
        return { ch: '·', role: ROLE_ICE, mac: 0, swatch: SWATCH_NONE };
      }
    }

    return { ch: 'v', role: ROLE_WOOL, mac: 0, swatch: SWATCH_NONE };
  }

  // =========================================================================
  // Pattern 2: 'jumbo-argyle' — Lush 18x14 Two-Tone Cashmere Argyle ONLY
  // =========================================================================
  var EDGE_DX_JUMBO = [9, 8, 6, 5, 4, 3, 1, 0];

  function sampleJumboArgyle(col, row, centerCol, centerRow) {
    var W = 18;
    var H = 14;
    var HW = 9;
    var HH = 7;

    var dc = col - centerCol;
    var dr = row - centerRow;
    var u = ((dc % W) + W) % W;
    var v = ((dr % H) + H) % H;

    var dx = Math.abs(u - HW);
    var dy = Math.abs(v - HH);
    var edgeDx = EDGE_DX_JUMBO[dy];

    // 1. Clean diamond intersection corners
    if ((u === HW && v === 0) || (u === 0 && v === HH)) {
      var cx = Math.floor((dc + 2) / HW);
      var cy = Math.floor((dr + 2) / HH);
      var jIdx = (((cx * 2 + cy * 3) % 6) + 6) % 6;
      return {
        ch: (jIdx & 1) === 0 ? 'o' : '*',
        role: ROLE_MAC_JEWEL,
        mac: jIdx,
        swatch: SWATCH_NONE
      };
    }

    // 2. Soft dotted knit stitch lines (·, o, v) crisscrossing cleanly
    if (dx === edgeDx) {
      var parity = ((u + v + (u > HW ? 1 : 0)) & 3);
      if (parity === 0) return { ch: '·', role: ROLE_CREAM, mac: 0, swatch: SWATCH_NONE };
      if (parity === 1) return { ch: 'o', role: ROLE_FROST, mac: 0, swatch: SWATCH_NONE };
      if (parity === 2) return { ch: '·', role: ROLE_ICE, mac: 0, swatch: SWATCH_NONE };
      return { ch: 'v', role: ROLE_RIB_B, mac: 0, swatch: SWATCH_NONE };
    }

    // 3. Inside Secondary Diamond B: Two-Tone Plush Cashmere Swath + Tiny Jewel Accents
    if (dx < edgeDx) {
      var lx = u - HW;
      var ly = v - HH;
      var bx = Math.floor(dc / W);
      var by = Math.floor(dr / H);
      var motifType = (((bx * 3 + by * 5) % 4) + 4) % 4;
      var iMac = (((bx + by * 2) % 6) + 6) % 6;

      if (motifType === 0) {
        if (ly === 0 && (lx === -1 || lx === 1)) return { ch: 'o', role: ROLE_RUBY, mac: 3, swatch: SWATCH_ARGYLE_ALT };
        if (ly === 0 && lx === 0) return { ch: 'u', role: ROLE_RUBY, mac: 3, swatch: SWATCH_ARGYLE_ALT };
        if (ly === 1 && lx === 0) return { ch: 'v', role: ROLE_RUBY, mac: 3, swatch: SWATCH_ARGYLE_ALT };
      } else if (motifType === 1) {
        if (ly === 0 && lx === 0) return { ch: '*', role: ROLE_CREAM, mac: iMac, swatch: SWATCH_ARGYLE_ALT };
        if (ly === 0 && (lx === -1 || lx === 1)) return { ch: 'o', role: ROLE_FROST, mac: iMac, swatch: SWATCH_ARGYLE_ALT };
        if ((ly === -1 || ly === 1) && lx === 0) return { ch: '·', role: ROLE_ICE, mac: iMac, swatch: SWATCH_ARGYLE_ALT };
      } else if (motifType === 2) {
        if (ly === 0 && lx === 0) return { ch: '+', role: ROLE_GOLD, mac: 1, swatch: SWATCH_ARGYLE_ALT };
        if ((ly === 0 && (lx === -1 || lx === 1)) || (lx === 0 && (ly === -1 || ly === 1))) {
          return { ch: '·', role: ROLE_CREAM, mac: 0, swatch: SWATCH_ARGYLE_ALT };
        }
      } else {
        if (ly === 0 && lx === 0) return { ch: '*', role: ROLE_MAC_JEWEL, mac: iMac, swatch: SWATCH_ARGYLE_ALT };
        if (ly === 0 && (lx === -1 || lx === 1)) {
          return { ch: '·', role: ROLE_GOLD, mac: 1, swatch: SWATCH_ARGYLE_ALT };
        }
      }

      return { ch: 'u', role: ROLE_ARGYLE_ALT, mac: 0, swatch: SWATCH_ARGYLE_ALT };
    }

    // 4. Inside Primary Diamond A: calm stockinette 'v' + tiny center '+'/'·' pip
    if (u === 0 && v === 0) {
      var ax = Math.floor((dc + HW) / W);
      var ay = Math.floor((dr + HH) / H);
      var isPlus = (((ax + ay) & 1) === 0);
      return {
        ch: isPlus ? '+' : '·',
        role: isPlus ? ROLE_GOLD : ROLE_CREAM,
        mac: 1,
        swatch: SWATCH_NONE
      };
    }
    return { ch: 'v', role: ROLE_WOOL, mac: 0, swatch: SWATCH_NONE };
  }

  // =========================================================================
  // Scene Factory
  // =========================================================================
  function create(canvas) {
    var paletteMode = 'frost';      // Default: Frost Blue #2d6488
    var modeId = 'santa-night';     // Default: Pines & Santa · Starry Night Sky
    var treeSize = 'big';           // Always Mixed Big Pines by default!
    var pal = COMPILED_PALETTES[paletteMode];

    var width = 960;
    var height = 600;
    var dpr = 1;
    var cols = 0;
    var rows = 0;
    var totalCells = 0;
    var offsetX = 0;
    var offsetY = 0;

    // Pre-rendered fluffy interlocking woven yarn tile cache
    var woolTileCanvas = null;
    var woolTileScale = 1;
    var woolPattern = null;
    var woolPatternCtx = null;

    // Cached dynamic zero-clipping forest layout + interactive tree/snowman metadata
    var forestLayout = null;
    var pineTrees = [];
    var treeSparkles = [];
    var snowmen = [];
    var cellTreeIdx = new Int16Array(0);
    var cellTreeHeightFrac = new Float32Array(0);
    var treeStarMap = new Int16Array(0);
    var snowmanEyeMap = new Int16Array(0);

    // Lightweight fixed pool of 64 hover-shaken powdery snow particles (zero-GC!)
    var MAX_FALLING_SNOW = 64;
    var fallingSnow = [];
    for (var fsi = 0; fsi < MAX_FALLING_SNOW; fsi++) {
      fallingSnow.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        flutterAmp: 0,
        flutterFreq: 0,
        phase: 0,
        age: 0,
        maxY: 0,
        hemFadeStartY: 0,
        ch: '*',
        bright: true
      });
    }
    var fallingSnowHead = 0;
    var snowSpawnSeq = 0;
    var SNOW_GLYPHS = ['*', '·', '.', '·', '*', '.'];

    // Per-cell static knit layout buffers
    var baseChar = [];
    var baseRole = new Uint8Array(0);
    var baseMac = new Uint8Array(0);
    var baseSwatch = new Uint8Array(0);
    var baseSlub = new Float32Array(0);
    var centerDimTier = new Uint8Array(0);

    // Calmer, slower plush overdamped hover-brush physics
    var dispX = new Float32Array(0);
    var dispY = new Float32Array(0);
    var velX = new Float32Array(0);
    var velY = new Float32Array(0);
    var press = new Float32Array(0);

    // Per-frame analytical outward-fading Soft Whisper click ripple buffers
    var ripDispX = new Float32Array(0);
    var ripDispY = new Float32Array(0);
    var ripLift = new Float32Array(0);

    // Freehand 6-color rainbow yarn drag embroidery trail (for jumbo-argyle)
    var embGlyph = new Uint8Array(0);
    var embColor = new Uint8Array(0);
    var embAge = new Float32Array(0);
    var embLife = new Float32Array(0);
    var hasActiveEmb = false;

    // Shooting-Star Warm Golden Fading Mouse Drag Trail (for santa-night)
    var starTrailKind = new Uint8Array(0); // 0=none, 1=main shooting star, 2=offshoot spark
    var starTrailAge = new Float32Array(0);
    var starTrailLife = new Float32Array(0);
    var starTrailGlyph = new Uint8Array(0);
    var hasActiveStarTrail = false;

    // Per-frame overlay stamp buffers (direct RGB lerp into exact underlying base cell!)
    var ovStamp = new Int32Array(0);
    var ovTag = new Uint8Array(0);
    var ovChar = [];
    var ovColor = [];
    var ovRgb = [];
    var ovBlend = new Float32Array(0);
    var ovUseBaseChar = new Uint8Array(0);
    var frameId = 1;

    // Soft Whisper click ripples
    var MAX_RIPPLES = 8;
    var ripples = [];
    for (var ri = 0; ri < MAX_RIPPLES; ri++) {
      ripples.push({
        active: false,
        x: 0,
        y: 0,
        age: 0,
        maxAge: RIPPLE_WHISPER.maxAge,
        maxRadius: RIPPLE_WHISPER.maxRadius,
        tint: RIPPLE_WHISPER.tint,
        nudge: RIPPLE_WHISPER.nudge,
        sigmaStart: RIPPLE_WHISPER.sigmaStart,
        sigmaGrow: RIPPLE_WHISPER.sigmaGrow
      });
    }
    var rippleHead = 0;

    // Big Plush 11x11 click charms with STRICT NEWER-ON-TOP Z-ORDER (spawnSeq!)
    var MAX_BLOOMS = 16;
    var blooms = [];
    for (var bi = 0; bi < MAX_BLOOMS; bi++) {
      blooms.push({
        active: false,
        spawnSeq: 0,
        col: 0,
        row: 0,
        age: 0,
        holdTime: 4.6,
        charm: CHARMS_BIG[0],
        exitOffsets: RING_EXIT_BIG,
        lastRingPopped: -1
      });
    }
    var bloomSeqCounter = 0;
    var charmCycleIdx = 0;
    var activeBloomsScratch = [];

    // Drag trailing shimmer sparks (for jumbo-argyle)
    var MAX_DRAG_SPARKS = 40;
    var dragSparks = [];
    for (var di = 0; di < MAX_DRAG_SPARKS; di++) {
      dragSparks.push({ active: false, col: 0, row: 0, age: 0, maxAge: 0.34, ch: '·' });
    }
    var dragSparkHead = 0;

    // Redesigned Slim 3-Char Santa Sleigh + 2 Galloping Reindeer
    var santa = {
      active: false,
      xCol: -SANTA_W - 2,
      row: 8,
      speed: 14.5,
      age: 0,
      lastTrailCol: -999,
      passCount: 0
    };
    var MAX_SANTA_TRAIL = 160;
    var santaTrail = [];
    for (var sti = 0; sti < MAX_SANTA_TRAIL; sti++) {
      santaTrail.push({
        active: false,
        col: 0,
        row: 0,
        age: 0,
        life: 1.5,
        ch: '*',
        phase: 0
      });
    }
    var santaTrailHead = 0;

    // Silky Meteor Shower State (5-7 staggered luminous meteors over ~7-9s across upper 55% sky!)
    var MAX_METEORS = 8;
    var meteors = [];
    for (var mi = 0; mi < MAX_METEORS; mi++) {
      meteors.push({
        scheduled: false,
        spawnDelay: 0,
        life: 1.6,
        x0: 0,
        y0: 0,
        vx: 28,
        vy: 9,
        x: 0,
        y: 0,
        lastIntC: -999,
        lastIntR: -999,
        tailLen: 9,
        iceTint: 0.5
      });
    }
    var MAX_METEOR_SPARKS = 240;
    var meteorSparks = [];
    for (var msi = 0; msi < MAX_METEOR_SPARKS; msi++) {
      meteorSparks.push({
        active: false,
        col: 0,
        row: 0,
        age: 0,
        life: 0.6,
        isIce: false,
        phase: 0
      });
    }
    var meteorSparkHead = 0;

    var meteorShower = {
      active: false,
      age: 0,
      duration: 8.2,
      showCount: 0,
      maxSkyRow: 16
    };

    // Alternating Idle Magic Show Scheduler (ONLY in 'santa-night'):
    // Start calm (~3.5s) -> Meteor Shower -> calm (~8s) -> Santa -> calm (~10s) -> Meteor Shower -> ...
    var idleSchedule = {
      nextShow: 'meteors',
      timer: 3.5
    };

    // Calm in-place Cashmere Starlight Twinkles + Starry Night Sky stars
    var MAX_SHIMMER = 42;
    var shimmerStars = [];
    var shimmerCount = 0;

    var MAX_NIGHT_STARS = 104;
    var nightStars = [];
    var nightStarCount = 0;

    // Pointer & simulation state
    var simTime = 0;
    var pointerActive = false;
    var pointerDownFlag = false;
    var ptrX = 0;
    var ptrY = 0;
    var prevPtrX = 0;
    var prevPtrY = 0;
    var lastDragCol = -1;
    var lastDragRow = -1;
    var stitchSeq = 0;

    function isSantaNightMode() {
      return modeId === 'santa-night';
    }

    function getTreeHeight() {
      return treeSize === 'big' ? 13 : 9;
    }

    function getForestTopRow() {
      var hemTop = rows - 3;
      var forestBase = hemTop - 1;
      return Math.max(2, forestBase - (getTreeHeight() - 1));
    }

    function getMeteorSkyLimitRow() {
      return Math.min(Math.floor(rows * 0.55), Math.max(4, getForestTopRow() - 2));
    }

    function clearSantaCompletely() {
      santa.active = false;
      santa.xCol = -SANTA_W - 2;
      santa.age = 0;
      santa.lastTrailCol = -999;
      for (var i = 0; i < MAX_SANTA_TRAIL; i++) {
        santaTrail[i].active = false;
      }
    }

    function clearMeteorsCompletely() {
      meteorShower.active = false;
      meteorShower.age = 0;
      for (var i = 0; i < MAX_METEORS; i++) {
        meteors[i].scheduled = false;
      }
      for (var j = 0; j < MAX_METEOR_SPARKS; j++) {
        meteorSparks[j].active = false;
      }
    }

    function clearFallingSnow() {
      for (var i = 0; i < MAX_FALLING_SNOW; i++) {
        fallingSnow[i].active = false;
      }
    }

    function clearDragTrails() {
      if (embGlyph.length > 0) {
        embGlyph.fill(0);
        embAge.fill(0);
      }
      hasActiveEmb = false;
      if (starTrailKind.length > 0) {
        starTrailKind.fill(0);
        starTrailAge.fill(0);
      }
      hasActiveStarTrail = false;
      for (var i = 0; i < MAX_DRAG_SPARKS; i++) {
        dragSparks[i].active = false;
      }
    }

    function rebuildWoolTile() {
      var scale = Math.min(2, Math.max(1, Math.round(dpr || 1)));
      woolTileScale = scale;
      woolTileCanvas = buildWovenYarnTile(pal, scale);
      woolPattern = null;
      woolPatternCtx = null;
    }

    function pxToCol(x) {
      return clamp(Math.round((x - offsetX) / CELL_W), 0, Math.max(0, cols - 1));
    }

    function pxToRow(y) {
      return clamp(Math.round((y - offsetY) / CELL_H), 0, Math.max(0, rows - 1));
    }

    function spawnTreeSnowflakes(tree, pointerCol) {
      var canopy = tree.canopyCells;
      if (!canopy || canopy.length === 0) return;

      // Shake loose 3-6 powdery white ASCII snowflakes ('*', '·', '.') from canopy branches!
      var count = 3 + (snowSpawnSeq % 4); // 3, 4, 5, or 6
      var hemTopY = offsetY + (rows - 3) * CELL_H;
      var hemFadeStartY = hemTopY - CELL_H * 0.6;
      var maxMeltY = hemTopY + CELL_H * 1.9;

      for (var i = 0; i < count; i++) {
        snowSpawnSeq++;
        var h1 = cellHash(snowSpawnSeq * 17 + tree.colStart * 7, i * 31 + 19);
        var h2 = cellHash(snowSpawnSeq * 29 + i * 13, tree.topRow * 11 + 43);
        var h3 = cellHash(snowSpawnSeq * 53 + tree.colEnd * 5, i * 41 + 7);

        // Pick a real branch cell from the tree canopy (slightly favoring cells near pointer column)
        var pickIdx = Math.floor(h1 * canopy.length) % canopy.length;
        var cell = canopy[pickIdx];
        if (i < 2 && canopy.length > 4) {
          var altIdx = (pickIdx + Math.floor(h2 * canopy.length)) % canopy.length;
          var alt = canopy[altIdx];
          if (Math.abs(alt.c - pointerCol) < Math.abs(cell.c - pointerCol)) {
            cell = alt;
          }
        }

        var p = fallingSnow[fallingSnowHead];
        fallingSnowHead = (fallingSnowHead + 1) % MAX_FALLING_SNOW;
        p.active = true;
        p.x = offsetX + cell.c * CELL_W + (h2 - 0.5) * CELL_W * 0.7;
        p.y = offsetY + cell.r * CELL_H + (h3 - 0.5) * CELL_H * 0.4;
        p.vx = (h1 - 0.5) * 14.0;
        p.vy = 28.0 + h2 * 24.0;          // calm cozy drift downward (28..52 px/s)
        p.flutterAmp = 9.0 + h3 * 13.0;   // gentle horizontal sinusoidal flutter
        p.flutterFreq = 2.6 + h1 * 2.4;
        p.phase = h2 * Math.PI * 2;
        p.age = 0;
        p.hemFadeStartY = hemFadeStartY;
        p.maxY = maxMeltY + h3 * CELL_H * 0.6;
        p.ch = SNOW_GLYPHS[(snowSpawnSeq + i) % SNOW_GLYPHS.length];
        p.bright = ((snowSpawnSeq + i) & 1) === 0;
      }
    }

    function disturbTreesAtPointer(px, py, mvx, mvy) {
      if (!isSantaNightMode() || pineTrees.length === 0) return;

      var colF = (px - offsetX) / CELL_W;
      var rowF = (py - offsetY) / CELL_H;
      var moveSpeed = Math.hypot(mvx, mvy);

      for (var i = 0; i < pineTrees.length; i++) {
        var tree = pineTrees[i];
        if (
          colF >= tree.colStart - 0.45 &&
          colF <= tree.colEnd + 0.45 &&
          rowF >= tree.topRow - 0.45 &&
          rowF <= tree.bottomRow + 0.45
        ) {
          if (tree.shakeCooldown <= 0) {
            // Very gentle, cozy damped wobble (peak sway <= 1.35px, never jerky!)
            var dir = Math.abs(mvx) > 0.25 ? (mvx > 0 ? 1 : -1) : (colF < tree.centerCol ? 1 : -1);
            var speedScale = clamp(moveSpeed / 16.0, 0.50, 1.0);
            tree.swayVel = clamp(tree.swayVel + dir * (8.5 + speedScale * 4.5), -16.5, 16.5);
            tree.shakeCooldown = 0.24;

            // Shake loose 3-6 powdery white ASCII snowflakes from the tree canopy!
            spawnTreeSnowflakes(tree, colF);
          }
          break;
        }
      }
    }

    function spawnMeteorSpark(col, row, isIce, life) {
      if (col < 0 || col >= cols || row < 0 || row >= meteorShower.maxSkyRow) return;
      var sp = meteorSparks[meteorSparkHead];
      meteorSparkHead = (meteorSparkHead + 1) % MAX_METEOR_SPARKS;
      sp.active = true;
      sp.col = col;
      sp.row = row;
      sp.age = 0;
      sp.life = life;
      sp.isIce = isIce;
      sp.phase = cellHash(col * 17 + 5, row * 31 + 11) * Math.PI * 2;
    }

    function launchMeteors() {
      if (!isSantaNightMode()) return;
      if (cols <= 0 || rows <= 0) return;

      meteorShower.showCount++;
      var sc = meteorShower.showCount;
      var maxSkyRow = getMeteorSkyLimitRow();
      meteorShower.maxSkyRow = maxSkyRow;

      var count = 5 + (sc % 3); // cycles 6, 7, 5
      var radiantDir = (sc % 3 === 0) ? -1 : 1;
      var maxEndTime = 0;

      for (var i = 0; i < MAX_METEORS; i++) {
        var m = meteors[i];
        if (i >= count) {
          m.scheduled = false;
          continue;
        }
        var h1 = cellHash(sc * 41 + i * 19, cols + 13);
        var h2 = cellHash(sc * 73 + i * 29, rows + 37);
        var h3 = cellHash(sc * 97 + i * 53, cols + rows);

        var delay = i === 0 ? 0.0 : (i * (5.35 / Math.max(1, count - 1)) + (h1 - 0.5) * 0.42);
        delay = Math.max(0, delay);
        var life = 1.45 + h2 * 0.45;

        var laneFrac = (i + 0.35 + h1 * 0.45) / count;
        var x0;
        if (radiantDir > 0) {
          x0 = clamp(Math.floor(cols * (0.04 + laneFrac * 0.62)), 2, Math.max(3, cols - 16));
        } else {
          x0 = clamp(Math.floor(cols * (0.96 - laneFrac * 0.62)), Math.min(cols - 3, 16), Math.max(3, cols - 3));
        }
        var y0 = 1 + h2 * Math.max(1.5, Math.min(6, maxSkyRow * 0.30));

        var speedX = 25.0 + h3 * 11.0;
        var maxVertSpan = Math.max(4.5, (maxSkyRow - 1.5) - y0);
        var speedY = Math.min(maxVertSpan / life, 6.2 + h1 * 3.6);

        m.scheduled = true;
        m.spawnDelay = delay;
        m.life = life;
        m.x0 = x0;
        m.y0 = y0;
        m.vx = radiantDir * speedX;
        m.vy = speedY;
        m.x = x0;
        m.y = y0;
        m.lastIntC = -999;
        m.lastIntR = -999;
        m.tailLen = 8 + Math.floor(h3 * 4);
        m.iceTint = 0.35 + h2 * 0.45;

        var endT = delay + life + 0.85;
        if (endT > maxEndTime) maxEndTime = endT;
      }

      meteorShower.active = true;
      meteorShower.age = 0;
      meteorShower.duration = clamp(maxEndTime, 7.2, 8.9);
      idleSchedule.nextShow = 'santa';
      idleSchedule.timer = 8.0;
    }

    function launchSanta() {
      if (!isSantaNightMode()) return;
      if (cols <= 0 || rows <= 0) return;

      var forestTop = getForestTopRow();
      var maxSkyRow = Math.max(2, forestTop - SANTA_H - 2);
      var highLane = clamp(Math.floor(rows * 0.09), 2, maxSkyRow);
      var midUpperLane = clamp(Math.floor(rows * 0.19), highLane, maxSkyRow);
      var chosenRow = (santa.passCount & 1) === 0 ? highLane : midUpperLane;

      santa.active = true;
      santa.xCol = -SANTA_W - 1;
      santa.row = chosenRow;
      santa.age = 0;
      santa.lastTrailCol = -999;
      santa.passCount++;
      idleSchedule.nextShow = 'meteors';
      idleSchedule.timer = 10.0;
    }

    function spawnSantaTrailCell(col, row, ch, life) {
      if (col < 0 || col >= cols || row < 0 || row >= rows) return;
      var tr = santaTrail[santaTrailHead];
      santaTrailHead = (santaTrailHead + 1) % MAX_SANTA_TRAIL;
      tr.active = true;
      tr.col = col;
      tr.row = row;
      tr.age = 0;
      tr.life = life;
      tr.ch = ch;
      tr.phase = cellHash(col * 13 + 7, row * 29 + 3) * Math.PI * 2;
    }

    function populatePatternBuffers() {
      if (totalCells === 0) return;
      var centerCol = Math.floor(cols / 2);
      var centerRow = Math.floor(rows / 2);
      var isArgyle = (modeId === 'jumbo-argyle');
      var isNight = (modeId === 'santa-night');

      // Rebuild zero-clipping centered Plush Christmas forest layout
      forestLayout = isNight ? buildForestLayout(cols, treeSize === 'big') : null;

      // Reset interactive pine tree, tree star sparkle, and snowman wink metadata
      pineTrees.length = 0;
      treeSparkles.length = 0;
      snowmen.length = 0;
      cellTreeIdx.fill(-1);
      cellTreeHeightFrac.fill(0);
      treeStarMap.fill(-1);
      snowmanEyeMap.fill(-1);

      var invCols = 1 / Math.max(1, cols);
      var invRows = 1 / Math.max(1, rows);

      for (var r = 0; r < rows; r++) {
        var rowBase = r * cols;
        var ny = (r + 0.5) * invRows;

        for (var c = 0; c < cols; c++) {
          var idx = rowBase + c;
          var nx = (c + 0.5) * invCols;

          // Gentle central greeting oval contrast dimming on full-page Jumbo Argyle mode
          if (isArgyle) {
            var ex = (nx - 0.50) / 0.28;
            var ey = (ny - 0.47) / 0.22;
            var e2 = ex * ex + ey * ey;
            if (e2 >= 1.35) {
              centerDimTier[idx] = 0;
            } else {
              var s = 1.0 - smoothstep(0.30, 1.35, e2);
              centerDimTier[idx] = clamp(Math.round(s * 3), 0, 3);
            }
          } else {
            centerDimTier[idx] = 0;
          }

          var cell;
          if (isArgyle) {
            cell = sampleJumboArgyle(c, r, centerCol, centerRow);
          } else {
            cell = sampleSantaNight(c, r, rows, treeSize, forestLayout);
          }

          baseChar[idx] = cell.ch;
          baseRole[idx] = cell.role;
          baseMac[idx] = cell.mac;
          // Enforce ZERO swatches outside jumbo-argyle!
          baseSwatch[idx] = isArgyle ? (cell.swatch || SWATCH_NONE) : SWATCH_NONE;
        }
      }

      // Index placed pine trees (bounding box, sway state, canopy cells, '*' fairy-light stars)
      // and placed snowmen (right eye cell for idle wink) in 'santa-night' mode!
      if (isNight && forestLayout && forestLayout.placed.length > 0) {
        var hemTopRow = rows - 3;
        var treeHeight = getTreeHeight();
        var forestBaseRow = hemTopRow - 1;
        var forestTopRow = forestBaseRow - (treeHeight - 1);

        for (var pi = 0; pi < forestLayout.placed.length; pi++) {
          var entry = forestLayout.placed[pi];
          var topR = forestTopRow + entry.yOff;
          var botR = topR + entry.h - 1;

          if (entry.kind === 'pine') {
            var treeIdx = pineTrees.length;
            var canopyCells = [];
            var firstNonEmptyLocalR = entry.h - 1;

            for (var lr0 = 0; lr0 < entry.ch.length; lr0++) {
              if (entry.ro[lr0].replace(/\./g, '').length > 0) {
                firstNonEmptyLocalR = lr0;
                break;
              }
            }

            var actualTopR = topR + firstNonEmptyLocalR;
            var actualH = Math.max(1, botR - actualTopR + 1);

            for (var lr = 0; lr < entry.ch.length; lr++) {
              var gr = topR + lr;
              if (gr < 0 || gr >= rows) continue;
              var chLine = entry.ch[lr];
              var roLine = entry.ro[lr];
              // Grounded sway weight: trunk near bottom stays anchored (~0.14), top sways full (1.0)
              var normUp = clamp((botR - gr) / Math.max(1, actualH - 1), 0, 1);
              var heightWeight = 0.14 + 0.86 * Math.pow(normUp, 0.85);

              for (var lx = 0; lx < entry.w; lx++) {
                var code = roLine.charAt(lx);
                if (code === '.' || code === ' ') continue;
                var gc = entry.x + lx;
                if (gc < 0 || gc >= cols) continue;
                var gIdx = gr * cols + gc;

                cellTreeIdx[gIdx] = treeIdx;
                cellTreeHeightFrac[gIdx] = heightWeight;

                if (code !== 't') {
                  canopyCells.push({ c: gc, r: gr });
                }

                // Track every '*' ornament / top-star cell inside pine trees for idle fairy-light sparkle!
                if (chLine.charAt(lx) === '*') {
                  var starSeed = cellHash(gc * 29 + 13, gr * 47 + 7);
                  var starIdx = treeSparkles.length;
                  treeSparkles.push({
                    c: gc,
                    r: gr,
                    idx: gIdx,
                    treeIdx: treeIdx,
                    isTopStar: (lr === firstNonEmptyLocalR),
                    phase: starSeed * Math.PI * 2,
                    speed: 0.95 + starSeed * 0.72
                  });
                  treeStarMap[gIdx] = starIdx;
                }
              }
            }

            pineTrees.push({
              colStart: entry.x,
              colEnd: entry.x + entry.w - 1,
              centerCol: entry.x + (entry.w - 1) * 0.5,
              topRow: actualTopR,
              bottomRow: botR,
              height: actualH,
              sway: 0,
              swayVel: 0,
              shakeCooldown: 0,
              canopyCells: canopyCells
            });
          } else if (entry.kind === 'snowman') {
            // Track snowman's right eye cell (local row 1, col 6) for gentle idle wink!
            var eyeCol = entry.x + 6;
            var eyeRow = topR + 1;
            if (eyeCol >= 0 && eyeCol < cols && eyeRow >= 0 && eyeRow < rows) {
              var eyeIdx = eyeRow * cols + eyeCol;
              var smSeed = cellHash(entry.x * 19 + 17, eyeRow * 37 + 41);
              var smIdx = snowmen.length;
              snowmen.push({
                col: eyeCol,
                row: eyeRow,
                idx: eyeIdx,
                winkPeriod: 5.5 + smSeed * 2.0, // ~5.5 - 7.5 seconds
                winkOffset: (smIdx * 2.35 + smSeed * 2.4) % 5.5,
                winkDur: 0.55
              });
              snowmanEyeMap[eyeIdx] = smIdx;
            }
          }
        }
      }

      // Select ~40 calm in-place Cashmere Starlight Twinkles (always wool stitches!)
      shimmerStars.length = 0;
      shimmerCount = 0;
      if (cols > 6 && rows > 6) {
        var candidates = [];
        for (var sr = 1; sr < rows - 1; sr++) {
          var sRowBase = sr * cols;
          for (var sc = 1; sc < cols - 1; sc++) {
            var sIdx = sRowBase + sc;
            if (baseRole[sIdx] !== ROLE_WOOL) continue;
            var hVal = cellHash(sc + 31, sr + 73);
            if (hVal > 0.945) {
              candidates.push({ c: sc, r: sr, idx: sIdx, score: hVal });
            }
          }
        }
        if (candidates.length < 36) {
          for (var fr = 1; fr < rows - 1; fr += 2) {
            for (var fc = 1; fc < cols - 1; fc += 3) {
              var fIdx = fr * cols + fc;
              if (baseRole[fIdx] === ROLE_WOOL) {
                candidates.push({ c: fc, r: fr, idx: fIdx, score: cellHash(fc + 7, fr + 19) });
              }
            }
          }
        }
        candidates.sort(function (a, b) { return b.score - a.score; });

        var targetCount = Math.min(MAX_SHIMMER, Math.max(36, Math.floor(totalCells / 115)));
        for (var ci = 0; ci < candidates.length && shimmerCount < targetCount; ci++) {
          var cand = candidates[ci];
          var tooClose = false;
          for (var k = 0; k < shimmerCount; k++) {
            var exSt = shimmerStars[k];
            if (Math.abs(exSt.c - cand.c) < 5 && Math.abs(exSt.r - cand.r) < 3) {
              tooClose = true;
              break;
            }
          }
          if (tooClose) continue;

          var cnx = (cand.c + 0.5) * invCols;
          var cny = (cand.r + 0.5) * invRows;
          var inCenterSafe = (cnx > 0.25 && cnx < 0.75 && cny > 0.30 && cny < 0.68);
          var seedH = cellHash(cand.c + 137, cand.r + 251);

          shimmerStars.push({
            c: cand.c,
            r: cand.r,
            idx: cand.idx,
            phase: seedH * Math.PI * 2,
            speed: 0.42 + (seedH * 0.55),
            rampIdx: shimmerCount % 3,
            inCenterSafe: inCenterSafe
          });
          shimmerCount++;
        }
      }

      // Populate softly glistening Knitted Night Sky Stars (*, +, ·) above the forest for 'santa-night'!
      nightStars.length = 0;
      nightStarCount = 0;
      if (isNight && cols > 8 && rows > 12) {
        var skyLimitRow = Math.max(4, getForestTopRow() - 1);
        var skyCands = [];
        for (var nr = 1; nr < skyLimitRow; nr++) {
          var nRowBase = nr * cols;
          for (var nc = 1; nc < cols - 1; nc++) {
            var nIdx = nRowBase + nc;
            if (baseRole[nIdx] !== ROLE_WOOL) continue;
            var nh = cellHash(nc * 3 + 41, nr * 5 + 89);
            if (nh > 0.875) {
              skyCands.push({ c: nc, r: nr, idx: nIdx, score: nh });
            }
          }
        }
        skyCands.sort(function (a, b) { return b.score - a.score; });

        var nightTarget = Math.min(MAX_NIGHT_STARS, Math.max(48, Math.floor((cols * skyLimitRow) / 32)));
        for (var ni = 0; ni < skyCands.length && nightStarCount < nightTarget; ni++) {
          var ncand = skyCands[ni];
          var nTooClose = false;
          for (var nk = 0; nk < nightStarCount; nk++) {
            var exN = nightStars[nk];
            if (Math.abs(exN.c - ncand.c) < 4 && Math.abs(exN.r - ncand.r) < 2) {
              nTooClose = true;
              break;
            }
          }
          if (nTooClose) continue;

          var nnx = (ncand.c + 0.5) * invCols;
          var nny = (ncand.r + 0.5) * invRows;
          var inGreetingCore = (nnx > 0.28 && nnx < 0.72 && nny > 0.34 && nny < 0.62);
          var nSeed = cellHash(ncand.c + 211, ncand.r + 313);
          var glyphPick = nSeed > 0.68 ? '*' : (nSeed > 0.36 ? '+' : '·');

          nightStars.push({
            c: ncand.c,
            r: ncand.r,
            idx: ncand.idx,
            ch: inGreetingCore ? '·' : glyphPick,
            phase: nSeed * Math.PI * 2,
            speed: 0.70 + (nSeed * 0.95),
            colorIdx: nightStarCount % 3,
            dimScale: inGreetingCore ? 0.42 : 0.92
          });
          nightStarCount++;
        }
      }
    }

    function allocateGrid(newCols, newRows) {
      cols = newCols;
      rows = newRows;
      totalCells = cols * rows;

      baseChar = new Array(totalCells);
      baseRole = new Uint8Array(totalCells);
      baseMac = new Uint8Array(totalCells);
      baseSwatch = new Uint8Array(totalCells);
      baseSlub = new Float32Array(totalCells);
      centerDimTier = new Uint8Array(totalCells);

      cellTreeIdx = new Int16Array(totalCells);
      cellTreeHeightFrac = new Float32Array(totalCells);
      treeStarMap = new Int16Array(totalCells);
      snowmanEyeMap = new Int16Array(totalCells);

      dispX = new Float32Array(totalCells);
      dispY = new Float32Array(totalCells);
      velX = new Float32Array(totalCells);
      velY = new Float32Array(totalCells);
      press = new Float32Array(totalCells);

      ripDispX = new Float32Array(totalCells);
      ripDispY = new Float32Array(totalCells);
      ripLift = new Float32Array(totalCells);

      embGlyph = new Uint8Array(totalCells);
      embColor = new Uint8Array(totalCells);
      embAge = new Float32Array(totalCells);
      embLife = new Float32Array(totalCells);
      hasActiveEmb = false;

      starTrailKind = new Uint8Array(totalCells);
      starTrailAge = new Float32Array(totalCells);
      starTrailLife = new Float32Array(totalCells);
      starTrailGlyph = new Uint8Array(totalCells);
      hasActiveStarTrail = false;

      ovStamp = new Int32Array(totalCells);
      ovTag = new Uint8Array(totalCells);
      ovChar = new Array(totalCells);
      ovColor = new Array(totalCells);
      ovRgb = new Array(totalCells);
      ovBlend = new Float32Array(totalCells);
      ovUseBaseChar = new Uint8Array(totalCells);
      frameId = 1;

      for (var r = 0; r < rows; r++) {
        var rowBase = r * cols;
        for (var c = 0; c < cols; c++) {
          baseSlub[rowBase + c] = (cellHash(c, r) - 0.5) * 2.0;
        }
      }

      populatePatternBuffers();
    }

    function spawnRipple(px, py) {
      var rp = ripples[rippleHead];
      rippleHead = (rippleHead + 1) % MAX_RIPPLES;
      rp.active = true;
      rp.x = px;
      rp.y = py;
      rp.age = 0;
      rp.maxAge = RIPPLE_WHISPER.maxAge;
      rp.maxRadius = RIPPLE_WHISPER.maxRadius;
      rp.tint = RIPPLE_WHISPER.tint;
      rp.nudge = RIPPLE_WHISPER.nudge;
      rp.sigmaStart = RIPPLE_WHISPER.sigmaStart;
      rp.sigmaGrow = RIPPLE_WHISPER.sigmaGrow;
    }

    function spawnDragSpark(col, row) {
      var ox = (stitchSeq & 1) === 0 ? 1 : -1;
      var oy = ((stitchSeq >> 1) & 1) === 0 ? -1 : 1;
      var sc = col + ox;
      var sr = row + oy;
      if (sc < 0 || sc >= cols || sr < 0 || sr >= rows) return;
      var sp = dragSparks[dragSparkHead];
      dragSparkHead = (dragSparkHead + 1) % MAX_DRAG_SPARKS;
      sp.active = true;
      sp.col = sc;
      sp.row = sr;
      sp.age = 0;
      sp.maxAge = 0.34;
      sp.ch = (stitchSeq % 3 === 0) ? '*' : (stitchSeq % 3 === 1) ? '\'' : '·';
    }

    // Calmer, slower Plush hover-brush feel
    function brushFabric(px, py, mvx, mvy) {
      if (totalCells === 0) return;
      var radius = 54;
      var radius2 = radius * radius;
      var minC = clamp(Math.floor((px - radius - offsetX) / CELL_W), 0, cols - 1);
      var maxC = clamp(Math.ceil((px + radius - offsetX) / CELL_W), 0, cols - 1);
      var minR = clamp(Math.floor((py - radius - offsetY) / CELL_H), 0, rows - 1);
      var maxR = clamp(Math.ceil((py + radius - offsetY) / CELL_H), 0, rows - 1);

      var speed = Math.hypot(mvx, mvy);
      var speedClamp = Math.min(speed, 28);
      var dragScale = 0.45;

      for (var r = minR; r <= maxR; r++) {
        var cy = offsetY + r * CELL_H;
        var dy = cy - py;
        var dy2 = dy * dy;
        var rowBase = r * cols;

        for (var c = minC; c <= maxC; c++) {
          var cx = offsetX + c * CELL_W;
          var dx = cx - px;
          var d2 = dx * dx + dy2;
          if (d2 >= radius2) continue;

          var dist = Math.sqrt(d2);
          var falloff = 1 - dist / radius;
          var w = falloff * falloff * (3 - 2 * falloff);
          var idx = rowBase + c;

          var invDist = dist > 0.5 ? 1 / dist : 0;
          var radialPush = (3.4 + speedClamp * 0.20) * w;
          velX[idx] += (dx * invDist * radialPush + mvx * dragScale * w);
          velY[idx] += (dy * invDist * radialPush + mvy * dragScale * w);

          var pTarget = Math.min(0.58, w * (0.26 + speedClamp * 0.008));
          if (pTarget > press[idx]) press[idx] = pTarget;
        }
      }
    }

    // Golden Shooting-Star Drag Trail for 'santa-night'
    function stampShootingStarCell(col, row) {
      if (col < 0 || col >= cols || row < 0 || row >= rows) return;
      var idx = row * cols + col;
      stitchSeq++;
      starTrailKind[idx] = 1;
      starTrailAge[idx] = 0;
      starTrailLife[idx] = 1.05 + (stitchSeq % 4) * 0.05;
      starTrailGlyph[idx] = 0;
      hasActiveStarTrail = true;

      velY[idx] += 7;
      velX[idx] += ((stitchSeq & 1) ? 4.5 : -4.5);
      press[idx] = Math.max(press[idx], 0.45);

      if ((stitchSeq & 1) === 0) {
        var ox = (stitchSeq % 4 === 0) ? 1 : -1;
        var oy = ((stitchSeq >> 1) & 1) === 0 ? -1 : 1;
        var sc = col + ox;
        var sr = row + oy;
        if (sc >= 0 && sc < cols && sr >= 0 && sr < rows) {
          var sIdx = sr * cols + sc;
          if (starTrailKind[sIdx] !== 1 || starTrailAge[sIdx] > 0.45) {
            starTrailKind[sIdx] = 2;
            starTrailAge[sIdx] = 0;
            starTrailLife[sIdx] = 0.48 + (stitchSeq % 3) * 0.12;
            starTrailGlyph[sIdx] = stitchSeq % 3;
          }
        }
      }
      if (stitchSeq % 3 === 0) {
        var ox2 = ((stitchSeq % 5) - 2);
        var oy2 = (stitchSeq & 2) ? 1 : -1;
        var sc2 = col + ox2;
        var sr2 = row + oy2;
        if (sc2 >= 0 && sc2 < cols && sr2 >= 0 && sr2 < rows) {
          var sIdx2 = sr2 * cols + sc2;
          if (starTrailKind[sIdx2] === 0) {
            starTrailKind[sIdx2] = 2;
            starTrailAge[sIdx2] = 0;
            starTrailLife[sIdx2] = 0.40 + (stitchSeq % 2) * 0.14;
            starTrailGlyph[sIdx2] = 1;
          }
        }
      }
    }

    // Classic 6-color embroidery yarn drag trail for 'jumbo-argyle'
    function stitchEmbroideryCell(col, row) {
      if (col < 0 || col >= cols || row < 0 || row >= rows) return;
      var idx = row * cols + col;
      stitchSeq++;
      embGlyph[idx] = (stitchSeq % 4) + 1;
      embColor[idx] = Math.floor(stitchSeq / 2) % 6;
      embAge[idx] = 0;
      embLife[idx] = 4.6 + (stitchSeq % 5) * 0.18;
      hasActiveEmb = true;

      velY[idx] += 9;
      velX[idx] += ((stitchSeq & 1) ? 5 : -5);
      press[idx] = Math.max(press[idx], 0.48);

      if ((stitchSeq & 1) === 0) {
        spawnDragSpark(col, row);
      }
    }

    function traceDragLine(c0, r0, c1, r1) {
      var dc = Math.abs(c1 - c0);
      var dr = Math.abs(r1 - r0);
      var sx = c0 < c1 ? 1 : -1;
      var sy = r0 < r1 ? 1 : -1;
      var err = dc - dr;
      var steps = 0;
      var maxSteps = dc + dr + 2;
      var useShootingStar = isSantaNightMode();

      while (steps++ < maxSteps) {
        if (useShootingStar) {
          stampShootingStarCell(c0, r0);
        } else {
          stitchEmbroideryCell(c0, r0);
        }
        if (c0 === c1 && r0 === r1) break;
        var e2 = err * 2;
        if (e2 > -dr) {
          err -= dr;
          c0 += sx;
        }
        if (e2 < dc) {
          err += dc;
          r0 += sy;
        }
      }
    }

    function spawnBloom(col, row) {
      var chosenSlot = blooms[0];
      var foundInactive = false;
      for (var i = 0; i < MAX_BLOOMS; i++) {
        if (!blooms[i].active) {
          chosenSlot = blooms[i];
          foundInactive = true;
          break;
        }
      }
      if (!foundInactive) {
        for (var j = 1; j < MAX_BLOOMS; j++) {
          if (blooms[j].spawnSeq < chosenSlot.spawnSeq) {
            chosenSlot = blooms[j];
          }
        }
      }

      var chosen = CHARMS_BIG[charmCycleIdx % CHARMS_BIG.length];
      charmCycleIdx = (charmCycleIdx + 1) % CHARMS_BIG.length;

      chosenSlot.active = true;
      chosenSlot.spawnSeq = ++bloomSeqCounter;
      chosenSlot.col = col;
      chosenSlot.row = row;
      chosenSlot.age = 0;
      chosenSlot.holdTime = 4.6;
      chosenSlot.charm = chosen;
      chosenSlot.exitOffsets = RING_EXIT_BIG;
      chosenSlot.lastRingPopped = -1;

      spawnRipple(offsetX + col * CELL_W, offsetY + row * CELL_H);
    }

    function resolveCharmKindRgb(kind, pulse) {
      var cr = pal.charmRgb;
      if (kind === 20) return pulse > 0.65 ? mixRgb(cr.heartOuter, cr.heartGlint, 0.18) : cr.heartOuter;
      if (kind === 21) return cr.heartInner;
      if (kind === 22) return cr.heartGlint;
      if (kind === 23) return cr.goldDeep;
      if (kind === 24) return pulse > 0.6 ? mixRgb(cr.goldBright, cr.goldCore, 0.25) : cr.goldBright;
      if (kind === 25) return cr.goldCore;
      if (kind === 26) return cr.pineDeep;
      if (kind === 27) return cr.pineBright;
      if (kind === 28) return cr.pineTrunk;
      if (kind === 29) return cr.bowSky;
      if (kind === 30) return pulse > 0.6 ? cr.bowSkyHi : mixRgb(cr.bowSky, cr.bowSkyHi, 0.55);
      if (kind === 31) return cr.bowGold;
      if (kind === 32) return cr.giftRed;
      if (kind === 33) return cr.giftRedHi;
      if (kind === 34) return pulse > 0.6 ? mixRgb(cr.giftGold, pal.sparkleRgb, 0.24) : cr.giftGold;
      return pal.goldRgb;
    }

    var baseScratch = [null, '', 'v'];
    function resolveBaseCell(idx, c, r, clothSheen, pr, tTwinkle) {
      var ch = baseChar[idx];
      var role = baseRole[idx];
      var rgb;
      var str;

      // Idle Snowman Wink: right eye (row 1 col 6) gently winks 'o' -> gleaming icy-white/gold '*'
      var smIdx = snowmanEyeMap[idx];
      if (smIdx >= 0) {
        var sm = snowmen[smIdx];
        var phaseT = (simTime + sm.winkOffset) % sm.winkPeriod;
        if (phaseT < sm.winkDur) {
          var winkU = phaseT / sm.winkDur;
          var winkEnv = Math.sin(winkU * Math.PI);
          if (winkEnv > 0.14) {
            var wStep = clamp(Math.round(winkEnv * (pal.winkRamp.length - 1)), 0, pal.winkRamp.length - 1);
            baseScratch[0] = pal.winkRampRgb[wStep];
            baseScratch[1] = pal.winkRamp[wStep];
            baseScratch[2] = '*';
            return baseScratch;
          }
        }
      }

      // Idle Sparkling '*' in Pine Trees: slow organic staggered warm gold -> starlight cream fairy-light glow!
      var starIdx = treeStarMap[idx];
      if (starIdx >= 0) {
        var ts = treeSparkles[starIdx];
        var sw1 = 0.5 + 0.5 * Math.sin(simTime * ts.speed + ts.phase);
        var sw2 = 0.5 + 0.5 * Math.sin(simTime * (ts.speed * 0.63) + ts.phase * 1.7 + 1.1);
        var glisten = sw1 * sw1 * (0.65 + 0.35 * sw2);
        if (ts.isTopStar) {
          glisten = clamp(0.18 + glisten * 0.82, 0, 1);
        }
        var tsStep = clamp(Math.round((0.12 + glisten * 0.88 + pr * 0.12) * (pal.treeStarRamp.length - 1)), 0, pal.treeStarRamp.length - 1);
        baseScratch[0] = pal.treeStarRampRgb[tsStep];
        baseScratch[1] = pal.treeStarRamp[tsStep];
        baseScratch[2] = '*';
        return baseScratch;
      }

      if (role === ROLE_WOOL) {
        if (pr > 0.14) {
          var tIdx = clamp(Math.round(pr * 0.85 * (pal.touchRamp.length - 1)), 0, pal.touchRamp.length - 1);
          rgb = pal.touchRampRgb[tIdx];
          str = pal.touchRamp[tIdx];
        } else {
          var slub = baseSlub[idx] * 0.095;
          var plyAlt = ((c + r) & 1) === 0 ? 0.065 : -0.045;
          var tone = clamp(0.24 + clothSheen * 0.66 + slub + plyAlt, 0, 1);
          var wIdx = Math.round(tone * (pal.woolRamp.length - 1));
          rgb = pal.woolRampRgb[wIdx];
          str = pal.woolRamp[wIdx];
        }
      } else {
        var dimT = centerDimTier[idx];
        var lift = clamp(clothSheen * 0.72 + pr * 0.36, 0, 1);
        var st;
        if (role === ROLE_ARGYLE_ALT) {
          if (pr > 0.20) {
            var atIdx = clamp(Math.round(pr * 0.85 * (pal.touchRamp.length - 1)), 0, pal.touchRamp.length - 1);
            rgb = pal.touchRampRgb[atIdx];
            str = pal.touchRamp[atIdx];
          } else {
            var aSlub = baseSlub[idx] * 0.12;
            var aTone = clamp(0.22 + clothSheen * 0.56 + aSlub, 0, 1);
            st = clamp(Math.round(aTone * 6.5), 0, 7);
            str = pal.argyleAltRamps[dimT][st];
            rgb = pal.argyleAltRampsRgb[dimT][st];
          }
        } else if (role === ROLE_CREAM) {
          st = clamp(Math.round(3 + lift * 4), 0, 7);
          str = pal.creamRamps[dimT][st];
          rgb = pal.creamRampsRgb[dimT][st];
        } else if (role === ROLE_FROST) {
          st = clamp(Math.round(2.5 + lift * 4.5), 0, 7);
          str = pal.frostRamps[dimT][st];
          rgb = pal.frostRampsRgb[dimT][st];
        } else if (role === ROLE_ICE) {
          st = clamp(Math.round(3 + lift * 4), 0, 7);
          str = pal.iceRamps[dimT][st];
          rgb = pal.iceRampsRgb[dimT][st];
        } else if (role === ROLE_PINE_DEEP) {
          st = clamp(Math.round(2 + lift * 4.5), 0, 7);
          str = pal.pineDeepRamps[dimT][st];
          rgb = pal.pineDeepRampsRgb[dimT][st];
        } else if (role === ROLE_PINE_BRIGHT) {
          st = clamp(Math.round(2.5 + lift * 4.5), 0, 7);
          str = pal.pineBrightRamps[dimT][st];
          rgb = pal.pineBrightRampsRgb[dimT][st];
        } else if (role === ROLE_TRUNK) {
          st = clamp(Math.round(2.5 + lift * 4.2), 0, 7);
          str = pal.trunkRamps[dimT][st];
          rgb = pal.trunkRampsRgb[dimT][st];
        } else if (role === ROLE_PINK_BTN) {
          st = clamp(Math.round(3 + lift * 4), 0, 7);
          str = pal.pinkBtnRamps[dimT][st];
          rgb = pal.pinkBtnRampsRgb[dimT][st];
        } else if (role === ROLE_GOLD) {
          var gFlicker = 0.5 + 0.5 * Math.sin(tTwinkle * 0.85 + c * 0.62 + r * 0.88);
          st = clamp(Math.round(3 + (gFlicker * 0.60 + lift * 0.40) * 4), 0, 7);
          str = pal.goldRamps[dimT][st];
          rgb = pal.goldRampsRgb[dimT][st];
        } else if (role === ROLE_RUBY) {
          st = clamp(Math.round(3 + lift * 4), 0, 7);
          str = pal.rubyRamps[dimT][st];
          rgb = pal.rubyRampsRgb[dimT][st];
        } else if (role === ROLE_SKY) {
          st = clamp(Math.round(3 + lift * 4), 0, 7);
          str = pal.skyRamps[dimT][st];
          rgb = pal.skyRampsRgb[dimT][st];
        } else if (role === ROLE_CARROT) {
          st = clamp(Math.round(3 + lift * 4), 0, 7);
          str = pal.carrotRamps[dimT][st];
          rgb = pal.carrotRampsRgb[dimT][st];
        } else if (role === ROLE_TREE_LIGHT) {
          var tlWave = 0.5 + 0.5 * Math.sin(simTime * 2.5 + c * 1.13 + r * 0.89 + baseSlub[idx] * 3.8);
          var tlPulse = tlWave * tlWave;
          var tlIdx = baseMac[idx] & 3;
          st = clamp(Math.round(1.5 + tlPulse * 5.8 + pr * 1.1), 0, 7);
          str = pal.treeLightRamps[tlIdx][st];
          rgb = pal.treeLightRampsRgb[tlIdx][st];
        } else if (role === ROLE_RIB_B) {
          st = clamp(Math.round(3 + lift * 4), 0, 7);
          str = pal.ribRamps[dimT][st];
          rgb = pal.ribRampsRgb[dimT][st];
        } else {
          // ROLE_MAC_JEWEL: gentle harmonic fairy-light twinkle
          var hPhase = c * 0.52 + r * 1.08 - tTwinkle;
          var tw = 0.5 + 0.5 * Math.sin(hPhase);
          var tw2 = 0.5 + 0.5 * Math.sin(hPhase * 0.5 + baseSlub[idx] * 3.0);
          var sparkle = tw * tw * (0.65 + 0.35 * tw2);
          st = clamp(Math.round(5 + sparkle * 3.8 + pr * 1.1), 5, 9);
          str = pal.macRampsByDim[dimT][baseMac[idx]][st];
          rgb = pal.macRampsByDimRgb[dimT][baseMac[idx]][st];
        }
      }

      baseScratch[0] = rgb;
      baseScratch[1] = str;
      baseScratch[2] = ch;
      return baseScratch;
    }

    // -----------------------------------------------------------------------
    // Public API Methods
    // -----------------------------------------------------------------------
    function resize(w, h, newDpr) {
      width = Math.max(1, w || 960);
      height = Math.max(1, h || 600);
      dpr = Math.max(1, newDpr || 1);

      var newCols = Math.max(20, Math.floor(width / CELL_W));
      var newRows = Math.max(20, Math.floor(height / CELL_H));
      offsetX = (width - (newCols - 1) * CELL_W) * 0.5;
      offsetY = (height - (newRows - 1) * CELL_H) * 0.5;

      if (newCols !== cols || newRows !== rows) {
        allocateGrid(newCols, newRows);
      }
      rebuildWoolTile();
    }

    function setPalette(mode) {
      var next = normalizePaletteForMode(mode, modeId);
      if (next !== paletteMode) {
        paletteMode = next;
        pal = COMPILED_PALETTES[paletteMode];
        rebuildWoolTile();
      }
    }

    function setMode(nextModeId) {
      var next = VALID_MODES[nextModeId] ? nextModeId : 'santa-night';
      var clampedPal = normalizePaletteForMode(paletteMode, next);
      var palChanged = clampedPal !== paletteMode;
      if (palChanged) {
        paletteMode = clampedPal;
        pal = COMPILED_PALETTES[paletteMode];
        rebuildWoolTile();
      }

      if (next !== modeId || totalCells === 0) {
        modeId = next;
        clearDragTrails();
        clearFallingSnow();
        if (!isSantaNightMode()) {
          // NEVER leave Santa or Meteors lingering in jumbo-argyle!
          clearSantaCompletely();
          clearMeteorsCompletely();
        } else {
          if (!santa.active && !meteorShower.active && idleSchedule.timer > 3.6) {
            idleSchedule.timer = 2.8;
          }
        }
        if (totalCells > 0) {
          populatePatternBuffers();
        }
      }
    }

    function setTreeSize(sizeId) {
      var next = VALID_TREE_SIZES[sizeId] ? sizeId : 'big';
      if (next !== treeSize) {
        treeSize = next;
        if (totalCells > 0 && isSantaNightMode()) {
          populatePatternBuffers();
          meteorShower.maxSkyRow = getMeteorSkyLimitRow();
          if (santa.active) {
            var maxSkyRow = Math.max(2, getForestTopRow() - SANTA_H - 2);
            if (santa.row > maxSkyRow) {
              santa.row = maxSkyRow;
            }
          }
        }
      }
    }

    function triggerSanta() {
      if (!isSantaNightMode()) return;
      if (totalCells === 0) {
        resize(
          (canvas && (canvas.clientWidth || canvas.width)) || 960,
          (canvas && (canvas.clientHeight || canvas.height)) || 600,
          (typeof window !== 'undefined' && window.devicePixelRatio) || 1
        );
      }
      launchSanta();
    }

    function triggerMeteors() {
      if (!isSantaNightMode()) return;
      if (totalCells === 0) {
        resize(
          (canvas && (canvas.clientWidth || canvas.width)) || 960,
          (canvas && (canvas.clientHeight || canvas.height)) || 600,
          (typeof window !== 'undefined' && window.devicePixelRatio) || 1
        );
      }
      launchMeteors();
    }

    function getTheme() {
      var t = modeId === 'jumbo-argyle' ? pal.argyleTheme : pal.theme;
      return {
        bg: t.bg,
        textColor: t.textColor,
        textShadow: t.textShadow,
        isLight: t.isLight
      };
    }

    function getMode() {
      return modeId;
    }

    function getPalette() {
      return paletteMode;
    }

    function pointerMove(x, y) {
      var wasActive = pointerActive;
      pointerActive = true;
      var mvx = wasActive ? (x - ptrX) : 0;
      var mvy = wasActive ? (y - ptrY) : 0;
      prevPtrX = wasActive ? ptrX : x;
      prevPtrY = wasActive ? ptrY : y;
      ptrX = x;
      ptrY = y;

      var dist = Math.hypot(mvx, mvy);
      var steps = Math.min(6, Math.max(1, Math.ceil(dist / 22)));
      for (var s = 1; s <= steps; s++) {
        var f = s / steps;
        brushFabric(
          lerp(prevPtrX, ptrX, f),
          lerp(prevPtrY, ptrY, f),
          mvx / steps,
          mvy / steps
        );
      }

      // Hover-over-trees cozy wobble + powdery snowfall WITHOUT needing to click!
      if (isSantaNightMode() && pineTrees.length > 0) {
        disturbTreesAtPointer(x, y, mvx, mvy);
      }

      if (pointerDownFlag) {
        var col = pxToCol(x);
        var row = pxToRow(y);
        if (col !== lastDragCol || row !== lastDragRow) {
          if (lastDragCol >= 0) {
            traceDragLine(lastDragCol, lastDragRow, col, row);
          } else if (isSantaNightMode()) {
            stampShootingStarCell(col, row);
          } else {
            stitchEmbroideryCell(col, row);
          }
          lastDragCol = col;
          lastDragRow = row;
        }
      }
    }

    function pointerDown(x, y) {
      pointerActive = true;
      pointerDownFlag = true;
      ptrX = x;
      ptrY = y;
      prevPtrX = x;
      prevPtrY = y;

      var col = pxToCol(x);
      var row = pxToRow(y);
      lastDragCol = col;
      lastDragRow = row;

      spawnBloom(col, row);
    }

    function pointerUp() {
      pointerDownFlag = false;
      lastDragCol = -1;
      lastDragRow = -1;
    }

    function step(dt) {
      var h = clamp(dt || 0.016, 0.001, 0.05);
      simTime += h;

      // 1. Advance Soft Whisper outward-fading click ripples
      ripDispX.fill(0);
      ripDispY.fill(0);
      ripLift.fill(0);

      for (var ri = 0; ri < MAX_RIPPLES; ri++) {
        var rp = ripples[ri];
        if (!rp.active) continue;
        rp.age += h;
        var t = rp.age / rp.maxAge;
        if (t >= 1.0) {
          rp.active = false;
          continue;
        }

        var eased = 1.0 - Math.pow(1.0 - t, 3.0);
        var curR = eased * rp.maxRadius;

        var envIn = smoothstep(0.0, 0.08, t);
        var envOut = Math.pow(1.0 - t, 1.6);
        var env = envIn * envOut;

        var sigma = rp.sigmaStart + t * rp.sigmaGrow;
        var bandCut = sigma * 2.5;
        var outerR = curR + bandCut;
        var innerR = Math.max(0, curR - bandCut);
        var outerR2 = outerR * outerR;
        var innerR2 = innerR * innerR;
        var invSigma2 = 1.0 / (sigma * sigma);

        var minC = clamp(Math.floor((rp.x - outerR - offsetX) / CELL_W), 0, cols - 1);
        var maxC = clamp(Math.ceil((rp.x + outerR - offsetX) / CELL_W), 0, cols - 1);
        var minR = clamp(Math.floor((rp.y - outerR - offsetY) / CELL_H), 0, rows - 1);
        var maxR = clamp(Math.ceil((rp.y + outerR - offsetY) / CELL_H), 0, rows - 1);

        var nudgeAmp = rp.nudge * env;
        var tintAmp = rp.tint * env;

        for (var r = minR; r <= maxR; r++) {
          var cy = offsetY + r * CELL_H;
          var dy = cy - rp.y;
          var dy2 = dy * dy;
          var rowBase = r * cols;

          for (var c = minC; c <= maxC; c++) {
            var cx = offsetX + c * CELL_W;
            var dx = cx - rp.x;
            var d2 = dx * dx + dy2;
            if (d2 > outerR2 || d2 < innerR2) continue;

            var dist = Math.sqrt(d2);
            var delta = dist - curR;
            var bell = Math.exp(-(delta * delta) * invSigma2);
            if (bell < 0.015) continue;

            var idx = rowBase + c;
            var invD = dist > 0.5 ? 1.0 / dist : 0;

            ripDispX[idx] += dx * invD * nudgeAmp * bell;
            ripDispY[idx] += dy * invD * nudgeAmp * bell;

            var lVal = tintAmp * bell;
            if (lVal > ripLift[idx]) ripLift[idx] = lVal;
          }
        }
      }

      // 2. Integrate calmer, slower overdamped cashmere hover-brush spring physics
      var stiffness = 38.0;
      var damping = 16.5;
      var pressDecay = Math.exp(-2.0 * h);
      var maxDisp = 1.9;

      for (var i = 0; i < totalCells; i++) {
        var dx = dispX[i];
        var dy = dispY[i];
        var vx = velX[i];
        var vy = velY[i];
        var pr = press[i];

        if (dx !== 0 || dy !== 0 || vx !== 0 || vy !== 0 || pr !== 0) {
          var ax = -stiffness * dx - damping * vx;
          var ay = -stiffness * dy - damping * vy;
          vx += ax * h;
          vy += ay * h;
          dx += vx * h;
          dy += vy * h;

          if (dx > maxDisp) dx = maxDisp;
          else if (dx < -maxDisp) dx = -maxDisp;
          if (dy > maxDisp) dy = maxDisp;
          else if (dy < -maxDisp) dy = -maxDisp;

          pr *= pressDecay;

          if (
            Math.abs(dx) < 0.01 &&
            Math.abs(dy) < 0.01 &&
            Math.abs(vx) < 0.03 &&
            Math.abs(vy) < 0.03 &&
            pr < 0.004
          ) {
            dispX[i] = 0;
            dispY[i] = 0;
            velX[i] = 0;
            velY[i] = 0;
            press[i] = 0;
          } else {
            dispX[i] = dx;
            dispY[i] = dy;
            velX[i] = vx;
            velY[i] = vy;
            press[i] = pr;
          }
        }
      }

      // 2b. Advance gentle damped pine tree wobble springs & hover-shaken powdery snow!
      if (isSantaNightMode()) {
        var treeStiff = 88.0;  // soft cozy natural frequency
        var treeDamp = 5.4;    // smooth tactile damping
        var maxTreeSway = 1.35;

        for (var ti = 0; ti < pineTrees.length; ti++) {
          var tr = pineTrees[ti];
          if (tr.shakeCooldown > 0) {
            tr.shakeCooldown = Math.max(0, tr.shakeCooldown - h);
          }
          if (tr.sway !== 0 || tr.swayVel !== 0) {
            var tax = -treeStiff * tr.sway - treeDamp * tr.swayVel;
            tr.swayVel += tax * h;
            tr.sway += tr.swayVel * h;
            if (tr.sway > maxTreeSway) {
              tr.sway = maxTreeSway;
              if (tr.swayVel > 0) tr.swayVel *= -0.35;
            } else if (tr.sway < -maxTreeSway) {
              tr.sway = -maxTreeSway;
              if (tr.swayVel < 0) tr.swayVel *= -0.35;
            }
            if (Math.abs(tr.sway) < 0.008 && Math.abs(tr.swayVel) < 0.03) {
              tr.sway = 0;
              tr.swayVel = 0;
            }
          }
        }

        for (var fsi = 0; fsi < MAX_FALLING_SNOW; fsi++) {
          var spSnow = fallingSnow[fsi];
          if (!spSnow.active) continue;
          spSnow.age += h;
          spSnow.y += spSnow.vy * h;
          spSnow.x += (spSnow.vx + Math.sin(spSnow.age * spSnow.flutterFreq + spSnow.phase) * spSnow.flutterAmp) * h;
          if (
            spSnow.y >= spSnow.maxY ||
            spSnow.age >= 7.0 ||
            spSnow.x < -CELL_W ||
            spSnow.x > width + CELL_W
          ) {
            spSnow.active = false;
          }
        }
      }

      // 3. Advance Big Plush 11x11 click charms
      for (var bi = 0; bi < MAX_BLOOMS; bi++) {
        var b = blooms[bi];
        if (!b.active) continue;
        b.age += h;

        var chObj = b.charm;
        var maxRing = chObj.maxBodyRing;

        for (var ring = b.lastRingPopped + 1; ring <= maxRing; ring++) {
          if (b.age >= RING_ENTER[ring]) {
            b.lastRingPopped = ring;
            var items = chObj.items;
            for (var pi = 0; pi < items.length; pi++) {
              var item = items[pi];
              if (item.ring !== ring) continue;
              var tc = b.col + item.dc;
              var trRow = b.row + item.dr;
              if (tc >= 0 && tc < cols && trRow >= 0 && trRow < rows) {
                var tidx = trRow * cols + tc;
                var distR = Math.hypot(item.dc, item.dr) || 1;
                velX[tidx] += (item.dc / distR) * 8;
                velY[tidx] += (item.dr / distR) * 7 + 4;
                press[tidx] = Math.max(press[tidx], 0.35);
              }
            }
          }
        }

        var totalBloomTime = RING_ENTER[maxRing] + b.holdTime + b.exitOffsets[0] + CELL_UNKNIT_DUR + 0.05;
        if (b.age >= totalBloomTime) {
          b.active = false;
        }
      }

      // 4. Advance Silky Meteor Shower + Slim 3-Char Santa Sleigh (ONLY in 'santa-night'!)
      if (isSantaNightMode()) {
        if (meteorShower.active) {
          meteorShower.age += h;
          var mAge = meteorShower.age;
          var maxSkyR = meteorShower.maxSkyRow;

          for (var mi = 0; mi < MAX_METEORS; mi++) {
            var m = meteors[mi];
            if (!m.scheduled) continue;
            var localT = mAge - m.spawnDelay;
            if (localT < 0 || localT > m.life) continue;

            m.x = m.x0 + m.vx * localT;
            m.y = m.y0 + m.vy * localT;

            var intC = Math.round(m.x);
            var intR = Math.round(m.y);
            if ((intC !== m.lastIntC || intR !== m.lastIntR) && intR < maxSkyR) {
              m.lastIntC = intC;
              m.lastIntR = intR;

              if (intC >= 0 && intC < cols && intR >= 0 && intR < maxSkyR) {
                var sparkHash = cellHash(intC * 19 + mi * 7, intR * 23 + meteorShower.showCount);
                spawnMeteorSpark(intC, intR, sparkHash > 0.42, 0.50 + sparkHash * 0.34);
                if (sparkHash > 0.52) {
                  var offR = sparkHash > 0.76 ? -1 : 1;
                  spawnMeteorSpark(intC, intR + offR, sparkHash > 0.60, 0.36 + sparkHash * 0.25);
                }
                var mIdx = intR * cols + intC;
                press[mIdx] = Math.max(press[mIdx], 0.16);
              }
            }
          }

          if (meteorShower.age >= meteorShower.duration) {
            meteorShower.active = false;
            if (!santa.active) {
              idleSchedule.nextShow = 'santa';
              idleSchedule.timer = 8.0;
            }
          }
        }

        for (var msi = 0; msi < MAX_METEOR_SPARKS; msi++) {
          var msp = meteorSparks[msi];
          if (!msp.active) continue;
          msp.age += h;
          if (msp.age >= msp.life) msp.active = false;
        }

        if (santa.active) {
          santa.xCol += santa.speed * h;
          santa.age += h;
          var leadInt = Math.floor(santa.xCol);
          if (leadInt > santa.lastTrailCol) {
            santa.lastTrailCol = leadInt;
            var tailCol = leadInt;
            if (tailCol >= 0 && tailCol < cols) {
              var rOff1 = ((tailCol * 3 + santa.passCount) % 3) + 3;
              var ch1 = (tailCol % 3 === 0) ? '*' : (tailCol % 3 === 1) ? '+' : '·';
              spawnSantaTrailCell(tailCol, santa.row + rOff1, ch1, 1.45 + cellHash(tailCol, 11) * 0.50);
              if ((tailCol & 1) === 0) {
                var rOff2 = ((tailCol + 2) % 2) + 4;
                spawnSantaTrailCell(tailCol, santa.row + rOff2, (tailCol & 2) === 0 ? '·' : '+', 1.15 + cellHash(tailCol, 23) * 0.45);
              }
            }
            // Subtle tactile wool ripple under sleigh golden runner (Row 5)
            var runnerRow = santa.row + 5;
            if (runnerRow >= 0 && runnerRow < rows) {
              var runCol = leadInt + 6;
              if (runCol >= 0 && runCol < cols) {
                var rIdx = runnerRow * cols + runCol;
                velY[rIdx] += 4.5;
                press[rIdx] = Math.max(press[rIdx], 0.24);
              }
            }
          }
          if (santa.xCol > cols + 4) {
            santa.active = false;
            if (!meteorShower.active) {
              idleSchedule.nextShow = 'meteors';
              idleSchedule.timer = 10.0;
            }
          }
        }

        if (!meteorShower.active && !santa.active && totalCells > 0) {
          idleSchedule.timer -= h;
          if (idleSchedule.timer <= 0) {
            if (idleSchedule.nextShow === 'meteors') {
              launchMeteors();
            } else {
              launchSanta();
            }
          }
        }

        for (var sti = 0; sti < MAX_SANTA_TRAIL; sti++) {
          var trs = santaTrail[sti];
          if (!trs.active) continue;
          trs.age += h;
          if (trs.age >= trs.life) trs.active = false;
        }
      } else {
        if (santa.active) clearSantaCompletely();
        if (meteorShower.active) clearMeteorsCompletely();
      }

      // 5. Advance Shooting-Star Golden Drag Trail (for 'santa-night')
      if (hasActiveStarTrail) {
        var anyStarLeft = false;
        for (var si = 0; si < totalCells; si++) {
          if (starTrailKind[si] === 0) continue;
          starTrailAge[si] += h;
          if (starTrailAge[si] >= starTrailLife[si]) {
            starTrailKind[si] = 0;
            starTrailAge[si] = 0;
          } else {
            anyStarLeft = true;
          }
        }
        hasActiveStarTrail = anyStarLeft;
      }

      // 6. Advance drag trailing shimmer sparks (for 'jumbo-argyle')
      for (var dsi = 0; dsi < MAX_DRAG_SPARKS; dsi++) {
        var sp = dragSparks[dsi];
        if (!sp.active) continue;
        sp.age += h;
        if (sp.age >= sp.maxAge) sp.active = false;
      }

      // 7. Advance freehand 6-color rainbow yarn embroidery trail (for 'jumbo-argyle')
      if (hasActiveEmb) {
        var anyLeft = false;
        for (var ei = 0; ei < totalCells; ei++) {
          if (embGlyph[ei] === 0) continue;
          embAge[ei] += h;
          if (embAge[ei] >= embLife[ei]) {
            embGlyph[ei] = 0;
            embAge[ei] = 0;
            press[ei] = Math.max(press[ei], 0.16);
          } else {
            anyLeft = true;
          }
        }
        hasActiveEmb = anyLeft;
      }
    }

    function stampSantaCell(gc, gr, chS, colCode, nosePulse) {
      if (gc < 0 || gc >= cols || gr < 0 || gr >= rows) return;
      var sIdx = gr * cols + gc;
      var sRgb;
      if (colCode === 'N') {
        sRgb = nosePulse > 0.55 ? pal.rudolphNosePeakRgb : pal.rudolphNoseRgb;
      } else if (colCode === 'R') {
        sRgb = pal.sleighRedRgb;
      } else if (colCode === 'B') {
        sRgb = pal.sleighBrightRgb;
      } else if (colCode === 'T') {
        sRgb = pal.santaBrownRgb;
      } else if (colCode === 'Y') {
        sRgb = pal.presentYellowRgb;
      } else if (colCode === 'P') {
        sRgb = pal.presentPinkRgb;
      } else if (colCode === 'D') {
        sRgb = pal.reindeerBodyRgb;
      } else if (colCode === 'A') {
        sRgb = pal.reindeerAntlerRgb;
      } else {
        sRgb = pal.creamRgb;
      }

      ovStamp[sIdx] = frameId;
      ovTag[sIdx] = OV_FG;
      ovChar[sIdx] = chS;
      ovRgb[sIdx] = sRgb;
      ovColor[sIdx] = rgbStr(sRgb[0], sRgb[1], sRgb[2]);
      ovBlend[sIdx] = 1.0;
      ovUseBaseChar[sIdx] = 0;
    }

    function render(ctx) {
      if (totalCells === 0) {
        resize(
          (canvas && (canvas.clientWidth || canvas.width)) || 960,
          (canvas && (canvas.clientHeight || canvas.height)) || 600,
          (typeof window !== 'undefined' && window.devicePixelRatio) || 1
        );
      }

      // 1. Ground fill & Fluffy Interlocking Woven Yarn Tile
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, width, height);

      if (woolTileCanvas && typeof ctx.createPattern === 'function') {
        if (!woolPattern || woolPatternCtx !== ctx) {
          woolPattern = ctx.createPattern(woolTileCanvas, 'repeat');
          woolPatternCtx = ctx;
        }
        if (woolPattern) {
          var tileW = CELL_W * 2;
          var tileH = CELL_H * 2;
          var alignX = ((offsetX - CELL_W * 0.5) % tileW + tileW) % tileW;
          var alignY = ((offsetY - CELL_H * 0.5) % tileH + tileH) % tileH;
          var sc = woolTileScale;
          ctx.save();
          ctx.translate(alignX, alignY);
          if (sc !== 1) ctx.scale(1 / sc, 1 / sc);
          ctx.fillStyle = woolPattern;
          ctx.fillRect(-alignX * sc, -alignY * sc, (width + tileW) * sc, (height + tileH) * sc);
          ctx.restore();
        }
      }

      // 2. Two-Tone Cashmere Argyle Swath Pass — STRICTLY ONLY in 'jumbo-argyle' mode!
      if (modeId === 'jumbo-argyle') {
        var halfW = CELL_W * 0.5;
        var halfH = CELL_H * 0.5;
        var swLastFill = '';
        for (var swR = 0; swR < rows; swR++) {
          var swRowBase = swR * cols;
          var swY = offsetY + swR * CELL_H - halfH;
          var cRun = 0;
          while (cRun < cols) {
            if (baseSwatch[swRowBase + cRun] !== SWATCH_ARGYLE_ALT) {
              cRun++;
              continue;
            }
            var swDim = centerDimTier[swRowBase + cRun];
            var runEnd = cRun + 1;
            while (
              runEnd < cols &&
              baseSwatch[swRowBase + runEnd] === SWATCH_ARGYLE_ALT &&
              centerDimTier[swRowBase + runEnd] === swDim
            ) {
              runEnd++;
            }
            var swFill = pal.argyleAltSwatches[swDim];
            if (swFill !== swLastFill) {
              ctx.fillStyle = swFill;
              swLastFill = swFill;
            }
            ctx.fillRect(offsetX + cRun * CELL_W - halfW, swY, (runEnd - cRun) * CELL_W, CELL_H);
            cRun = runEnd;
          }
        }
      }

      // 3. Stamp Overlay Layers into per-frame stamp buffers
      frameId++;
      if (frameId >= 0x7ffffff0) {
        ovStamp.fill(0);
        frameId = 1;
      }

      // Layer A1: ~40 quiet in-place Cashmere Starlight Twinkles
      var lurexRamps = pal.lurexRamps;
      for (var si = 0; si < shimmerCount; si++) {
        var st = shimmerStars[si];
        var sIdx = st.idx;
        if (sIdx < 0 || sIdx >= totalCells) continue;
        if (embGlyph[sIdx] !== 0 || starTrailKind[sIdx] !== 0 || press[sIdx] > 0.18 || ripLift[sIdx] > 0.08) continue;

        var sWave = 0.5 + 0.5 * Math.sin(simTime * st.speed + st.phase);
        var glint = sWave * sWave * sWave * sWave;
        if (glint < 0.15) continue;

        var maxScale = st.inCenterSafe ? 0.36 : 0.88;
        var lStep = clamp(Math.round(glint * maxScale * 9), 1, 9);
        ovStamp[sIdx] = frameId;
        ovTag[sIdx] = OV_SHIMMER;
        ovChar[sIdx] = (!st.inCenterSafe && glint > 0.86) ? '·' : 'v';
        ovColor[sIdx] = lurexRamps[st.rampIdx][lStep];
        ovBlend[sIdx] = 1.0;
        ovUseBaseChar[sIdx] = 0;
      }

      // Layer A2: Softly glistening Knitted Night Sky Stars (*, +, ·) in 'santa-night' mode!
      if (isSantaNightMode() && nightStarCount > 0) {
        var nRgbList = pal.nightStarRgb;
        for (var ni = 0; ni < nightStarCount; ni++) {
          var ns = nightStars[ni];
          var nIdx = ns.idx;
          if (nIdx < 0 || nIdx >= totalCells) continue;
          if (starTrailKind[nIdx] !== 0 || press[nIdx] > 0.25) continue;

          var nWave = 0.5 + 0.5 * Math.sin(simTime * ns.speed + ns.phase);
          var nTwinkle = 0.22 + 0.78 * (nWave * nWave);
          var nBlend = clamp(nTwinkle * ns.dimScale, 0.14, 0.96);

          ovStamp[nIdx] = frameId;
          ovTag[nIdx] = OV_STAR;
          ovChar[nIdx] = (nWave > 0.28) ? ns.ch : '·';
          ovRgb[nIdx] = nRgbList[ns.colorIdx];
          ovBlend[nIdx] = nBlend;
          ovUseBaseChar[nIdx] = 0;
          if (nBlend >= 0.999) {
            var cN = nRgbList[ns.colorIdx];
            ovColor[nIdx] = rgbStr(cN[0], cN[1], cN[2]);
          }
        }
      }

      // Layer A3: Silky Meteor Shower (staggered diagonal luminous streaks + icy-blue/gold sparks!)
      if (isSantaNightMode()) {
        for (var msi = 0; msi < MAX_METEOR_SPARKS; msi++) {
          var msp = meteorSparks[msi];
          if (!msp.active) continue;
          var mspIdx = msp.row * cols + msp.col;
          if (mspIdx < 0 || mspIdx >= totalCells) continue;
          var mProg = clamp(msp.age / msp.life, 0, 1);
          var mRem = 1.0 - mProg;
          var mTw = 0.70 + 0.30 * Math.sin(simTime * 11.0 + msp.phase);
          var mBlend = clamp(mRem * mRem * mTw * 0.86, 0, 0.86);
          if (mBlend <= 0.03) continue;

          var spRgb = msp.isIce
            ? mixRgb(METEOR_MID_RGB, METEOR_ICE_TAIL_RGB, smoothstep(0.10, 0.75, mProg))
            : mixRgb(METEOR_MID_RGB, METEOR_GOLD_TAIL_RGB, smoothstep(0.05, 0.70, mProg));

          ovStamp[mspIdx] = frameId;
          ovTag[mspIdx] = OV_FG;
          ovChar[mspIdx] = '·';
          ovRgb[mspIdx] = spRgb;
          ovBlend[mspIdx] = mBlend;
          ovUseBaseChar[mspIdx] = mBlend < 0.24 ? 1 : 0;
        }

        if (meteorShower.active) {
          var mAgeNow = meteorShower.age;
          var mSkyMax = meteorShower.maxSkyRow;
          for (var mi = 0; mi < MAX_METEORS; mi++) {
            var m = meteors[mi];
            if (!m.scheduled) continue;
            var localT = mAgeNow - m.spawnDelay;
            if (localT < 0 || localT > m.life) continue;

            var mEnvIn = smoothstep(0, 0.14, localT);
            var mEnvOut = 1.0 - smoothstep(m.life - 0.30, m.life, localT);
            var curX = m.x0 + m.vx * localT;
            var curY = m.y0 + m.vy * localT;
            var skyFade = 1.0 - smoothstep(mSkyMax - 2.6, mSkyMax, curY);
            var mEnv = clamp(mEnvIn * mEnvOut * skyFade, 0, 1);
            if (mEnv <= 0.02) continue;

            var spd = Math.hypot(m.vx, m.vy) || 1;
            var ux = m.vx / spd;
            var uy = m.vy / spd;
            var tailSteps = m.tailLen;

            for (var ts = tailSteps; ts >= 0; ts--) {
              var stepDist = ts * 0.92;
              var tc = Math.round(curX - ux * stepDist);
              var tr = Math.round(curY - uy * stepDist);
              if (tc < 0 || tc >= cols || tr < 0 || tr >= mSkyMax) continue;

              var tIdx = tr * cols + tc;
              var frac = ts / tailSteps;
              var chM;
              var rgbM;
              var bM;
              var useBaseM = 0;

              if (ts === 0) {
                chM = '*';
                rgbM = METEOR_HEAD_RGB;
                bM = clamp(mEnv * 1.05, 0, 1);
              } else if (ts <= 3) {
                chM = '+';
                rgbM = mixRgb(METEOR_HEAD_RGB, METEOR_MID_RGB, ts / 3.2);
                bM = clamp(mEnv * lerp(0.95, 0.68, (ts - 1) / 2.5), 0, 1);
              } else {
                chM = '·';
                var tailT = (frac - 0.32) / 0.68;
                var endRgb = ((ts & 1) === 0) ? METEOR_ICE_TAIL_RGB : METEOR_GOLD_TAIL_RGB;
                rgbM = mixRgb(METEOR_MID_RGB, endRgb, clamp(tailT, 0, 1));
                bM = clamp(mEnv * Math.pow(1.0 - clamp(tailT, 0, 1), 1.35) * 0.68, 0, 0.72);
                if (bM < 0.22) useBaseM = 1;
              }

              if (bM <= 0.03) continue;
              if (ovStamp[tIdx] === frameId && ovTag[tIdx] === OV_FG && ovBlend[tIdx] > bM + 0.05) {
                continue;
              }
              ovStamp[tIdx] = frameId;
              ovTag[tIdx] = OV_FG;
              ovChar[tIdx] = chM;
              ovRgb[tIdx] = rgbM;
              ovBlend[tIdx] = bM;
              ovUseBaseChar[tIdx] = useBaseM;
              if (bM >= 0.999) {
                ovColor[tIdx] = rgbStr(rgbM[0], rgbM[1], rgbM[2]);
              }
            }
          }
        }
      }

      // Layer B1: Shooting-Star Golden Fading Mouse Drag Trail (in 'santa-night')
      if (isSantaNightMode() && hasActiveStarTrail) {
        for (var stIdx = 0; stIdx < totalCells; stIdx++) {
          var sk = starTrailKind[stIdx];
          if (sk === 0) continue;
          var sAge = starTrailAge[stIdx];
          var sLife = starTrailLife[stIdx];
          var stProg = clamp(sAge / sLife, 0, 1);
          var stRem = 1.0 - stProg;
          if (stRem <= 0.02) continue;

          var stCh;
          var stRgb;
          var stBlend;
          var stUseBase = 0;

          if (sk === 1) {
            if (stProg < 0.22) {
              stCh = '*';
              stRgb = mixRgb(SHOOTING_STAR_HEAD, SHOOTING_STAR_MID, stProg / 0.22);
              stBlend = 1.0;
            } else if (stProg < 0.56) {
              stCh = '+';
              stRgb = mixRgb(SHOOTING_STAR_MID, SHOOTING_STAR_TAIL, (stProg - 0.22) / 0.34);
              stBlend = lerp(1.0, 0.78, (stProg - 0.22) / 0.34);
            } else if (stProg < 0.84) {
              stCh = '·';
              stRgb = SHOOTING_STAR_TAIL;
              stBlend = lerp(0.78, 0.28, (stProg - 0.56) / 0.28);
            } else {
              stCh = '·';
              stRgb = SHOOTING_STAR_TAIL;
              stBlend = lerp(0.28, 0.0, (stProg - 0.84) / 0.16);
              stUseBase = 1;
            }
          } else {
            var gVar = starTrailGlyph[stIdx];
            var twSpark = 0.72 + 0.28 * Math.sin(simTime * 12.0 + stIdx * 0.7);
            stCh = stProg < 0.42 ? (gVar === 0 ? '*' : (gVar === 2 ? '\'' : '·')) : '·';
            stRgb = stProg < 0.30 ? SHOOTING_STAR_HEAD : SHOOTING_STAR_MID;
            stBlend = clamp(stRem * stRem * twSpark * 0.95, 0, 0.95);
            stUseBase = stBlend < 0.32 ? 1 : 0;
          }

          if (stBlend <= 0.02) continue;
          ovStamp[stIdx] = frameId;
          ovTag[stIdx] = OV_FG;
          ovChar[stIdx] = stCh;
          ovRgb[stIdx] = stRgb;
          ovBlend[stIdx] = stBlend;
          ovUseBaseChar[stIdx] = stUseBase;
          if (stBlend >= 0.999) {
            ovColor[stIdx] = rgbStr(stRgb[0], stRgb[1], stRgb[2]);
          }
        }
      }

      // Layer B2: Drag trailing shimmer sparks (in 'jumbo-argyle')
      if (!isSantaNightMode()) {
        for (var dsi = 0; dsi < MAX_DRAG_SPARKS; dsi++) {
          var sp = dragSparks[dsi];
          if (!sp.active) continue;
          var spIdx = sp.row * cols + sp.col;
          if (embGlyph[spIdx] !== 0) continue;
          var spT = clamp(1 - sp.age / sp.maxAge, 0, 1);
          if (spT <= 0.04) continue;
          ovStamp[spIdx] = frameId;
          ovTag[spIdx] = OV_FG;
          ovChar[spIdx] = sp.ch;
          ovRgb[spIdx] = pal.sparkleRgb;
          ovBlend[spIdx] = spT;
          ovUseBaseChar[spIdx] = spT < 0.45 ? 1 : 0;
          if (spT >= 0.999) {
            ovColor[spIdx] = rgbStr(pal.sparkleRgb[0], pal.sparkleRgb[1], pal.sparkleRgb[2]);
          }
        }
      }

      // Layer C & D: Santa Magical Gold Stardust Trail + Slim 3-Char Santa & Reindeer
      // STRICTLY gated to 'santa-night' (NEVER rendered in 'jumbo-argyle'!)
      var rudolphHaloX = -1;
      var rudolphHaloY = -1;
      var nosePulse = 0.5 + 0.5 * Math.sin(simTime * 7.5);
      if (isSantaNightMode()) {
        for (var sti = 0; sti < MAX_SANTA_TRAIL; sti++) {
          var trs = santaTrail[sti];
          if (!trs.active) continue;
          var trIdx = trs.row * cols + trs.col;
          var rem = trs.life - trs.age;
          var tw = 0.5 + 0.5 * Math.sin(simTime * 5.2 + trs.phase);
          var trailRgb = tw > 0.55 ? pal.sparkleRgb : pal.goldRgb;
          var blend = 1.0;
          var useBase = 0;
          if (trs.age < 0.08) {
            blend = clamp(trs.age / 0.08, 0.25, 1.0);
          } else if (rem < 0.46) {
            blend = clamp(rem / 0.46, 0, 1);
            if (blend < 0.48) useBase = 1;
          }
          if (blend <= 0.03) continue;
          var tCh = rem < 0.65 && trs.ch === '*' ? '+' : (rem < 0.35 ? '·' : trs.ch);
          ovStamp[trIdx] = frameId;
          ovTag[trIdx] = OV_FG;
          ovChar[trIdx] = tCh;
          ovRgb[trIdx] = trailRgb;
          ovBlend[trIdx] = blend;
          ovUseBaseChar[trIdx] = useBase;
          if (blend >= 0.999) {
            ovColor[trIdx] = rgbStr(trailRgb[0], trailRgb[1], trailRgb[2]);
          }
        }

        if (santa.active) {
          var baseCol = Math.round(santa.xCol);
          var gallopPhase = Math.floor(santa.age * 6.0) & 3;
          var waveArmCh = Math.sin(santa.age * 7.2) >= 0 ? '/' : '-';

          var noseColAbs = baseCol + RUDOLPH_NOSE_COL;
          var noseRowAbs = santa.row + RUDOLPH_NOSE_ROW;
          if (noseColAbs >= 0 && noseColAbs < cols && noseRowAbs >= 0 && noseRowAbs < rows) {
            rudolphHaloX = offsetX + noseColAbs * CELL_W;
            rudolphHaloY = offsetY + noseRowAbs * CELL_H;

            // Softly illuminate surrounding knit stitches around Rudolph's glowing '@' nose
            var glowBase = 0.24 + nosePulse * 0.16;
            for (var ndr = -1; ndr <= 1; ndr++) {
              var ngr = noseRowAbs + ndr;
              if (ngr < 0 || ngr >= rows) continue;
              for (var ndc = -2; ndc <= 2; ndc++) {
                if (ndr === 0 && ndc === 0) continue;
                var ngc = noseColAbs + ndc;
                if (ngc < 0 || ngc >= cols) continue;
                var nDist = Math.hypot(ndc * 0.85, ndr * 1.15);
                if (nDist > 2.15) continue;
                var nIdxG = ngr * cols + ngc;
                if (ovStamp[nIdxG] === frameId && ovTag[nIdxG] === OV_FG) continue;
                var nFall = (1.0 - nDist / 2.25) * glowBase;
                ovStamp[nIdxG] = frameId;
                ovTag[nIdxG] = OV_FG;
                ovChar[nIdxG] = baseChar[nIdxG];
                ovRgb[nIdxG] = pal.rudolphNosePeakRgb;
                ovBlend[nIdxG] = nFall;
                ovUseBaseChar[nIdxG] = 1;
              }
            }
          }

          // Stamp 6-row Slim 3-Char Santa + 2-layer symmetrical sleigh + presents + 2 reindeer
          for (var sr = 0; sr < SANTA_H; sr++) {
            var gr = santa.row + sr;
            if (gr < 0 || gr >= rows) continue;
            var chLine = SANTA_BASE_CHARS[sr];
            var colLine = SANTA_BASE_COLS[sr];

            for (var sc = 0; sc < SANTA_W; sc++) {
              var colCode = colLine.charAt(sc);
              if (colCode === '.' || colCode === ' ') continue;
              var chS = chLine.charAt(sc);
              stampSantaCell(baseCol + sc, gr, chS, colCode, nosePulse);
            }
          }

          // Stamp Santa's waving arm ('/' <-> '-') at col 13 beside his '·u·' face!
          stampSantaCell(baseCol + SANTA_WAVE_COL, santa.row + SANTA_WAVE_ROW, waveArmCh, 'R', nosePulse);

          // Stamp 4-phase galloping reindeer legs on Row 4 directly under both reindeer bodies!
          var legRowAbs = santa.row + SANTA_LEGS_ROW;
          if (legRowAbs >= 0 && legRowAbs < rows) {
            var legChars = SANTA_LEG_PHASES_CHARS[gallopPhase];
            var legCols = SANTA_LEG_PHASES_COLS[gallopPhase];
            for (var lc = 0; lc < legChars.length; lc++) {
              var lCol = legCols.charAt(lc);
              if (lCol === '.' || lCol === ' ') continue;
              var lCh = legChars.charAt(lc);
              stampSantaCell(baseCol + SANTA_LEGS_COL_START + lc, legRowAbs, lCh, lCol, nosePulse);
            }
          }
        }
      }

      // Layer E: 5 High-Contrast Solid-Color 11x11 Click Charms
      // CRITICAL Z-ORDER: Sort active blooms by spawnSeq ascending (oldest first -> newest last)
      activeBloomsScratch.length = 0;
      for (var bi = 0; bi < MAX_BLOOMS; bi++) {
        if (blooms[bi].active) {
          activeBloomsScratch.push(blooms[bi]);
        }
      }
      if (activeBloomsScratch.length > 1) {
        activeBloomsScratch.sort(function (a, b) { return a.spawnSeq - b.spawnSeq; });
      }

      for (var abi = 0; abi < activeBloomsScratch.length; abi++) {
        var b = activeBloomsScratch[abi];
        var chObj = b.charm;
        var items = chObj.items;
        var maxRing = chObj.maxBodyRing;
        var sparkleRing = chObj.sparkleRing;
        var forceGold = chObj.forceWarmGold;
        var holdEnd = RING_ENTER[maxRing] + b.holdTime;
        var pulse = 0.5 + 0.5 * Math.sin(b.age * 2.8);

        for (var pi = 0; pi < items.length; pi++) {
          var item = items[pi];
          var tc = b.col + item.dc;
          var tr = b.row + item.dr;
          if (tc < 0 || tc >= cols || tr < 0 || tr >= rows) continue;

          var enterStart = RING_ENTER[item.ring];
          if (b.age < enterStart) continue;

          var tidx = tr * cols + tc;

          if (item.ring === sparkleRing) {
            var spAge = b.age - enterStart;
            var spDur = 0.34;
            if (spAge > spDur) continue;
            var spFade = 1 - spAge / spDur;
            var spGlow = spAge < 0.05 ? 1.0 : spFade * spFade;
            if (spGlow <= 0.04) continue;
            var spRgb = forceGold
              ? (spAge < 0.05 ? pal.charmRgb.goldBright : pal.goldRgb)
              : (spAge < 0.05 ? pal.flashRgb : pal.sparkleRgb);
            ovStamp[tidx] = frameId;
            ovTag[tidx] = OV_FG;
            ovChar[tidx] = item.ch;
            ovRgb[tidx] = spRgb;
            ovBlend[tidx] = spGlow;
            ovUseBaseChar[tidx] = spGlow < 0.40 ? 1 : 0;
            if (spGlow >= 0.999) {
              ovColor[tidx] = rgbStr(spRgb[0], spRgb[1], spRgb[2]);
            }
            continue;
          }

          var cellExitStart = holdEnd + b.exitOffsets[item.ring] + item.jitter;
          if (b.age >= cellExitStart + CELL_UNKNIT_DUR) continue;

          var blendAmt = 1.0;
          var useBaseCh = 0;
          var popFlash = false;

          if (b.age < enterStart + CELL_ENTER_DUR) {
            var enT = clamp((b.age - enterStart) / CELL_ENTER_DUR, 0, 1);
            blendAmt = smoothstep(0, 1, enT);
            useBaseCh = enT < 0.30 ? 1 : 0;
            popFlash = (b.age - enterStart) < 0.028;
          } else if (b.age > cellExitStart) {
            var exT = clamp((b.age - cellExitStart) / CELL_UNKNIT_DUR, 0, 1);
            blendAmt = 1.0 - smoothstep(0, 1, exT);
            useBaseCh = exT >= 0.52 ? 1 : 0;
          }
          if (blendAmt <= 0.02) continue;

          if (item.ring === 0 && b.age < 0.068) {
            var r0Rgb = forceGold ? pal.charmRgb.goldBright : pal.flashRgb;
            ovStamp[tidx] = frameId;
            ovTag[tidx] = OV_FG;
            ovChar[tidx] = b.age < 0.034 ? '*' : item.ch;
            ovRgb[tidx] = r0Rgb;
            ovColor[tidx] = rgbStr(r0Rgb[0], r0Rgb[1], r0Rgb[2]);
            ovBlend[tidx] = 1.0;
            ovUseBaseChar[tidx] = 0;
            continue;
          }

          var cRgb = (popFlash && item.ring <= 2)
            ? (forceGold ? pal.charmRgb.goldCore : pal.sparkleRgb)
            : resolveCharmKindRgb(item.kind, pulse);

          if (ovStamp[tidx] === frameId && ovTag[tidx] === OV_FG && blendAmt < 0.999 && ovRgb[tidx]) {
            var blendedRgb = mixRgb(ovRgb[tidx], cRgb, blendAmt);
            var combinedBlend = Math.max(ovBlend[tidx], blendAmt);
            ovRgb[tidx] = blendedRgb;
            ovBlend[tidx] = combinedBlend;
            if (!useBaseCh) {
              ovChar[tidx] = item.ch;
              ovUseBaseChar[tidx] = 0;
            }
            if (combinedBlend >= 0.999) {
              ovColor[tidx] = rgbStr(blendedRgb[0], blendedRgb[1], blendedRgb[2]);
            }
          } else {
            ovStamp[tidx] = frameId;
            ovTag[tidx] = OV_FG;
            ovChar[tidx] = item.ch;
            ovRgb[tidx] = cRgb;
            ovBlend[tidx] = blendAmt;
            ovUseBaseChar[tidx] = useBaseCh;
            if (blendAmt >= 0.999) {
              ovColor[tidx] = rgbStr(cRgb[0], cRgb[1], cRgb[2]);
            }
          }
        }
      }

      // 4. Rudolph's Soft Warm Ruby-Red Nose Halo
      if (rudolphHaloX >= 0 && typeof ctx.createRadialGradient === 'function') {
        var haloR = 17 + nosePulse * 5;
        var grad = ctx.createRadialGradient(rudolphHaloX, rudolphHaloY, 1.5, rudolphHaloX, rudolphHaloY, haloR);
        grad.addColorStop(0, rgbaStr(255, 38, 61, 0.44 + nosePulse * 0.16));
        grad.addColorStop(0.45, rgbaStr(255, 64, 82, 0.18 + nosePulse * 0.08));
        grad.addColorStop(1, 'rgba(255, 38, 61, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(rudolphHaloX, rudolphHaloY, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Configure crisp monospace typography ONCE per frame
      ctx.font = FONT_SPEC;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Periodic serene Wool Breath Ripple (~6.5s interval)
      var breathCycle = simTime % 6.5;
      var breathActive = breathCycle < 3.0;
      var breathFront = -0.35 + (breathCycle / 3.0) * 2.65;
      var breathEnv = breathActive ? Math.sin((breathCycle / 3.0) * Math.PI) : 0;

      var invCols = 1 / Math.max(1, cols);
      var invRows = 1 / Math.max(1, rows);

      // 6. Fluffy Knit Wool Yarn Shadow Pair Pass
      ctx.fillStyle = pal.woolGroove;
      for (var sr0 = 0; sr0 < rows; sr0++) {
        var syBase = offsetY + sr0 * CELL_H;
        var sRowBase = sr0 * cols;
        var sny = sr0 * invRows;
        for (var sc0 = 0; sc0 < cols; sc0++) {
          var sIdx0 = sRowBase + sc0;
          var r0 = baseRole[sIdx0];
          if (r0 !== ROLE_WOOL && r0 !== ROLE_ARGYLE_ALT) continue;
          if ((ovStamp[sIdx0] === frameId && ovBlend[sIdx0] > 0.5) || embGlyph[sIdx0] !== 0) continue;

          var bLift0 = 0;
          if (breathActive) {
            var bd0 = (sc0 * invCols * 1.12 + sny * 0.88) - breathFront;
            var bg0 = Math.exp(-(bd0 * bd0) * 12.0) * breathEnv;
            if (bg0 > 0.01) bLift0 = -0.75 * bg0;
          }
          var sx = offsetX + sc0 * CELL_W + dispX[sIdx0] + ripDispX[sIdx0] + 0.75;
          var sy = syBase + dispY[sIdx0] + ripDispY[sIdx0] + bLift0 + 0.95;
          var sCh = (r0 === ROLE_ARGYLE_ALT) ? 'u' : 'v';
          ctx.fillText(sCh, sx, sy);
        }
      }

      // 7. Main Crisp Stitch Pass (with grounded gentle tree wobble!)
      var rippleTintRgb = pal.rippleTintRgb;
      var macRampsRgbFull = pal.macRampsRgb;
      var lastFill = '';
      var tWave = simTime * 0.26;
      var tTwinkle = simTime * 1.95;
      var isNightNow = isSantaNightMode();

      for (var r = 0; r < rows; r++) {
        var yBase = offsetY + r * CELL_H;
        var rowBase = r * cols;
        var ny = r * invRows;
        var rowDiag = ny * 3.4;

        for (var c = 0; c < cols; c++) {
          var idx = rowBase + c;
          var xBase = offsetX + c * CELL_W;
          var nx = c * invCols;
          var ch;
          var fill;
          var breathLiftY = 0;
          var breathSheen = 0;

          if (breathActive) {
            var bDist = (nx * 1.12 + ny * 0.88) - breathFront;
            var bGauss = Math.exp(-(bDist * bDist) * 12.0) * breathEnv;
            if (bGauss > 0.01) {
              breathSheen = bGauss * 0.30;
              breathLiftY = -0.75 * bGauss;
            }
          }

          var rLift = ripLift[idx];
          var hasOv = (ovStamp[idx] === frameId);
          var tag = hasOv ? ovTag[idx] : OV_NONE;
          var ovB = hasOv ? ovBlend[idx] : 0;
          var isSolidFg = (hasOv && tag === OV_FG && ovB >= 0.999);

          if (isSolidFg) {
            ch = ovChar[idx];
            fill = ovColor[idx] || rgbStr(ovRgb[idx][0], ovRgb[idx][1], ovRgb[idx][2]);
          } else {
            var diag = nx * 4.0 + rowDiag - tWave;
            var rawSheen = 0.5 + 0.5 * Math.sin(diag);
            var clothSheen = clamp(rawSheen * rawSheen * (3 - 2 * rawSheen) + breathSheen, 0, 1);

            var pr = press[idx];
            var baseInfo = resolveBaseCell(idx, c, r, clothSheen, pr, tTwinkle);
            var baseRgb = baseInfo[0];
            var baseStr = baseInfo[1];
            var baseGlyph = baseInfo[2];

            if (hasOv && tag === OV_FG) {
              ch = ovUseBaseChar[idx] ? baseGlyph : ovChar[idx];
              fill = mixRgbStr(baseRgb, ovRgb[idx], ovB);
            } else if (hasOv && tag === OV_STAR) {
              ch = ovChar[idx];
              fill = mixRgbStr(baseRgb, ovRgb[idx], ovB);
            } else {
              var eg = embGlyph[idx];
              if (eg !== 0) {
                var age = embAge[idx];
                var life = embLife[idx];
                var rem = life - age;
                var fade = 1.0;
                if (age < 0.07) {
                  fade = clamp(age / 0.07, 0.35, 1.0);
                } else if (rem < 0.65) {
                  fade = clamp(rem / 0.65, 0, 1);
                }
                ch = rem < 0.32 ? baseGlyph : (rem < 0.50 ? EMB_FADE_GLYPHS[eg] : EMB_GLYPHS[eg]);
                var embRgb;
                if (age < 0.08) {
                  embRgb = pal.sparkleRgb;
                } else {
                  var shimmerBoost = 0.5 + 0.5 * Math.sin(simTime * 3.2 + c * 0.45 + r * 0.35);
                  var mStep = clamp(5 + Math.round((shimmerBoost * 0.65 + clothSheen * 0.35) * 3.4), 5, 9);
                  embRgb = macRampsRgbFull[embColor[idx]][mStep];
                }
                fill = fade >= 0.99
                  ? rgbStr(embRgb[0], embRgb[1], embRgb[2])
                  : mixRgbStr(baseRgb, embRgb, fade);
              } else if (hasOv && tag === OV_SHIMMER) {
                ch = ovChar[idx];
                fill = ovColor[idx];
              } else {
                ch = baseGlyph;
                if (rLift > 0.008) {
                  fill = mixRgbStr(baseRgb, rippleTintRgb, rLift);
                } else {
                  fill = baseStr;
                }
              }
            }
          }

          if (fill !== lastFill) {
            ctx.fillStyle = fill;
            lastFill = fill;
          }

          var treeSwayX = 0;
          if (isNightNow && !(hasOv && tag === OV_FG)) {
            var tSlot = cellTreeIdx[idx];
            if (tSlot >= 0) {
              var trSway = pineTrees[tSlot].sway;
              if (trSway !== 0) {
                treeSwayX = trSway * cellTreeHeightFrac[idx];
              }
            }
          }

          var drawX = xBase + dispX[idx] + ripDispX[idx] + treeSwayX;
          var drawY = yBase + dispY[idx] + ripDispY[idx] + breathLiftY;
          ctx.fillText(ch, drawX, drawY);
        }
      }

      // 8. Hover-Shaken Powdery White ASCII Snowflakes drifting over wool & trees (ONLY in 'santa-night')
      if (isNightNow) {
        for (var fsi = 0; fsi < MAX_FALLING_SNOW; fsi++) {
          var pSnow = fallingSnow[fsi];
          if (!pSnow.active) continue;

          var fadeIn = smoothstep(0.0, 0.08, pSnow.age);
          var fadeOut = 1.0;
          if (pSnow.y > pSnow.hemFadeStartY) {
            fadeOut = 1.0 - smoothstep(pSnow.hemFadeStartY, pSnow.maxY, pSnow.y);
          }
          var alpha = fadeIn * fadeOut * (pSnow.bright ? 0.96 : 0.84);
          if (alpha <= 0.02) continue;

          var sCol = pSnow.bright ? FALLING_SNOW_BRIGHT : FALLING_SNOW_SOFT;
          var snowFill = rgbaStr(sCol[0], sCol[1], sCol[2], alpha);
          if (snowFill !== lastFill) {
            ctx.fillStyle = snowFill;
            lastFill = snowFill;
          }
          ctx.fillText(pSnow.ch, pSnow.x, pSnow.y);
        }
      }
    }

    return {
      resize: resize,
      step: step,
      render: render,
      pointerMove: pointerMove,
      pointerDown: pointerDown,
      pointerUp: pointerUp,
      setMode: setMode,
      setPalette: setPalette,
      setTreeSize: setTreeSize,
      triggerSanta: triggerSanta,
      triggerMeteors: triggerMeteors,
      getTheme: getTheme,
      getThemeInfo: getTheme,
      getMode: getMode,
      getPalette: getPalette
    };
  }

  var api = { create: create };
  root.SWEATERTABS_SCENES.santaArgyle = api;
  root.WINTER_SCENES.santaArgyle = api;
})();
