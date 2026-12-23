/**
 * SweaterTabs — Cozy Knit Home Page for Chrome
 * Controls 7 curated winter knit scenes at true cozy Studio zoom scale (61 plush rows),
 * bouncy standalone translucent corner icons, and Snow-Dusted Cabin 2-pane Settings.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'sweatertabs_prefs_v1';
  // Locks full-screen MacBook / desktop height to 61 plush rows (ending cleanly at top & bottom borders!)
  var TARGET_LOGICAL_H = 676;

  var DEFAULT_MESSAGES = [
    'Good {tod}, {name}.',
    'Stay warm today, {name}.',
    'Fresh wool, fresh tab.',
    'Time for a hot cocoa, {name}?',
    'Click anywhere to knit a charm.',
    'Cozy vibes only, {name}.',
    'Make something delightful today.',
    'Take a slow breath, {name}.',
    'Sweater weather in every tab.',
    'What are we building today, {name}?',
    'Catch a falling star in the pines.',
    'Soft light, warm tea, clear mind.'
  ];

  var THEMES = [
    {
      id: 'plush-xmas',
      engine: 'plush',
      mode: 'christmas',
      palette: 'frost',
      tint: 'frost',
      bg: '#2d6488',
      usesKnittedWord: true
    },
    {
      id: 'hearts-girly',
      engine: 'plush',
      mode: 'girly',
      palette: 'pink',
      tint: 'pink',
      bg: '#8a3558',
      usesKnittedWord: true
    },
    {
      id: 'pines-frost',
      engine: 'santaArgyle',
      mode: 'santa-night',
      palette: 'frost',
      tint: 'frost',
      bg: '#2d6488',
      usesKnittedWord: false
    },
    {
      id: 'pines-nordic',
      engine: 'santaArgyle',
      mode: 'santa-night',
      palette: 'nordic',
      tint: 'nordic',
      bg: '#193957',
      usesKnittedWord: false
    },
    {
      id: 'argyle-nordic',
      engine: 'santaArgyle',
      mode: 'jumbo-argyle',
      palette: 'nordic',
      tint: 'nordic',
      bg: '#193957',
      usesKnittedWord: false
    },
    {
      id: 'argyle-frost',
      engine: 'santaArgyle',
      mode: 'jumbo-argyle',
      palette: 'frost',
      tint: 'frost',
      bg: '#2d6488',
      usesKnittedWord: false
    },
    {
      id: 'argyle-pink',
      engine: 'santaArgyle',
      mode: 'jumbo-argyle',
      palette: 'pink',
      tint: 'pink',
      bg: '#8a3558',
      usesKnittedWord: false
    }
  ];

  var DEFAULT_PREFS = {
    themeId: 'plush-xmas',
    showGreeting: true,
    displayName: '',
    knitWord: 'hello.',
    greetingMode: 'messages', // 'messages' | 'time'
    messages: DEFAULT_MESSAGES.slice()
  };

  // DOM References
  var canvas = document.getElementById('sweater-canvas');
  var ctx = canvas.getContext('2d');
  var greetingEl = document.getElementById('greeting-text');
  var themeShuffleBtn = document.getElementById('theme-shuffle-btn');
  var settingsBtn = document.getElementById('settings-btn');
  var settingsDialog = document.getElementById('settings');
  var settingsForm = document.getElementById('settings-form');

  var knitWordInput = document.getElementById('knit-word');
  var toggleGreetingBtn = document.getElementById('toggle-greeting');
  var greetingDrawer = document.getElementById('greeting-drawer');
  var displayNameInput = document.getElementById('display-name');
  var modeSeg = document.getElementById('mode-seg');
  var segBtns = Array.from(document.querySelectorAll('.seg-btn'));
  var messagesDrawer = document.getElementById('messages-drawer');
  var greetingLinesInput = document.getElementById('greeting-lines');
  var clearLinesBtn = document.getElementById('clear-lines-btn');
  var resetLinesBtn = document.getElementById('reset-lines-btn');
  var cancelBtn = document.getElementById('cancel-btn');

  // Engines
  var registry = window.SWEATERTABS_SCENES || window.WINTER_SCENES || {};
  var engines = {
    plush: registry.plush.create(canvas),
    santaArgyle: registry.santaArgyle.create(canvas)
  };

  // App & Responsive Zoom State
  var prefs = clonePrefs(DEFAULT_PREFS);
  var draft = clonePrefs(DEFAULT_PREFS);
  var width = window.innerWidth;
  var height = window.innerHeight;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var zoom = 1;
  var logicalW = width;
  var logicalH = TARGET_LOGICAL_H;
  var scaleX = dpr;
  var scaleY = dpr;
  var pickedLineIndex = Math.floor(Math.random() * 9999);
  var activeBtnAnims = new WeakMap();

  var reducedMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function prefersReducedMotion() {
    return !!(reducedMotionQuery && reducedMotionQuery.matches);
  }

  // Gentle, pillowy swell on corner icon release (zero shaking/twisting, fully interruptible!)
  function swellCornerButton(btn) {
    if (!btn || typeof btn.animate !== 'function' || prefersReducedMotion()) return;
    var prev = activeBtnAnims.get(btn);
    if (prev) prev.cancel();
    var anim = btn.animate(
      [
        { transform: 'scale(0.88)', offset: 0 },
        { transform: 'scale(1.13)', offset: 0.42 },
        { transform: 'scale(0.985)', offset: 0.74 },
        { transform: 'scale(1)', offset: 1 }
      ],
      {
        duration: 360,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
      }
    );
    activeBtnAnims.set(btn, anim);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function clonePrefs(p) {
    return {
      themeId: p.themeId,
      showGreeting: !!p.showGreeting,
      displayName: String(p.displayName || ''),
      knitWord: String(p.knitWord || ''),
      greetingMode: p.greetingMode === 'time' ? 'time' : 'messages',
      messages: Array.isArray(p.messages) ? p.messages.slice() : DEFAULT_MESSAGES.slice()
    };
  }

  function getThemeById(id) {
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === id) return THEMES[i];
    }
    return THEMES[0];
  }

  function currentTheme() {
    return getThemeById(prefs.themeId);
  }

  function currentEngine() {
    return engines[currentTheme().engine];
  }

  // Storage helpers (works in Chrome/Dia extension AND standalone web preview)
  function loadPrefs(cb) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get([STORAGE_KEY], function (res) {
        var saved = res && res[STORAGE_KEY];
        cb(mergePrefs(saved));
      });
      return;
    }
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      cb(mergePrefs(raw ? JSON.parse(raw) : null));
    } catch (_) {
      cb(clonePrefs(DEFAULT_PREFS));
    }
  }

  function savePrefs(next) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      var payload = {};
      payload[STORAGE_KEY] = next;
      chrome.storage.local.set(payload);
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function mergePrefs(saved) {
    if (!saved || typeof saved !== 'object') return clonePrefs(DEFAULT_PREFS);
    var out = clonePrefs(DEFAULT_PREFS);
    if (typeof saved.themeId === 'string') out.themeId = getThemeById(saved.themeId).id;
    if (typeof saved.showGreeting === 'boolean') out.showGreeting = saved.showGreeting;
    if (typeof saved.displayName === 'string') out.displayName = saved.displayName;
    if (typeof saved.knitWord === 'string') out.knitWord = saved.knitWord;
    if (saved.greetingMode === 'time' || saved.greetingMode === 'messages') out.greetingMode = saved.greetingMode;
    if (Array.isArray(saved.messages)) out.messages = saved.messages.filter(function (s) { return typeof s === 'string'; });
    return out;
  }

  // Greeting Text Logic
  function getTimeOfDay() {
    var hr = new Date().getHours();
    if (hr < 5) return 'night';
    if (hr < 12) return 'morning';
    if (hr < 18) return 'afternoon';
    return 'evening';
  }

  function formatGreetingLine(template, name) {
    var tod = getTimeOfDay();
    var cleanName = (name || '').trim();
    var line = template.replace(/\{tod\}/gi, tod);
    if (cleanName) {
      line = line.replace(/\{name\}/gi, cleanName);
    } else {
      line = line
        .replace(/,\s*\{name\}/gi, '')
        .replace(/\{name\},\s*/gi, '')
        .replace(/\s*\{name\}/gi, '')
        .replace(/\{name\}/gi, '');
    }
    return line.replace(/\s{2,}/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
  }

  // Pane 1: Always-on Knitted Word for patterned sweaters
  function resolveKnittedWord() {
    var explicit = (prefs.knitWord || '').trim();
    if (explicit) return explicit.slice(0, 7);
    return 'hello.';
  }

  // Pane 2: Optional / Blankable Greeting Line for open scenes
  function resolveOverlayGreeting() {
    if (!prefs.showGreeting) return '';
    var cleanName = (prefs.displayName || '').trim();
    if (prefs.greetingMode === 'time') {
      return formatGreetingLine('Good {tod}, {name}.', cleanName);
    }
    var pool = prefs.messages
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    if (pool.length === 0) {
      return '';
    }
    var picked = pool[pickedLineIndex % pool.length];
    return formatGreetingLine(picked, cleanName);
  }

  // Apply Active Theme & Greeting
  function applySceneAndUI() {
    var theme = currentTheme();
    var eng = currentEngine();

    if (theme.engine === 'plush') {
      eng.setMode(theme.mode);
      eng.setGreetingText(resolveKnittedWord());
    } else {
      eng.setPalette(theme.palette);
      eng.setMode(theme.mode);
      if (typeof eng.setTreeSize === 'function') eng.setTreeSize('big');
    }

    var info = eng.getThemeInfo ? eng.getThemeInfo() : eng.getTheme();
    document.body.style.background = info.bg || theme.bg;
    document.body.dataset.tint = theme.tint || 'frost';
    greetingEl.style.color = info.textColor || '#e4eff8';
    greetingEl.style.textShadow = info.textShadow || '';

    var line = theme.usesKnittedWord ? '' : resolveOverlayGreeting();
    if (!line) {
      greetingEl.classList.add('is-hidden');
    } else {
      greetingEl.textContent = line;
      greetingEl.classList.remove('is-hidden');
    }
  }

  function cycleTheme(step) {
    var idx = 0;
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === prefs.themeId) { idx = i; break; }
    }
    var nextIdx = (idx + step + THEMES.length) % THEMES.length;
    prefs.themeId = THEMES[nextIdx].id;
    savePrefs(prefs);
    applySceneAndUI();
  }

  themeShuffleBtn.addEventListener('click', function () {
    swellCornerButton(themeShuffleBtn);
    cycleTheme(1);
  });

  // 2-Pane Snow-Dusted Cabin Settings Modal (Interruptible + Drag-Resize Safe)
  function syncDraftUI() {
    knitWordInput.value = draft.knitWord;

    toggleGreetingBtn.setAttribute('aria-checked', String(draft.showGreeting));
    greetingDrawer.classList.toggle('is-open', draft.showGreeting);

    displayNameInput.value = draft.displayName;
    modeSeg.dataset.mode = draft.greetingMode;

    segBtns.forEach(function (btn) {
      var active = btn.dataset.mode === draft.greetingMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
    messagesDrawer.classList.toggle('is-open', draft.greetingMode === 'messages');

    greetingLinesInput.value = draft.messages.join('\n');
  }

  var closeTimer = 0;
  function openSettings() {
    clearTimeout(closeTimer);
    draft = clonePrefs(prefs);
    syncDraftUI();
    if (!settingsDialog.open) {
      settingsDialog.showModal();
    }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        settingsDialog.classList.add('is-open');
      });
    });
  }

  function closeSettings() {
    clearTimeout(closeTimer);
    settingsDialog.classList.remove('is-open');
    closeTimer = setTimeout(function () {
      if (settingsDialog.open) settingsDialog.close();
    }, 165);
  }

  settingsBtn.addEventListener('click', function () {
    swellCornerButton(settingsBtn);
    openSettings();
  });
  cancelBtn.addEventListener('click', closeSettings);

  var backdropPointerDown = false;
  settingsDialog.addEventListener('pointerdown', function (e) {
    backdropPointerDown = (e.target === settingsDialog);
  });
  settingsDialog.addEventListener('click', function (e) {
    if (e.target === settingsDialog && backdropPointerDown) {
      closeSettings();
    }
    backdropPointerDown = false;
  });
  settingsDialog.addEventListener('cancel', function (e) {
    e.preventDefault();
    closeSettings();
  });

  toggleGreetingBtn.addEventListener('click', function () {
    draft.showGreeting = !draft.showGreeting;
    syncDraftUI();
  });
  segBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      draft.greetingMode = btn.dataset.mode;
      syncDraftUI();
    });
  });
  knitWordInput.addEventListener('input', function () {
    draft.knitWord = knitWordInput.value;
  });
  displayNameInput.addEventListener('input', function () {
    draft.displayName = displayNameInput.value;
  });
  greetingLinesInput.addEventListener('input', function () {
    draft.messages = greetingLinesInput.value.split(/\r?\n/);
  });
  clearLinesBtn.addEventListener('click', function () {
    draft.messages = [];
    greetingLinesInput.value = '';
    greetingLinesInput.focus();
  });
  resetLinesBtn.addEventListener('click', function () {
    draft.messages = DEFAULT_MESSAGES.slice();
    greetingLinesInput.value = draft.messages.join('\n');
  });

  // Hidden YAML drag-and-drop backup on textarea
  greetingLinesInput.addEventListener('dragover', function (e) { e.preventDefault(); });
  greetingLinesInput.addEventListener('drop', function (e) {
    e.preventDefault();
    var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var lines = String(reader.result || '')
        .split(/\r?\n/)
        .map(function (l) { return l.replace(/^\s*-\s*/, '').replace(/^["']|["']$/g, '').trim(); })
        .filter(function (l) { return l && !l.startsWith('#') && !/^[a-zA-Z0-9_-]+:\s*$/.test(l); });
      if (lines.length) {
        draft.messages = lines;
        greetingLinesInput.value = lines.join('\n');
      }
    };
    reader.readAsText(file);
  });

  settingsForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var nextWord = knitWordInput.value.trim().slice(0, 7);
    draft.knitWord = nextWord || 'hello.';
    draft.displayName = displayNameInput.value.trim();
    draft.messages = greetingLinesInput.value
      .split(/\r?\n/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    prefs = clonePrefs(draft);
    savePrefs(prefs);
    applySceneAndUI();
    closeSettings();
  });

  // Keyboard shortcuts when Settings dialog is closed (zero button animation on keyboard trigger!)
  window.addEventListener('keydown', function (e) {
    if (settingsDialog.open) return;
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === ']') cycleTheme(1);
    else if (e.key === '[') cycleTheme(-1);
  });

  // Responsive Cozy Zoom Canvas Scaling (crisp retina, zero duplicate borders!)
  function resizeAll() {
    width = Math.max(320, window.innerWidth);
    height = Math.max(320, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    zoom = clamp(height / TARGET_LOGICAL_H, 0.72, 2.40);
    logicalW = width / zoom;
    logicalH = height / zoom;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scaleX = canvas.width / logicalW;
    scaleY = canvas.height / logicalH;

    var renderDpr = Math.min(dpr * zoom, 3);
    engines.plush.resize(logicalW, logicalH, renderDpr);
    engines.santaArgyle.resize(logicalW, logicalH, renderDpr);
    applySceneAndUI();
  }

  canvas.addEventListener('pointermove', function (e) {
    currentEngine().pointerMove(e.clientX / zoom, e.clientY / zoom);
  });
  canvas.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    currentEngine().pointerDown(e.clientX / zoom, e.clientY / zoom);
  });
  window.addEventListener('pointerup', function () {
    currentEngine().pointerUp();
  });

  function drawFrame() {
    ctx.save();
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    currentEngine().render(ctx);
    ctx.restore();
  }

  var lastTime = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    currentEngine().step(dt);
    drawFrame();
    requestAnimationFrame(loop);
  }

  // Test hook for automated UAT & Store Screenshot capture
  window.__SWEATERTABS = {
    setTheme: function (id, opts) {
      prefs.themeId = getThemeById(id).id;
      if (opts && opts.knitWord !== undefined) prefs.knitWord = opts.knitWord;
      if (opts && opts.displayName !== undefined) prefs.displayName = opts.displayName;
      if (opts && opts.showGreeting !== undefined) prefs.showGreeting = opts.showGreeting;
      applySceneAndUI();
    },
    openSettings: openSettings,
    closeSettings: closeSettings,
    triggerSanta: function () { engines.santaArgyle.triggerSanta(); },
    triggerMeteors: function () { engines.santaArgyle.triggerMeteors(); },
    clickAt: function (nx, ny) {
      var x = nx * logicalW, y = ny * logicalH;
      currentEngine().pointerMove(x, y);
      currentEngine().pointerDown(x, y);
      currentEngine().pointerUp();
    },
    hoverAt: function (nx, ny) {
      currentEngine().pointerMove(nx * logicalW, ny * logicalH);
    }
  };

  window.addEventListener('resize', resizeAll);

  loadPrefs(function (loaded) {
    prefs = loaded;
    resizeAll();
    requestAnimationFrame(loop);
  });
})();
