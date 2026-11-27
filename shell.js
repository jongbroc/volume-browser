/* Volume Browser — browser chrome (tabs, address bar, history), glitch layer, settings terminal and the one music
   player that keeps playing across pages. Talks to rm.js through window.RM, `rm:render` and `volume:cmd`. */
(() => {
  const D = window.VOLUME;
  const px = (n, s = 12) => window.PX.svg(n, s);
  const INSTAGRAM = 'https://www.instagram.com/volumedesigns/';
  const HEAD_GIF = (D.pages.flatMap(p => p.wids).find(w => w.id === '659f217c975e730078e93207') || {}).src;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // what each page is called in the browser: tab title, address and favicon glyph
  const PAGES = {
    browser:   { title: 'New Tab',                       url: 'volume://newtab',                       fav: '>_' },
    home:   { title: 'What is Volume? - Volume Search', url: 'volume://search?q=what+is+volume',       fav: 'V' },
    videos:    { title: 'volume - Videos',               url: 'volume://search?q=volume&tab=videos',    fav: 'V' },
    images:    { title: 'volume - Images',               url: 'volume://search?q=volume&tab=images',    fav: 'V' },
    define:    { title: 'Δ - definition',                url: 'volume://define/delta',                  fav: 'Δ' },
    shopping:  { title: 'volume - Shopping',             url: 'volume://search?q=volume&tab=shopping',  fav: 'V' },
    maps:      { title: 'Volume 33 Music Store - Maps',  url: 'volume://maps/volume-33-music-store',    fav: 'M' },
    trust:     { title: 'TRUST - T-Shirt',               url: 'volume://collection/trust',              fav: 'T' },
    trauma:    { title: 'TRAUMA - T-Shirt',              url: 'volume://collection/trauma',             fav: 'T' },
    trustdef:  { title: 'Trust - Scientific volume',     url: 'volume://scholar/trust',                 fav: 'S' },
    traumadef: { title: 'Trauma - Scientific volume',    url: 'volume://scholar/trauma',                fav: 'S' },
  };
  // words the address bar and the terminal understand
  const ALIAS = {
    newtab: 'browser', boot: 'browser', home: 'home', all: 'home', search: 'home', 'what is volume': 'home',
    images: 'images', pictures: 'images', videos: 'videos', video: 'videos', news: 'define', shop: 'shopping', shopping: 'shopping',
    maps: 'maps', map: 'maps', order: 'maps', buy: 'maps', contact: 'maps',
    trust: 'trust', trauma: 'trauma', delta: 'define', 'δ': 'define', def: 'define', define: 'define', manifesto: 'define',
    trustdef: 'trustdef', traumadef: 'traumadef', home: 'home', browser: 'browser', v01um3: 'home',
  };
  const resolve = q => {
    q = String(q || '').trim().toLowerCase().replace(/^volume:\/\//, '').replace(/\/+$/, '');
    if (!q) return null;
    if (ALIAS[q]) return ALIAS[q];
    const hit = Object.entries(PAGES).find(([, p]) => p.url.replace('volume://', '') === q);
    if (hit) return hit[0];
    if (/^[a-z]+(\?q=.*)?$/.test(q) && PAGES[q.split('?')[0]]) return q;
    const typed = q.match(/^search\?q=(.*)$/);
    if (typed) return 'home?q=' + typed[1].replace(/\+/g, '%20');
    // anything else is a search: open "What is Volume?" with the Volume answer for it
    return 'home?q=' + encodeURIComponent(q);
  };
  const store = {
    get(k, d) { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const currentUri = () => { const u = decodeURIComponent(location.hash.slice(1)).split('?')[0] || D.start; return (D.redirects || {})[u] || u; };
  const go = uri => { if (uri === currentUri()) { glitch(); window.RM.route(); } else location.hash = '#' + uri; };

  /* ---------- chrome ---------- */
  const chrome = h(`
    <header id="chrome">
      <div class="vb-title">
        <span class="vb-logo" title="Volume Browser">${HEAD_GIF ? `<img src="${HEAD_GIF}" alt="">` : ''}</span>
        <span class="vb-exe">V:\\User\\V0D0F00012\\<b id="vbExe">volume.exe</b> — Volume Browser 3.14.1</span>
      </div>
      <nav class="vb-tabs" id="vbTabs" aria-label="Tabs"></nav>
      <div class="vb-bar">
        <button type="button" class="vb-nav" id="vbBack" aria-label="Back">${px('back')}</button>
        <button type="button" class="vb-nav fwd" id="vbFwd" aria-label="Forward">${px('forward')}</button>
        <button type="button" class="vb-nav" id="vbReload" aria-label="Reload">${px('reload')}</button>
        <form class="vb-omni" id="vbOmni" autocomplete="off">
          <span class="vb-lock" aria-hidden="true">${px('lock')}</span>
          <input id="vbUrl" spellcheck="false" aria-label="Address and search bar">
        </form>
        <button type="button" class="vb-tool" id="vbMusic" aria-label="Music"><span class="vb-eq"><i></i><i></i><i></i><i></i></span><span class="lbl">Komet</span></button>
        <button type="button" class="vb-tool" id="vbCmd" aria-label="Settings terminal">&gt;_<span class="lbl">settings</span></button>
      </div>
      <nav class="vb-marks" id="vbMarks" aria-label="Bookmarks" hidden>
        <a data-go="home">All</a><a data-go="images">Images</a><a data-go="videos">Videos</a><a data-go="define">Define</a><a data-go="shopping">Shopping</a><a data-go="maps">Maps</a>
        <i></i><a data-go="trust">TRUST</a><a data-go="trauma">TRAUMA</a>
      </nav>
    </header>`);
  document.body.prepend(chrome);
  document.body.appendChild(h('<div class="vb-scan" aria-hidden="true"></div>'));
  const $ = id => document.getElementById(id);

  /* ---------- tabs ---------- */
  let tabs = store.get('vb-tabs', null) || { list: [{ id: 1, uri: currentUri() }], active: 1, next: 2 };
  tabs.list.forEach(t => { t.uri = (D.redirects || {})[t.uri] || t.uri; }); // tabs saved before the pages got English names
  const active = () => tabs.list.find(t => t.id === tabs.active) || tabs.list[0];
  const saveTabs = () => store.set('vb-tabs', tabs);
  function drawTabs() {
    const box = $('vbTabs');
    box.innerHTML = tabs.list.map(t => {
      const p = PAGES[t.uri] || { title: t.uri, fav: '?' };
      return `<div class="vb-tab${t.id === tabs.active ? ' on' : ''}" data-id="${t.id}" title="${esc(p.title)}">
        <span class="vb-fav">${esc(p.fav)}</span><span class="vb-name">${esc(p.title)}</span>
        <button type="button" class="vb-close" data-close="${t.id}" aria-label="Close tab">${px('close', 10)}</button></div>`;
    }).join('') + '<button type="button" class="vb-new" id="vbNew" aria-label="New tab">' + px('plus') + '</button>';
  }
  $('vbTabs').addEventListener('click', e => {
    const c = e.target.closest('[data-close]');
    if (c) return closeTab(+c.dataset.close);
    if (e.target.closest('#vbNew')) return newTab('browser');
    const t = e.target.closest('.vb-tab');
    if (t) { tabs.active = +t.dataset.id; saveTabs(); drawTabs(); go(active().uri); }
  });
  function newTab(uri) { const t = { id: tabs.next++, uri }; tabs.list.push(t); tabs.active = t.id; saveTabs(); drawTabs(); go(uri); }
  function closeTab(id) {
    const i = tabs.list.findIndex(t => t.id === id);
    if (i < 0) return;
    tabs.list.splice(i, 1);
    if (!tabs.list.length) tabs.list.push({ id: tabs.next++, uri: 'browser' });
    if (tabs.active === id) tabs.active = tabs.list[Math.max(0, i - 1)].id;
    saveTabs(); drawTabs(); go(active().uri);
  }

  /* ---------- bookmarks bar: the way onward on pages that have no search header ---------- */
  const NO_HEADER = ['trust', 'trauma', 'trustdef', 'traumadef'];
  function syncChrome() {
    const uri = currentUri(), bar = $('vbMarks');
    bar.hidden = !NO_HEADER.includes(uri);
    bar.querySelectorAll('[data-go]').forEach(a => a.classList.toggle('on', a.dataset.go === uri));
    document.documentElement.style.setProperty('--chrome-h', chrome.offsetHeight + 'px');
  }
  $('vbMarks').addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    if (a.dataset.go) go(a.dataset.go); else act(a.dataset.act);
  });
  addEventListener('hashchange', syncChrome); // registered before rm.js, so the page lays out with the right height
  syncChrome();

  /* ---------- address bar + navigation ---------- */
  const url = $('vbUrl');
  const showUrl = uri => {
    if (document.activeElement === url) return;
    const q = window.RM?.query?.();
    url.value = q ? 'volume://search?q=' + encodeURIComponent(q).replace(/%20/g, '+') : (PAGES[uri] || {}).url || 'volume://' + uri;
  };
  url.addEventListener('focus', () => url.select());
  $('vbOmni').addEventListener('submit', e => { e.preventDefault(); const u = resolve(url.value); url.blur(); if (u) go(u); });
  url.addEventListener('keydown', e => { if (e.key === 'Escape') { url.blur(); showUrl(currentUri()); } });
  $('vbBack').onclick = () => history.back();
  $('vbFwd').onclick = () => history.forward();
  $('vbReload').onclick = () => { glitch(); window.RM.route(); };

  addEventListener('rm:render', e => {
    const uri = e.detail.uri;
    active().uri = uri; saveTabs(); drawTabs(); showUrl(uri);
    document.title = `${(PAGES[uri] || {}).title || uri} - Volume Browser`;
    $('vbExe').textContent = uri === 'browser' ? 'volume.exe' : uri + '.vol';
    if (!booted) { booted = true; return; }
    glitch();
    if (uri !== 'browser') music.autostart();
  });
  let booted = false;

  /* ---------- glitch ---------- */
  function glitch(el = $('stage'), cls = 'glitch-hit') {
    if (reduce || !el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 400);
  }
  const GLYPHS = '█▓▒░<>/\\|_-=+*#@$%01ΔV';
  function scramble(el) {
    if (reduce || !el) return;
    const orig = el.dataset.orig || el.textContent; el.dataset.orig = orig;
    let n = 0; el.classList.add('scramble');
    const t = setInterval(() => {
      el.textContent = [...orig].map((c, i) => (c !== ' ' && Math.random() < 0.35 - n * 0.06 ? GLYPHS[Math.random() * GLYPHS.length | 0] : c)).join('');
      if (++n > 5) { clearInterval(t); el.textContent = orig; el.classList.remove('scramble'); delete el.dataset.orig; }
    }, 45);
  }
  // ambient: every few seconds something small breaks — the logo, a tab title, the exe name, rarely the page
  (function ambient() {
    setTimeout(() => {
      if (!document.hidden) {
        const r = Math.random();
        if (r < 0.35) glitch(chrome.querySelector('.vb-logo'), 'glitch-tick');
        else if (r < 0.65) scramble(chrome.querySelector('.vb-tab.on .vb-name'));
        else if (r < 0.85) scramble($('vbExe'));
        else glitch($('stage'), 'glitch-tick');
      }
      ambient();
    }, 2500 + Math.random() * 5000);
  })();

  /* ---------- music (one player for the whole browser) ---------- */
  const audio = new Audio(D.music);
  audio.loop = true; audio.preload = 'none';
  const music = {
    vol: store.get('vb-vol', 70), userPaused: store.get('vb-paused', false), muted: false,
    apply() { audio.volume = this.muted ? 0 : this.vol / 100; $('vbMusic').classList.toggle('playing', !audio.paused); },
    play() { this.userPaused = false; store.set('vb-paused', false); this.apply(); return audio.play().then(() => this.apply()).catch(() => { this.apply(); throw new Error('blocked'); }); },
    pause() { this.userPaused = true; store.set('vb-paused', true); audio.pause(); this.apply(); },
    autostart() { if (!this.userPaused && !this.ducked && audio.paused) this.play().catch(() => {}); },
    setVol(v) { this.vol = Math.max(0, Math.min(100, Math.round(v))); store.set('vb-vol', this.vol); this.muted = false; this.apply(); },
    bar() { const n = Math.round(this.vol / 10); return '[' + '■'.repeat(n) + '□'.repeat(10 - n) + '] ' + this.vol + '%'; },
    status() { return `♪ Komet - Band  ${this.muted ? '[muted]' : this.bar()}  ${audio.paused ? 'paused' : 'playing'}`; },
  };
  audio.addEventListener('play', () => music.apply()); audio.addEventListener('pause', () => music.apply());
  // browsers only allow sound after a gesture: start on the first one once you're past the boot screen
  addEventListener('pointerdown', () => { if (currentUri() !== 'browser') music.autostart(); });
  $('vbMusic').onclick = () => { audio.paused ? music.play().catch(() => {}) : music.pause(); };
  music.apply();

  /* ---------- settings terminal ---------- */
  const cmd = h(`
    <section id="cmd" hidden role="dialog" aria-label="Settings terminal">
      <div class="cmd-bar" id="cmdBar"><i class="ic">&gt;_</i><span>C:\\VOLUME\\system32\\cmd.exe - settings</span>
        <button type="button" id="cmdMin" aria-label="Minimise">${px('min', 10)}</button><button type="button" id="cmdX" aria-label="Close">${px('close', 10)}</button></div>
      <div class="cmd-out" id="cmdOut"></div>
      <form class="cmd-line" id="cmdForm" autocomplete="off"><label for="cmdIn">V:\\User\\V0D0F00012&gt;</label><input id="cmdIn" spellcheck="false"></form>
    </section>`);
  document.body.appendChild(cmd);
  const out = $('cmdOut'), input = $('cmdIn');
  const print = (html = '') => { out.insertAdjacentHTML('beforeend', html + '\n'); out.scrollTop = out.scrollHeight; };
  const c = (name, label = name) => `<a class="c" data-cmd="${esc(name)}">${esc(label)}</a>`;
  const HELP = [
    ['play', 'start the music'], ['pause', 'stop the music'], ['volume 0-100', 'set the volume'], ['mute', 'silence / unmute'],
    ['random', 'jump to a random page'], ['instagram', 'open @volumedesigns'], ['video', 'open the videos'], ['search <words>', 'ask volume anything'], ['open <page>', 'all images define shop maps trust trauma'],
    ['dir', 'list every page'], ['tabs', 'list open tabs'], ['glitch', 'break something'], ['cls', 'clear the screen'], ['exit', 'close this window'],
  ];
  function banner() {
    print('Volume Browser [Version 3.14.1]');
    print('<span class="dim">(c) volumedesigns.ch - TRAUMA &amp; TRUST. All rights reserved.</span>');
    print('');
    print('settings.exe loaded. Click a command or type it:');
    print('');
    help();
    print('');
    print('<span class="dim">' + esc(music.status()) + '</span>');
    print('');
  }
  function help() {
    for (const [k, d] of HELP) {
      const name = k.split(' ')[0];
      // the pixel font is proportional, so columns are fixed-width boxes rather than padded spaces
      print('  <span class="col">' + c(name === 'open' ? 'open trust' : name === 'volume' ? 'volume 50' : name === 'search' ? 'search sizes' : name, k) + `</span><span class="dim desc">${esc(d)}</span>`);
    }
  }
  const pageList = () => Object.keys(PAGES);
  const urlOf = u => (PAGES[u.split('?')[0]] || {}).url + (u.includes('?q=') ? '  [' + decodeURIComponent(u.split('?q=')[1]) + ']' : '');
  const RUN = {
    help, '?': help,
    play: () => music.play().then(() => print(esc(music.status()))).catch(() => print('<span class="red">The browser blocked autoplay. Click anywhere, then type play again.</span>')),
    pause: () => { music.pause(); print(esc(music.status())); }, stop: () => RUN.pause(),
    music: () => (audio.paused ? RUN.play() : RUN.pause()),
    volume: a => {
      const v = (a[0] || '').toLowerCase();
      if (!v) return print(esc(music.status()));
      if (v === 'up' || v === '+') music.setVol(music.vol + 10);
      else if (v === 'down' || v === '-') music.setVol(music.vol - 10);
      else if (!isNaN(+v)) music.setVol(+v);
      else return print(`<span class="red">volume takes a number from 0 to 100, or up / down.</span>`);
      print(esc(music.status()));
    },
    vol: a => RUN.volume(a),
    mute: () => { music.muted = !music.muted; music.apply(); print(esc(music.status())); },
    unmute: () => { music.muted = false; music.apply(); print(esc(music.status())); },
    random: () => {
      const others = pageList().filter(u => u !== currentUri());
      const u = others[Math.random() * others.length | 0];
      print(`opening ${esc(urlOf(u))} ...`); go(u);
    },
    instagram: () => { print('starting instagram.exe ...'); openInstagram(); },
    video: () => { print('opening volume://search?q=volume&tab=videos ...'); go('videos'); }, videos: () => RUN.video(), youtube: () => RUN.video(),
    search: a => { const q = a.join(' '); if (!q) return print('search what?'); const r = window.VolumeAnswers.ask(q); print(`<span class="red">${esc(r.t)}</span>  ${esc(r.a)}`); },
    ask: a => RUN.search(a),
    ig: () => RUN.instagram(), insta: () => RUN.instagram(),
    open: a => {
      if (!a.length) { print('open what? ' + ['all', 'images', 'define', 'shop', 'maps', 'trust', 'trauma'].map(p => c('open ' + p, p)).join(' ')); return; }
      const u = resolve(a.join(' '));
      print(`opening ${esc(urlOf(u))} ...`); go(u);
    },
    cd: a => RUN.open(a), start: a => RUN.open(a), goto: a => RUN.open(a),
    dir: () => {
      print(' Directory of V:\\VOLUME\n');
      for (const u of pageList()) print(` 20.02.2024  14:08    &lt;VOL&gt;  <span class="col">${c('open ' + u, u + '.vol')}</span><span class="dim">${esc(PAGES[u].title)}</span>`);
      print(`               ${pageList().length} File(s)    2 Collection(s)    40 Piece(s), sold out`);
    },
    ls: () => RUN.dir(),
    tabs: () => tabs.list.forEach(t => print(`${t.id === tabs.active ? '<span class="red">*</span>' : ' '} [${t.id}] ${esc((PAGES[t.uri] || {}).url || t.uri)}`)),
    newtab: a => { newTab(a.length ? resolve(a.join(' ')) : 'browser'); print('new tab opened.'); },
    glitch: () => { glitch(); glitch(cmd, 'glitch-hit'); scramble(chrome.querySelector('.vb-tab.on .vb-name')); print('<span class="red">█▓▒░ signal lost ░▒▓█</span>'); },
    cls: () => { out.innerHTML = ''; }, clear: () => RUN.cls(),
    exit: () => closeCmd(), close: () => closeCmd(), quit: () => closeCmd(),
    v01um3: () => print('access already granted.'), ver: () => print('Volume Browser [Version 3.14.1]'),
    whoami: () => print('v:\\user\\v0d0f00012'),
  };
  const hist = []; let hi = 0;
  function run(line) {
    line = line.trim();
    print(`<span class="dim">V:\\User\\V0D0F00012&gt;</span>${esc(line)}`);
    if (!line) return;
    hist.push(line); hi = hist.length;
    const [name, ...args] = line.split(/\s+/);
    const fn = RUN[name.toLowerCase()];
    if (fn) fn(args);
    else print(`'${esc(name)}' is not recognized as an internal or external command,\noperable program or batch file. Type ${c('help')} for the list.`);
    print('');
  }
  $('cmdForm').addEventListener('submit', e => { e.preventDefault(); run(input.value); input.value = ''; });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && hi > 0) { input.value = hist[--hi]; e.preventDefault(); }
    if (e.key === 'ArrowDown') { input.value = hist[++hi] || ''; hi = Math.min(hi, hist.length); e.preventDefault(); }
    if (e.key === 'Escape') closeCmd();
  });
  out.addEventListener('click', e => { const a = e.target.closest('a.c'); if (a) { run(a.dataset.cmd); input.focus(); } });
  cmd.addEventListener('pointerdown', e => { if (!e.target.closest('a,button,input')) setTimeout(() => input.focus(), 0); });
  let printed = false;
  function openCmd() {
    if (!cmd.hidden) { glitch(cmd, 'glitch-tick'); input.focus(); return; }
    cmd.hidden = false; if (!printed) { banner(); printed = true; }
    glitch(cmd, 'glitch-hit'); input.focus();
  }
  function closeCmd() { cmd.hidden = true; }
  $('cmdX').onclick = closeCmd; $('cmdMin').onclick = closeCmd;
  $('vbCmd').onclick = openCmd;
  addEventListener('volume:cmd', openCmd);
  addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if (e.key === '`' && !typing) { e.preventDefault(); cmd.hidden ? openCmd() : closeCmd(); }
  });
  // drag by the title bar
  $('cmdBar').addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const r = cmd.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    cmd.style.transform = 'none';
    const mv = ev => { cmd.style.left = Math.max(0, ev.clientX - dx) + 'px'; cmd.style.top = Math.max(0, ev.clientY - dy) + 'px'; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });

  /* ---------- program windows (same frame as the cmd window): instagram.exe ---------- */
  let wz = 1600;
  const wins = {};
  function openWin(id, title, body, { w = 640, height } = {}) {
    if (wins[id]) { wins[id].style.zIndex = ++wz; glitch(wins[id], 'glitch-tick'); return wins[id]; }
    const n = Object.keys(wins).length;
    const win = h(`<section class="vb-window" role="dialog" aria-label="${esc(title)}" style="width:min(${w}px,94vw);${height ? `height:min(${height}px,80vh);` : ''}left:calc(50% - min(${w / 2}px,47vw) + ${n * 26}px);top:calc(14vh + ${n * 26}px);z-index:${++wz}">
        <div class="cmd-bar"><i class="ic">&gt;_</i><span>${esc(title)}</span><button type="button" data-x aria-label="Close">${px('close', 10)}</button></div>
        <div class="vw-body">${body}</div></section>`);
    document.body.appendChild(win); wins[id] = win;
    const close = () => { win.remove(); delete wins[id]; };
    win.querySelector('[data-x]').onclick = close;
    win.addEventListener('pointerdown', () => { win.style.zIndex = ++wz; });
    win.querySelector('.cmd-bar').addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      const r = win.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      const mv = ev => { win.style.left = Math.max(0, ev.clientX - dx) + 'px'; win.style.top = Math.max(0, ev.clientY - dy) + 'px'; };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
    win.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    glitch(win, 'glitch-hit');
    return win;
  }
  // Instagram does not allow its profile pages inside other sites, so the window shows the account and the
  // collection, with a real link out
  function openInstagram() {
    const grid = (D.grid || []).filter(g => g.tag !== 'artwork' && g.tag !== 'references').slice(0, 9);
    openWin('instagram', 'C:\\VOLUME\\net\\instagram.exe - @volumedesigns', `
      <div class="vw-ig">
        <div class="ig-head"><span class="ig-av">${HEAD_GIF ? `<img src="${HEAD_GIF}" alt="">` : ''}</span>
          <div><b>volumedesigns</b><p class="dim">Volume - TRAUMA &amp; TRUST</p><p class="dim">volumedesigns.ch</p></div>
          <a class="ig-open" href="${INSTAGRAM}" target="_blank" rel="noopener">Open on instagram.com ${px('arrow', 9)}</a></div>
        <p class="dim ig-note">from the collection:</p>
        <div class="ig-grid">${grid.map(g => `<a data-go="${g.uri}" title="${esc(g.title)}"><img src="${g.src}" alt="${esc(g.title)}" loading="lazy"></a>`).join('')}</div>
      </div>`, { w: 460 }).querySelector('.ig-grid').onclick = e => { const a = e.target.closest('[data-go]'); if (a) go(a.dataset.go); };
  }
  function act(name) { if (name === 'cmd') openCmd(); if (name === 'video') go('videos'); if (name === 'instagram') openInstagram(); }

  drawTabs(); showUrl(currentUri());
  // a playing video takes over the sound; the music comes back when it stops
  const duck = on => {
    if (on) { if (!audio.paused) { music.ducked = true; audio.pause(); } else if (!music.userPaused) music.ducked = true; }
    else if (music.ducked) { music.ducked = false; if (!music.userPaused && currentUri() !== 'browser') music.play().catch(() => {}); }
  };
  window.VolumeShell = { openCmd, run, glitch, act, openWin, duck };
})();
