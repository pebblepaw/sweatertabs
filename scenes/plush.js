/**
 * SweaterTabs — Production Plush Sweater Engine
 * Pure Canvas 2D procedural colored ASCII knit sweater renderer. Zero dependencies.
 *
 * Exposes:
 *   window.SWEATERTABS_SCENES.plush = { create(canvas) }
 *   window.WINTER_SCENES.plush      = window.SWEATERTABS_SCENES.plush
 *
 * Modes (strictly scoped palettes — zero black/dark role):
 *   - 'christmas' : Frost Blue (#2d6488 base, #74b8de light blue, #ffffff pure white, vivid jewel accents)
 *                   M1 Soft Blue dividers, Cherries + Pine Tree + v Smile Snowman + Stocking + Wreath + Bell,
 *                   All-8 Rim-Lit 15x13 Snowflake (left underside / right upper), Compact Solid 5x5 Rim Diamond.
 *   - 'girly'     : Blush Pink (#8a3558 base, #e09ab8 light blush, #ffffff pure white, pastel/rich accents)
 *                   No-White All Pink dividers, Moon + Bow + Tulip + Pine Tree + Cocoa Mug + Cherries + Stocking,
 *                   17x14 Full White-Laced Big Heart with crisp bottom 'V' point + ultra-slow breathing '*' sparkles.
 *
 * Text        : setGreetingText(text) — default 'hello.', bold italic Georgia knitted in pure crisp #ffffff,
 *               top + bottom 1-stitch orphan spike pruning (preserving i-dots & punctuation),
 *               true visual bounding-box centering, ZERO dark shadow halo.
 * Motion      : 100% STATIC idle sweater & text.
 *               Living idle touches: Christmas Snowman light-blue eyes gently blink/shimmer every ~4.5s;
 *               Girly sparing '*' sparkles around each 17x14 heart slowly breathe in staggered ~10.8–12.0s cycles.
 * Physics     : Calm velvety fluid hover (zero 'w'/'v' -> 'u' glyph swap) + Soft Whisper click ripple +
 *               5 glistening '*' click charms (outside-in spiral unknit, newer-click-on-top z-order) +
 *               freehand 6-color rainbow cross-stitch drag embroidery.
 */
