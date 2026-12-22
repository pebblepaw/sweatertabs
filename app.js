/**
 * SweaterTabs — Cozy Knit Home Page for Chrome
 * Controls 7 curated winter knit scenes, live bottom-left theme switcher,
 * adaptive short knitted word vs full greetings, optional search bar, and storage.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'sweatertabs_prefs_v1';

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
      label: 'Plush Christmas',
      engine: 'plush',
      mode: 'christmas',
      palette: 'frost',
      swatch: '#74b8de',
      bg: '#2d6488',
      usesKnittedWord: true
    },
    {
      id: 'hearts-girly',
      label: 'Hearts & Girly',
      engine: 'plush',
      mode: 'girly',
      palette: 'pink',
      swatch: '#e09ab8',
      bg: '#8a3558',
      usesKnittedWord: true
    },
    {
      id: 'pines-frost',
      label: 'Pines & Santa · Frost',
      engine: 'santaArgyle',
      mode: 'santa-night',
      palette: 'frost',
      swatch: '#5ae089',
      bg: '#2d6488',
      usesKnittedWord: false
    },
    {
      id: 'pines-nordic',
      label: 'Pines & Santa · Nordic',
      engine: 'santaArgyle',
      mode: 'santa-night',
      palette: 'nordic',
      swatch: '#5ed6ff',
      bg: '#193957',
      usesKnittedWord: false
    },
    {
      id: 'argyle-nordic',
      label: 'Jumbo Argyle · Nordic',
      engine: 'santaArgyle',
      mode: 'jumbo-argyle',
      palette: 'nordic',
      swatch: '#4782b5',
      bg: '#193957',
      usesKnittedWord: false
    },
    {
      id: 'argyle-frost',
      label: 'Jumbo Argyle · Frost',
      engine: 'santaArgyle',
      mode: 'jumbo-argyle',
      palette: 'frost',
      swatch: '#80c2ea',
      bg: '#2d6488',
      usesKnittedWord: false
    },
    {
      id: 'argyle-pink',
      label: 'Jumbo Argyle · Blush',
      engine: 'santaArgyle',
      mode: 'jumbo-argyle',
      palette: 'pink',
      swatch: '#e8a3c0',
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
    messages: DEFAULT_MESSAGES.slice(),
    showSearch: false
  };

  // DOM References
  var canvas = document.getElementById('sweater-canvas');
  var ctx = canvas.getContext('2d');
  var greetingEl = document.getElementById('greeting-text');
  var searchForm = document.getElementById('search-form');
  var searchInput = document.getElementById('search-input');

  var themeDock = document.getElementById('theme-dock');
  var themeShuffleBtn = document.getElementById('theme-shuffle-btn');
  var themeNextBtn = document.getElementById('theme-next-btn');
  var activeSwatch = document.getElementById('active-swatch');
  var activeThemeLabel = document.getElementById('active-theme-label');
  var themeTray = document.getElementById('theme-tray');

  var pauseBtn = document.getElementById('pause-btn');
  var settingsBtn = document.getElementById('settings-btn');
  var settingsDialog = document.getElementById('settings');
  var settingsForm = document.getElementById('settings-form');

  var toggleGreetingBtn = document.getElementById('toggle-greeting');
  var greetingDrawer = document.getElementById('greeting-drawer');
  var displayNameInput = document.getElementById('display-name');
  var knitWordInput = document.getElementById('knit-word');
  var segBtns = Array.from(document.querySelectorAll('.seg-btn'));
  var messagesDrawer = document.getElementById('messages-drawer');
  var greetingLinesInput = document.getElementById('greeting-lines');
  var clearLinesBtn = document.getElementById('clear-lines-btn');
  var resetLinesBtn = document.getElementById('reset-lines-btn');
  var toggleSearchBtn = document.getElementById('toggle-search');
  var cancelBtn = document.getElementById('cancel-btn');

  // Engines
  var registry = window.SWEATERTABS_SCENES || window.WINTER_SCENES || {};
  var engines = {
    plush: registry.plush.create(canvas),
    santaArgyle: registry.santaArgyle.create(canvas)
  };

  // App State
  var prefs = clonePrefs(DEFAULT_PREFS);
  var draft = clonePrefs(DEFAULT_PREFS);
  var paused = false;
  var width = window.innerWidth;
  var height = window.innerHeight;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var pickedLineIndex = Math.floor(Math.random() * 9999);

  function clonePrefs(p) {
    return {
      themeId: p.themeId,
      showGreeting: !!p.showGreeting,
      displayName: String(p.displayName || ''),
      knitWord: String(p.knitWord || ''),
      greetingMode: p.greetingMode === 'time' ? 'time' : 'messages',
      messages: Array.isArray(p.messages) ? p.messages.slice() : DEFAULT_MESSAGES.slice(),
      showSearch: !!p.showSearch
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

  // Storage helpers (works in Chrome Extension storage.local AND standalone web/GitHub Pages!)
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
    if (typeof saved.showSearch === 'boolean') out.showSearch = saved.showSearch;
    return out;
  }

  // Greeting Text Logic (Adaptive: short knitted word on Sweaters vs full cozy greeting on Pines & Argyle)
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

  function resolveKnittedWord() {
    if (!prefs.showGreeting) return '';
    var explicit = (prefs.knitWord || '').trim();
    if (explicit) return explicit.slice(0, 8);
    var cleanName = (prefs.displayName || '').trim();
    if (cleanName && cleanName.length <= 7) return cleanName;
    return 'hello.';
  }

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
      return formatGreetingLine('Good {tod}, {name}.', cleanName);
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
    greetingEl.style.color = info.textColor || '#e4eff8';
    greetingEl.style.textShadow = info.textShadow || '';

    if (theme.usesKnittedWord || !prefs.showGreeting) {
      greetingEl.classList.add('is-hidden');
    } else {
      greetingEl.textContent = resolveOverlayGreeting();
      greetingEl.classList.remove('is-hidden');
    }

    searchForm.classList.toggle('is-hidden', !prefs.showSearch);
    searchForm.classList.toggle('is-under-knit', theme.usesKnittedWord);

    activeSwatch.style.background = theme.swatch;
    activeThemeLabel.textContent = theme.label;
    renderThemeTray();

    if (paused) drawFrame();
  }

  // Bottom-Left Theme Switcher Tray
  function renderThemeTray() {
    themeTray.innerHTML = '';
    for (var i = 0; i < THEMES.length; i++) {
      (function (t) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.role = 'menuitem';
        btn.className = 'tray-chip' + (t.id === prefs.themeId ? ' is-active' : '');
        var dot = document.createElement('span');
        dot.className = 'tray-dot';
        dot.style.background = t.swatch;
        var txt = document.createElement('span');
        txt.textContent = t.label;
        btn.append(dot, txt);
        btn.addEventListener('click', function () {
          prefs.themeId = t.id;
          savePrefs(prefs);
          applySceneAndUI();
        });
        themeTray.append(btn);
      })(THEMES[i]);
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

  themeShuffleBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    themeDock.classList.toggle('is-open');
  });

  themeNextBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    cycleTheme(1);
  });

  document.addEventListener('click', function (e) {
    if (!themeDock.contains(e.target)) {
      themeDock.classList.remove('is-open');
    }
  });

  // Search submission (works in Chrome, Dia, and standalone)
  searchForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = (searchInput.value || '').trim();
    if (!q) return;
    var isUrl = /^(https?:\/\/|localhost[:/])/i.test(q) || (/^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(q) && q.indexOf(' ') === -1);
    if (isUrl) {
      window.location.href = /^https?:\/\//i.test(q) ? q : 'https://' + q;
      return;
    }
    window.location.href = 'https://www.google.com/search?q=' + encodeURIComponent(q);
  });

  // Pause toggle
  pauseBtn.addEventListener('click', function () {
    paused = !paused;
    pauseBtn.textContent = paused ? 'Resume' : 'Pause';
    pauseBtn.setAttribute('aria-pressed', String(paused));
    if (!paused) lastTime = performance.now();
  });

  // Settings Modal (Nested Bento Stones + backdrop drag-resize safe close!)
  function syncDraftUI() {
    toggleGreetingBtn.setAttribute('aria-checked', String(draft.showGreeting));
    greetingDrawer.classList.toggle('is-open', draft.showGreeting);

    displayNameInput.value = draft.displayName;
    knitWordInput.value = draft.knitWord;

    segBtns.forEach(function (btn) {
      var active = btn.dataset.mode === draft.greetingMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    });
    messagesDrawer.classList.toggle('is-open', draft.greetingMode === 'messages');

    greetingLinesInput.value = draft.messages.join('\n');
    toggleSearchBtn.setAttribute('aria-checked', String(draft.showSearch));
  }

  function openSettings() {
    themeDock.classList.remove('is-open');
    draft = clonePrefs(prefs);
    syncDraftUI();
    settingsDialog.showModal();
    requestAnimationFrame(function () {
      settingsDialog.classList.add('is-open');
    });
  }

  function closeSettings() {
    settingsDialog.classList.remove('is-open');
    setTimeout(function () {
      if (settingsDialog.open) settingsDialog.close();
    }, 160);
  }

  settingsBtn.addEventListener('click', openSettings);
  cancelBtn.addEventListener('click', closeSettings);

  // Prevent accidental close when drag-resizing the textarea out onto the backdrop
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
  toggleSearchBtn.addEventListener('click', function () {
    draft.showSearch = !draft.showSearch;
    syncDraftUI();
  });
  segBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      draft.greetingMode = btn.dataset.mode;
      syncDraftUI();
    });
  });
  displayNameInput.addEventListener('input', function () {
    draft.displayName = displayNameInput.value;
  });
  knitWordInput.addEventListener('input', function () {
    draft.knitWord = knitWordInput.value;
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
    draft.displayName = displayNameInput.value.trim();
    draft.knitWord = knitWordInput.value.trim().slice(0, 8);
    draft.messages = greetingLinesInput.value
      .split(/\r?\n/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    prefs = clonePrefs(draft);
    savePrefs(prefs);
    applySceneAndUI();
    if (prefs.showSearch) {
      setTimeout(function () { searchInput.focus(); }, 180);
    }
    closeSettings();
  });

  // Keyboard shortcuts when not focused in an input
  window.addEventListener('keydown', function (e) {
    if (settingsDialog.open) return;
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === ']') cycleTheme(1);
    else if (e.key === '[') cycleTheme(-1);
  });

  // Canvas Interaction & Resize
  function resizeAll() {
    width = Math.max(320, window.innerWidth);
    height = Math.max(320, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    engines.plush.resize(width, height, dpr);
    engines.santaArgyle.resize(width, height, dpr);
    applySceneAndUI();
  }

  canvas.addEventListener('pointermove', function (e) {
    currentEngine().pointerMove(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    themeDock.classList.remove('is-open');
    currentEngine().pointerDown(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', function () {
    currentEngine().pointerUp();
  });

  function drawFrame() {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    currentEngine().render(ctx);
    ctx.restore();
  }

  var lastTime = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    if (!paused) {
      currentEngine().step(dt);
      drawFrame();
    }
    requestAnimationFrame(loop);
  }

  // Test hook for automated Store Screenshot capture
  window.__SWEATERTABS = {
    setTheme: function (id, opts) {
      prefs.themeId = getThemeById(id).id;
      if (opts && opts.knitWord !== undefined) prefs.knitWord = opts.knitWord;
      if (opts && opts.displayName !== undefined) prefs.displayName = opts.displayName;
      if (opts && opts.showSearch !== undefined) prefs.showSearch = opts.showSearch;
      applySceneAndUI();
    },
    openTray: function (open) { themeDock.classList.toggle('is-open', open !== false); },
    openSettings: openSettings,
    closeSettings: closeSettings,
    triggerSanta: function () { engines.santaArgyle.triggerSanta(); },
    triggerMeteors: function () { engines.santaArgyle.triggerMeteors(); },
    clickAt: function (nx, ny) {
      var x = nx * width, y = ny * height;
      currentEngine().pointerMove(x, y);
      currentEngine().pointerDown(x, y);
      currentEngine().pointerUp();
    },
    hoverAt: function (nx, ny) {
      currentEngine().pointerMove(nx * width, ny * height);
    }
  };

  window.addEventListener('resize', resizeAll);

  loadPrefs(function (loaded) {
    prefs = loaded;
    resizeAll();
    if (prefs.showSearch) {
      setTimeout(function () { searchInput.focus(); }, 60);
    }
    requestAnimationFrame(loop);
  });
})();
