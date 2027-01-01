/* The Daily Ten — game logic */
(function () {
  'use strict';

  const ROSTER = ['Jake', 'Kevin', 'Alex', 'Joey'];
  // Display-only name tags (league roasts). Internal names stay untouched,
  // so scores, avatars and saved progress are unaffected.
  const NAME_TAGS = { Kevin: ' the Fishless' };
  const disp = n => n + (NAME_TAGS[n] || '');

  // ---------- Holiday mode (date-gated, America/Chicago) ----------
  // Christmas: Dec 10-25 (the big one). New Year: Dec 31-Jan 1.
  // Feb cluster: Groundhog Feb 2, Mardi Gras (Easter-47), Valentine's/
  // Super Bowl (combined when 2nd Sun of Feb is Feb 14, separate otherwise),
  // Presidents' Day (3rd Mon Feb). Turns itself on/off yearly; game data
  // is never touched.
  // SEASON RE-SKIN POINT (Jake, 2027-01-01): if the season ends and a new
  // season theme lands before a holiday, re-skin that holiday's 5-image set
  // to the new theme before it goes live. Everything theme-specific lives
  // in HOLIDAY_MODES below + the avatars/<name>-<asset>.webp / host-<asset>.png
  // files, so a re-skin is: swap those image files, tweak colors here.
  const HOLIDAY_MODES = {
    xmas:       { asset: 'xmas',       bulbs: ['#ff3b30', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2'], particle: '255,255,255', count: 90, snow: true },
    ny:         { asset: 'ny',         bulbs: ['#ffd60a', '#fff3c4', '#bf5af2', '#ff9f0a', '#ffffff'], particle: '255,214,64', count: 70 },
    groundhog:  { asset: 'groundhog',  bulbs: ['#ffd60a', '#eaf6ff', '#fff3c4', '#bfe3ff', '#ffffff'], particle: '234,246,255', count: 60 },
    mardigras:  { asset: 'mardigras',  bulbs: ['#bf5af2', '#ffd60a', '#7d2ae8', '#fff3c4', '#ff9f0a'], particle: '191,90,242', count: 70 },
    valsb:      { asset: 'valsb',      bulbs: ['#ff2d55', '#ffd60a', '#ff6482', '#ffffff', '#bf5af2'], particle: '255,45,85', count: 70 },
    // Non-collision years reuse the combined set until separate sets are
    // built/re-skinned; decor colors still tell the days apart.
    valentine:  { asset: 'valsb',      bulbs: ['#ff2d55', '#ff6482', '#ffb3c1', '#ffffff', '#bf5af2'], particle: '255,100,130', count: 70 },
    superbowl:  { asset: 'valsb',      bulbs: ['#ffd60a', '#ffffff', '#ff3b30', '#bf5af2', '#fff3c4'], particle: '255,214,64', count: 70 },
    presidents: { asset: 'presidents', bulbs: ['#ffd60a', '#ffffff', '#fff3c4', '#ff9f0a', '#eaf6ff'], particle: '255,243,196', count: 60 }
  };
  function easterISO(y) { // Anonymous Gregorian computus
    const a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const mm = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * mm + 114) / 31);
    const day = ((h + l - 7 * mm + 114) % 31) + 1;
    return y + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
  }
  function isoPlusDays(iso, n) {
    const t = new Date(Date.parse(iso + 'T12:00:00Z') + n * 86400000);
    return t.toISOString().slice(0, 10);
  }
  function nthWeekdayISO(y, month, weekday, n) { // weekday: 0=Sun..6=Sat
    const first = new Date(Date.UTC(y, month - 1, 1, 12));
    const offset = (weekday - first.getUTCDay() + 7) % 7;
    return isoPlusDays(y + '-' + String(month).padStart(2, '0') + '-01', offset + (n - 1) * 7);
  }
  function holidayModeFor(iso) {
    const y = +iso.slice(0, 4), m = +iso.slice(5, 7), d = +iso.slice(8, 10);
    if (m === 12 && d >= 10 && d <= 25) return 'xmas';
    if ((m === 12 && d === 31) || (m === 1 && d === 1)) return 'ny';
    if (m === 2 && d === 2) return 'groundhog';
    if (iso === isoPlusDays(easterISO(y), -47)) return 'mardigras'; // Fat Tuesday
    const superBowl = nthWeekdayISO(y, 2, 0, 2); // 2nd Sunday of February
    if (superBowl === y + '-02-14') { if (m === 2 && d === 14) return 'valsb'; }
    else {
      if (iso === superBowl) return 'superbowl';
      if (m === 2 && d === 14) return 'valentine';
    }
    if (iso === nthWeekdayISO(y, 2, 1, 3)) return 'presidents'; // 3rd Monday of February
    return '';
  }
  const HOLIDAY = holidayModeFor(chicagoTodayISO());
  const HOLIDAY_CFG = HOLIDAY_MODES[HOLIDAY] || null;
  function avatarSrc(name) {
    const base = String(name).toLowerCase();
    return 'avatars/' + base + (HOLIDAY_CFG ? '-' + HOLIDAY_CFG.asset : '') + '.webp?v=202611230436';
  }
  function setupHolidayDecor() {
    if (!HOLIDAY) return;
    document.body.classList.add('holiday-' + HOLIDAY);
    const mascot = document.getElementById('mascot');
    if (mascot) mascot.src = 'host-' + HOLIDAY_CFG.asset + '.png';
    // String lights across the top
    const lights = document.createElement('div');
    lights.id = 'holiday-lights';
    lights.setAttribute('aria-hidden', 'true');
    const colors = HOLIDAY_CFG.bulbs;
    const n = Math.max(14, Math.floor(window.innerWidth / 42));
    for (let i = 0; i < n; i++) {
      const b = document.createElement('span');
      b.className = 'holiday-bulb';
      b.style.setProperty('--c', colors[i % colors.length]);
      b.style.animationDelay = (i * 0.17) + 's';
      lights.appendChild(b);
    }
    document.body.appendChild(lights);
    // Falling snow (Christmas) / gold sparkles (New Year)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas');
    cv.id = 'holiday-snow';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    let W, H;
    function size() { W = cv.width = window.innerWidth; H = cv.height = window.innerHeight; }
    size();
    window.addEventListener('resize', size);
    const flakes = [];
    const COUNT = HOLIDAY_CFG.count;
    for (let i = 0; i < COUNT; i++) flakes.push({
      x: Math.random(), y: Math.random(),
      r: 1 + Math.random() * 2.4,
      s: 0.0006 + Math.random() * 0.0014,
      drift: Math.random() * Math.PI * 2,
      tw: Math.random() * Math.PI * 2
    });
    let t = 0;
    (function frame() {
      requestAnimationFrame(frame);
      if (document.hidden) return;
      t += 0.008;
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.y += f.s;
        if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
        const x = (f.x + Math.sin(t * 2 + f.drift) * 0.008) * W;
        const y = f.y * H;
        const a = HOLIDAY_CFG.snow ? 0.55 : 0.35 + 0.4 * Math.abs(Math.sin(t * 3 + f.tw));
        ctx.beginPath();
        ctx.arc(x, y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + HOLIDAY_CFG.particle + ',' + a + ')';
        ctx.fill();
      }
    })();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupHolidayDecor);
  } else {
    setupHolidayDecor();
  }
  const EPOCH_ISO = '2026-10-16'; // Category rotation start (America/Chicago)
  const QUIZ_EPOCH_ISO = '2026-10-17'; // Official Quiz 1 (trial day Oct 16 wiped)
  const MAX_GUESSES = 15;

  // ---------- Date / day ----------
  function chicagoTodayISO() {
    const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' });
    return fmt.format(new Date());
  }
  function dayIndexFor(iso) {
    const ms = Date.parse(iso + 'T12:00:00') - Date.parse(EPOCH_ISO + 'T12:00:00');
    return Math.floor(ms / 86400000);
  }
  function categoryForDay(idx) {
    const cats = window.DAILY_TEN_CATEGORIES;
    // Quiz number: Oct 17 (idx=1) = Quiz 1. Oct 16 (idx=0) was the trial.
    // NEVER wrap around: if the catalog has no fresh category for this day,
    // return no category at all — a repeated quiz is never acceptable.
    if (idx < 0 || idx >= cats.length) return { cat: null, puzzleNumber: idx };
    return { cat: cats[idx], puzzleNumber: idx };
  }

  // ---------- State ----------
  let player = null;
  let dayISO = chicagoTodayISO();
  let dayIdx = dayIndexFor(dayISO);
  let puzzle = categoryForDay(dayIdx);
  let guessed = {};        // rank -> item
  let wrongGuesses = [];   // strings
  let outsideHits = [];    // {name, rank}
  let guessesUsed = 0;
  let revealed = false;
  let finished = false;
  let submitted = false;

  const $ = (id) => document.getElementById(id);

  // ---------- URL autosave ----------
  function saveToURL() {
    const p = new URLSearchParams();
    if (player) p.set('player', player);
    p.set('day', dayISO);
    const g = Object.keys(guessed).sort((a, b) => a - b).join(',');
    if (g) p.set('g', g);
    if (wrongGuesses.length) p.set('w', wrongGuesses.map(encodeURIComponent).join(','));
    if (outsideHits.length) p.set('o', outsideHits.map(h => h.rank + ':' + encodeURIComponent(h.name)).join(','));
    if (revealed) p.set('r', '1');
    if (finished) p.set('f', '1');
    p.set('gu', String(guessesUsed));
    history.replaceState(null, '', '?' + p.toString());
    saveToStorage();
  }

  // Backup save to localStorage (survives browser app being killed)
  function saveToStorage() {
    try {
      const data = {
        player, day: dayISO,
        g: Object.keys(guessed).map(Number),
        w: wrongGuesses, o: outsideHits,
        r: revealed, f: finished, gu: guessesUsed
      };
      localStorage.setItem('guessten-progress', JSON.stringify(data));
    } catch (e) { /* storage unavailable */ }
  }

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem('guessten-progress');
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (data.day !== dayISO || !ROSTER.includes(data.player)) return false;
      // A saved game belonging to someone else never auto-loads on a
      // device with a remembered identity (2026-12-15 follow-up: a
      // contaminated Kevin save on Jake's phone reloaded as Kevin on
      // reopen even after Jake switched back to himself, because the
      // link guard never covered the storage path). The save is left
      // untouched — it may be that player's only copy on a shared
      // device — the picker just asks who's playing instead.
      const identity = localStorage.getItem('guessten-player');
      // No remembered identity yet (pre-2026-12-15 device) also refuses:
      // the save alone can't prove who this device belongs to — it may
      // be a contaminated save from someone else's link. The picker
      // asks once, then confirm-yes restores only the picked player's
      // own save and remembers them from then on.
      if (!identity || !ROSTER.includes(identity) || identity !== data.player) return false;
      const byRank = {};
      for (const it of puzzle.cat.items) byRank[it.rank] = it;
      guessed = {};
      (data.g || []).forEach(r => { if (byRank[r]) guessed[r] = byRank[r]; });
      wrongGuesses = data.w || [];
      outsideHits = data.o || [];
      revealed = !!data.r;
      finished = !!data.f;
      player = data.player;
      guessesUsed = Number.isFinite(data.gu) ? data.gu
        : Object.keys(guessed).length + wrongGuesses.length + outsideHits.length;
      return true;
    } catch (e) { return false; }
  }

  function clearStorage() {
    try { localStorage.removeItem('guessten-progress'); } catch (e) {}
  }

  // Device identity: who this device belongs to, remembered across days.
  // A shared game link must never change it (2026-12-15: Jake's phone kept
  // defaulting to Kevin after loading state baked into a link).
  function storedIdentity() {
    try {
      const id = localStorage.getItem('guessten-player');
      if (id && ROSTER.includes(id)) return id;
      // No fallback to the saved progress's player: on a pre-identity
      // device that save may itself be the contamination (2026-12-15),
      // so it can't vouch for who this device belongs to. Null here
      // routes links and saves through the picker, once.
    } catch (e) {}
    return null;
  }
  function rememberIdentity(name) {
    try { localStorage.setItem('guessten-player', name); } catch (e) {}
  }
  function stripURLState() {
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  // URL state waiting on the picker: only restored if the person picking
  // confirms they are the player named in the link.
  let pendingURLPlayer = null;

  function loadFromURL(confirmed) {
    const p = new URLSearchParams(location.search);
    if (p.get('day') !== dayISO) return false; // yesterday's state never restores
    const pl = p.get('player');
    if (!pl || !ROSTER.includes(pl)) return false;
    const identity = storedIdentity();
    if (identity && identity !== pl) {
      // Someone else's link on this device: ignore it entirely so their
      // identity and guesses never land in this player's slot.
      stripURLState();
      return false;
    }
    if (!identity && !confirmed) {
      // Fresh device: don't adopt the link's identity silently. The
      // picker decides; confirm-yes restores this state only if the
      // picked name matches the link.
      pendingURLPlayer = pl;
      return false;
    }
    player = pl;
    rememberIdentity(pl);
    const byRank = {};
    for (const it of puzzle.cat.items) byRank[it.rank] = it;
    guessed = {};
    (p.get('g') || '').split(',').filter(Boolean).forEach(r => {
      const it = byRank[parseInt(r, 10)];
      if (it) guessed[it.rank] = it;
    });
    wrongGuesses = (p.get('w') || '').split(',').filter(Boolean).map(decodeURIComponent);
    outsideHits = (p.get('o') || '').split(',').filter(Boolean).map(s => {
      const i = s.indexOf(':');
      return { rank: parseInt(s.slice(0, i), 10), name: decodeURIComponent(s.slice(i + 1)) };
    });
    revealed = p.get('r') === '1';
    finished = p.get('f') === '1';
    // guessesUsed is persisted explicitly (correct answers count except in sudden death)
    const guParam = parseInt(p.get('gu'), 10);
    guessesUsed = Number.isFinite(guParam) ? guParam
      : Object.keys(guessed).length + wrongGuesses.length + outsideHits.length;
    return true;
  }

  // ---------- Progress code ----------
  function encodeProgress() {
    const data = { v: 1, player, day: dayISO, g: Object.keys(guessed).map(Number), w: wrongGuesses, o: outsideHits, r: revealed, f: finished, gu: guessesUsed };
    return btoa(unescape(encodeURIComponent(JSON.stringify(data)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeProgress(code) {
    try {
      const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
      const data = JSON.parse(decodeURIComponent(escape(atob(b64))));
      if (data.day !== dayISO || !ROSTER.includes(data.player)) return false;
      const byRank = {};
      for (const it of puzzle.cat.items) byRank[it.rank] = it;
      guessed = {};
      (data.g || []).forEach(r => { if (byRank[r]) guessed[r] = byRank[r]; });
      wrongGuesses = data.w || [];
      outsideHits = data.o || [];
      revealed = !!data.r;
      finished = !!data.f;
      player = data.player;
      // correct top-10 answers don't consume guesses
      guessesUsed = Number.isFinite(data.gu) ? data.gu
        : Object.keys(guessed).length + wrongGuesses.length + outsideHits.length;
      return true;
    } catch (e) { return false; }
  }

  // ---------- Name picker ----------
  let pendingName = null;
  function showPicker() {
    $('name-picker').classList.remove('hidden');
    $('game-area').classList.add('hidden');
    const opts = $('name-options');
    opts.innerHTML = '';
    ROSTER.forEach(n => {
      const b = document.createElement('button');
      b.className = 'name-option';
      b.innerHTML = `<img src="${avatarSrc(n)}" alt="${n}" class="avatar-pick" /><span>${disp(n)}</span>`;
      b.onclick = () => { pendingName = n; $('confirm-name').textContent = disp(n); $('name-confirm').classList.remove('hidden'); };
      opts.appendChild(b);
    });
  }
  function hidePicker() { $('name-picker').classList.add('hidden'); }

  // ---------- Board ----------
  function renderBoard() {
    const board = $('board');
    board.innerHTML = '';
    for (let r = 1; r <= 10; r++) {
      const row = document.createElement('div');
      row.className = 'board-row' + (guessed[r] ? ' filled' : '');
      const it = guessed[r];
      row.innerHTML = `<span class="rank">${r}</span>` +
        (it ? `<span class="answer">${escapeHtml(it.name)}</span>` : `<span class="empty">—</span>`);
      board.appendChild(row);
    }
    const left = MAX_GUESSES - guessesUsed;
    $('guesses-left').textContent = finished ? '' : `${left} guess${left === 1 ? '' : 'es'} left`;
    // live projection — "on pace for X/10" from the current hit rate
    const projEl = $('pace-projection');
    const found = Object.keys(guessed).length;
    if (!finished && guessesUsed > 0 && found < 10) {
      const slotsLeft = 10 - found;
      const rate = found / guessesUsed;
      const proj = Math.min(10, found + Math.min(slotsLeft, Math.round(rate * left)));
      projEl.textContent = `On pace for ${proj}/10`;
      projEl.classList.remove('hidden');
    } else {
      projEl.classList.add('hidden');
    }
    // outside top-ten hits, sorted numerically by rank
    const oh = $('outside-top-ten');
    oh.innerHTML = '';
    outsideHits.slice().sort((a, b) => a.rank - b.rank).forEach(h => {
      const d = document.createElement('div');
      d.className = 'outside-hit';
      d.textContent = `${h.name} — #${h.rank} (outside the top 10)`;
      oh.appendChild(d);
    });
  }

  function escapeHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

  // ---------- Dropdown ----------
  const input = $('guess-input');
  const dropdown = $('dropdown');
  let suppressDropdown = false;

  function norm(s) { return s.toLowerCase().trim(); }

  function fuzzyMatch(q, target) {
    // subsequence match
    let qi = 0;
    for (let i = 0; i < target.length && qi < q.length; i++) {
      if (target[i] === q[qi]) qi++;
    }
    return qi === q.length;
  }

  function getSuggestions(q) {
    q = norm(q);
    if (!q) return [];
    // filter out everything already guessed: correct, outside-top-10, and wrong
    const guessedNames = new Set(Object.values(guessed).map(i => norm(i.name)));
    outsideHits.forEach(h => guessedNames.add(norm(h.name)));
    wrongGuesses.forEach(w => guessedNames.add(norm(w)));
    const out = [];
    for (const it of puzzle.cat.items) {
      if (guessedNames.has(norm(it.name))) continue;
      const name = norm(it.name);
      const aliases = (it.aliases || []).map(norm);
      let score = -1;
      if (name.startsWith(q)) score = 0;
      else if (aliases.some(a => a.startsWith(q))) score = 1;
      else if (name.includes(q) || aliases.some(a => a.includes(q))) score = 2;
      else if (fuzzyMatch(q, name) || aliases.some(a => fuzzyMatch(q, a))) score = 3;
      if (score >= 0) out.push({ it, score });
    }
    out.sort((a, b) => a.score - b.score || a.it.name.localeCompare(b.it.name));
    return out.slice(0, 8).map(x => x.it);
  }

  function renderDropdown(items) {
    dropdown.innerHTML = '';
    if (!items.length) { dropdown.classList.add('hidden'); return; }
    items.forEach(it => {
      const d = document.createElement('div');
      d.className = 'dropdown-item';
      d.textContent = it.name;
      // tap-only selection: use touchend/click, ignore swipe
      let touchY = null;
      d.addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
      d.addEventListener('touchend', (e) => {
        const dy = Math.abs(e.changedTouches[0].clientY - touchY);
        if (dy < 10) { e.preventDefault(); selectGuess(it); }
      });
      d.addEventListener('click', () => selectGuess(it));
      dropdown.appendChild(d);
    });
    dropdown.classList.remove('hidden');
  }

  input.addEventListener('input', () => {
    if (suppressDropdown) { suppressDropdown = false; return; }
    renderDropdown(getSuggestions(input.value));
  });
  input.addEventListener('focus', () => renderDropdown(getSuggestions(input.value)));
  document.addEventListener('click', (e) => {
    if (!$('input-wrap').contains(e.target)) dropdown.classList.add('hidden');
  });

  // ---------- Guessing ----------
  function findItem(name) {
    const q = norm(name);
    // skip items already guessed (same filter as getSuggestions) so a typed
    // alias shared by several entries — e.g. repeat performances by one
    // player — lands on the best-ranked entry not yet guessed
    const guessedNames = new Set(Object.values(guessed).map(i => norm(i.name)));
    outsideHits.forEach(h => guessedNames.add(norm(h.name)));
    for (const it of puzzle.cat.items) {
      if (guessedNames.has(norm(it.name))) continue;
      if (norm(it.name) === q) return it;
      if ((it.aliases || []).some(a => norm(a) === q)) return it;
    }
    return null;
  }

  // ---------- Mascot reactions ----------
  // The host is silent (Jake, 2026-11-18): he never talks — no speech
  // bubble, no lines at all. He only reacts visually and with haptics.

  // Play a mascot expression animation, then return to idle
  function mascotExpress(expr) {
    const m = document.getElementById('mascot');
    if (!m) return;
    m.classList.remove('laughing', 'talking', 'disappointed', 'celebrating');
    // force reflow so re-adding the class restarts the animation
    void m.offsetWidth;
    m.classList.add(expr);
    // clear after animation completes (max ~2s) so idle resumes
    const durations = { laughing: 1800, talking: 1800, disappointed: 1200, celebrating: 2000 };
    setTimeout(() => m.classList.remove(expr), durations[expr] || 1500);
  }

  // tapping him makes him wiggle
  document.getElementById('mascot').addEventListener('click', () => {
    mascotExpress('talking');
  });
  function buzz(pattern) {
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
  }
  function mascotReact(type) {
    if (type === 'happy') {
      buzz(30);
      mascotExpress('celebrating');
    }
    else if (type === 'close') { buzz([30, 50, 30]); }
    else if (type === 'miss') {
      buzz([40, 30, 40]);
      mascotExpress('disappointed');
    }
    else if (type === 'sudden') { buzz([50, 30, 50, 30, 100]); }
  }

  function selectGuess(it) {
    dropdown.classList.add('hidden');
    suppressDropdown = true;
    input.value = '';
    if (finished || guessesUsed >= MAX_GUESSES) return;
    if (Object.values(guessed).some(g => norm(g.name) === norm(it.name))) return; // already guessed

    if (it.rank >= 1 && it.rank <= 10) {
      guessed[it.rank] = it;
      // every guess counts, except in sudden death (1 guess left) where
      // correct answers keep you going without consuming it
      if (guessesUsed < MAX_GUESSES - 1) {
        guessesUsed++;
      }
      mascotReact('happy');
    } else {
      guessesUsed++;
      outsideHits.push({ name: it.name, rank: it.rank });
      // so close (11-15) vs way off (16+)
      mascotReact(it.rank <= 15 ? 'close' : 'miss');
    }
    // entering sudden death?
    if (guessesUsed === MAX_GUESSES - 1 && !finished) {
      setTimeout(() => mascotReact('sudden'), 1200);
    }
    saveToURL();
    renderBoard();
    checkFinish();
  }

  // typed entry without dropdown (Enter key)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = input.value.trim();
      if (!val) return;
      const suggestions = getSuggestions(val);
      const exact = findItem(val);
      if (exact) selectGuess(exact);
      else if (suggestions.length === 1) selectGuess(suggestions[0]);
      else if (suggestions.length > 1) renderDropdown(suggestions);
      else {
        // wrong guess
        dropdown.classList.add('hidden');
        suppressDropdown = true;
        input.value = '';
        if (!finished && guessesUsed < MAX_GUESSES) {
          guessesUsed++;
          wrongGuesses.push(val);
          mascotReact('miss');
          // entering sudden death?
          if (guessesUsed === MAX_GUESSES - 1 && !finished) {
            setTimeout(() => mascotReact('sudden'), 1200);
          }
          saveToURL();
          renderBoard();
          checkFinish();
        }
      }
    }
  });

  function checkFinish() {
    const found = Object.keys(guessed).length;
    if (found === 10 || guessesUsed >= MAX_GUESSES) finishGame(false);
  }

  // ---------- Reveal ----------
  $('reveal-btn').onclick = () => $('reveal-confirm').classList.remove('hidden');
  $('reveal-no').onclick = () => $('reveal-confirm').classList.add('hidden');
  $('reveal-yes').onclick = () => {
    $('reveal-confirm').classList.add('hidden');
    finishGame(true);
  };

  // ---------- Confetti ----------
  function fireConfetti() {
    const c = document.createElement('canvas');
    c.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;';
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    c.width = window.innerWidth; c.height = window.innerHeight;
    const colors = ['#1e3a5f', '#f4d35e', '#ee964b', '#f95738', '#0d8a72', '#ffffff'];
    const parts = [];
    for (let i = 0; i < 150; i++) {
      parts.push({
        x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.3,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        vy: 2 + Math.random() * 3, vx: -1.5 + Math.random() * 3,
        rot: Math.random() * Math.PI * 2, vr: -0.1 + Math.random() * 0.2
      });
    }
    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, c.width, c.height);
      parts.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.vy += 0.05;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color; ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
        ctx.restore();
      });
      if (++frames < 240) requestAnimationFrame(tick);
      else c.remove();
    }
    tick();
    buzz([50, 50, 50, 50, 100]);
  }

  // ---------- Finish ----------
  function score() { return Object.keys(guessed).length; }

  function finishGame(wasRevealed) {
    if (finished) return;
    finished = true;
    revealed = wasRevealed;
    // NOTE: never fill `guessed` with the unguessed answers on reveal —
    // score() counts guessed, so filling it made a reveal display as a
    // perfect 10/10 (and would have submitted a fake 10). The real score
    // is whatever was actually guessed; the recap shows the rest.
    saveToURL();
    renderBoard();
    $('game-area').classList.add('hidden');
    const fa = $('finish-area');
    fa.classList.remove('hidden');
    $('finish-title').textContent = wasRevealed ? 'Answers revealed' : (score() === 10 ? 'Perfect 10!' : 'Puzzle complete');
    $('finish-score').textContent = `${disp(player)}: ${score()}/10${wasRevealed ? ' (revealed)' : ''}`;
    $('finish-grid').textContent = gridText();
    renderRecap(wasRevealed);
    // host is silent — a perfect 10 still gets confetti
    const finalScore = score();
    if (finalScore === 10) { mascotReact('happy'); setTimeout(fireConfetti, 500); }
    // personal best alert — beat your all-time high (today's game excluded)
    const pbEl = $('pb-alert');
    pbEl.classList.add('hidden');
    if (!wasRevealed && finalScore > 0 && window.DTDB && window.DTDB.isReady()) {
      window.DTDB.fetchPlayerBest(player, dayISO).then(best => {
        if (best !== null && finalScore > best) {
          pbEl.innerHTML = `🔥 <strong>New personal best!</strong> Your previous best was ${best}/10.`;
          pbEl.classList.remove('hidden');
          mascotReact('happy');
        }
      }).catch(() => {});
    }
    // Manual submit: reset the submit UI. The button's click handler is wired
    // once at boot via delegation (see below) so it can never be left dead by
    // an error elsewhere in the finish flow.
    resetSubmitUI();
  }

  // Show what you got right and wrong — but never the answers you missed
  function renderRecap(wasRevealed) {
    const el = $('finish-recap');
    el.innerHTML = '';
    // Correct answers the player actually guessed. On reveal, `guessed`
    // holds only real guesses (revealed answers are NOT added), so this is
    // always the genuine list.
    const correct = Object.values(guessed).sort((a, b) => a.rank - b.rank);
    if (correct.length) {
      const h = document.createElement('h3');
      h.textContent = '✓ You got';
      h.className = 'recap-heading recap-correct';
      el.appendChild(h);
      correct.forEach(it => {
        const d = document.createElement('div');
        d.className = 'recap-item recap-correct-item';
        d.textContent = `#${it.rank} — ${it.name}`;
        el.appendChild(d);
      });
    }
    // Wrong guesses (not in the dataset at all)
    if (wrongGuesses.length) {
      const h = document.createElement('h3');
      h.textContent = '✗ Misses';
      h.className = 'recap-heading recap-wrong';
      el.appendChild(h);
      wrongGuesses.forEach(w => {
        const d = document.createElement('div');
        d.className = 'recap-item recap-wrong-item';
        d.textContent = w;
        el.appendChild(d);
      });
    }
    // Outside top-10 hits
    if (outsideHits.length) {
      const h = document.createElement('h3');
      h.textContent = 'Outside the top 10';
      h.className = 'recap-heading recap-outside';
      el.appendChild(h);
      outsideHits.slice().sort((a, b) => a.rank - b.rank).forEach(oh => {
        const d = document.createElement('div');
        d.className = 'recap-item recap-outside-item';
        d.textContent = `#${oh.rank} — ${oh.name}`;
        el.appendChild(d);
      });
    }
    // Answers you missed (when the game ended and we have guess data).
    // For a revealed game these are the answers the reveal showed — they are
    // listed here, never counted in the score.
    const hasGuessData = Object.keys(guessed).length > 0 || wrongGuesses.length > 0 || outsideHits.length > 0;
    if (hasGuessData || wasRevealed) {
      const missed = [];
      for (let r = 1; r <= 10; r++) {
        if (!guessed[r]) {
          const it = puzzle.cat.items.find(i => i.rank === r);
          if (it) missed.push(it);
        }
      }
      if (missed.length) {
        const h = document.createElement('h3');
        h.textContent = wasRevealed ? 'You missed (revealed)' : 'You missed';
        h.className = 'recap-heading recap-missed';
        el.appendChild(h);
        missed.forEach(it => {
          const d = document.createElement('div');
          d.className = 'recap-item recap-missed-item';
          d.textContent = `#${it.rank} — ${it.name}`;
          el.appendChild(d);
        });
      }
    }
  }

  function gridText() {
    let s = '';
    for (let r = 1; r <= 10; r++) s += guessed[r] ? '🟩' : '⬜';
    return s;
  }

  // 50-square grid for copy/paste: all 50 ranked items, 10 per line.
  // 🟩 = top-10 correct, 🟥 = guessed but outside top 10, ⬜ = missed/unguessed.
  function gridText50() {
    const hitRanks = new Set(outsideHits.map(h => h.rank));
    let s = '';
    for (let r = 1; r <= 50; r++) {
      if (r <= 10) s += guessed[r] ? '🟩' : '⬜';
      else s += hitRanks.has(r) ? '🟥' : '⬜';
      if (r % 10 === 0 && r < 50) s += '\n';
    }
    return s;
  }

  function resultBlock() {
    return `Guessten #${puzzle.puzzleNumber} — ${puzzle.cat.title}\n${disp(player)}: ${score()}/10${revealed ? ' (revealed)' : ''}\n${gridText50()}\nhttps://guessten.github.io/guessten/`;
  }

  // The ONE finish-screen button: copies the result AND submits the score
  // behind the scenes. Copy always works; the submit rides along silently
  // and reports through the status line. Re-tapping copy re-attempts a
  // failed submit until the score lands.
  $('copy-result-btn').onclick = async () => {
    try { await navigator.clipboard.writeText(resultBlock()); $('copy-result-btn').textContent = 'Copied!'; }
    catch (e) { $('copy-result-btn').textContent = 'Copy failed'; }
    setTimeout(() => { $('copy-result-btn').textContent = 'Copy result'; }, 2000);
    if (finished && !submitted) {
      const st = $('submit-status');
      if (st) st.classList.remove('hidden');
      await autoSubmit();
    }
  };

  $('copy-progress-btn').onclick = async () => {
    try { await navigator.clipboard.writeText(encodeProgress()); $('copy-progress-btn').textContent = 'Code copied!'; }
    catch (e) { $('copy-progress-btn').textContent = 'Copy failed'; }
    setTimeout(() => { $('copy-progress-btn').textContent = 'Copy progress code'; }, 2000);
  };

  // ---------- Offline score queue ----------
  const QUEUE_KEY = 'guessten-pending-scores';
  function getQueue() {
    try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveQueue(q) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch (e) {}
  }
  // Robust submit: 3 attempts with backoff, 12s timeout each, verifies the
  // row actually landed in the database before reporting success.
  async function robustSubmit(payload, attempts = 3) {
    for (let i = 1; i <= attempts; i++) {
      try {
        const res = await Promise.race([
          window.DTDB.submitScore(payload),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 12000))
        ]);
        if (!res.ok) throw new Error(res.error || 'submit failed');
        // Verify the write actually landed
        const pid = window.DTDB.ROSTER_IDS[payload.player];
        const check = await Promise.race([
          window.DTDB.fetchPlayerScore(pid, payload.day),
          new Promise((_, reject) => setTimeout(() => reject(new Error('verify timeout')), 8000))
        ]);
        if (check && check.score === payload.score) return { ok: true };
        throw new Error('write not confirmed');
      } catch (e) {
        // Log each failed attempt for diagnostics (silent, behind the scenes)
        if (window.DTDB && window.DTDB.logSubmitError) {
          window.DTDB.logSubmitError({
            player: payload.player, day: payload.day,
            puzzleNumber: payload.puzzleNumber, score: payload.score,
            error: e.message, attempt: i
          });
        }
        if (i === attempts) return { ok: false, error: e.message };
        await new Promise(r => setTimeout(r, 1500 * i)); // 1.5s, 3s backoff
      }
    }
    return { ok: false, error: 'exhausted retries' };
  }

  async function flushQueue() {
    if (!window.DTDB || !window.DTDB.isReady()) return;
    const q = getQueue();
    if (!q.length) return;
    const remaining = [];
    for (const payload of q) {
      try {
        const res = await robustSubmit(payload, 2);
        if (!res.ok) remaining.push(payload);
      } catch (e) { remaining.push(payload); }
    }
    saveQueue(remaining);
    if (q.length !== remaining.length) {
      const st = $('submit-status');
      if (st) { st.textContent = 'Score saved ✓'; st.className = 'ok'; }
    }
  }
  window.addEventListener('online', flushQueue);
  // Periodic flush: while the app is open, retry any queued scores every 30s
  setInterval(() => { if (getQueue().length) flushQueue(); }, 30000);

  // ---------- Submit status (submit rides along with Copy result) ----------
  function resetSubmitUI() {
    const st = $('submit-status');
    if (st) { st.textContent = ''; st.className = 'hidden'; }
  }

  async function autoSubmit() {
    const st = $('submit-status');
    if (st) { st.classList.remove('hidden'); }
    if (!window.DTDB || !window.DTDB.isReady()) {
      if (st) {
        st.textContent = '⚠️ Score NOT sent — no connection to the league server.';
        st.className = 'warn';
      }
      return;
    }
    if (st) { st.textContent = 'Sending score…'; st.className = ''; }
    const payload = {
      player, day: dayISO, puzzleNumber: puzzle.puzzleNumber,
      category: puzzle.cat.title, score: score(),
      guessesUsed, revealed,
      guessedRanks: Object.keys(guessed).map(Number)
    };
    try {
      const res = await robustSubmit(payload);
      if (res.ok) {
        if (st) { st.textContent = 'Score saved ✓'; st.className = 'ok'; }
        submitted = true;
      }
      else throw new Error(res.error);
    } catch (e) {
      // Failed — log it for diagnostics (behind the scenes, players do nothing),
      // queue it for later, leave the submit button visible for retry
      if (window.DTDB && window.DTDB.logSubmitError) {
        window.DTDB.logSubmitError({
          player, day: dayISO, puzzleNumber: puzzle.puzzleNumber,
          score: score(), error: e.message, attempt: 3
        });
      }
      const q = getQueue();
      if (!q.some(p => p.player === payload.player && p.day === payload.day)) q.push(payload);
      saveQueue(q);
      if (st) {
        st.textContent = '⚠️ Score NOT sent yet — tap Copy result again to retry sending.';
        st.className = 'warn';
      }
      // don't mark submitted — the manual button stays active for retry
    }
  }

  // ---------- Tabs ----------
  document.querySelectorAll('#tabs button').forEach(b => {
    b.onclick = () => {
      document.querySelectorAll('#tabs button').forEach(x => x.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      $('tab-' + b.dataset.tab).classList.add('active');
      if (b.dataset.tab === 'today') renderToday();
      if (b.dataset.tab === 'season') renderSeason();
      if (b.dataset.tab === 'stats') renderStats();
      if (b.dataset.tab === 'archive') renderArchive();
    };
  });

  // ---------- Today (live) ----------
  let todayUnsub = null;
  const idToName = { jake: 'Jake', kevin: 'Kevin', alex: 'Alex', joey: 'Joey' };

  async function renderToday() {
    const board = $('today-board');
    if (!window.DTDB || !window.DTDB.isReady()) {
      board.innerHTML = '<p class="muted">Live scores need Supabase configured.</p>';
      return;
    }
    board.innerHTML = '<p class="muted">Waiting for scores…</p>';
    await window.DTDB.subscribeToday(dayISO, (rows) => {
      if (!rows.length) { board.innerHTML = '<p class="muted">No scores yet today.</p>'; return; }
      // best row per player
      const best = {};
      for (const r of rows) {
        const pid = r.player_id;
        if (!best[pid] || r.score > best[pid].score || (r.score === best[pid].score && r.guesses_used < best[pid].guesses_used)) best[pid] = r;
      }
      const verdict = window.DTDB.judgeDay(rows);
      const winners = verdict ? verdict.winners : [];
      const sorted = Object.values(best).sort((a, b) => b.score - a.score || a.guesses_used - b.guesses_used);
      board.innerHTML = '';
      for (const r of sorted) {
        const name = idToName[r.player_id] || r.player_id;
        const div = document.createElement('div');
        div.className = 'score-row' + (winners.includes(r.player_id) ? ' winner' : '');
        const isWinner = winners.includes(r.player_id);
        const isTie = isWinner && winners.length > 1;
        const isLoser = sorted.length > 1 && r === sorted[sorted.length - 1] && !isWinner;
        const hat = isTie ? '<span class="avatar-hat">🤝</span>' : isWinner ? '<span class="avatar-hat">👑</span>' : isLoser ? '<span class="avatar-hat">🤡</span>' : '';
        div.innerHTML = `<span class="who"><span class="avatar-wrap"><img src="${avatarSrc(name)}" alt="${escapeHtml(name)}" class="avatar-score" />${hat}</span>${escapeHtml(disp(name))}${r.revealed ? ' (revealed)' : ''}</span>
          <span><span class="sc">${r.score}/10</span> <span class="sub">${r.guesses_used} guesses</span></span>`;
        board.appendChild(div);
      }
      const missing = ROSTER.filter(n => !Object.keys(best).some(pid => idToName[pid] === n));
      if (missing.length) {
        const p = document.createElement('p');
        p.className = 'muted';
        p.textContent = 'Still to play: ' + missing.map(disp).join(', ');
        board.appendChild(p);
      }
    });
  }

  // ---------- Season ----------
  // ---------- Season data cache (60s) ----------
  let seasonCache = { scores: null, at: 0 };
  const SEASON_CACHE_TTL = 60000;
  async function getCachedScores() {
    const now = Date.now();
    if (seasonCache.scores && now - seasonCache.at < SEASON_CACHE_TTL) {
      return seasonCache.scores;
    }
    const scores = await window.DTDB.fetchScores();
    seasonCache = { scores, at: now };
    // also stash for offline fallback
    try { localStorage.setItem('guessten-cached-scores', JSON.stringify({ scores, at: now })); } catch (e) {}
    return scores;
  }
  function getOfflineScores() {
    try {
      const c = JSON.parse(localStorage.getItem('guessten-cached-scores') || 'null');
      return c ? c.scores : null;
    } catch (e) { return null; }
  }

  async function renderSeason() {
    const sb = $('season-board'), stb = $('streaks-board');
    if (!window.DTDB || !window.DTDB.isReady()) {
      sb.innerHTML = '<p class="muted">Standings need Supabase configured.</p>';
      stb.innerHTML = '';
      return;
    }
    sb.innerHTML = '<p class="muted">Loading…</p>';
    let scores, offline = false;
    try {
      scores = await getCachedScores();
    } catch (e) {
      scores = getOfflineScores();
      offline = true;
    }
    if (!scores) {
      sb.innerHTML = '<p class="muted">Could not load standings. Check your connection.</p>';
      stb.innerHTML = '';
      return;
    }
    if (offline) sb.innerHTML = '<p class="muted">Offline — showing cached standings.</p>';
    const seasons = window.DTDB.splitSeasons(scores);
    const curSeason = seasons[seasons.length - 1];
    $('season-heading').textContent = 'Season ' + curSeason.number + ' Standings';
    const table = window.DTDB.computeStandings(scores);
    const sorted = ROSTER.slice().sort((a, b) =>
      table[b].wins - table[a].wins || table[b].ties - table[a].ties || table[b].totalScore - table[a].totalScore);
    let html = '<table class="standings"><tr><th>Player</th><th>W</th><th>L</th><th>T</th></tr>';
    for (const n of sorted) {
      const t = table[n];
      html += `<tr><td><span class="avatar-wrap"><img src="${avatarSrc(n)}" alt="${n}" class="avatar-score" /></span><strong>${disp(n)}</strong></td><td>${t.wins}</td><td>${t.losses}</td><td>${t.ties}</td></tr>`;
    }
    sb.innerHTML = html + '</table><p class="muted">Season ' + curSeason.number + ' · A day counts once all four have played. First to 10 wins closes the season.</p>';

    const streaks = window.DTDB.computeStreaks(scores);
    let sh = '<table class="standings"><tr><th>Player</th><th>Streak</th></tr>';
    for (const n of ROSTER) {
      const s = streaks[n];
      const label = !s.type ? '—' : (s.type === 'W' ? `🔥 W${s.count}` : `❄ L${s.count}`);
      sh += `<tr><td><strong>${disp(n)}</strong></td><td>${label}</td></tr>`;
    }
    stb.innerHTML = sh + '</table>';

    // Head-to-head records
    const h2h = window.DTDB.computeHeadToHead(scores);
    let hh = '<h3>Head-to-Head</h3><table class="standings h2h"><tr><th></th>';
    for (const n of ROSTER) hh += `<th>${disp(n)}</th>`;
    hh += '</tr>';
    for (const a of ROSTER) {
      hh += `<tr><td><strong>${disp(a)}</strong></td>`;
      for (const b of ROSTER) {
        if (a === b) hh += '<td class="muted">—</td>';
        else {
          const r = h2h[a][b];
          hh += `<td>${r.w}-${r.l}${r.t ? '-' + r.t : ''}</td>`;
        }
      }
      hh += '</tr>';
    }
    stb.innerHTML += hh + '</table><p class="muted">Days each player beat the other head-to-head.</p>';

    // Rivalry ticker — spicy callouts based on the data
    const ticker = $('rivalry-ticker');
    const callouts = [];
    // Win streaks (3+)
    for (const n of ROSTER) {
      const s = streaks[n];
      if (s.type === 'W' && s.count >= 3) {
        callouts.push({ emoji: '🔥', text: `${disp(n)} has won ${s.count} straight — can anyone stop them?` });
      } else if (s.type === 'L' && s.count >= 3) {
        callouts.push({ emoji: '🧊', text: `${disp(n)} has lost ${s.count} in a row… rough.` });
      }
    }
    // Close head-to-head rivalries (within 1 game, min 3 games played)
    for (let i = 0; i < ROSTER.length; i++) {
      for (let j = i + 1; j < ROSTER.length; j++) {
        const a = ROSTER[i], b = ROSTER[j];
        const r = h2h[a][b];
        const total = r.w + r.l + r.t;
        if (total >= 3 && Math.abs(r.w - r.l) <= 1) {
          callouts.push({ emoji: '⚔️', text: `${disp(a)} vs ${disp(b)} is dead even at ${r.w}-${r.l}${r.t ? '-' + r.t : ''}` });
        } else if (total >= 3 && (r.w === 0 || r.l === 0) && Math.max(r.w, r.l) >= 3) {
          const dom = r.w > r.l ? a : b, sub = r.w > r.l ? b : a;
          callouts.push({ emoji: '💀', text: `${disp(dom)} owns ${disp(sub)} (${Math.max(r.w, r.l)}-${Math.min(r.w, r.l)})` });
        }
      }
    }
    // Win race leader
    if (sorted.length >= 2) {
      const lead = table[sorted[0]], second = table[sorted[1]];
      const gap = lead.wins - second.wins;
      if (gap >= 2) {
        callouts.push({ emoji: '👑', text: `${disp(sorted[0])} leads by ${gap} wins — ${10 - lead.wins} to go` });
      } else if (gap === 0 && lead.wins > 0) {
        callouts.push({ emoji: '🤝', text: `${disp(sorted[0])} and ${disp(sorted[1])} are tied at ${lead.wins} wins!` });
      }
    }
    if (callouts.length) {
      // rotate through callouts every 5 seconds
      let ti = 0;
      const showTicker = () => {
        const c = callouts[ti % callouts.length];
        ticker.innerHTML = `<span class="ticker-emoji">${c.emoji}</span>${c.text}`;
        ticker.classList.remove('hidden');
        ti++;
      };
      showTicker();
      if (window._tickerInterval) clearInterval(window._tickerInterval);
      if (callouts.length > 1) window._tickerInterval = setInterval(showTicker, 5000);
    } else {
      ticker.classList.add('hidden');
    }

    // Past seasons — computed from the full score history, so a closed
    // season's final table is preserved exactly as it finished.
    const histEl = $('seasons-history');
    const closedSeasons = seasons.filter(s => s.closed);
    if (!closedSeasons.length) {
      histEl.innerHTML = '<p class="muted">No completed seasons yet — the first champion will appear here.</p>';
    } else {
      let sh2 = '';
      for (const s of closedSeasons.slice().reverse()) {
        const t = s.table;
        const order = ROSTER.slice().sort((a, b) =>
          t[b].wins - t[a].wins || t[b].ties - t[a].ties || t[b].totalScore - t[a].totalScore);
        sh2 += `<h3>Season ${s.number} · 👑 ${disp(s.champion)} · ${s.startDay} – ${s.endDay}</h3>`;
        sh2 += '<table class="standings"><tr><th>Player</th><th>W</th><th>L</th><th>T</th><th>Pts</th></tr>';
        for (const n of order) {
          sh2 += `<tr><td><strong>${disp(n)}</strong>${n === s.champion ? ' 🥇' : ''}</td><td>${t[n].wins}</td><td>${t[n].losses}</td><td>${t[n].ties}</td><td>${t[n].totalScore}</td></tr>`;
        }
        sh2 += '</table>';
      }
      histEl.innerHTML = sh2;
    }
  }

  // ---------- Deep Dive Stats ----------
  let statsPlayer = null; // defaults to current player
  function renderStatsPicker() {
    const el = $('stats-player-pick');
    el.innerHTML = '';
    ROSTER.forEach(n => {
      const b = document.createElement('button');
      b.className = 'stats-pick' + ((statsPlayer || player) === n ? ' active' : '');
      b.innerHTML = `<img src="${avatarSrc(n)}" alt="${n}" class="avatar-inline" /> ${disp(n)}`;
      b.onclick = () => { statsPlayer = n; renderStats(); };
      el.appendChild(b);
    });
  }

  async function renderStats() {
    renderStatsPicker();
    const board = $('stats-board');
    const target = statsPlayer || player || 'Jake';
    if (!window.DTDB || !window.DTDB.isReady()) {
      board.innerHTML = '<p class="muted">Stats need Supabase configured.</p>';
      return;
    }
    board.innerHTML = '<p class="muted">Crunching numbers…</p>';
    const targetId = target.toLowerCase();
    let scores;
    try { scores = await getCachedScores(); }
    catch (e) { scores = getOfflineScores(); }
    if (!scores) {
      board.innerHTML = '<p class="muted">Could not load stats. Check your connection.</p>';
      return;
    }
    const mine = scores.filter(s => s.player_id === targetId).sort((a, b) => a.day < b.day ? -1 : 1);
    if (!mine.length) {
      board.innerHTML = `<p class="muted">No games yet for ${disp(target)}.</p>`;
      return;
    }

    const table = window.DTDB.computeAllTimeStandings(scores);
    const streaks = window.DTDB.computeStreaks(scores);
    const t = table[target], st = streaks[target];

    // Basic aggregates
    const totalScore = mine.reduce((s, r) => s + r.score, 0);
    const avg = (totalScore / mine.length).toFixed(1);
    const best = Math.max(...mine.map(r => r.score));
    const worst = Math.min(...mine.map(r => r.score));
    const perfects = mine.filter(r => r.score === 10).length;
    const avgGuesses = (mine.reduce((s, r) => s + r.guesses_used, 0) / mine.length).toFixed(1);
    const winRate = mine.length ? Math.round(t.wins / mine.length * 100) : 0;

    // Score trend: last 12 games
    const recent = mine.slice(-12);
    const maxS = 10;
    let trend = '<div class="trend">';
    for (const r of recent) {
      const h = Math.max(6, r.score / maxS * 80);
      const cls = r.score >= 8 ? 'hot' : r.score >= 5 ? 'mid' : 'cold';
      trend += `<div class="trend-bar ${cls}" style="height:${h}px" title="${r.day}: ${r.score}/10"></div>`;
    }
    trend += '</div>';

    // Best/worst categories (min 1 game each)
    const byCat = {};
    for (const r of mine) {
      const c = r.category || 'Unknown';
      (byCat[c] = byCat[c] || { total: 0, n: 0 }).total += r.score;
      byCat[c].n++;
    }
    const catAvg = Object.entries(byCat).map(([c, v]) => ({ c, avg: v.total / v.n, n: v.n }))
      .sort((a, b) => b.avg - a.avg);
    const bestCats = catAvg.slice(0, 3);
    const worstCats = catAvg.slice(-3).reverse();

    // Day of week performance
    const dowNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const byDow = {};
    for (const r of mine) {
      const d = new Date(r.day + 'T12:00:00');
      const dow = dowNames[d.getDay()];
      (byDow[dow] = byDow[dow] || { total: 0, n: 0, wins: 0 }).total += r.score;
      byDow[dow].n++;
    }
    // mark wins per day
    const byDay = window.DTDB.groupByDay(scores);
    for (const day of Object.keys(byDay)) {
      const verdict = window.DTDB.judgeDay(byDay[day]);
      if (!verdict) continue;
      const d = new Date(day + 'T12:00:00');
      const dow = dowNames[d.getDay()];
      if (byDow[dow] && verdict.winners.includes(targetId)) byDow[dow].wins++;
    }
    let dowHtml = '<div class="dow-grid">';
    for (const d of dowNames) {
      const v = byDow[d];
      const a = v ? (v.total / v.n).toFixed(1) : '—';
      const w = v ? ` (${v.wins}W)` : '';
      dowHtml += `<div class="dow-cell"><span class="dow-name">${d}</span><span class="dow-avg">${a}${w}</span></div>`;
    }
    dowHtml += '</div>';

    // Clutch: wins by margin
    let blowouts = 0, nailbiters = 0;
    for (const day of Object.keys(byDay)) {
      const verdict = window.DTDB.judgeDay(byDay[day]);
      if (!verdict || !verdict.winners.includes(targetId) || verdict.winners.length > 1) continue;
      // find runner-up score
      const rows = byDay[day].filter(r => r.player_id !== targetId && !r.revealed);
      if (!rows.length) continue;
      const myScore = byDay[day].find(r => r.player_id === targetId).score;
      const runnerUp = Math.max(...rows.map(r => r.score));
      const margin = myScore - runnerUp;
      if (margin >= 3) blowouts++;
      else if (margin <= 1) nailbiters++;
    }

    const streakLabel = !st.type ? '—' : (st.type === 'W' ? `🔥 ${st.count} wins` : `❄️ ${st.count} losses`);

    board.innerHTML = `
      <div class="stats-hero">
        <img src="${avatarSrc(target)}" alt="${target}" class="stats-avatar" />
        <div>
          <h3>${disp(target)}</h3>
          <p class="muted">${mine.length} games · ${t.wins}W-${t.losses}L-${t.ties}T</p>
        </div>
      </div>
      <div class="stat-cards">
        <div class="stat-card"><span class="stat-num">${avg}</span><span class="stat-label">Avg score</span></div>
        <div class="stat-card"><span class="stat-num">${winRate}%</span><span class="stat-label">Win rate</span></div>
        <div class="stat-card"><span class="stat-num">${best}</span><span class="stat-label">Best</span></div>
        <div class="stat-card"><span class="stat-num">${perfects}</span><span class="stat-label">Perfect 10s</span></div>
        <div class="stat-card"><span class="stat-num">${avgGuesses}</span><span class="stat-label">Avg guesses</span></div>
        <div class="stat-card"><span class="stat-num">${streakLabel}</span><span class="stat-label">Streak</span></div>
        <div class="stat-card"><span class="stat-num">${totalScore}</span><span class="stat-label">Total points</span></div>
      </div>
      <h3>Recent form <span class="muted-sm">(last ${recent.length})</span></h3>
      ${trend}
      <div class="trend-legend"><span class="dot hot"></span>8+ <span class="dot mid"></span>5-7 <span class="dot cold"></span>0-4</div>
      <h3>Best categories</h3>
      <ul class="stat-list">${bestCats.map(c => `<li><span>${c.c}</span><strong>${c.avg.toFixed(1)}</strong></li>`).join('')}</ul>
      <h3>Nemesis categories</h3>
      <ul class="stat-list">${worstCats.map(c => `<li><span>${c.c}</span><strong>${c.avg.toFixed(1)}</strong></li>`).join('')}</ul>
      <h3>By day of week <span class="muted-sm">(avg score)</span></h3>
      ${dowHtml}
      <h3>Clutch factor</h3>
      <p>💪 ${blowouts} blowout win${blowouts === 1 ? '' : 's'} (3+ pts) · 😰 ${nailbiters} nail-biter${nailbiters === 1 ? '' : 's'} (1 pt)</p>
    `;
    renderTopicStrengths(scores);
  }

  // ---------- Topic Strengths (all players, career-wide) ----------
  // Headline Best/Worst only counts topics with 2+ days played, so a single
  // lucky day can't fake a specialty; the full table shows every topic.
  function renderTopicStrengths(scores) {
    const el = $('topic-board');
    if (!el || !window.DTDB || !DTDB.computeTopicStats) return;
    const stats = DTDB.computeTopicStats(scores);
    el.innerHTML = ROSTER.map(name => {
      const rows = stats[name] || [];
      if (!rows.length) return '';
      const games = rows.reduce((s, r) => s + r.days, 0);
      const qualified = rows.filter(r => r.days >= 2);
      const best = qualified[0];
      const worst = qualified[qualified.length - 1];
      const pills = (best && worst && best.topic !== worst.topic) ? `
        <div class="topic-pills">
          <div class="topic-pill best"><span class="topic-pill-label">Best topic</span>${best.topic} — ${best.avg.toFixed(1)} avg</div>
          <div class="topic-pill worst"><span class="topic-pill-label">Worst topic</span>${worst.topic} — ${worst.avg.toFixed(1)} avg</div>
        </div>` : '';
      const topTopic = rows[0].topic, bottomTopic = rows[rows.length - 1].topic;
      const list = rows.map(r => `<li class="${r.topic === topTopic ? 'topic-top' : r.topic === bottomTopic ? 'topic-bottom' : ''}"><span>${r.topic}</span><span class="topic-nums"><strong>${r.avg.toFixed(1)}</strong> <span class="muted-sm">${r.days} day${r.days === 1 ? '' : 's'}</span></span></li>`).join('');
      return `
      <div class="topic-card">
        <div class="stats-hero">
          <img src="${avatarSrc(name)}" alt="${name}" class="stats-avatar" />
          <div>
            <h3>${disp(name)}${name === 'Jake' ? ' 👑' : ''}</h3>
            <p class="muted">${games} games</p>
          </div>
        </div>
        ${pills}
        <ul class="stat-list">${list}</ul>
      </div>`;
    }).join('');
  }

  // ---------- Archive ----------
  // Winner lines come from the real scores via DTDB.judgeDay (same win/tie
  // rules as the standings: all 4 must have played, revealed can't win).
  // Scores are cached for 60s so archive search typing stays cheap.
  let archiveScores = null, archiveScoresAt = 0, archiveRenderSeq = 0;
  async function getArchiveScores() {
    if (archiveScores && Date.now() - archiveScoresAt < 60000) return archiveScores;
    if (window.DTDB && DTDB.isReady()) {
      archiveScores = await DTDB.fetchScores();
      archiveScoresAt = Date.now();
    }
    return archiveScores || [];
  }
  async function renderArchive(filter) {
    const seq = ++archiveRenderSeq;
    const list = $('archive-list');
    const cats = window.DAILY_TEN_CATEGORIES;
    const q = (filter || '').toLowerCase().trim();
    let byDay = {};
    try {
      const scores = await getArchiveScores();
      if (seq !== archiveRenderSeq) return; // a newer render superseded this one
      byDay = (window.DTDB && DTDB.groupByDay) ? DTDB.groupByDay(scores) : {};
    } catch (e) { /* archive still renders without winner lines */ }
    list.innerHTML = '';
    let shown = 0;
    for (let i = dayIdx - 1; i >= 0 && i >= dayIdx - 27; i--) {
      const { cat, puzzleNumber } = categoryForDay(i);
      if (q && !cat.title.toLowerCase().includes(q)) continue;
      const d = new Date(Date.parse(EPOCH_ISO + 'T12:00:00') + i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const div = document.createElement('div');
      div.className = 'archive-item';
      let winnerHtml = '';
      const rows = byDay[iso];
      if (rows && window.DTDB && DTDB.judgeDay) {
        const verdict = DTDB.judgeDay(rows);
        if (verdict && verdict.winners.length) {
          const order = (window.DTDB && DTDB.ROSTER) ? DTDB.ROSTER : ['Jake', 'Kevin', 'Alex', 'Joey'];
          const winners = verdict.winners.slice().sort(
            (a, b) => order.findIndex(n => n.toLowerCase() === a) - order.findIndex(n => n.toLowerCase() === b));
          const label = verdict.tied ? 'Tie:' : 'Winner:';
          const emoji = verdict.tied ? '🤝' : '👑';
          const people = winners.map(pid => {
            const name = order.find(n => n.toLowerCase() === pid) || pid;
            return `<img class="win-av" src="${avatarSrc(pid)}" alt="${escapeHtml(name)}"><span class="win-name">${escapeHtml(disp(name))}</span>`;
          }).join(' ');
          winnerHtml = `<div class="w"><span class="win-label">${label}</span> ${people} <span class="win-emoji">${emoji}</span></div>`;
        }
      }
      div.innerHTML = `<div class="d">#${puzzleNumber} · ${iso}</div><div class="t">${escapeHtml(cat.title)}</div>${winnerHtml}`;
      // Answers dropdown: the day's actual top 10. This loop only covers
      // past days (i < dayIdx), never today, so a live quiz can't leak.
      const top10 = (cat.items || []).filter(it => it.rank >= 1 && it.rank <= 10)
        .sort((a, b) => a.rank - b.rank);
      if (top10.length) {
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'answers-toggle';
        toggle.textContent = '▸ Answers';
        const panel = document.createElement('div');
        panel.className = 'answers-panel hidden';
        panel.innerHTML = top10.map(it =>
          `<div class="ans-row"><span class="ans-rank">${it.rank}.</span><span class="ans-name">${escapeHtml(it.name)}</span><span class="ans-val">${escapeHtml(it.value || '')}</span></div>`
        ).join('');
        toggle.addEventListener('click', () => {
          const nowHidden = panel.classList.toggle('hidden');
          toggle.textContent = nowHidden ? '▸ Answers' : '▾ Answers';
        });
        div.appendChild(toggle);
        div.appendChild(panel);
      }
      list.appendChild(div);
      shown++;
    }
    if (!shown) list.innerHTML = q ? `<p class="muted">No puzzles match "${escapeHtml(filter)}".</p>` : '<p class="muted">No past puzzles yet.</p>';
  }
  // wire up archive search
  document.addEventListener('DOMContentLoaded', () => {
    const s = document.getElementById('archive-search');
    if (s) s.addEventListener('input', () => renderArchive(s.value));
  });

  // ---------- Player badge / switch ----------
  function updateBadge() {
    if (player) {
      $('player-badge').classList.remove('hidden');
      $('player-name').textContent = disp(player);
      const av = $('player-avatar');
      av.src = avatarSrc(player);
      av.alt = player;
    } else $('player-badge').classList.add('hidden');
  }
  $('switch-player').onclick = () => { showPicker(); };

  // ---------- Picker wiring ----------
  $('confirm-yes').onclick = () => {
    const picked = pendingName;
    hidePicker();
    $('name-confirm').classList.add('hidden');
    rememberIdentity(picked);
    if (pendingURLPlayer) {
      // A game link brought us here. Restore its state only when the
      // person who just picked is the player named in the link;
      // otherwise throw the link state away.
      const linkPlayer = pendingURLPlayer;
      pendingURLPlayer = null;
      if (picked === linkPlayer && loadFromURL(true)) { startGame(); return; }
      stripURLState();
    }
    if (picked !== player) {
      // Switching players: clear the previous player's in-memory state so
      // nothing leaks into the new player's slot, then restore the picked
      // player's own saved progress for today if it's on this device.
      player = picked;
      resetGameState();
      try {
        const raw = localStorage.getItem('guessten-progress');
        if (raw) {
          const data = JSON.parse(raw);
          if (data.day === dayISO && data.player === picked) loadFromStorage();
        }
      } catch (e) {}
    }
    startGame();
  };
  $('confirm-no').onclick = () => { $('name-confirm').classList.add('hidden'); pendingName = null; };
  $('resume-code-btn').onclick = () => $('resume-code-entry').classList.toggle('hidden');
  $('resume-code-go').onclick = () => {
    if (decodeProgress($('resume-code-input').value.trim())) {
      rememberIdentity(player);
      hidePicker();
      startGame();
    } else alert('That code didn\'t work for today\'s puzzle.');
  };

  // ---------- Start ----------
  // Clear in-memory game state. Called ONLY on an explicit fresh start
  // (picking a different player, midnight rollover) — never at the top of
  // startGame, where it would wipe progress just restored from URL/storage.
  function resetGameState() {
    finished = false;
    submitted = false;
    guessed = {};
    wrongGuesses = [];
    outsideHits = [];
    guessesUsed = 0;
    revealed = false;
  }

  async function startGame() {
    updateBadge();
    if (!puzzle.cat) {
      // No fresh category exists for today. Show a holding screen instead
      // of ever repeating an old quiz.
      $('puzzle-num').textContent = 'Puzzle #' + puzzle.puzzleNumber;
      $('puzzle-date').textContent = dayISO;
      $('category-title').textContent = 'No new puzzle today';
      $('difficulty-badge').classList.add('hidden');
      $('source-link').innerHTML = '';
      $('game-area').classList.add('hidden');
      const fa = $('finish-area');
      fa.classList.remove('hidden');
      $('finish-title').textContent = 'No new puzzle today';
      $('finish-score').textContent = 'A fresh puzzle is on the way — check back tomorrow.';
      $('finish-grid').textContent = '';
      $('finish-recap').innerHTML = '';
      $('pb-alert').classList.add('hidden');
      const cb = $('copy-result-btn');
      if (cb) cb.style.display = 'none';
      const st = $('submit-status');
      st.classList.remove('hidden');
      st.textContent = 'Guessten never repeats a puzzle. A brand-new one is being prepared.';
      st.className = 'ok';
      return;
    }
    $('puzzle-num').textContent = 'Puzzle #' + puzzle.puzzleNumber;
    $('puzzle-date').textContent = dayISO;
    $('category-title').textContent = puzzle.cat.title;
    // category difficulty badge — shows only once there's real history
    const diffBadge = $('difficulty-badge');
    diffBadge.classList.add('hidden');
    diffBadge.classList.remove('diff-brutal', 'diff-chill', 'diff-avg');
    if (window.DTDB && window.DTDB.isReady()) {
      window.DTDB.fetchCategoryAverages().then(avgs => {
        const info = avgs[puzzle.cat.title];
        if (!info || info.plays < 8) return; // not enough data yet — stay quiet
        if (info.avg <= 4) { diffBadge.textContent = '🔥 Historically brutal'; diffBadge.classList.add('diff-brutal'); }
        else if (info.avg >= 7) { diffBadge.textContent = '😌 Historically chill'; diffBadge.classList.add('diff-chill'); }
        else { diffBadge.textContent = '➖ Average difficulty'; diffBadge.classList.add('diff-avg'); }
        diffBadge.classList.remove('hidden');
      }).catch(() => diffBadge.classList.add('hidden'));
    }
    const src = $('source-link');
    src.innerHTML = puzzle.cat.source_url
      ? `Data: <a href="${puzzle.cat.source_url}" target="_blank" rel="noopener">${escapeHtml(puzzle.cat.source)}</a>`
      : `Data: ${escapeHtml(puzzle.cat.source)}`;

    // Replay lockout: if this player already submitted today, show their
    // completed run (locked) instead of letting them play again. Runs even
    // for a restored finished game, so an already-submitted score shows the
    // locked screen rather than a redundant submit button.
    if (window.DTDB && window.DTDB.isReady()) {
      const pid = window.DTDB.ROSTER_IDS[player];
      const existing = await window.DTDB.fetchPlayerScore(pid, dayISO);
      if (existing) {
        // restore their submitted run from the database
        const byRank = {};
        for (const it of puzzle.cat.items) byRank[it.rank] = it;
        // Only overwrite guessed if the database has rank data;
        // otherwise keep what was restored from localStorage.
        const dbRanks = (existing.guessed_ranks || '').split(',').filter(Boolean);
        if (dbRanks.length) {
          guessed = {};
          dbRanks.forEach(r => {
            const it = byRank[parseInt(r, 10)];
            if (it) guessed[it.rank] = it;
          });
        } else if (score() !== existing.score || guessesUsed !== existing.guesses_used) {
          // No rank data in the DB and the locally saved game contradicts
          // the submitted score (a different run on this device) — never
          // show a recap that disagrees with the locked score line.
          guessed = {};
          wrongGuesses = [];
          outsideHits = [];
        }
        guessesUsed = existing.guesses_used;
        revealed = existing.revealed;
        finished = true;
        submitted = true;
        showLockedFinish(existing);
        return;
      }
    }

    saveToURL();
    // restore copy button (may have been hidden by a previous lockout)
    $('copy-result-btn').style.display = '';
    if (finished) {
      // Restored finished-but-unsubmitted game: show the finish screen with
      // the full recap and the manual submit button (no auto-submit).
      $('game-area').classList.add('hidden');
      const fa = $('finish-area');
      fa.classList.remove('hidden');
      $('finish-title').textContent = revealed ? 'Answers revealed' : 'Puzzle complete';
      $('finish-score').textContent = `${disp(player)}: ${score()}/10${revealed ? ' (revealed)' : ''}`;
      $('finish-grid').textContent = gridText();
      renderRecap(revealed);
      resetSubmitUI();
    } else {
      $('finish-area').classList.add('hidden');
      $('game-area').classList.remove('hidden');
      renderBoard();
    }
  }

  // Show a locked finish screen for a player who already submitted.
  function showLockedFinish(row) {
    $('game-area').classList.add('hidden');
    const fa = $('finish-area');
    fa.classList.remove('hidden');
    $('finish-title').textContent = 'Already submitted';
    $('finish-score').textContent = `${disp(player)}: ${row.score}/10${row.revealed ? ' (revealed)' : ''}`;
    // Only show the grid if we have guess data; otherwise it's misleading
    const hasGuessData = Object.keys(guessed).length > 0;
    if (hasGuessData) {
      let grid = '';
      for (let r = 1; r <= 10; r++) grid += guessed[r] ? '🟩' : '⬜';
      $('finish-grid').textContent = grid;
    } else {
      $('finish-grid').textContent = '';
    }
    const st = $('submit-status');
    st.classList.remove('hidden');
    st.textContent = hasGuessData
      ? 'Your score is locked in for today. See you tomorrow.'
      : 'Your score is locked in for today. Play on the same device to see your full recap. See you tomorrow.';
    st.className = 'ok';
    // show the full recap: category, correct answers, misses
    renderRecap(row.revealed);
    // Already submitted — hide the submit button (copy is always available)
    const copyBtn2 = $('copy-result-btn');
    if (copyBtn2) copyBtn2.style.display = '';
  }

  // ---------- Boot ----------
  function boot() {
    // Supabase (optional until keys are filled in)
    if (window.DTDB) {
      if (window.DTDB.init()) console.log('Supabase connected');
      else console.log('Supabase not configured — playing offline');
    }
    // Restore or pick name: try URL first, then localStorage backup.
    // On a day with no fresh category there is nothing to restore —
    // go straight to the picker; startGame shows the holding screen.
    if (!puzzle.cat) showPicker();
    else if (!loadFromURL() && !loadFromStorage()) showPicker();
    else { hidePicker(); startGame(); }
    // Archive renders lazily on first tab tap (faster boot)
    // Flush any queued offline scores
    flushQueue();
    // Hide the loading spinner now that the app is ready
    document.getElementById('app-loader').classList.add('hidden');
    // Midnight rollover watcher: if the app is open at Chicago midnight,
    // auto-switch to the new day's puzzle without requiring a refresh
    setInterval(() => {
      const nowISO = chicagoTodayISO();
      if (nowISO !== dayISO) {
        dayISO = nowISO;
        dayIdx = dayIndexFor(dayISO);
        puzzle = categoryForDay(dayIdx);
        // clear yesterday's progress
        try {
          localStorage.removeItem('guessten-' + player + '-' + nowISO);
        } catch (e) {}
        hidePicker();
        resetGameState();
        startGame();
      }
    }, 30000);
  }

  document.addEventListener('DOMContentLoaded', boot);

  // ---------- Dark mode toggle ----------
  const themeBtn = document.getElementById('theme-toggle');
  function applyTheme(dark) {
    document.body.classList.toggle('dark', dark);
    if (themeBtn) themeBtn.textContent = dark ? '☀️' : '🌙';
    try { localStorage.setItem('guessten-theme', dark ? 'dark' : 'light'); } catch (e) {}
  }
  // restore saved preference (default: follow system)
  (function initTheme() {
    let dark = false;
    try {
      const saved = localStorage.getItem('guessten-theme');
      if (saved) dark = saved === 'dark';
      else if (window.matchMedia) dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch (e) {}
    applyTheme(dark);
  })();
  if (themeBtn) themeBtn.onclick = () => applyTheme(!document.body.classList.contains('dark'));

  // Register service worker for installable home-screen app + offline.
  // Force an update check on every load so a stale cached version can never
  // linger — critical for score-submit reliability.
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        if (reg && reg.update) reg.update().catch(() => {});
      }).catch(() => {});
    });
  }
})();
