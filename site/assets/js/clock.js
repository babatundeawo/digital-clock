/* Digital Clock: live time, seven-segment display, settings, world times. */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var SETTINGS_KEY = 'digital-clock:settings:v1';
  var DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var CITIES = [
    { name: 'Lagos', tz: 'Africa/Lagos' },
    { name: 'Nairobi', tz: 'Africa/Nairobi' },
    { name: 'London', tz: 'Europe/London' },
    { name: 'Dubai', tz: 'Asia/Dubai' },
    { name: 'New York', tz: 'America/New_York' },
    { name: 'Tokyo', tz: 'Asia/Tokyo' }
  ];

  /* Sky colours by hour. Every pair stays light so dark text keeps its contrast. */
  var SKY = [
    { h: 0,    top: [217, 222, 240], bottom: [233, 236, 246] },
    { h: 5.5,  top: [246, 220, 210], bottom: [231, 228, 243] },
    { h: 8,    top: [220, 235, 246], bottom: [243, 246, 239] },
    { h: 12,   top: [211, 232, 247], bottom: [244, 248, 242] },
    { h: 16.5, top: [225, 235, 242], bottom: [247, 241, 228] },
    { h: 18.5, top: [243, 217, 196], bottom: [234, 221, 235] },
    { h: 21,   top: [220, 221, 240], bottom: [232, 234, 244] },
    { h: 24,   top: [217, 222, 240], bottom: [233, 236, 246] }
  ];

  function $(id) { return document.getElementById(id); }

  /* ---------- Settings ---------- */
  var deviceZone = 'UTC';
  try { deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { /* keep UTC */ }

  var deviceUses12h = true;
  try { deviceUses12h = !!new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12; } catch (e) { /* keep 12h */ }

  var settings = { hour12: deviceUses12h, seconds: true, tz: 'auto' };

  function loadSettings() {
    try {
      var raw = window.localStorage.getItem(SETTINGS_KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (typeof saved.hour12 === 'boolean') settings.hour12 = saved.hour12;
      if (typeof saved.seconds === 'boolean') settings.seconds = saved.seconds;
      if (typeof saved.tz === 'string' && (saved.tz === 'auto' || isValidZone(saved.tz))) settings.tz = saved.tz;
    } catch (e) { /* storage blocked or corrupt: use defaults */ }
  }

  function saveSettings() {
    try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* storage blocked */ }
  }

  function isValidZone(tz) {
    try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; }
  }

  function activeZone() { return settings.tz === 'auto' ? deviceZone : settings.tz; }

  /* ---------- Formatting (cached per time zone) ---------- */
  var partFormatters = {};
  function parts(date, tz) {
    var f = partFormatters[tz];
    if (!f) {
      f = partFormatters[tz] = new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hourCycle: 'h23', numberingSystem: 'latn',
        year: 'numeric', month: 'numeric', day: 'numeric',
        weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
    }
    var out = {};
    f.formatToParts(date).forEach(function (p) { out[p.type] = p.value; });
    return {
      hour: parseInt(out.hour, 10) % 24,
      minute: parseInt(out.minute, 10),
      second: parseInt(out.second, 10),
      day: parseInt(out.day, 10),
      month: parseInt(out.month, 10),
      year: parseInt(out.year, 10),
      weekday: DAY_NAMES.indexOf(out.weekday)
    };
  }

  var locale = (navigator.languages && navigator.languages[0]) || navigator.language || 'en-GB';
  function safeFormatter(options) {
    try { return new Intl.DateTimeFormat(locale, options); } catch (e) { return new Intl.DateTimeFormat('en-GB', options); }
  }
  function dateText(date, tz) {
    return safeFormatter({ timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  }
  function zoneText(date, tz) {
    var name = tz;
    try {
      var p = safeFormatter({ timeZone: tz, timeZoneName: 'long' }).formatToParts(date);
      for (var i = 0; i < p.length; i++) if (p[i].type === 'timeZoneName') name = p[i].value;
    } catch (e) { /* use id */ }
    return tz.replace(/_/g, ' ') + ' \u00B7 ' + name;
  }
  function clockText(date, tz, hour12, withSeconds) {
    var opts = { timeZone: tz, minute: '2-digit' };
    if (hour12) { opts.hour = 'numeric'; opts.hour12 = true; }
    else { opts.hour = '2-digit'; opts.hourCycle = 'h23'; }
    if (withSeconds) opts.second = '2-digit';
    return safeFormatter(opts).format(date);
  }

  /* ---------- Seven-segment display ---------- */
  var H = 5;
  function hbar(cy, x1, x2) { return [[x1, cy], [x1 + H, cy - H], [x2 - H, cy - H], [x2, cy], [x2 - H, cy + H], [x1 + H, cy + H]]; }
  function vbar(cx, y1, y2) { return [[cx, y1], [cx + H, y1 + H], [cx + H, y2 - H], [cx, y2], [cx - H, y2 - H], [cx - H, y1 + H]]; }
  var SEGMENTS = {
    a: hbar(5, 7.5, 48.5), b: vbar(51, 5.5, 49.5), c: vbar(51, 50.5, 94.5),
    d: hbar(95, 7.5, 48.5), e: vbar(5, 50.5, 94.5), f: vbar(5, 5.5, 49.5), g: hbar(50, 7.5, 48.5)
  };
  var GLYPHS = {
    '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg',
    '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', ' ': ''
  };
  var SLANT = 'translate(10.51 0) skewX(-6)';
  var DIGIT_W = 67, DIGIT_GAP = 8, COLON_W = 24;

  function el(name, attrs, parent) {
    var node = document.createElementNS(SVG_NS, name);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }
  function points(list) { return list.map(function (p) { return p[0] + ',' + p[1]; }).join(' '); }

  function makeDigit(parent, x) {
    var group = el('g', { transform: 'translate(' + x + ' 0)' }, parent);
    var slant = el('g', { transform: SLANT }, group);
    var lit = {};
    Object.keys(SEGMENTS).forEach(function (key) {
      el('polygon', { 'class': 'g', points: points(SEGMENTS[key]) }, slant);
    });
    Object.keys(SEGMENTS).forEach(function (key) {
      lit[key] = el('polygon', { 'class': 'l', points: points(SEGMENTS[key]) }, slant);
    });
    var current = null;
    return {
      set: function (ch) {
        if (ch === current) return;
        current = ch;
        var on = GLYPHS[ch] || '';
        Object.keys(lit).forEach(function (key) {
          lit[key].classList.toggle('on', on.indexOf(key) !== -1);
        });
      }
    };
  }

  function makeColon(parent, x) {
    var group = el('g', { 'class': 'colon' }, parent);
    [30, 70].forEach(function (y) {
      var cx = x + COLON_W / 2, s = 0.1051 * 5;
      el('polygon', {
        'class': 'dot',
        points: [[cx - 5 + s, y - 5], [cx + 5 + s, y - 5], [cx + 5 - s, y + 5], [cx - 5 - s, y + 5]]
          .map(function (p) { return p[0] + ',' + p[1]; }).join(' ')
      }, group);
    });
  }

  var display = $('display');
  var digits = {};      // h1 h2 m1 m2 s1 s2
  var secondsGroup = null;

  function buildDisplay() {
    var x = 0;
    digits.h1 = makeDigit(display, x); x += DIGIT_W + DIGIT_GAP;
    digits.h2 = makeDigit(display, x); x += DIGIT_W + DIGIT_GAP;
    makeColon(display, x); x += COLON_W + DIGIT_GAP;
    digits.m1 = makeDigit(display, x); x += DIGIT_W + DIGIT_GAP;
    digits.m2 = makeDigit(display, x); x += DIGIT_W;
    secondsGroup = el('g', { transform: 'translate(' + (x + 16) + ' 50) scale(0.5)' }, display);
    digits.s1 = makeDigit(secondsGroup, 0);
    digits.s2 = makeDigit(secondsGroup, DIGIT_W + DIGIT_GAP);
    applySecondsVisibility();
  }

  function applySecondsVisibility() {
    secondsGroup.setAttribute('display', settings.seconds ? 'inline' : 'none');
    display.setAttribute('viewBox', settings.seconds ? '0 0 411 100' : '0 0 326 100');
  }

  /* ---------- Rendering ---------- */
  var lastMinuteKey = '';
  var lastDateKey = '';
  var weekdayItems = [];
  var secondsDisplayed = true;

  function render(now) {
    var tz = activeZone();
    var p = parts(now, tz);
    var h = p.hour;
    var am = h < 12;
    if (settings.hour12) h = h % 12 === 0 ? 12 : h % 12;
    var hh = settings.hour12 && h < 10 ? ' ' + h : (h < 10 ? '0' + h : String(h));
    var mm = p.minute < 10 ? '0' + p.minute : String(p.minute);
    var ss = p.second < 10 ? '0' + p.second : String(p.second);

    digits.h1.set(hh.charAt(0)); digits.h2.set(hh.charAt(1));
    digits.m1.set(mm.charAt(0)); digits.m2.set(mm.charAt(1));
    if (settings.seconds) { digits.s1.set(ss.charAt(0)); digits.s2.set(ss.charAt(1)); }
    display.setAttribute('data-tick', String(p.second % 2));

    var dateKey = tz + '|' + p.year + '-' + p.month + '-' + p.day;
    if (dateKey !== lastDateKey) {
      lastDateKey = dateKey;
      $('date-line').textContent = dateText(now, tz);
      $('zone-line').textContent = zoneText(now, tz);
      weekdayItems.forEach(function (item, i) { item.classList.toggle('on', i === p.weekday); });
    }

    $('ampm').hidden = !settings.hour12;
    $('ind-am').classList.toggle('on', settings.hour12 && am);
    $('ind-pm').classList.toggle('on', settings.hour12 && !am);

    var minuteKey = dateKey + '|' + p.hour + ':' + p.minute + '|' + settings.hour12;
    if (minuteKey !== lastMinuteKey) {
      lastMinuteKey = minuteKey;
      onMinute(now, tz, p);
    }
    secondsDisplayed = settings.seconds;
  }

  function lerp(a, b, t) { return Math.round(a + (b - a) * t); }
  function mix(c1, c2, t) { return 'rgb(' + lerp(c1[0], c2[0], t) + ',' + lerp(c1[1], c2[1], t) + ',' + lerp(c1[2], c2[2], t) + ')'; }

  function onMinute(now, tz, p) {
    var hours = p.hour + p.minute / 60;
    var i = 0;
    while (i < SKY.length - 2 && hours >= SKY[i + 1].h) i++;
    var a = SKY[i], b = SKY[i + 1];
    var t = (hours - a.h) / (b.h - a.h);
    var root = document.documentElement;
    root.style.setProperty('--sky-top', mix(a.top, b.top, t));
    root.style.setProperty('--sky-bottom', mix(a.bottom, b.bottom, t));

    var fraction = (p.hour * 3600 + p.minute * 60 + p.second) / 86400;
    $('track-marker').style.setProperty('--p', fraction.toFixed(4));
    $('track-text').textContent = Math.round(fraction * 100) + '% of the day has passed in this time zone.';

    var spoken = clockText(now, tz, settings.hour12, false);
    $('sr-time').textContent = spoken;
    document.title = spoken + ' \u00B7 Digital Clock';

    renderCities(now);
  }

  /* ---------- World times ---------- */
  var cityRows = [];
  function buildCities() {
    var list = $('cities');
    CITIES.forEach(function (city) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'city';
      btn.setAttribute('aria-label', 'Show ' + city.name + ' time on the main clock');
      var name = document.createElement('span'); name.className = 'city-name'; name.textContent = city.name;
      var day = document.createElement('span'); day.className = 'city-day';
      var time = document.createElement('span'); time.className = 'city-time';
      btn.appendChild(name); btn.appendChild(day); btn.appendChild(time);
      btn.addEventListener('click', function () {
        setZone(city.tz);
        toast('Main clock now shows ' + city.name + ' time.');
        window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
      });
      li.appendChild(btn);
      list.appendChild(li);
      cityRows.push({ city: city, btn: btn, day: day, time: time });
    });
  }

  function dayNumber(p) { return Date.UTC(p.year, p.month - 1, p.day) / 86400000; }

  function renderCities(now) {
    var main = parts(now, activeZone());
    cityRows.forEach(function (row) {
      var p = parts(now, row.city.tz);
      row.time.textContent = clockText(now, row.city.tz, settings.hour12, false);
      var diff = dayNumber(p) - dayNumber(main);
      row.day.textContent = diff === 0 ? 'Same day' : (diff > 0 ? 'Tomorrow' : 'Yesterday');
      if (row.city.tz === activeZone()) row.btn.setAttribute('aria-current', 'true');
      else row.btn.removeAttribute('aria-current');
    });
  }

  /* ---------- Loop ---------- */
  var timer = null;
  function loop() {
    var now = new Date();
    render(now);
    timer = window.setTimeout(loop, 1000 - (now.getTime() % 1000) + 5);
  }
  function restart() {
    window.clearTimeout(timer);
    lastMinuteKey = '';
    lastDateKey = '';
    loop();
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) restart();
  });

  /* ---------- Controls ---------- */
  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function syncControls() {
    $('fmt-12').setAttribute('aria-pressed', String(settings.hour12));
    $('fmt-24').setAttribute('aria-pressed', String(!settings.hour12));
    $('sw-seconds').checked = settings.seconds;
    $('tz-select').value = settings.tz === 'auto' ? 'auto' : settings.tz;
  }

  function setHour12(value) {
    settings.hour12 = value; saveSettings(); syncControls(); restart();
  }
  function setSeconds(value) {
    settings.seconds = value; saveSettings(); syncControls(); applySecondsVisibility(); restart();
  }
  function setZone(tz) {
    settings.tz = tz; saveSettings(); syncControls(); restart();
  }

  function buildZoneSelect() {
    var select = $('tz-select');
    var auto = document.createElement('option');
    auto.value = 'auto';
    auto.textContent = 'This device (' + deviceZone.replace(/_/g, ' ') + ')';
    select.appendChild(auto);

    var zones = [];
    try {
      if (typeof Intl.supportedValuesOf === 'function') zones = Intl.supportedValuesOf('timeZone');
    } catch (e) { zones = []; }
    if (!zones.length) zones = CITIES.map(function (c) { return c.tz; });
    if (zones.indexOf('UTC') === -1) zones = zones.concat(['UTC']);
    if (zones.indexOf(settings.tz) === -1 && settings.tz !== 'auto') zones.push(settings.tz);

    var groups = {};
    zones.forEach(function (tz) {
      var region = tz.indexOf('/') === -1 ? 'Other' : tz.split('/')[0];
      (groups[region] = groups[region] || []).push(tz);
    });
    Object.keys(groups).sort().forEach(function (region) {
      var group = document.createElement('optgroup');
      group.label = region;
      groups[region].sort().forEach(function (tz) {
        var option = document.createElement('option');
        option.value = tz;
        option.textContent = tz.indexOf('/') === -1 ? tz : tz.slice(tz.indexOf('/') + 1).replace(/_/g, ' ');
        group.appendChild(option);
      });
      select.appendChild(group);
    });
  }

  /* ---------- Toast ---------- */
  var toastTimer = null;
  function toast(message, actionLabel, onAction) {
    var box = $('toast'), action = $('toast-action');
    $('toast-text').textContent = message;
    window.clearTimeout(toastTimer);
    if (actionLabel && onAction) {
      action.textContent = actionLabel;
      action.hidden = false;
      action.onclick = function () { box.hidden = true; onAction(); };
    } else {
      action.hidden = true;
      action.onclick = null;
      toastTimer = window.setTimeout(function () { box.hidden = true; }, 4000);
    }
    box.hidden = false;
  }
  document.addEventListener('dc:toast', function (event) {
    var d = event.detail || {};
    toast(d.message || '', d.actionLabel, d.onAction);
  });

  /* ---------- Full screen (focus mode) ---------- */
  var focusMode = false;
  function setFocus(on) {
    focusMode = on;
    document.documentElement.classList.toggle('is-focus', on);
    $('btn-exit').hidden = !on;
    var root = document.documentElement;
    if (on) {
      if (root.requestFullscreen && !document.fullscreenElement) {
        var request = root.requestFullscreen();
        if (request && request.catch) request.catch(function () { /* focus mode still works */ });
      }
      $('btn-exit').focus();
    } else {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
      $('btn-full').focus();
    }
  }
  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement && focusMode) setFocus(false);
  });

  /* ---------- Keep screen on ---------- */
  var wakeLock = null;
  function acquireWake() {
    if (!('wakeLock' in navigator)) return;
    navigator.wakeLock.request('screen').then(function (lock) {
      wakeLock = lock;
      lock.addEventListener('release', function () { wakeLock = null; });
    }).catch(function () {
      $('sw-awake').checked = false;
      toast('Your device did not allow keeping the screen on.');
    });
  }
  function releaseWake() {
    if (wakeLock) { wakeLock.release().catch(function () { /* already released */ }); wakeLock = null; }
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && $('sw-awake').checked && !wakeLock) acquireWake();
  });

  /* ---------- Share and speak ---------- */
  function share() {
    var data = { title: 'Digital Clock', text: 'A live digital clock for any time zone.', url: window.location.href.split('#')[0].split('?')[0] };
    if (navigator.share) {
      navigator.share(data).catch(function () { /* cancelled */ });
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(data.url).then(
        function () { toast('Link copied.'); },
        function () { toast('Could not copy the link. Copy it from the address bar.'); }
      );
    } else {
      toast('Copy the link from the address bar to share it.');
    }
  }

  function sayTime() {
    var now = new Date(), tz = activeZone();
    var sentence = 'It is ' + clockText(now, tz, settings.hour12, false) + ' on ' + dateText(now, tz) + '.';
    var live = $('announcer');
    live.textContent = '';
    window.setTimeout(function () { live.textContent = sentence; }, 50);
    toast(sentence);
  }

  /* ---------- Keyboard shortcuts ---------- */
  document.addEventListener('keydown', function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    var target = event.target;
    var tag = target && target.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    var key = event.key.toLowerCase();
    if (key === 'f') { event.preventDefault(); setFocus(!focusMode); }
    else if (key === 'h') { event.preventDefault(); setHour12(!settings.hour12); }
    else if (key === 's') { event.preventDefault(); setSeconds(!settings.seconds); }
    else if (key === 'escape' && focusMode && !document.fullscreenElement) { setFocus(false); }
  });

  /* ---------- Start ---------- */
  function init() {
    loadSettings();
    buildDisplay();
    weekdayItems = Array.prototype.slice.call($('days').children);
    buildCities();
    buildZoneSelect();
    syncControls();

    $('fmt-12').addEventListener('click', function () { setHour12(true); });
    $('fmt-24').addEventListener('click', function () { setHour12(false); });
    $('sw-seconds').addEventListener('change', function (e) { setSeconds(e.target.checked); });
    $('tz-select').addEventListener('change', function (e) { setZone(e.target.value); });
    $('btn-full').addEventListener('click', function () { setFocus(true); });
    $('btn-exit').addEventListener('click', function () { setFocus(false); });
    $('btn-share').addEventListener('click', share);
    $('btn-say').addEventListener('click', sayTime);

    if ('wakeLock' in navigator) {
      $('awake-wrap').hidden = false;
      $('sw-awake').addEventListener('change', function (e) { if (e.target.checked) acquireWake(); else releaseWake(); });
    }

    if (/(?:^|[?&])mode=full(?:&|$)/.test(window.location.search)) setFocus(true);
    loop();
  }

  init();
})();