(function () {
  'use strict';

  var root = typeof window !== 'undefined' ? window : globalThis;
  root.SWEATERTABS_SCENES = root.SWEATERTABS_SCENES || {};
  root.WINTER_SCENES = root.WINTER_SCENES || {};

  // Crisp knit stitch gauge
  var CELL_W = 8;
  var CELL_H = 11;
  var FONT_SPEC = '600 10.5px ui-monospace, "SF Mono", Menlo, Monaco, Consolas, "Courier New", monospace';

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

  // Dual ramp: precompiled CSS strings + raw [r,g,b] tuples for zero-GC exact RGB lerping
  function buildDualRamp(rgbA, rgbB, steps) {
    var css = new Array(steps);
    var rgb = new Array(steps);
    var denom = steps > 1 ? steps - 1 : 1;
    for (var i = 0; i < steps; i++) {
      var t = i / denom;
      var c = mixRgb(rgbA, rgbB, t);
      rgb[i] = c;
      css[i] = rgbStr(c[0], c[1], c[2]);
    }
    return { css: css, rgb: rgb };
  }

  function cellHash(c, r) {
    var h = (c * 374761393 + r * 668265263) ^ 0x5bf03635;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  // =========================================================================
  // Strictly Scoped Mode Palettes: 'christmas' (Frost Blue) & 'girly' (Blush Pink)
  // =========================================================================
  var RAW_MODE_PALETTES = {
    christmas: {
      id: 'christmas',
      name: 'Frost Blue Christmas',
      bg: '#2d6488',
      theme: {
        bg: '#2d6488',
        textColor: '#ffffff',
        textShadow: '0 2px 14px rgba(24, 58, 82, 0.55)',
        isLight: false
      },
      woolGroove: '#214d6a',
      tilePlyDark: '#275878',
      tilePlyLight: '#347096',
      tileFuzz: '#96cee8',
      woolLow: '#275878',
      woolHigh: '#3978a0',
      lightLow: '#74b8de',
      lightHigh: '#98d1ec',
      whiteLow: '#edf7fe',
      whiteHigh: '#ffffff',
      textLow: '#ffffff',
      textHigh: '#ffffff',
      heartLow: '#ee6595',
      heartHigh: '#ff8fb8',
      heartHi: '#ffc2d9',
      twigLow: '#c98a4e',
      twigHigh: '#e4aa6d',
      creamLow: '#f6e8be',
      creamHigh: '#fff5d6',
      woolTouch: '#5ea4cc',
      rippleTint: '#84c2e3',
      eyeShimmer: '#e6f7ff',
      // Jewel accents: G(0:evergreen), Y(1:gold), O(2:orange), R(3:crimson), P(4:rose), C(5:sky)
      jewels: ['#42cf5c', '#ffd63d', '#ff8e36', '#ff4757', '#e578fa', '#5cd0ff'],
      jewelLift: '#ffffff',
      sparklePeak: '#fff9db'
    },

    girly: {
      id: 'girly',
      name: 'Blush Pink Girly',
      bg: '#8a3558',
      theme: {
        bg: '#8a3558',
        textColor: '#ffffff',
        textShadow: '0 2px 14px rgba(82, 24, 48, 0.55)',
        isLight: false
      },
      woolGroove: '#6b2542',
      tilePlyDark: '#7b2e4e',
      tilePlyLight: '#993f64',
      tileFuzz: '#f0b9d0',
      woolLow: '#7b2e4e',
      woolHigh: '#a1446a',
      lightLow: '#e09ab8',
      lightHigh: '#f2bed4',
      whiteLow: '#fff2f7',
      whiteHigh: '#ffffff',
      textLow: '#ffffff',
      textHigh: '#ffffff',
      heartLow: '#f487b0',
      heartHigh: '#ffb2cf',
      heartHi: '#ffe0ec',
      twigLow: '#d49a68',
      twigHigh: '#eab584',
      creamLow: '#f7e4b5',
      creamHigh: '#fff4d4',
      woolTouch: '#c97196',
      rippleTint: '#e6a5c1',
      eyeShimmer: '#fff2f7',
      // Jewel accents: G(0:mint/leaf), Y(1:warm gold), O(2:peach), R(3:cherry), P(4:lilac), C(5:sky)
      jewels: ['#5ee89f', '#ffdc5e', '#ff9f6e', '#ff3b66', '#deb0ff', '#78d6ff'],
      jewelLift: '#ffffff',
      sparklePeak: '#fff7d6'
    }
  };

  // High-contrast SOLID-COLOR + GLISTENING click charm palette
  // Uppercase = solid knit fill; lowercase & '*'/'~' = glistening '*' / '·' sparkle stitches
  var CHARM_SOLID_COLORS = {
    H: hexToRgb('#ff5890'), // Vibrant plush coral-rose
    u: hexToRgb('#ff5890'), // Vibrant plush coral-rose forced 'v' heart tip
    I: hexToRgb('#ff9ac0'), // Soft coral-pink sheen
    Y: hexToRgb('#ffc824'), // Vivid marigold-gold
    V: hexToRgb('#ffc824'), // Vivid marigold-gold forced 'v' bow ears
    O: hexToRgb('#ff9c24'), // Deep warm golden-amber
    G: hexToRgb('#2ec95d'), // Lush solid emerald
    R: hexToRgb('#f03556'), // Rich solid crimson
    C: hexToRgb('#2ebeff'), // Vivid sky blue
    T: hexToRgb('#d49052'), // Warm wood trunk
    P: hexToRgb('#c868f5'), // Vivid orchid
    '*': hexToRgb('#fff4bf'), // Gleaming warm champagne-gold '*'
    '~': hexToRgb('#ffefc2'), // Delicate warm champagne-gold '·'
    h: hexToRgb('#ffc2da'),   // Glistening blush-coral '*'
    y: hexToRgb('#ffe66b'),   // Glistening bright golden-yellow '*'
    g: hexToRgb('#8af5ab'),   // Glistening bright mint-emerald '*'
    r: hexToRgb('#ff91a7'),   // Glistening bright ruby-rose '*'
    c: hexToRgb('#9ce2ff')    // Glistening bright sky-blue '*'
  };

  var CHARM_GLISTEN_CODES = {
    '*': '*',
    '~': '\u00b7',
    h: '*',
    y: '*',
    g: '*',
    r: '*',
    c: '*'
  };

  function compilePalette(raw) {
    var woolLow = hexToRgb(raw.woolLow);
    var woolHigh = hexToRgb(raw.woolHigh);
    var lightLow = hexToRgb(raw.lightLow);
    var lightHigh = hexToRgb(raw.lightHigh);
    var whiteLow = hexToRgb(raw.whiteLow);
    var whiteHigh = hexToRgb(raw.whiteHigh);
    var textLow = hexToRgb(raw.textLow);
    var textHigh = hexToRgb(raw.textHigh);
    var heartLow = hexToRgb(raw.heartLow);
    var heartHigh = hexToRgb(raw.heartHigh);
    var heartHi = hexToRgb(raw.heartHi);
    var twigLow = hexToRgb(raw.twigLow);
    var twigHigh = hexToRgb(raw.twigHigh);
    var creamLow = hexToRgb(raw.creamLow);
    var creamHigh = hexToRgb(raw.creamHigh);
    var groove = hexToRgb(raw.woolGroove);
    var lift = hexToRgb(raw.jewelLift);

    var jewelRamps = new Array(6);
    var jewelBaseRgb = new Array(6);
    var jewelBrightRgb = new Array(6);
    for (var j = 0; j < 6; j++) {
      var baseJ = hexToRgb(raw.jewels[j]);
      var deepJ = mixRgb(baseJ, groove, 0.14);
      var brightJ = mixRgb(baseJ, lift, 0.24);
      jewelBaseRgb[j] = baseJ;
      jewelBrightRgb[j] = brightJ;
      jewelRamps[j] = buildDualRamp(deepJ, brightJ, 8);
    }

    return {
      id: raw.id,
      name: raw.name,
      bg: raw.bg,
      raw: raw,
      theme: raw.theme,
      woolTouchRgb: hexToRgb(raw.woolTouch),
      rippleTintRgb: hexToRgb(raw.rippleTint),
      sparklePeakRgb: hexToRgb(raw.sparklePeak),
      eyeShimmerRgb: hexToRgb(raw.eyeShimmer),
      whiteRgb: whiteHigh,
      lightRgb: lightHigh,
      lightLowRgb: lightLow,
      heartRgb: heartHigh,
      heartHiRgb: heartHi,
      jewelBaseRgb: jewelBaseRgb,
      jewelBrightRgb: jewelBrightRgb,
      woolRamp: buildDualRamp(woolLow, woolHigh, 10),
      lightRamp: buildDualRamp(lightLow, lightHigh, 8),
      whiteRamp: buildDualRamp(whiteLow, whiteHigh, 6),
      textRamp: buildDualRamp(textLow, textHigh, 4),
      heartRamp: buildDualRamp(heartLow, heartHigh, 8),
      heartHiRamp: buildDualRamp(heartHigh, heartHi, 6),
      twigRamp: buildDualRamp(twigLow, twigHigh, 6),
      creamRamp: buildDualRamp(creamLow, creamHigh, 6),
      jewelRamps: jewelRamps
    };
  }

  var COMPILED_PALETTES = {
    christmas: compilePalette(RAW_MODE_PALETTES.christmas),
    girly: compilePalette(RAW_MODE_PALETTES.girly)
  };

  // =========================================================================
  // Stitch Roles (ZERO dark/black role, ZERO text shadow halo)
  // =========================================================================
  var ROLE_WOOL = 0;        // Base sweater wool (#2d6488 / #8a3558)
  var ROLE_LIGHT = 1;       // Light blue (#74b8de) / Light blush (#e09ab8)
  var ROLE_WHITE = 2;       // Crisp pure white (#ffffff)
  var ROLE_TEXT = 3;        // Pure white knitted center text
  var ROLE_PLUSH_HEART = 4; // Plump bright blush/coral pink fill
  var ROLE_HEART_HI = 5;    // Soft highlight sheen on upper lobe
  var ROLE_JEWEL = 6;       // Vivid jewel accents (index in baseJewel 0..5)
  var ROLE_TWIG = 7;        // Warm birch/wood tone (snowman arms/smile & pine trunk)
  var ROLE_CREAM = 8;       // Warm vanilla cream (cocoa mug stripes)

  // Jewel letter map: G=0, Y=1, O=2, R=3, P=4, C=5
  var JEWEL_CODE = { G: 0, Y: 1, O: 2, R: 3, P: 4, C: 5 };

  // =========================================================================
  // Shared Cherries Sprite (ALL green stem stitches 'g' render strictly as 'v')
  // =========================================================================
  var SHAPE_CHERRIES = {
    id: 'cherries',
    name: 'Cherries',
    grid: [
      '.....ggg...',
      '....g..gg..',
      '...g..g....',
      '..g....g...',
      '..g.....g..',
      '.RR.....RR.',
      'RRRR...RRRR',
      'RRRR...RRRR',
      '.RR.....RR.'
    ]
  };

  // =========================================================================
  // CHRISTMAS FRIEZE OBJECTS (Locked Mix: Cherries + Pine Tree + v Smile Snowman
  // + Stocking + Wreath + Narrower Bell with 2-row semi-circle yellow clapper)
  // =========================================================================
  var CHRISTMAS_SHAPES = [
    SHAPE_CHERRIES,
    {
      id: 'pine-tree',
      name: 'Zig-Zag Pine Tree',
      // Red-only + yellow '*' ornaments, ZERO blue in trees
      grid: [
        '.....J.....',
        '....GGG....',
        '...GRGGG...',
        '....GGG....',
        '..GGJGGRG..',
        '...GGGGG...',
        '.GGRGGGJGG.',
        'GGGGGGGGGGG',
        '....TTT....'
      ]
    },
    {
      id: 'snowman',
      name: 'v Smile Snowman',
      // Warm brown 'v' smile ('b'), light-blue blinking eyes ('E'), solid white 'w' lower face,
      // vivid red scarf, red & emerald buttons, raised twig arms
      grid: [
        '....WWW....',
        '...WEWEW...',
        'T..WWbWW..T',
        '.T.WWWWW.T.',
        '..TRRRRRT..',
        '..WWWRWWW..',
        '..WWWWWWW..',
        '..WWWGWWW..',
        '...WWWWW...'
      ]
    },
    {
      id: 'stocking',
      name: 'Stocking',
      // Straight right edge, 3 white stitches inside red
      grid: [
        '....WWWWW..',
        '....WCWCW..',
        '....WWWWW..',
        '....RRRRR..',
        '....RRWRR..',
        '..RRRRRRR..',
        '.RRWRRWRR..',
        '.RRRRRRRR..',
        '..RRRRRRR..'
      ]
    },
    {
      id: 'wreath',
      name: 'Christmas Wreath',
      grid: [
        '...RR.RR...',
        '..GGRRRGG..',
        '.GGG...GGG.',
        'GGG.....GGG',
        'GGG.....GGG',
        'GGG.....GGG',
        '.GGG...GGG.',
        '..GGGJGGG..',
        '...GGGGG...'
      ]
    },
    {
      id: 'jingle-bell',
      name: 'Jingle Bell',
      // Proportionate bell with 2-row semi-circle yellow clapper ('ooo' / 'o')
      grid: [
        '....RWR....',
        '....WWW....',
        '...WYYYW...',
        '..WYYYYYW..',
        '..WYYYYYW..',
        '.WYYYYYYYW.',
        '.WWWWWWWWW.',
        '....yyy....',
        '.....y.....'
      ]
    }
  ];

  // =========================================================================
  // GIRLY FRIEZE OBJECTS (Locked Inverted Tree + Stocking:
  // Slot 3 = Mini Pink-Ornament Emerald Pine Tree, Slot 6 = Blush & White Stocking
  // so bottom row starts at offset 3 and anchors with TWO lush green trees)
  // =========================================================================
  var GIRLY_SHAPES = [
    {
      id: 'crescent-moon',
      name: 'Crescent Moon',
      grid: [
        '....WWWW...',
        '..WWYYYW...',
        '.WYYYWW....',
        '.WYYW...J..',
        '.WYYW..JYJ.',
        '.WYYW...J..',
        '.WYYYWW....',
        '..WWYYYW...',
        '....WWWW...'
      ]
    },
    {
      id: 'ribbon-bow',
      name: 'Ribbon Bow',
      grid: [
        '...........',
        '.WWW...WWW.',
        'WCHW...WHCW',
        'WCHWWJWWHCW',
        'WCHW...WHCW',
        '.WWW...WWW.',
        '...W...W...',
        '..W.....W..',
        '.W.......W.'
      ]
    },
    {
      id: 'tulip',
      name: 'Tulip',
      grid: [
        '..H..H..H..',
        '..HH.H.HH..',
        '..HIIHHHH..',
        '..HHHHHHH..',
        '...HHHHH...',
        '.....G.....',
        '..GG.G.GG..',
        '...GGGGG...',
        '.....G.....'
      ]
    },
    {
      id: 'pink-pine-tree',
      name: 'Mini Pink-Ornament Pine Tree',
      grid: [
        '.....J.....',
        '....GGG....',
        '...GhGGG...',
        '....GGG....',
        '..GGJGGhG..',
        '...GGGGG...',
        '.GGhGGGJGG.',
        'GGGGGGGGGGG',
        '....TTT....'
      ]
    },
    {
      id: 'cocoa-mug',
      name: 'Cocoa Mug',
      grid: [
        '...L...L...',
        '..L...L....',
        '.WWWWWWW...',
        '.WCCCCCWWW.',
        '.WMMMMMW..W',
        '.WCCCCCW..W',
        '.WMMMMMWWW.',
        '.WCCCCCW...',
        '..WWWWW....'
      ]
    },
    SHAPE_CHERRIES,
    {
      id: 'blush-stocking',
      name: 'Blush & White Cozy Stocking',
      grid: [
        '....WWWWW..',
        '....WHWHW..',
        '....WWWWW..',
        '....HHHHH..',
        '....HH*HH..',
        '..HHHHHHH..',
        '.HHWHHWHH..',
        '.HHHHHHHH..',
        '..HHHHHHH..'
      ]
    }
  ];

  // =========================================================================
  // Locked Center Flanking Motifs & Compact Side Fillers
  // =========================================================================

  // CHRISTMAS: All-8 Rim-Lit Connected 15x13 Snowflake + single pure-white '*' dead center
  // Left-middle branch rim on UNDERSIDE (row 7 cols 1..3), right-middle on UPPER side (row 5 cols 11..13)
  var SPRITE_RIM8_SNOWFLAKE_15 = [
    '......VLL......',
    '......VLL......',
    '.VLL..VLL..VLL.',
    '..VLL.LLL.VLL..',
    '...VLLLLLVLL...',
    '.LLLLLLLLLLVVV.',
    'LLLLLLL*LLLLLLL',
    '.VVVLLLLLLLLLL.',
    '...LLVLLLVLL...',
    '..LLV.LLL.VLL..',
    '.LLV..LLV..VLL.',
    '......LLV......',
    '......LLV......'
  ];

  // GIRLY: 17x14 Full White-Laced Big Heart ending in crisp bottom 'V' point
  var SPRITE_BIG_HEART_LACED_17X14 = [
    '..VVVVV...VVVVV..',
    '.VLLLLLV.VLLLLLV.',
    'VLIILLLLVLLLLLLLV',
    'VLLLLLLLLLLLLLLLV',
    'VLLLLLLLLLLLLLLLV',
    'VLLLLLLLLLLLLLLLV',
    '.VLLLLLLLLLLLLLV.',
    '..VLLLLLLLLLLLV..',
    '...VLLLLLLLLLV...',
    '....VLLLLLLLV....',
    '.....VLLLLLV.....',
    '......VLLLV......',
    '.......VLV.......',
    '........V........'
  ];

  // 6 sparing sparkle offsets around each 17x14 Big Heart (3 left, 3 right),
  // ordered so consecutive staggered phase slots always balance across opposite sides!
  var GIRLY_HEART_SPARKLE_OFFSETS = [
    { dc: -1, dr: 0 },  // slot 0: upper-left lobe
    { dc: 15, dr: 9 },  // slot 1: lower-right taper
    { dc: -2, dr: 5 },  // slot 2: mid-left waist
    { dc: 17, dr: 0 },  // slot 3: upper-right lobe
    { dc: 1,  dr: 9 },  // slot 4: lower-left taper
    { dc: 18, dr: 5 }   // slot 5: mid-right waist
  ];

  // LOCKED Side Filler: Compact Solid 5x5 Rim-Lit Diamond (zero hollow hole, 2-edge white 'v' rim + center '*')
  var SPRITE_RIM_DIAMOND_5 = [
    '..V..',
    '.VLL.',
    'VL*LL',
    '.LLV.',
    '..V..'
  ];

  // Compact 3x5 Frieze-Gap Diamond with crisp '*' center & subtle rim
  var SPRITE_GAP_DIAMOND_3 = [
    '.V.',
    'VLL',
    'L*L',
    'LLV',
    '.L.'
  ];

  // =========================================================================
  // 5 Glistening '*' + Solid-Color Big Plush 11x11 Click Charms
  // (Strict outside-in spiral unknit & newer-click-on-top z-order)
  // =========================================================================
  function isCharmBodyCode(ch) {
    return ch !== '.' && ch !== ' ' && ch !== '~';
  }

  function compileCharm(name, grid) {
    var h = grid.length;
    var w = grid[0].length;
    var halfR = Math.floor(h / 2);
    var halfC = Math.floor(w / 2);
    var items = [];

    for (var r = 0; r < h; r++) {
      var row = grid[r];
      for (var c = 0; c < w; c++) {
        var code = row.charAt(c);
        if (code === '.' || code === ' ') continue;
        var dc = c - halfC;
        var dr = r - halfR;
        var dist = Math.hypot(dc, dr);
        var ring = clamp(Math.round(dist * 1.05), 0, 5);
        var angle = Math.atan2(dr, dc);

        var glistenCh = CHARM_GLISTEN_CODES[code];
        var isGlisten = glistenCh !== undefined;
        var ch;
        if (isGlisten) {
          ch = glistenCh;
        } else if (code === 'V' || code === 'u') {
          ch = 'v';
        } else {
          var hasHoriz = (c > 0 && isCharmBodyCode(row.charAt(c - 1))) ||
                         (c < w - 1 && isCharmBodyCode(row.charAt(c + 1)));
          var hasVert = (r > 0 && isCharmBodyCode(grid[r - 1].charAt(c))) ||
                        (r < h - 1 && isCharmBodyCode(grid[r + 1].charAt(c)));
          ch = (hasHoriz || hasVert) ? 'w' : 'o';
        }

        items.push({
          dc: dc,
          dr: dr,
          code: code,
          ch: ch,
          isGlisten: isGlisten,
          dist: dist,
          angle: angle,
          ring: ring,
          unknitRank: 0
        });
      }
    }

    // Strict OUTSIDE-IN one-stitch-at-a-time ordering
    var order = items.slice();
    order.sort(function (a, b) {
      var da = Math.round(a.dist * 2.25);
      var db = Math.round(b.dist * 2.25);
      if (db !== da) return db - da;
      return a.angle - b.angle;
    });
    for (var i = 0; i < order.length; i++) {
      order[i].unknitRank = i;
    }

    return {
      name: name,
      items: items,
      count: items.length
    };
  }

  var CLICK_CHARMS = [
    compileCharm('Glistening Plush Heart', [
      '~.........*',
      '..HH...HH..',
      '.H*IH.HHhH.',
      'HIIHHHHhHHH',
      'HHHHH*HHHHH',
      '.HHHHHHHHH.',
      '~.HHHhHHH.~',
      '...HHHHH...',
      '*...HHH...~',
      '.....u.....',
      '...........'
    ]),
    compileCharm('Glistening 5-Point Golden Star', [
      '~....*....~',
      '....YYY....',
      '...YYyYY...',
      '*YYYYYYYYY*',
      '.YYYy*yYYY.',
      '..YYYYYYY..',
      '..YYY*YYY..',
      '..YY...YY..',
      '.*.......*.',
      '...........',
      '...........'
    ]),
    compileCharm('Glistening 2-Tier Pine Tree', [
      '~....*....~',
      '....GGG....',
      '...GGrGG...',
      '..GGyGgGG..',
      '.GGGGGGGGG.',
      '*..GG*GG..*',
      '..GGrGGrG..',
      '.GGyGGGyGG.',
      'GGGGgGgGGGG',
      'GGrGG*GGrGG',
      '~...TTT...~'
    ]),
    compileCharm('Glistening Connected Ribbon Bow', [
      '~....*....~',
      '.CcC...CcC.',
      'CHCC...CCHC',
      'CH.CC.CC.HC',
      'CHCCCyCCCHC',
      '.CCCCyCCCC.',
      '..Hh...hH..',
      '.HH.....HH.',
      '.Hh.....hH.',
      '~H.......H~',
      '...........'
    ]),
    compileCharm('Glistening Crimson Gift Box', [
      '~....*....~',
      '....V.V....',
      '.....y.....',
      '.RRRRYRRRR.',
      '.RrRRYRRrR.',
      '.RRRRYRRRR.',
      '.YYyY*YyYY.',
      '.RRRRYRRRR.',
      '.RrRRYRRrR.',
      '.RRRRYRRRR.',
      '*....~....*'
    ])
  ];

  // Ring enter timings (seconds) for plush outward knit-in
  var RING_ENTER = [0.0, 0.036, 0.072, 0.106, 0.138, 0.168];

  // =========================================================================
  // Rounded 5x7 Bitmap Fallback Font (used in headless Node without DOM)
  // =========================================================================
  var FALLBACK_FONT = {
    A: ['01110','11011','11011','11111','11011','11011','11011'],
    B: ['11110','11011','11011','11110','11011','11011','11110'],
    C: ['01111','11000','11000','11000','11000','11000','01111'],
    D: ['11110','11011','11011','11011','11011','11011','11110'],
    E: ['11111','11000','11000','11110','11000','11000','11111'],
    F: ['11111','11000','11000','11110','11000','11000','11000'],
    G: ['01111','11000','11000','11011','11011','11011','01111'],
    H: ['11011','11011','11011','11111','11011','11011','11011'],
    I: ['01110','00110','00110','00110','00110','00110','01110'],
    J: ['00111','00011','00011','00011','11011','11011','01110'],
    K: ['11011','11010','11100','11100','11010','11011','11011'],
    L: ['11000','11000','11000','11000','11000','11000','11111'],
    M: ['11011','11111','11111','11011','11011','11011','11011'],
    N: ['11011','11111','11111','11111','11011','11011','11011'],
    O: ['01110','11011','11011','11011','11011','11011','01110'],
    P: ['11110','11011','11011','11110','11000','11000','11000'],
    Q: ['01110','11011','11011','11011','11111','11011','01111'],
    R: ['11110','11011','11011','11110','11011','11011','11011'],
    S: ['01111','11000','11000','01110','00011','00011','11110'],
    T: ['11111','00110','00110','00110','00110','00110','00110'],
    U: ['11011','11011','11011','11011','11011','11011','01110'],
    V: ['11011','11011','11011','11011','11011','01110','00100'],
    W: ['11011','11011','11011','11011','11111','11111','11011'],
    X: ['11011','11011','01110','01110','01110','11011','11011'],
    Y: ['11011','11011','01110','00110','00110','00110','00110'],
    Z: ['11111','00011','00110','01100','11000','11000','11111'],
    '.': ['00000','00000','00000','00000','00000','01100','01100'],
    ',': ['00000','00000','00000','00000','00110','00110','01100'],
    '!': ['01100','01100','01100','01100','00000','01100','01100'],
    '?': ['01110','11011','00011','00110','00110','00000','00110'],
    '\'': ['01100','01100','01000','00000','00000','00000','00000'],
    '-': ['00000','00000','00000','11111','00000','00000','00000'],
    ' ': ['00000','00000','00000','00000','00000','00000','00000']
  };

  // =========================================================================
  // Top + Bottom 1-Stitch Orphan Spike Pruner
  // Prunes isolated 1-stitch horizontal spikes on TOP (!hasUp) and BOTTOM
  // (!hasDown) edges while preserving compact punctuation/dot islands (i-dot, '.')
  // =========================================================================
  function pruneOrphanSpikes(src, w, h) {
    var len = src.length;
    var dst = new Uint8Array(len);
    for (var i = 0; i < len; i++) dst[i] = src[i];

    var compId = new Int32Array(len);
    var compIsDot = [false]; // 1-indexed
    var queue = new Int32Array(len);
    var nextId = 1;

    for (var sy = 0; sy < h; sy++) {
      var sRow = sy * w;
      for (var sx = 0; sx < w; sx++) {
        var sIdx = sRow + sx;
        if (src[sIdx] !== 1 || compId[sIdx] !== 0) continue;

        var id = nextId++;
        var head = 0;
        var tail = 0;
        queue[tail++] = sIdx;
        compId[sIdx] = id;

        var minC = sx;
        var maxC = sx;
        var minR = sy;
        var maxR = sy;
        var count = 0;

        while (head < tail) {
          var cur = queue[head++];
          var cr = (cur / w) | 0;
          var cc = cur - cr * w;
          count++;
          if (cc < minC) minC = cc;
          if (cc > maxC) maxC = cc;
          if (cr < minR) minR = cr;
          if (cr > maxR) maxR = cr;

          // 4-connected flood-fill keeps slanted italic i-dots distinct from stems
          if (cc > 0) {
            var nL = cur - 1;
            if (src[nL] === 1 && compId[nL] === 0) { compId[nL] = id; queue[tail++] = nL; }
          }
          if (cc < w - 1) {
            var nR = cur + 1;
            if (src[nR] === 1 && compId[nR] === 0) { compId[nR] = id; queue[tail++] = nR; }
          }
          if (cr > 0) {
            var nU = cur - w;
            if (src[nU] === 1 && compId[nU] === 0) { compId[nU] = id; queue[tail++] = nU; }
          }
          if (cr < h - 1) {
            var nD = cur + w;
            if (src[nD] === 1 && compId[nD] === 0) { compId[nD] = id; queue[tail++] = nD; }
          }
        }

        var boxW = maxC - minC + 1;
        var boxH = maxR - minR + 1;
        compIsDot[id] = (boxW <= 3 && boxH <= 3 && count <= 7);
      }
    }

    for (var r = 0; r < h; r++) {
      var rb = r * w;
      for (var c = 0; c < w; c++) {
        var idx = rb + c;
        if (src[idx] !== 1) continue;
        if (compIsDot[compId[idx]]) continue;

        var hasLeft = (c > 0 && src[idx - 1] === 1);
        var hasRight = (c < w - 1 && src[idx + 1] === 1);
        if (hasLeft || hasRight) continue;

        var hasUp = (r > 0 && src[idx - w] === 1);
        var hasDown = (r < h - 1 && src[idx + w] === 1);
        if (hasUp && hasDown) continue;

        var prune = false;

        if (!hasDown) {
          var above1 = 0;
          if (r > 0) {
            var u1 = (r - 1) * w;
            if (c > 0 && src[u1 + c - 1] === 1) above1++;
            if (src[u1 + c] === 1) above1++;
            if (c < w - 1 && src[u1 + c + 1] === 1) above1++;
          }
          if (above1 >= 1) {
            var supAbove = above1;
            if (r > 1) {
              var u2 = (r - 2) * w;
              if (c > 0 && src[u2 + c - 1] === 1) supAbove++;
              if (src[u2 + c] === 1) supAbove++;
              if (c < w - 1 && src[u2 + c + 1] === 1) supAbove++;
            }
            if (supAbove >= 2) prune = true;
          }
        }

        if (!prune && !hasUp) {
          var below1 = 0;
          if (r < h - 1) {
            var d1 = (r + 1) * w;
            if (c > 0 && src[d1 + c - 1] === 1) below1++;
            if (src[d1 + c] === 1) below1++;
            if (c < w - 1 && src[d1 + c + 1] === 1) below1++;
          }
          if (below1 >= 1) {
            var supBelow = below1;
            if (r < h - 2) {
              var d2 = (r + 2) * w;
              if (c > 0 && src[d2 + c - 1] === 1) supBelow++;
              if (src[d2 + c] === 1) supBelow++;
              if (c < w - 1 && src[d2 + c + 1] === 1) supBelow++;
            }
            if (supBelow >= 2) prune = true;
          }
        }

        if (prune) {
          dst[idx] = 0;
        }
      }
    }

    return dst;
  }

  // =========================================================================
  // Scene Factory
  // =========================================================================
  function create(canvas) {
    var width = 960;
    var height = 600;
    var dpr = 1;
    var cols = 0;
    var rows = 0;
    var totalCells = 0;
    var offsetX = 0;
    var offsetY = 0;

    var modeId = 'christmas';
    var pal = COMPILED_PALETTES[modeId];
    var greetingText = 'hello.';

    // Grid buffers
    var baseChar = null;
    var baseRole = null;
    var baseJewel = null;
    var baseSlub = null;

    // Living idle elements:
    //   - Christmas: Snowman light-blue blinking eyes (~4.5s)
    //   - Girly: Ultra-slow staggered breathing '*' sparkles tucked around each 17x14 Big Heart (~10.8–12.0s)
    var snowmanEyes = [];
    var girlySparkles = [];

    // Calm fluid hover spring physics buffers
    var dispX = null;
    var dispY = null;
    var velX = null;
    var velY = null;
    var press = null;

    // Soft Whisper analytical click ripple buffers
    var ripDispX = null;
    var ripDispY = null;
    var ripLift = null;

    // Freehand 6-color rainbow cross-stitch drag embroidery buffers
    var embActive = null;
    var embGlyph = null;
    var embColor = null;
    var embAge = null;
    var embLife = null;
    var hasActiveEmb = false;
    var stitchSeq = 0;

    // Per-frame overlay buffers (snowman eye blink, Girly heart sparkles, click charms)
    var ovStamp = null;
    var ovChar = null;
    var ovR = null;
    var ovG = null;
    var ovB = null;
    var ovBlend = null;
    var ovUseBaseChar = null;
    var frameId = 1;

    // Click charms pool (monotonically increasing spawnSeq guarantees strict newer-on-top z-order)
    var MAX_BLOOMS = 12;
    var blooms = [];
    for (var bi = 0; bi < MAX_BLOOMS; bi++) {
      blooms.push({
        active: false,
        spawnSeq: 0,
        col: 0,
        row: 0,
        age: 0,
        holdTime: 4.25,
        stitchStep: 0.022,
        charm: CLICK_CHARMS[0],
        lastRingPopped: -1
      });
    }
    var activeBloomSortBuf = [];
    var bloomHead = 0;
    var bloomSeqCounter = 0;
    var charmCycleIdx = 0;

    // Soft Whisper click ripples pool
    var MAX_RIPPLES = 8;
    var ripples = [];
    for (var ri = 0; ri < MAX_RIPPLES; ri++) {
      ripples.push({
        active: false,
        x: 0,
        y: 0,
        age: 0,
        maxAge: 1.65,
        maxRadius: 135,
        nudgeAmp: 1.35,
        liftStrength: 0.24
      });
    }
    var rippleHead = 0;

    // Pointer state
    var pointerActive = false;
    var pointerDownFlag = false;
    var ptrX = 0;
    var ptrY = 0;
    var prevPtrX = 0;
    var prevPtrY = 0;
    var lastDragCol = -1;
    var lastDragRow = -1;

    // Cached interlocking knit-ply micro-texture tile
    var woolTileCanvas = null;
    var woolTileScale = 1;
    var woolPattern = null;
    var woolPatternCtx = null;

    // Reusable offscreen canvas for rasterizing pure white knitted greeting text
    var textCanvas = null;

    // Simulation clock
    var simTime = 0;

    // -----------------------------------------------------------------------
    // Coordinate Helpers
    // -----------------------------------------------------------------------
    function pxToCol(x) {
      return clamp(Math.round((x - offsetX) / CELL_W), 0, cols - 1);
    }

    function pxToRow(y) {
      return clamp(Math.round((y - offsetY) / CELL_H), 0, rows - 1);
    }

    // -----------------------------------------------------------------------
    // Fluffy Interlocking Knit-Ply Micro-Texture Tile
    // -----------------------------------------------------------------------
    function rebuildWoolTile() {
      woolPattern = null;
      woolPatternCtx = null;
      if (typeof document === 'undefined' || !document.createElement) {
        woolTileCanvas = null;
        return;
      }

      var scale = clamp(Math.round(dpr || 1), 1, 2);
      woolTileScale = scale;
      var tw = CELL_W * 2;
      var th = CELL_H * 2;
      var tc = document.createElement('canvas');
      tc.width = tw * scale;
      tc.height = th * scale;
      var tctx = tc.getContext('2d');
      if (!tctx) {
        woolTileCanvas = null;
        return;
      }

      tctx.scale(scale, scale);
      tctx.fillStyle = pal.bg;
      tctx.fillRect(0, 0, tw, th);

      var plyLightRgb = hexToRgb(pal.raw.tilePlyLight);
      var plyDarkRgb = hexToRgb(pal.raw.tilePlyDark);
      var grooveRgb = hexToRgb(pal.raw.woolGroove);
      var fuzzRgb = hexToRgb(pal.raw.tileFuzz);

      for (var tr = 0; tr < 2; tr++) {
        var cy = tr * CELL_H;
        tctx.fillStyle = rgbaStr(grooveRgb[0], grooveRgb[1], grooveRgb[2], 0.30);
        tctx.fillRect(0, cy + CELL_H - 1.4, tw, 1.4);

        for (var tc0 = 0; tc0 < 2; tc0++) {
          var cx = tc0 * CELL_W;
          var alt = ((tr + tc0) & 1) === 0;

          // Left yarn leg ('\')
          tctx.strokeStyle = rgbaStr(plyLightRgb[0], plyLightRgb[1], plyLightRgb[2], alt ? 0.58 : 0.46);
          tctx.lineWidth = 2.0;
          tctx.lineCap = 'round';
          tctx.beginPath();
          tctx.moveTo(cx + 1.5, cy + 1.4);
          tctx.lineTo(cx + CELL_W * 0.48, cy + CELL_H - 2.0);
          tctx.stroke();

          // Right yarn leg ('/')
          tctx.strokeStyle = rgbaStr(plyDarkRgb[0], plyDarkRgb[1], plyDarkRgb[2], alt ? 0.48 : 0.58);
          tctx.lineWidth = 1.9;
          tctx.beginPath();
          tctx.moveTo(cx + CELL_W - 1.5, cy + 1.4);
          tctx.lineTo(cx + CELL_W * 0.52, cy + CELL_H - 2.0);
          tctx.stroke();

          // Subtle vertical knit wale furrow
          tctx.fillStyle = rgbaStr(grooveRgb[0], grooveRgb[1], grooveRgb[2], 0.22);
          tctx.fillRect(cx, cy, 1.0, CELL_H);

          // Soft fluffy wool fuzz highlight on loop crown
          tctx.fillStyle = rgbaStr(fuzzRgb[0], fuzzRgb[1], fuzzRgb[2], alt ? 0.13 : 0.08);
          tctx.fillRect(cx + 1.3, cy + 1.8, 1.3, 1.1);
          tctx.fillRect(cx + CELL_W - 2.5, cy + 2.2, 1.2, 1.0);
        }
      }

      woolTileCanvas = tc;
    }

    // -----------------------------------------------------------------------
    // Stitch Stamping & Fair Isle Border / Divider Helpers
    // -----------------------------------------------------------------------
    function setCell(c, r, role, ch, jewelIdx) {
      if (c < 0 || c >= cols || r < 0 || r >= rows) return;
      var idx = r * cols + c;
      baseRole[idx] = role;
      baseChar[idx] = ch;
      if (jewelIdx !== undefined) baseJewel[idx] = jewelIdx;
    }

    function stampSprite(grid, startC, startR, plushLightFill) {
      var sh = grid.length;
      var sw = grid[0].length;
      var eyePhase = (startC * 0.13 + startR * 0.07) % 1.4;

      for (var sr = 0; sr < sh; sr++) {
        var r = startR + sr;
        if (r < 0 || r >= rows) continue;
        var rowStr = grid[sr];
        var rowBase = r * cols;

        for (var sc = 0; sc < sw; sc++) {
          var c = startC + sc;
          if (c < 0 || c >= cols) continue;
          var code = rowStr.charAt(sc);
          if (code === '.' || code === ' ') continue;

          var idx = rowBase + c;

          var hasL = sc > 0 && rowStr.charAt(sc - 1) === code;
          var hasR = sc < sw - 1 && rowStr.charAt(sc + 1) === code;
          var hasU = sr > 0 && grid[sr - 1].charAt(sc) === code;
          var hasD = sr < sh - 1 && grid[sr + 1].charAt(sc) === code;
          var hasHoriz = hasL || hasR;
          var hasVert = hasU || hasD;
          var isSolidInterior = (hasL && hasR) || (hasHoriz && hasVert);

          if (code === 'W') {
            baseRole[idx] = ROLE_WHITE;
            baseChar[idx] = isSolidInterior ? 'w' : 'v';
          } else if (code === 'V') {
            baseRole[idx] = ROLE_WHITE;
            baseChar[idx] = 'v';
          } else if (code === '*') {
            baseRole[idx] = ROLE_WHITE;
            baseChar[idx] = '*';
          } else if (code === 'L') {
            baseRole[idx] = ROLE_LIGHT;
            baseChar[idx] = (plushLightFill || isSolidInterior) ? 'w' : 'v';
          } else if (code === 'E') {
            // Christmas Snowman light-blue eye (tracked for gentle ~4.5s blink/shimmer)
            baseRole[idx] = ROLE_LIGHT;
            baseChar[idx] = 'o';
            snowmanEyes.push({ idx: idx, phase: eyePhase });
          } else if (code === 'H') {
            baseRole[idx] = ROLE_PLUSH_HEART;
            baseChar[idx] = 'w';
          } else if (code === 'h') {
            baseRole[idx] = ROLE_PLUSH_HEART;
            baseChar[idx] = 'o';
          } else if (code === 'I') {
            baseRole[idx] = ROLE_HEART_HI;
            baseChar[idx] = 'w';
          } else if (code === 'T') {
            baseRole[idx] = ROLE_TWIG;
            baseChar[idx] = hasHoriz ? 'w' : 'v';
          } else if (code === 'b') {
            // Warm brown 'v' smiling snowman mouth
            baseRole[idx] = ROLE_TWIG;
            baseChar[idx] = 'v';
          } else if (code === 'M') {
            baseRole[idx] = ROLE_CREAM;
            baseChar[idx] = 'w';
          } else if (code === 'y') {
            // Plump yellow bell clapper 'o' stitch
            baseRole[idx] = ROLE_JEWEL;
            baseJewel[idx] = JEWEL_CODE.Y;
            baseChar[idx] = 'o';
          } else if (code === 'J') {
            // Gleaming golden-yellow '*' asterisk
            baseRole[idx] = ROLE_JEWEL;
            baseJewel[idx] = JEWEL_CODE.Y;
            baseChar[idx] = '*';
          } else if (code === 'g') {
            // Cherries green stem: ALWAYS crisp 'v' (NEVER 'w')
            baseRole[idx] = ROLE_JEWEL;
            baseJewel[idx] = JEWEL_CODE.G;
            baseChar[idx] = 'v';
          } else if (JEWEL_CODE[code] !== undefined) {
            baseRole[idx] = ROLE_JEWEL;
            baseJewel[idx] = JEWEL_CODE[code];
            if (isSolidInterior || (hasHoriz && (hasL && hasR))) {
              baseChar[idx] = 'w';
            } else if (hasHoriz || hasVert) {
              baseChar[idx] = 'v';
            } else {
              baseChar[idx] = 'o';
            }
          }
        }
      }
    }

    // Paired-stitch Light-Blue horizontal outer rail ('vv..vv..') for Christmas top/bottom trim
    function drawPairedLightRail(r, shift) {
      if (r < 0 || r >= rows) return;
      var off = shift || 0;
      for (var c = 0; c < cols; c++) {
        var m = (c + off) % 4;
        if (m === 0 || m === 1) {
          setCell(c, r, ROLE_LIGHT, 'v');
        }
      }
    }

    // GIRLY dainty top & hem alternating light-pink & white 'o' scallop dots (.L.W.L.W...)
    function drawGirlyScallopRow(r) {
      if (r < 0 || r >= rows) return;
      for (var c = 0; c < cols; c++) {
        var m = c % 4;
        if (m === 1) {
          setCell(c, r, ROLE_LIGHT, 'o');
        } else if (m === 3) {
          setCell(c, r, ROLE_WHITE, 'o');
        }
      }
    }

    // CHRISTMAS LOCKED DIVIDER: M1 Soft Blue (light-blue chevron + sparing diagonal white + jewel beads)
    function drawDividerM1Soft(rTop, jewelPhase) {
      if (rTop < 0 || rTop + 2 >= rows) return;
      var phase = jewelPhase || 0;
      for (var c = 0; c < cols; c++) {
        var m8 = c % 8;
        if (m8 === 1 || m8 === 5 || m8 === 7) {
          setCell(c, rTop, ROLE_LIGHT, 'v');
        } else if (m8 === 3) {
          setCell(c, rTop, ROLE_WHITE, 'v');
        }

        if (m8 === 0 || m8 === 4) {
          setCell(c, rTop + 1, ROLE_LIGHT, 'v');
        } else if (m8 === 2 || m8 === 6) {
          var jIdx = (Math.floor(c / 4) + phase) % 6;
          setCell(c, rTop + 1, ROLE_JEWEL, 'o', jIdx);
        }

        if (m8 === 1 || m8 === 3 || m8 === 7) {
          setCell(c, rTop + 2, ROLE_LIGHT, 'v');
        } else if (m8 === 5) {
          setCell(c, rTop + 2, ROLE_WHITE, 'v');
        }
      }
    }

    // GIRLY LOCKED DIVIDER: No-White All Pink (ZERO white — soft light-pink chevrons + pastel jewel beads)
    function drawDividerAllPink(rTop, jewelPhase) {
      if (rTop < 0 || rTop + 2 >= rows) return;
      var phase = jewelPhase || 0;
      for (var c = 0; c < cols; c++) {
        var m4 = c % 4;
        if (m4 === 1 || m4 === 3) {
          setCell(c, rTop, ROLE_LIGHT, 'v');
          setCell(c, rTop + 2, ROLE_LIGHT, 'v');
        } else if (m4 === 0) {
          setCell(c, rTop + 1, ROLE_LIGHT, 'v');
        } else {
          var jIdx = (Math.floor(c / 4) + phase) % 6;
          setCell(c, rTop + 1, ROLE_JEWEL, 'o', jIdx);
        }
      }
    }

    function drawCenterDividers(centerTop, centerBot, isGirly) {
      var uDivBot = centerTop - 1;
      var lDivTop = centerBot + 1;
      if (isGirly) {
        drawDividerAllPink(uDivBot - 2, 0);
        drawDividerAllPink(lDivTop, 3);
      } else {
        drawDividerM1Soft(uDivBot - 2, 0);
        drawDividerM1Soft(lDivTop, 3);
      }
      return 3;
    }

    // CHRISTMAS BORDER: Thick Zigzag
    function drawChristmasThickZigzag(rTop, heightRows) {
      var h = heightRows >= 5 ? 5 : 4;
      if (rTop < 0 || rTop + h - 1 >= rows) return;

      var pattern = (h === 5)
        ? [
          '....WLLW....',
          '...WLLLLW...',
          '..WLL..LLW..',
          '.WLL....LLW.',
          'WLL......LLW'
        ]
        : [
          '...WLLW...',
          '..WLLLLW..',
          '.WLL..LLW.',
          'WLL....LLW'
        ];

      var period = pattern[0].length;
      for (var dr = 0; dr < h; dr++) {
        var r = rTop + dr;
        var rowPat = pattern[dr];
        for (var c = 0; c < cols; c++) {
          var chCode = rowPat.charAt(c % period);
          if (chCode === 'W') {
            setCell(c, r, ROLE_WHITE, 'v');
          } else if (chCode === 'L') {
            setCell(c, r, ROLE_LIGHT, 'w');
          }
        }
      }
    }

    // GIRLY BORDER: Full-Width Running Hearts Band
    function drawGirlyRunningHeartsBand(rTop, heightRows) {
      var h = heightRows >= 5 ? 5 : 4;
      if (rTop < 0 || rTop + h - 1 >= rows) return;

      var pattern = (h === 5)
        ? [
          '.LL.LL...',
          'LLLLLLL..',
          '.LLLLL...',
          '..LLL....',
          '...L.....'
        ]
        : [
          'LL.LL..',
          'LLLLL..',
          '.LLL...',
          '..L....'
        ];

      var period = pattern[0].length;
      var phase = Math.floor((cols % period) * 0.5);
      for (var dr = 0; dr < h; dr++) {
        var r = rTop + dr;
        var rowPat = pattern[dr];
        for (var c = 0; c < cols; c++) {
          var shifted = c - phase;
          var idxC = ((shifted % period) + period) % period;
          if (rowPat.charAt(idxC) === 'L') {
            setCell(c, r, ROLE_LIGHT, 'w');
          }
        }
      }
    }

    // -----------------------------------------------------------------------
    // DYNAMIC LIVE KNITTED TEXT ENGINE
    // Bold Italic Georgia + Rounded Stroke + Top & Bottom Orphan Spike Pruning +
    // True Visual Bounding-Box Centering! Pure crisp #ffffff — ZERO dark shadow halo!
    // -----------------------------------------------------------------------
    function knitGreetingIntoCenter(centerTop, centerBot, sideReserveCols) {
      var clean = (greetingText || '').trim();
      if (clean.length > 10) {
        clean = clean.slice(0, 10).trim();
      }
      if (!clean) {
        return {
          hasText: false,
          minC: Math.floor(cols * 0.5),
          maxC: Math.floor(cols * 0.5),
          minR: Math.floor((centerTop + centerBot) * 0.5),
          maxR: Math.floor((centerTop + centerBot) * 0.5)
        };
      }

      var boxLeft = sideReserveCols;
      var boxRight = cols - 1 - sideReserveCols;
      var boxCols = Math.max(14, boxRight - boxLeft + 1);
      var swathH = centerBot - centerTop + 1;
      var minPadRows = swathH >= 17 ? 2 : 1;
      var maxTextRows = Math.max(7, swathH - minPadRows * 2);

      var sampleRows = swathH + 6;
      var mask = null;
      var minVisR = sampleRows;
      var maxVisR = -1;
      var minVisC = boxCols;
      var maxVisC = -1;

      function measureMaskBounds(m, w, h) {
        var rMin = h;
        var rMax = -1;
        var cMin = w;
        var cMax = -1;
        for (var mr = 0; mr < h; mr++) {
          var rowB = mr * w;
          for (var mc = 0; mc < w; mc++) {
            if (m[rowB + mc] !== 1) continue;
            if (mr < rMin) rMin = mr;
            if (mr > rMax) rMax = mr;
            if (mc < cMin) cMin = mc;
            if (mc > cMax) cMax = mc;
          }
        }
        return { minR: rMin, maxR: rMax, minC: cMin, maxC: cMax };
      }

      if (typeof document !== 'undefined' && document.createElement) {
        var pxW = boxCols * CELL_W;
        var pxH = sampleRows * CELL_H;

        if (!textCanvas) {
          textCanvas = document.createElement('canvas');
        }
        textCanvas.width = pxW;
        textCanvas.height = pxH;
        var tctx = textCanvas.getContext('2d', { willReadFrequently: true }) || textCanvas.getContext('2d');

        if (tctx) {
          var fontFamily = 'Georgia, "Palatino Linotype", "Book Antiqua", "Times New Roman", serif';
          var isShort = clean.length <= 7;
          var targetRows = isShort
            ? clamp(Math.min(maxTextRows, 13.5), 8, maxTextRows)
            : clamp(Math.min(maxTextRows, 11.5), 7, maxTextRows);

          var fontSize = targetRows * CELL_H * 1.24;
          var maxAllowedW = pxW * 0.90;

          for (var iter = 0; iter < 20; iter++) {
            tctx.font = 'italic 700 ' + Math.round(fontSize) + 'px ' + fontFamily;
            var measuredW = tctx.measureText(clean).width;
            if (measuredW <= maxAllowedW || fontSize <= 26) break;
            fontSize *= Math.min(0.92, (maxAllowedW / measuredW) * 0.97);
          }

          var rasterizeAndSample = function (fSize) {
            tctx.clearRect(0, 0, pxW, pxH);
            tctx.font = 'italic 700 ' + Math.round(fSize) + 'px ' + fontFamily;
            tctx.textAlign = 'center';
            tctx.textBaseline = 'middle';
            tctx.fillStyle = '#ffffff';
            tctx.strokeStyle = '#ffffff';
            tctx.lineJoin = 'round';
            tctx.lineCap = 'round';
            tctx.lineWidth = Math.max(2.0, fSize * 0.042);

            var cx = pxW * 0.5;
            var cy = pxH * 0.5;
            tctx.strokeText(clean, cx, cy);
            tctx.fillText(clean, cx, cy);

            var img = tctx.getImageData(0, 0, pxW, pxH).data;
            var raw = new Uint8Array(boxCols * sampleRows);
            for (var br = 0; br < sampleRows; br++) {
              var py0 = br * CELL_H;
              var mRowBase = br * boxCols;
              for (var bc = 0; bc < boxCols; bc++) {
                var px0 = bc * CELL_W;
                var alphaSum = 0;
                var samples = 0;
                var centerHit = false;

                for (var sy = 2; sy <= CELL_H - 3; sy += 2) {
                  var syRow = (py0 + sy) * pxW;
                  for (var sx = 1; sx <= CELL_W - 2; sx += 2) {
                    var a = img[(syRow + px0 + sx) * 4 + 3];
                    alphaSum += a;
                    samples++;
                    if (sx >= 3 && sx <= 5 && sy >= 4 && sy <= 6 && a >= 148) {
                      centerHit = true;
                    }
                  }
                }

                var avgAlpha = samples > 0 ? (alphaSum / (samples * 255)) : 0;
                if (avgAlpha >= 0.39 || (centerHit && avgAlpha >= 0.28)) {
                  raw[mRowBase + bc] = 1;
                }
              }
            }
            return pruneOrphanSpikes(raw, boxCols, sampleRows);
          };

          mask = rasterizeAndSample(fontSize);
          var b0 = measureMaskBounds(mask, boxCols, sampleRows);

          if (b0.maxR >= b0.minR) {
            var visH0 = b0.maxR - b0.minR + 1;
            if (visH0 > maxTextRows && fontSize > 26) {
              fontSize = Math.max(26, fontSize * (maxTextRows / visH0) * 0.94);
              mask = rasterizeAndSample(fontSize);
              b0 = measureMaskBounds(mask, boxCols, sampleRows);
            }
          }

          minVisR = b0.minR;
          maxVisR = b0.maxR;
          minVisC = b0.minC;
          maxVisC = b0.maxC;
        }
      } else {
        // Headless Node rounded bitmap fallback for smoke tests
        var upper = clean.toUpperCase();
        var scale = (upper.length <= 8 && maxTextRows >= 14 && upper.length * 12 <= boxCols) ? 2 : 1;
        var glyphW = 6 * scale;
        var glyphH = 7 * scale;
        var totalW = upper.length * glyphW - scale;
        var startBC = Math.max(0, Math.floor((boxCols - totalW) * 0.5));
        var startBR = Math.max(0, Math.floor((sampleRows - glyphH) * 0.5));
        var rawFallback = new Uint8Array(boxCols * sampleRows);

        for (var ci = 0; ci < upper.length; ci++) {
          var pat = FALLBACK_FONT[upper.charAt(ci)] || FALLBACK_FONT[' '];
          for (var pr = 0; pr < 7; pr++) {
            for (var pc = 0; pc < 5; pc++) {
              if (pat[pr].charAt(pc) !== '1') continue;
              for (var dy = 0; dy < scale; dy++) {
                for (var dx = 0; dx < scale; dx++) {
                  var mc = startBC + ci * glyphW + pc * scale + dx;
                  var mr = startBR + pr * scale + dy;
                  if (mc >= 0 && mc < boxCols && mr >= 0 && mr < sampleRows) {
                    rawFallback[mr * boxCols + mc] = 1;
                  }
                }
              }
            }
          }
        }

        mask = pruneOrphanSpikes(rawFallback, boxCols, sampleRows);
        var bf = measureMaskBounds(mask, boxCols, sampleRows);
        minVisR = bf.minR;
        maxVisR = bf.maxR;
        minVisC = bf.minC;
        maxVisC = bf.maxC;
      }

      if (!mask || maxVisR < minVisR || maxVisC < minVisC) {
        return {
          hasText: false,
          minC: Math.floor(cols * 0.5),
          maxC: Math.floor(cols * 0.5),
          minR: Math.floor((centerTop + centerBot) * 0.5),
          maxR: Math.floor((centerTop + centerBot) * 0.5)
        };
      }

      // True visual bounding-box centering
      var swathMidR = (centerTop + centerBot) * 0.5;
      var visMidR = (minVisR + maxVisR) * 0.5;
      var shiftR = Math.round(swathMidR - visMidR);
      if (minVisR + shiftR < centerTop + 1) {
        shiftR = (centerTop + 1) - minVisR;
      }
      if (maxVisR + shiftR > centerBot - 1) {
        shiftR = (centerBot - 1) - maxVisR;
      }

      var boxMidC = (boxLeft + boxRight) * 0.5;
      var visMidC = (minVisC + maxVisC) * 0.5;
      var shiftC = Math.round(boxMidC - visMidC);

      var placedMinC = cols - 1;
      var placedMaxC = 0;
      var placedMinR = rows - 1;
      var placedMaxR = 0;

      for (var tr = minVisR; tr <= maxVisR; tr++) {
        var tRowBase = tr * boxCols;
        var lRow = tr + shiftR;
        if (lRow < centerTop || lRow > centerBot) continue;

        for (var tc = minVisC; tc <= maxVisC; tc++) {
          if (mask[tRowBase + tc] !== 1) continue;
          var lCol = tc + shiftC;
          if (lCol < 1 || lCol >= cols - 1) continue;

          if (lCol < placedMinC) placedMinC = lCol;
          if (lCol > placedMaxC) placedMaxC = lCol;
          if (lRow < placedMinR) placedMinR = lRow;
          if (lRow > placedMaxR) placedMaxR = lRow;

          var hasLeft = tc > 0 && mask[tRowBase + tc - 1] === 1;
          var hasRight = tc < boxCols - 1 && mask[tRowBase + tc + 1] === 1;
          setCell(lCol, lRow, ROLE_TEXT, (hasLeft && hasRight) ? 'w' : 'v');
        }
      }

      return {
        hasText: true,
        minC: placedMinC,
        maxC: placedMaxC,
        minR: placedMinR,
        maxR: placedMaxR
      };
    }

    // -----------------------------------------------------------------------
    // Stamp Frieze Object Band & Compact Rim-Lit Diamond Side Fillers
    // -----------------------------------------------------------------------
    function populateObjectBand(rTop, shapes, startOffset, opts) {
      if (rTop < 0 || rTop + 8 >= rows) return;
      var spriteW = 11;
      var gap = 5;
      var stride = spriteW + gap; // 16 cols per motif slot
      var count = Math.max(1, Math.floor((cols + gap - 4) / stride));
      var totalSpan = count * stride - gap;
      var leftMargin = Math.max(2, Math.floor((cols - totalSpan) * 0.5));

      var slotShapes = new Array(count);
      for (var i0 = 0; i0 < count; i0++) {
        slotShapes[i0] = shapes[(i0 + startOffset) % shapes.length];
      }

      // On Girly top frieze: place Moon or Bow gracefully above the flanking big hearts
      if (opts && opts.frameWings) {
        var moonShape = shapes[0];
        var bowShape = shapes[1];
        var wings = [];
        if (opts.leftWingC >= 0) wings.push({ c: opts.leftWingC, pref: moonShape, alt: bowShape });
        if (opts.rightWingC >= 0) wings.push({ c: opts.rightWingC, pref: bowShape, alt: moonShape });

        for (var wi = 0; wi < wings.length; wi++) {
          var wing = wings[wi];
          var bestIdx = -1;
          var bestDist = 9999;
          for (var si = 0; si < count; si++) {
            var slotMidC = leftMargin + si * stride + 5;
            var d = Math.abs(slotMidC - wing.c);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = si;
            }
          }
          if (bestIdx >= 0 && bestDist <= 10) {
            var curId = slotShapes[bestIdx].id;
            if (curId !== 'crescent-moon' && curId !== 'ribbon-bow') {
              var prevId = bestIdx > 0 ? slotShapes[bestIdx - 1].id : '';
              var nextId = bestIdx < count - 1 ? slotShapes[bestIdx + 1].id : '';
              if (prevId !== wing.pref.id && nextId !== wing.pref.id) {
                slotShapes[bestIdx] = wing.pref;
              } else {
                slotShapes[bestIdx] = wing.alt;
              }
            }
          }
        }
      }

      for (var i = 0; i < count; i++) {
        var c0 = leftMargin + i * stride;
        stampSprite(slotShapes[i].grid, c0, rTop, false);

        if (i < count - 1) {
          var gapMidC = c0 + spriteW + Math.floor(gap * 0.5);
          stampSprite(SPRITE_GAP_DIAMOND_3, gapMidC - 1, rTop + 2, false);
        }
      }

      if (leftMargin >= 6) {
        stampSprite(SPRITE_RIM_DIAMOND_5, Math.floor(leftMargin * 0.5) - 2, rTop + 2, false);
      } else if (leftMargin >= 4) {
        stampSprite(SPRITE_GAP_DIAMOND_3, Math.floor(leftMargin * 0.5) - 1, rTop + 2, false);
      }

      var rightEdgeStart = leftMargin + totalSpan;
      var rightRem = cols - rightEdgeStart;
      if (rightRem >= 6) {
        stampSprite(SPRITE_RIM_DIAMOND_5, rightEdgeStart + Math.floor(rightRem * 0.5) - 2, rTop + 2, false);
      } else if (rightRem >= 4) {
        stampSprite(SPRITE_GAP_DIAMOND_3, rightEdgeStart + Math.floor(rightRem * 0.5) - 1, rTop + 2, false);
      }
    }

    function stampOuterWingFiller(isLeft, wingStartC, wingW, wingMidR) {
      var sprite = SPRITE_RIM_DIAMOND_5;
      var sw = sprite[0].length;
      var sh = sprite.length;
      var halfH = Math.floor(sh * 0.5);
      if (isLeft) {
        var availL = wingStartC - 1;
        if (availL >= sw + 1) {
          var fc = Math.max(1, Math.floor((wingStartC - sw) * 0.5));
          stampSprite(sprite, fc, wingMidR - halfH, false);
        }
      } else {
        var rightEdge = wingStartC + wingW + 1;
        var availR = (cols - 1) - rightEdge;
        if (availR >= sw + 1) {
          var rc = rightEdge + Math.floor((availR - sw) * 0.5);
          if (rc + sw - 1 < cols - 1) {
            stampSprite(sprite, rc, wingMidR - halfH, false);
          }
        }
      }
    }

    // Register 6 sparing ultra-slow breathing '*' sparkle cells around a 17x14 Girly Big Heart
    function registerHeartSparkles(hC, htR, centerTop, centerBot, wingIndex) {
      var count = GIRLY_HEART_SPARKLE_OFFSETS.length;
      var period = wingIndex === 0 ? 10.8 : 12.0; // Slow ~10.8–12.0s cycle per heart
      var basePhase = wingIndex === 0 ? 0.35 : 1.95;
      var phaseStep = (Math.PI * 2) / count;

      for (var i = 0; i < count; i++) {
        var off = GIRLY_HEART_SPARKLE_OFFSETS[i];
        var sc = hC + off.dc;
        var sr = htR + off.dr;
        if (sc < 1 || sc >= cols - 1 || sr < centerTop || sr > centerBot) continue;

        var idx = sr * cols + sc;
        // Never overlap heart cells, outer diamond filler, or knitted text
        if (baseRole[idx] !== ROLE_WOOL) continue;
        if (sc > 0 && baseRole[idx - 1] === ROLE_TEXT) continue;
        if (sc < cols - 1 && baseRole[idx + 1] === ROLE_TEXT) continue;

        girlySparkles.push({
          idx: idx,
          wing: wingIndex,
          period: period,
          phase: basePhase + i * phaseStep
        });
      }
    }

    // -----------------------------------------------------------------------
    // Populate Mode Composition ('christmas' or 'girly')
    // -----------------------------------------------------------------------
    function populateSweaterComposition(isGirly) {
      var shapes = isGirly ? GIRLY_SHAPES : CHRISTMAS_SHAPES;

      var drawMainBorder = function (rTop, heightRows) {
        if (isGirly) {
          drawGirlyRunningHeartsBand(rTop, heightRows);
        } else {
          drawChristmasThickZigzag(rTop, heightRows);
        }
      };

      // Responsive center band sizing (comfortable room for 15x13 snowflake or 17x14 big heart)
      var midR = Math.floor(rows * 0.50);
      var centerHalf = rows >= 72 ? 10 : (rows >= 62 ? 9 : 8);
      var centerTop = clamp(midR - centerHalf, 15, Math.max(15, rows - 19));
      var centerBot = clamp(midR + centerHalf, centerTop + 16, rows - 16);
      var centerH = centerBot - centerTop + 1;

      var sideReserve = cols >= 106 ? 21 : (cols >= 80 ? 18 : 6);

      // 1. Knit pure white bold italic Georgia center greeting text
      var textBounds = knitGreetingIntoCenter(centerTop, centerBot, sideReserve);

      // 2. Place Large Flanking Motifs
      var leftAvail = textBounds.hasText ? (textBounds.minC - 2) : Math.floor(cols * 0.30);
      var rightStartMin = textBounds.hasText ? (textBounds.maxC + 3) : Math.floor(cols * 0.70);
      var rightAvail = (cols - 1) - rightStartMin;

      var leftWingCenterC = -1;
      var rightWingCenterC = -1;

      if (!isGirly) {
        // CHRISTMAS: All-8 Rim-Lit 15x13 Snowflake + Compact Solid 5x5 Rim Diamond side filler
        var sfW = 15;
        var sfH = 13;
        var sfR = centerTop + Math.floor((centerH - sfH) * 0.5);

        var placeSnowflakeWing = function (centerC, isLeft) {
          var sC = centerC - 7;
          stampSprite(SPRITE_RIM8_SNOWFLAKE_15, sC, sfR, true);
          stampOuterWingFiller(isLeft, sC, sfW, sfR + 6);
        };

        if (leftAvail >= sfW + 1) {
          leftWingCenterC = Math.max(8, Math.floor(leftAvail * 0.5));
          placeSnowflakeWing(leftWingCenterC, true);
        }
        if (rightAvail >= sfW + 1) {
          rightWingCenterC = Math.min(cols - 9, rightStartMin + Math.floor(rightAvail * 0.5));
          placeSnowflakeWing(rightWingCenterC, false);
        }
      } else {
        // GIRLY: 17x14 Full White-Laced Big Heart (2 rows breathing room above / 1 below on compact viewports,
        // symmetric on even heights) + Compact 5x5 Rim Diamond + ultra-slow breathing '*' sparkles
        var htW = 17;
        var htH = 14;
        var htR = clamp(
          centerTop + Math.ceil((centerH - htH) * 0.5),
          centerTop,
          Math.max(centerTop, centerBot - htH + 1)
        );

        var placeHeartWing = function (centerC, isLeft, wingIndex) {
          var hC = centerC - Math.floor(htW * 0.5);
          stampSprite(SPRITE_BIG_HEART_LACED_17X14, hC, htR, true);
          stampOuterWingFiller(isLeft, hC - 2, htW + 4, htR + 6);
          registerHeartSparkles(hC, htR, centerTop, centerBot, wingIndex);
        };

        if (leftAvail >= htW + 1) {
          leftWingCenterC = Math.max(9, Math.floor(leftAvail * 0.5));
          placeHeartWing(leftWingCenterC, true, 0);
        }
        if (rightAvail >= htW + 1) {
          rightWingCenterC = Math.min(cols - 10, rightStartMin + Math.floor(rightAvail * 0.5));
          placeHeartWing(rightWingCenterC, false, 1);
        }
      }

      // 3. Upper & Lower Center-Band Dividers (Christmas: M1 Soft Blue | Girly: No-White All Pink)
      var divHeight = drawCenterDividers(centerTop, centerBot, isGirly);
      var uDivBot = centerTop - 1;
      var lDivTop = centerBot + 1;
      var breathRows = rows >= 74 ? 2 : 1;

      // 4. Top Crisp Object Band
      var topObjBot = uDivBot - divHeight - breathRows;
      var topObjTop = topObjBot - 8;
      if (topObjTop >= 0) {
        populateObjectBand(topObjTop, shapes, 0, {
          frameWings: isGirly,
          leftWingC: leftWingCenterC,
          rightWingC: rightWingCenterC
        });
      }

      // 5. Top Bold Border (Christmas: Thick Zigzag | Girly: Running Hearts + dainty top scallop dots)
      var topSpace = topObjTop;
      if (topSpace >= 6) {
        var topBorderTop = topObjTop - 6;
        drawMainBorder(topBorderTop, 5);
        if (isGirly) {
          if (topBorderTop >= 2) {
            drawGirlyScallopRow(topBorderTop - 2);
          } else if (topBorderTop === 1) {
            drawGirlyScallopRow(0);
          }
          if (topBorderTop >= 9) {
            drawMainBorder(1, 5);
            drawGirlyScallopRow(0);
          }
        } else {
          if (topBorderTop >= 3) {
            drawPairedLightRail(topBorderTop - 2, 0);
          }
          if (topBorderTop >= 9) {
            drawMainBorder(0, 5);
          }
        }
      } else if (topSpace >= 4) {
        var tH = (isGirly && topSpace === 5) ? 4 : (topSpace >= 5 ? 5 : 4);
        var tStart = (isGirly && topSpace === 5) ? 1 : 0;
        drawMainBorder(tStart, tH);
        if (isGirly && tStart >= 1) {
          drawGirlyScallopRow(0);
        }
      } else if (isGirly && topSpace >= 1) {
        drawGirlyScallopRow(0);
      }

      // 6. Bottom Crisp Object Band (offset by 3 -> Girly anchors bottom with TWO lush green trees!)
      var botObjTop = lDivTop + divHeight + breathRows;
      var botObjEnd = botObjTop + 8;
      var botRem = (rows - 1) - botObjEnd;

      if (botObjEnd < rows) {
        populateObjectBand(botObjTop, shapes, 3, { frameWings: false });
      }

      // 7. Bottom Bold Border (Symmetrical mirror)
      if (botRem >= 6) {
        var botBorderTop = botObjEnd + 2;
        drawMainBorder(botBorderTop, 5);
        var afterBot = (rows - 1) - (botBorderTop + 4);
        if (afterBot >= 3) {
          if (isGirly) drawGirlyScallopRow(botBorderTop + 6);
          else drawPairedLightRail(botBorderTop + 6, 0);
        }
        if (afterBot >= 9) {
          drawMainBorder(rows - 5, 5);
        }
      } else if (botRem === 5) {
        drawMainBorder(botObjEnd + 2, 4);
      } else if (botRem >= 4) {
        drawMainBorder(rows - 4, 4);
      }
    }

    // -----------------------------------------------------------------------
    // Populate Pattern Buffers
    // -----------------------------------------------------------------------
    function populatePatternBuffers() {
      if (totalCells === 0) return;

      snowmanEyes = [];
      girlySparkles = [];
      for (var i = 0; i < totalCells; i++) {
        baseChar[i] = 'v';
        baseRole[i] = ROLE_WOOL;
        baseJewel[i] = 0;
      }

      populateSweaterComposition(modeId === 'girly');
    }

    // -----------------------------------------------------------------------
    // Allocate Grid Buffers
    // -----------------------------------------------------------------------
    function allocateGrid(newCols, newRows) {
      cols = newCols;
      rows = newRows;
      totalCells = cols * rows;

      baseChar = new Array(totalCells);
      baseRole = new Uint8Array(totalCells);
      baseJewel = new Uint8Array(totalCells);
      baseSlub = new Float32Array(totalCells);

      dispX = new Float32Array(totalCells);
      dispY = new Float32Array(totalCells);
      velX = new Float32Array(totalCells);
      velY = new Float32Array(totalCells);
      press = new Float32Array(totalCells);

      ripDispX = new Float32Array(totalCells);
      ripDispY = new Float32Array(totalCells);
      ripLift = new Float32Array(totalCells);

      embActive = new Uint8Array(totalCells);
      embGlyph = new Uint8Array(totalCells);
      embColor = new Uint8Array(totalCells);
      embAge = new Float32Array(totalCells);
      embLife = new Float32Array(totalCells);
      hasActiveEmb = false;

      ovStamp = new Int32Array(totalCells);
      ovChar = new Array(totalCells);
      ovR = new Uint8Array(totalCells);
      ovG = new Uint8Array(totalCells);
      ovB = new Uint8Array(totalCells);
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

    // -----------------------------------------------------------------------
    // Interactions: Soft Whisper Ripple, Calm Fluid Hover, Glistening Charms, Drag Embroidery
    // -----------------------------------------------------------------------
    function spawnSoftWhisperRipple(px, py) {
      var rp = ripples[rippleHead];
      rippleHead = (rippleHead + 1) % MAX_RIPPLES;
      rp.active = true;
      rp.x = px;
      rp.y = py;
      rp.age = 0;
      rp.maxAge = 1.65;
      rp.maxRadius = 135;
      rp.nudgeAmp = 1.35;
      rp.liftStrength = 0.24;
    }

    function brushFabric(px, py, mvx, mvy) {
      if (totalCells === 0) return;
      var radius = 56;
      var radius2 = radius * radius;
      var minC = clamp(Math.floor((px - radius - offsetX) / CELL_W), 0, cols - 1);
      var maxC = clamp(Math.ceil((px + radius - offsetX) / CELL_W), 0, cols - 1);
      var minR = clamp(Math.floor((py - radius - offsetY) / CELL_H), 0, rows - 1);
      var maxR = clamp(Math.ceil((py + radius - offsetY) / CELL_H), 0, rows - 1);

      var speed = Math.hypot(mvx, mvy);
      var speedClamp = Math.min(speed, 40);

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
          var radialPush = (1.30 + speedClamp * 0.075) * w;
          velX[idx] += (dx * invDist * radialPush + mvx * 0.22 * w);
          velY[idx] += (dy * invDist * radialPush + mvy * 0.22 * w);

          var pTarget = Math.min(0.45, w * (0.24 + speedClamp * 0.006));
          if (pTarget > press[idx]) {
            press[idx] = lerp(press[idx], pTarget, 0.35);
          }
        }
      }
    }

    function stitchEmbroideryCell(col, row) {
      if (col < 0 || col >= cols || row < 0 || row >= rows) return;
      var idx = row * cols + col;
      stitchSeq++;
      embActive[idx] = 1;
      embGlyph[idx] = stitchSeq % 3;
      embColor[idx] = Math.floor(stitchSeq / 2) % 6;
      embAge[idx] = 0;
      embLife[idx] = 4.2 + (stitchSeq % 5) * 0.16;
      hasActiveEmb = true;

      velY[idx] += 9;
      velX[idx] += ((stitchSeq & 1) ? 4.5 : -4.5);
      press[idx] = Math.max(press[idx], 0.42);

      var adjC = col + ((stitchSeq & 1) ? 1 : -1);
      if (adjC >= 0 && adjC < cols) {
        var aIdx = row * cols + adjC;
        if (embActive[aIdx] === 0) {
          embActive[aIdx] = 1;
          embGlyph[aIdx] = 0;
          embColor[aIdx] = embColor[idx];
          embAge[aIdx] = 0;
          embLife[aIdx] = embLife[idx] - 0.14;
          velY[aIdx] += 6;
          press[aIdx] = Math.max(press[aIdx], 0.28);
        }
      }
    }

    function stitchEmbroideryLine(c0, r0, c1, r1) {
      var dc = Math.abs(c1 - c0);
      var dr = Math.abs(r1 - r0);
      var sx = c0 < c1 ? 1 : -1;
      var sy = r0 < r1 ? 1 : -1;
      var err = dc - dr;
      var steps = 0;
      var maxSteps = dc + dr + 2;

      while (steps++ < maxSteps) {
        stitchEmbroideryCell(c0, r0);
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
      var b = blooms[bloomHead];
      bloomHead = (bloomHead + 1) % MAX_BLOOMS;
      var chosen = CLICK_CHARMS[charmCycleIdx % CLICK_CHARMS.length];
      charmCycleIdx = (charmCycleIdx + 1) % CLICK_CHARMS.length;

      b.active = true;
      b.spawnSeq = ++bloomSeqCounter;
      b.col = col;
      b.row = row;
      b.age = 0;
      b.holdTime = 4.25;
      b.stitchStep = clamp(1.18 / Math.max(12, chosen.count), 0.014, 0.034);
      b.charm = chosen;
      b.lastRingPopped = -1;

      spawnSoftWhisperRipple(offsetX + col * CELL_W, offsetY + row * CELL_H);
    }

    function getCharmItemRgb(item, pulse, age) {
      var base = CHARM_SOLID_COLORS[item.code] || CHARM_SOLID_COLORS.H;
      if (item.isGlisten) {
        var twinkle = 0.5 + 0.5 * Math.sin(age * 5.2 + item.dc * 1.15 + item.dr * 0.95);
        return mixRgb(base, pal.sparklePeakRgb, 0.16 + twinkle * 0.42);
      }
      return mixRgb(base, pal.sparklePeakRgb, pulse * 0.10);
    }

    // -----------------------------------------------------------------------
    // Public API Methods
    // -----------------------------------------------------------------------
    function resize(w, h, newDpr) {
      width = Math.max(1, w || 960);
      height = Math.max(1, h || 600);
      dpr = Math.max(1, newDpr || 1);

      var newCols = Math.max(24, Math.floor(width / CELL_W));
      var newRows = Math.max(24, Math.floor(height / CELL_H));
      offsetX = (width - (newCols - 1) * CELL_W) * 0.5;
      offsetY = (height - (newRows - 1) * CELL_H) * 0.5;

      if (newCols !== cols || newRows !== rows) {
        allocateGrid(newCols, newRows);
      }
      rebuildWoolTile();
    }

    function setMode(nextModeId) {
      var next = (nextModeId === 'girly') ? 'girly' : 'christmas';
      if (next !== modeId || totalCells === 0) {
        modeId = next;
        pal = COMPILED_PALETTES[modeId];
        rebuildWoolTile();
        if (totalCells > 0) {
          populatePatternBuffers();
        }
      }
    }

    function getMode() {
      return modeId;
    }

    function setPalette(nextPaletteId) {
      if (nextPaletteId === 'pink' || nextPaletteId === 'blush' || nextPaletteId === 'girly') {
        setMode('girly');
      } else if (nextPaletteId === 'frost' || nextPaletteId === 'blue' || nextPaletteId === 'christmas') {
        setMode('christmas');
      }
    }

    function setGreetingText(text) {
      var next = (text === undefined || text === null) ? '' : String(text);
      if (next !== greetingText || totalCells === 0) {
        greetingText = next;
        if (totalCells > 0) {
          populatePatternBuffers();
        }
      }
    }

    function getGreetingText() {
      return greetingText;
    }

    function getThemeInfo() {
      var t = pal.theme;
      return {
        id: pal.id,
        name: pal.name,
        mode: modeId,
        greetingText: greetingText,
        bg: t.bg,
        textColor: t.textColor,
        textShadow: t.textShadow,
        isLight: t.isLight
      };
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
      var steps = Math.min(6, Math.max(1, Math.ceil(dist / 18)));
      for (var s = 1; s <= steps; s++) {
        var f = s / steps;
        brushFabric(
          lerp(prevPtrX, ptrX, f),
          lerp(prevPtrY, ptrY, f),
          mvx / steps,
          mvy / steps
        );
      }

      if (pointerDownFlag) {
        var col = pxToCol(x);
        var row = pxToRow(y);
        if (col !== lastDragCol || row !== lastDragRow) {
          if (lastDragCol >= 0) {
            stitchEmbroideryLine(lastDragCol, lastDragRow, col, row);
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

    // -----------------------------------------------------------------------
    // Simulation Step
    // -----------------------------------------------------------------------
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

        var eased = 1.0 - Math.pow(1.0 - t, 2.75);
        var curR = eased * rp.maxRadius;
        var envIn = smoothstep(0.0, 0.09, t);
        var envOut = Math.pow(1.0 - t, 1.75);
        var env = envIn * envOut;

        var sigma = 20.0 + t * 17.0;
        var bandCut = sigma * 2.4;
        var outerR = curR + bandCut;
        var innerR = Math.max(0, curR - bandCut);
        var outerR2 = outerR * outerR;
        var innerR2 = innerR * innerR;
        var invSigma2 = 1.0 / (sigma * sigma);

        var minC = clamp(Math.floor((rp.x - outerR - offsetX) / CELL_W), 0, cols - 1);
        var maxC = clamp(Math.ceil((rp.x + outerR - offsetX) / CELL_W), 0, cols - 1);
        var minR = clamp(Math.floor((rp.y - outerR - offsetY) / CELL_H), 0, rows - 1);
        var maxR = clamp(Math.ceil((rp.y + outerR - offsetY) / CELL_H), 0, rows - 1);

        var nudgeAmp = rp.nudgeAmp * env;
        var liftAmp = rp.liftStrength * env;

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

            var lVal = liftAmp * bell;
            if (lVal > ripLift[idx]) ripLift[idx] = lVal;
          }
        }
      }

      // 2. Integrate gentle critically-damped hover spring physics
      var stiffness = 18.0;
      var damping = 9.5;
      var pressDecay = Math.exp(-1.55 * h);
      var maxDisp = 1.35;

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
            Math.abs(dx) < 0.005 &&
            Math.abs(dy) < 0.005 &&
            Math.abs(vx) < 0.02 &&
            Math.abs(vy) < 0.02 &&
            pr < 0.003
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

      // 3. Advance Big Plush 11x11 Glistening Click Charms
      for (var bi = 0; bi < MAX_BLOOMS; bi++) {
        var b = blooms[bi];
        if (!b.active) continue;
        b.age += h;

        var chObj = b.charm;
        for (var ring = b.lastRingPopped + 1; ring <= 5; ring++) {
          if (b.age >= RING_ENTER[ring]) {
            b.lastRingPopped = ring;
            var items = chObj.items;
            for (var pi = 0; pi < items.length; pi++) {
              var item = items[pi];
              if (item.ring !== ring) continue;
              var tc = b.col + item.dc;
              var tr = b.row + item.dr;
              if (tc >= 0 && tc < cols && tr >= 0 && tr < rows) {
                var tidx = tr * cols + tc;
                var distR = Math.hypot(item.dc, item.dr) || 1;
                velX[tidx] += (item.dc / distR) * 4.5;
                velY[tidx] += (item.dr / distR) * 3.8 + 2.2;
                press[tidx] = Math.max(press[tidx], 0.25);
              }
            }
          }
        }

        var holdEnd = RING_ENTER[5] + b.holdTime;
        var totalBloomTime = holdEnd + chObj.count * b.stitchStep + 0.30;
        if (b.age >= totalBloomTime) {
          b.active = false;
        }
      }

      // 4. Advance freehand rainbow cross-stitch embroidery trail
      if (hasActiveEmb) {
        var anyLeft = false;
        for (var ei = 0; ei < totalCells; ei++) {
          if (embActive[ei] === 0) continue;
          embAge[ei] += h;
          if (embAge[ei] >= embLife[ei]) {
            embActive[ei] = 0;
            embAge[ei] = 0;
          } else {
            anyLeft = true;
          }
        }
        hasActiveEmb = anyLeft;
      }
    }

    // -----------------------------------------------------------------------
    // Render Frame
    // -----------------------------------------------------------------------
    var EMB_GLYPHS = ['x', 'w', 'v'];

    function render(ctx) {
      if (totalCells === 0) {
        resize(
          (canvas && (canvas.clientWidth || canvas.width)) || 960,
          (canvas && (canvas.clientHeight || canvas.height)) || 600,
          (typeof window !== 'undefined' && window.devicePixelRatio) || 1
        );
      }

      // 1. Cozy knit ground fill + fluffy interlocking knit-ply micro-texture tile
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

      // 2. Prepare Per-Frame Overlay Buffer
      frameId++;
      if (frameId >= 0x7ffffff0) {
        ovStamp.fill(0);
        frameId = 1;
      }

      // Layer A1 (Christmas): Snowman's light-blue eyes gently blinking / shimmering every ~4.5s
      if (modeId === 'christmas' && snowmanEyes.length > 0) {
        var eyeShimmer = pal.eyeShimmerRgb;
        var eyeLight = pal.lightRgb;
        var blinkPeriod = 4.5;

        for (var ei = 0; ei < snowmanEyes.length; ei++) {
          var eye = snowmanEyes[ei];
          var eIdx = eye.idx;
          if (eIdx < 0 || eIdx >= totalCells) continue;
          if (embActive[eIdx] !== 0) continue;

          var localT = (simTime + eye.phase) % blinkPeriod;
          if (localT >= 0.44) continue;

          var eChar = 'o';
          var eRgb;
          var eBlend;

          if (localT < 0.13) {
            var sIn = Math.sin((localT / 0.13) * Math.PI);
            eRgb = eyeShimmer;
            eBlend = 0.65 * sIn;
          } else if (localT < 0.29) {
            eChar = '-';
            eRgb = mixRgb(eyeLight, eyeShimmer, 0.35);
            eBlend = 0.92;
          } else {
            var sOut = Math.sin(((localT - 0.29) / 0.15) * Math.PI);
            eRgb = eyeShimmer;
            eBlend = 0.68 * sOut;
          }

          if (eBlend > 0.02) {
            ovStamp[eIdx] = frameId;
            ovChar[eIdx] = eChar;
            ovR[eIdx] = eRgb[0];
            ovG[eIdx] = eRgb[1];
            ovB[eIdx] = eRgb[2];
            ovBlend[eIdx] = eBlend;
            ovUseBaseChar[eIdx] = 0;
          }
        }
      }

      // Layer A2 (Girly): Ultra-slow staggered breathing '*' sparkles tucked around each 17x14 Big Heart
      // (Staggered ~10.8–12.0s sinusoidal cycles so 1–2 crisp white '*' ALWAYS glisten per heart!)
      if (modeId === 'girly' && girlySparkles.length > 0) {
        var spWhite = pal.whiteRgb;
        var spPeak = pal.sparklePeakRgb;

        for (var si = 0; si < girlySparkles.length; si++) {
          var sp = girlySparkles[si];
          var sIdx = sp.idx;
          if (sIdx < 0 || sIdx >= totalCells) continue;
          if (embActive[sIdx] !== 0) continue;

          var raw = 0.5 + 0.5 * Math.sin((simTime / sp.period) * Math.PI * 2 + sp.phase);
          var sBlend = smoothstep(0.66, 0.99, raw);
          if (sBlend <= 0.02) continue;

          var spRgb = mixRgb(spWhite, spPeak, sBlend * 0.25);
          ovStamp[sIdx] = frameId;
          ovChar[sIdx] = '*';
          ovR[sIdx] = spRgb[0];
          ovG[sIdx] = spRgb[1];
          ovB[sIdx] = spRgb[2];
          ovBlend[sIdx] = sBlend * 0.96;
          ovUseBaseChar[sIdx] = 0;
        }
      }

      // Layer B: Glistening Big Plush 11x11 Click Charms
      // Sort active blooms by spawnSeq ascending so newer clicks ALWAYS render on top
      activeBloomSortBuf.length = 0;
      for (var bi0 = 0; bi0 < MAX_BLOOMS; bi0++) {
        if (blooms[bi0].active) {
          activeBloomSortBuf.push(blooms[bi0]);
        }
      }
      if (activeBloomSortBuf.length > 1) {
        activeBloomSortBuf.sort(function (a, b) {
          return a.spawnSeq - b.spawnSeq;
        });
      }

      var sparklePeak = pal.sparklePeakRgb;
      for (var bi = 0; bi < activeBloomSortBuf.length; bi++) {
        var b = activeBloomSortBuf[bi];
        var chObj = b.charm;
        var items = chObj.items;
        var holdEnd = RING_ENTER[5] + b.holdTime;
        var pulse = 0.5 + 0.5 * Math.sin(b.age * 2.5);

        for (var pi = 0; pi < items.length; pi++) {
          var item = items[pi];
          var tc = b.col + item.dc;
          var tr = b.row + item.dr;
          if (tc < 0 || tc >= cols || tr < 0 || tr >= rows) continue;

          var enterStart = RING_ENTER[item.ring];
          if (b.age < enterStart) continue;

          var unknitStart = holdEnd + item.unknitRank * b.stitchStep;
          var unknitDur = 0.24;
          if (b.age >= unknitStart + unknitDur) continue;

          var blend = 1.0;
          var useBaseCh = 0;
          var isPop = false;

          if (b.age < enterStart + 0.085) {
            var inT = clamp((b.age - enterStart) / 0.085, 0, 1);
            blend = smoothstep(0, 1, inT);
            isPop = (b.age - enterStart) < 0.032;
          } else if (b.age > unknitStart) {
            var outT = clamp((b.age - unknitStart) / unknitDur, 0, 1);
            blend = 1.0 - smoothstep(0, 1, outT);
            if (outT > 0.52) useBaseCh = 1;
          }

          if (blend <= 0.015) continue;

          var tidx = tr * cols + tc;
          var cRgb = getCharmItemRgb(item, pulse, b.age);
          if (isPop) {
            cRgb = mixRgb(cRgb, sparklePeak, 0.28);
          }

          if (ovStamp[tidx] === frameId && blend < 0.99) {
            var prevB = ovBlend[tidx];
            var outB = blend + prevB * (1.0 - blend);
            if (outB > 0.001) {
              var invOut = 1.0 / outB;
              ovR[tidx] = Math.round((cRgb[0] * blend + ovR[tidx] * prevB * (1.0 - blend)) * invOut);
              ovG[tidx] = Math.round((cRgb[1] * blend + ovG[tidx] * prevB * (1.0 - blend)) * invOut);
              ovB[tidx] = Math.round((cRgb[2] * blend + ovB[tidx] * prevB * (1.0 - blend)) * invOut);
              ovBlend[tidx] = outB;
            }
            if (useBaseCh === 0 && blend > 0.38) {
              ovChar[tidx] = item.ch;
              ovUseBaseChar[tidx] = 0;
            }
          } else {
            ovStamp[tidx] = frameId;
            ovChar[tidx] = item.ch;
            ovR[tidx] = cRgb[0];
            ovG[tidx] = cRgb[1];
            ovB[tidx] = cRgb[2];
            ovBlend[tidx] = blend;
            ovUseBaseChar[tidx] = useBaseCh;
          }
        }
      }

      // 3. Configure crisp monospace knit typography
      ctx.font = FONT_SPEC;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      var invCols = 1 / Math.max(1, cols);
      var invRows = 1 / Math.max(1, rows);

      var woolRamp = pal.woolRamp;
      var lightRamp = pal.lightRamp;
      var whiteRamp = pal.whiteRamp;
      var textRamp = pal.textRamp;
      var heartRamp = pal.heartRamp;
      var heartHiRamp = pal.heartHiRamp;
      var twigRamp = pal.twigRamp;
      var creamRamp = pal.creamRamp;
      var jewelRamps = pal.jewelRamps;
      var woolTouchRgb = pal.woolTouchRgb;
      var rippleTintRgb = pal.rippleTintRgb;

      var lastFill = '';

      // 4. Main Stitch Render Loop (100% STATIC cloth sheen)
      for (var r = 0; r < rows; r++) {
        var yBase = offsetY + r * CELL_H;
        var rowBase = r * cols;
        var ny = r * invRows;
        var rowDiag = ny * 3.0;

        for (var c = 0; c < cols; c++) {
          var idx = rowBase + c;
          var xBase = offsetX + c * CELL_W;
          var nx = c * invCols;

          var diag = nx * 3.6 + rowDiag;
          var rawSheen = 0.5 + 0.5 * Math.sin(diag);
          var clothSheen = rawSheen * rawSheen * (3 - 2 * rawSheen);

          var role = baseRole[idx];
          var bCh = baseChar[idx];
          var slub = baseSlub[idx] * 0.075;
          var plyAlt = ((c + r) & 1) === 0 ? 0.05 : -0.04;
          var rampObj;
          var rStep;

          if (role === ROLE_WOOL) {
            rampObj = woolRamp;
            rStep = clamp(Math.round((0.30 + clothSheen * 0.55 + slub + plyAlt) * 9), 0, 9);
          } else if (role === ROLE_LIGHT) {
            rampObj = lightRamp;
            rStep = clamp(Math.round((0.28 + clothSheen * 0.58 + plyAlt) * 7), 0, 7);
          } else if (role === ROLE_WHITE) {
            rampObj = whiteRamp;
            rStep = clamp(Math.round(3.0 + clothSheen * 2.0 + plyAlt * 1.5), 0, 5);
          } else if (role === ROLE_TEXT) {
            rampObj = textRamp;
            rStep = 3; // Pure crisp static #ffffff
          } else if (role === ROLE_PLUSH_HEART) {
            rampObj = heartRamp;
            rStep = clamp(Math.round((0.32 + clothSheen * 0.56 + plyAlt) * 7), 0, 7);
          } else if (role === ROLE_HEART_HI) {
            rampObj = heartHiRamp;
            rStep = clamp(Math.round(2.4 + clothSheen * 2.6), 0, 5);
          } else if (role === ROLE_TWIG) {
            rampObj = twigRamp;
            rStep = clamp(Math.round((0.28 + clothSheen * 0.58 + plyAlt) * 5), 0, 5);
          } else if (role === ROLE_CREAM) {
            rampObj = creamRamp;
            rStep = clamp(Math.round((0.35 + clothSheen * 0.50 + plyAlt) * 5), 0, 5);
          } else {
            rampObj = jewelRamps[baseJewel[idx]];
            var staticJewelTone = 0.5 + 0.5 * Math.sin(c * 0.34 + r * 0.52);
            rStep = clamp(Math.round(4.0 + staticJewelTone * 2.8), 0, 7);
          }

          var pr = press[idx];
          var rLift = ripLift[idx];
          var hasOverlay = (ovStamp[idx] === frameId);
          var hasEmb = (embActive[idx] !== 0);

          var ch = bCh;
          var fill;

          if (!hasOverlay && !hasEmb && pr < 0.04 && rLift < 0.015) {
            fill = rampObj.css[rStep];
          } else {
            var baseRgb = rampObj.rgb[rStep];
            var curR = baseRgb[0];
            var curG = baseRgb[1];
            var curB = baseRgb[2];

            // Calm velvety hover tint ONLY (never swap 'w'/'v' -> 'u')
            if (pr >= 0.04) {
              var pAmt = clamp(pr * 0.24, 0, 0.18);
              curR = lerp(curR, woolTouchRgb[0], pAmt);
              curG = lerp(curG, woolTouchRgb[1], pAmt);
              curB = lerp(curB, woolTouchRgb[2], pAmt);
            }

            // Soft Whisper click ripple highlight
            if (rLift >= 0.015) {
              var rlAmt = clamp(rLift, 0, 0.28);
              curR = lerp(curR, rippleTintRgb[0], rlAmt);
              curG = lerp(curG, rippleTintRgb[1], rlAmt);
              curB = lerp(curB, rippleTintRgb[2], rlAmt);
            }

            // Freehand rainbow cross-stitch embroidery trail
            if (hasEmb) {
              var eAge = embAge[idx];
              var eLife = embLife[idx];
              var eRem = eLife - eAge;
              var eBlend = 1.0;
              if (eAge < 0.08) {
                eBlend = smoothstep(0, 1, eAge / 0.08);
              } else if (eRem < 0.78) {
                eBlend = smoothstep(0, 1, clamp(eRem / 0.78, 0, 1));
              }
              var eWave = 0.5 + 0.5 * Math.sin(simTime * 2.8 + c * 0.42 + r * 0.36);
              var eStep = clamp(Math.round(3.6 + eWave * 3.4), 0, 7);
              var eRgb = jewelRamps[embColor[idx]].rgb[eStep];
              curR = lerp(curR, eRgb[0], eBlend);
              curG = lerp(curG, eRgb[1], eBlend);
              curB = lerp(curB, eRgb[2], eBlend);
              if (eBlend > 0.45) {
                ch = EMB_GLYPHS[embGlyph[idx]];
              }
            }

            // Overlay (Snowman eye blink, Girly breathing heart sparkle, or Click Charm)
            if (hasOverlay) {
              var oB = ovBlend[idx];
              curR = lerp(curR, ovR[idx], oB);
              curG = lerp(curG, ovG[idx], oB);
              curB = lerp(curB, ovB[idx], oB);
              if (ovUseBaseChar[idx] === 0 && oB > 0.38) {
                ch = ovChar[idx];
              }
            }

            fill = rgbStr(Math.round(curR), Math.round(curG), Math.round(curB));
          }

          if (fill !== lastFill) {
            ctx.fillStyle = fill;
            lastFill = fill;
          }

          ctx.fillText(
            ch,
            xBase + dispX[idx] + ripDispX[idx],
            yBase + dispY[idx] + ripDispY[idx]
          );
        }
      }
    }

    // Initialize immediately
    var initW = (canvas && (canvas.clientWidth || canvas.width)) || 960;
    var initH = (canvas && (canvas.clientHeight || canvas.height)) || 600;
    var initDpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    resize(initW, initH, initDpr);

    return {
      resize: resize,
      step: step,
      render: render,
      pointerMove: pointerMove,
      pointerDown: pointerDown,
      pointerUp: pointerUp,
      setMode: setMode,
      getMode: getMode,
      setPalette: setPalette,
      setGreetingText: setGreetingText,
      getGreetingText: getGreetingText,
      getTheme: getThemeInfo,
      getThemeInfo: getThemeInfo
    };
  }

  var plushScene = {
    create: create,
    _pruneOrphanSpikes: pruneOrphanSpikes
  };

  root.SWEATERTABS_SCENES.plush = plushScene;
  root.WINTER_SCENES.plush = plushScene;
})();
