/* Minimal Readymag-style viewer for the exported Volume project (data.js).
   Pages are 1024px-wide absolute layouts scaled to the window, with a separate 320px phone layout. */
(() => {
  const D = window.VOLUME;
  const stage = document.getElementById('stage');
  const PAGES = Object.fromEntries(D.pages.map(p => [p.uri, p]));
  const PHONE_BREAK = 700;
  // the Volume Browser chrome sits above the page; pages fill the rest of the window
  const viewW = () => document.documentElement.clientWidth || innerWidth; // excludes the scrollbar, so nothing sits under it
  const viewH = () => innerHeight - (document.getElementById('chrome')?.offsetHeight || 0);
  const SYSTEM_FONT_FILE = 'rm/font-6f42be33-9926-4294-a316-e4cb857e7513.ttf'; // "Retro Gaming"
  let current = null, cleanup = [], growPage = () => {}, shiftBelow = () => {}, RM_QUERY = () => '';

  /* ---------- helpers ---------- */
  const rgba = (hex = '000000', a = 1) => {
    hex = String(hex).replace('#', '');
    if (hex.length === 8) { a *= parseInt(hex.slice(6), 16) / 100; hex = hex.slice(0, 6); }
    const n = parseInt(hex.slice(0, 6), 16);
    return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${Math.min(1, Math.max(0, a))})`;
  };
  const font = f => ({ custom_75223: '"custom_75223", monospace', Inter: '"Inter", sans-serif', Navigo: '"Navigo", sans-serif' }[f] || `"${f}", sans-serif`);
  const el = (tag, cls, css) => { const e = document.createElement(tag); if (cls) e.className = cls; if (css) Object.assign(e.style, css); return e; };
  const px = v => (typeof v === 'number' ? v + 'px' : v);
  const EASE = { 'ease-both': 'ease-in-out', 'ease-in': 'ease-in', 'ease-out': 'ease-out', none: 'linear' };
  const wait = ms => new Promise(r => { const t = setTimeout(r, ms); cleanup.push(() => clearTimeout(t)); });

  /* ---------- widgets ---------- */
  const R = {};

  R.picture = w => {
    const box = el('div', 'w pic');
    const img = el('img');
    img.src = w.src; img.alt = w.alt || ''; img.loading = 'lazy'; img.decoding = 'async';
    if (w.cropW && w.originalW) {
      const k = w.w / w.cropW;
      Object.assign(img.style, { width: px(w.originalW * k), height: px(w.originalH * k), left: px(-w.cropX * k), top: px(-w.cropY * k) });
    } else box.classList.add('full');
    if (w.border_radius) box.style.borderRadius = px(w.border_radius);
    if (w.role === 'invert') box.classList.add('invert');
    box.appendChild(img);
    return box;
  };

  // live UI components (ui.js) that replace text Readymag held as PNG exports
  R.ui = w => {
    const box = el('div', 'w ui');
    const make = window.UI && window.UI[w.kind];
    if (!make) return box;
    const { html, dw, dh, init } = make(w, w.props || {});
    const inner = el('div', 'ui-box', { width: px(dw), height: px(dh), transform: `scale(${w.w / dw})` });
    inner.innerHTML = html;
    inner.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) location.hash = '#' + a.dataset.go; const b = e.target.closest('[data-act]'); if (b) window.VolumeShell?.act(b.dataset.act); });
    // interactive components get a small API: grow the page, read the query, register cleanup
    if (init) setTimeout(() => {
      const off = init(inner, { setHeight: h => { box.style.height = px(h); inner.style.height = px(h); growPage(w.y + h + 40); },
        query: () => RM_QUERY(), go: uri => { location.hash = '#' + uri; },
        // an inserted block (the search answer): take h px and push everything at or below it down
        push: h => { box.style.height = px(h); inner.style.height = px(h); shiftBelow(w, h); } });
      if (typeof off === 'function') cleanup.push(off);
    }, 0);
    inner.querySelectorAll('[data-say]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      if (!('speechSynthesis' in window)) return;
      speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(b.dataset.say));
    }));
    box.appendChild(inner);
    return box;
  };

  R.text = w => {
    const box = el('div', 'w txt');
    const styleOf = Object.fromEntries((w.styles || []).map(s => [s.key, s]));
    const metaOf = Object.fromEntries((w.blocksMeta || []).map(m => [m.key, m.data || {}]));
    let list = null;
    for (const b of w.blocks || []) {
      const s = styleOf[b.key] || {}, m = metaOf[b.key] || {};
      const isLi = s.type === 'unordered-list-item';
      const p = el(isLi ? 'li' : 'p');
      if (m.lineHeight) p.style.lineHeight = px(m.lineHeight * (w.textScale || 1));
      if (m.align) p.style.textAlign = m.align.replace('align-', '');
      if (m.paddings) for (const [side, v] of Object.entries(m.paddings)) p.style['padding' + side[0].toUpperCase() + side.slice(1)] = px(v);
      const iv = s.inlineStyles || { styles: [], keys: [], values: [] };
      const text = b.text || '';
      // per-character style maps, then merge runs
      const marks = Array.from({ length: text.length }, () => ({}));
      for (const r of iv.styles || []) for (let i = r.offset; i < r.offset + r.length && i < text.length; i++)
        for (const pair of r.styles) { const [ki, vi] = pair.split(';').map(Number); marks[i][iv.keys[ki]] = iv.values[vi]; }
      let i = 0;
      if (!text.length) p.appendChild(document.createElement('br'));
      while (i < text.length) {
        const sig = JSON.stringify(marks[i]); let j = i + 1;
        while (j < text.length && JSON.stringify(marks[j]) === sig) j++;
        const span = el('span'); span.textContent = text.slice(i, j); applyInline(span, marks[i], w.textScale || 1); p.appendChild(span); i = j;
      }
      if (isLi) { if (!list) { list = el('ul'); box.appendChild(list); } list.appendChild(p); }
      else { list = null; box.appendChild(p); }
    }
    return box;
  };
  function applyInline(span, st, k = 1) {
    if (st.FONT_FAMILY) span.style.fontFamily = font(st.FONT_FAMILY);
    if (st.FONT_SIZE) span.style.fontSize = px(+st.FONT_SIZE * k);
    if (st.FONT_WEIGHT) span.style.fontWeight = st.FONT_WEIGHT;
    if (st.FONT_STYLE) span.style.fontStyle = st.FONT_STYLE;
    if ('BOLD' in st) span.style.fontWeight = 700;
    if (st.FONT_VARIABLE) { const m = /wght\|(\d+)/.exec(st.FONT_VARIABLE); if (m) span.style.fontWeight = m[1]; }
    if (st.COLOR) span.style.color = rgba(st.COLOR);
    if (st.LETTER_SPACING) span.style.letterSpacing = px(+st.LETTER_SPACING * k);
    if (st.SHADOW) { const s = st.SHADOW.split(';'); if (s[0] === 'true') span.style.textShadow = `${s[1]}px ${s[2]}px ${s[3]}px ${rgba(s[4])}`; }
  }

  R.shape = w => {
    const box = el('div', 'w shape ' + w.tp);
    if (w.tp === 'rectangle') {
      Object.assign(box.style, { background: rgba(w.bg_color, w.bg_opacity ?? 1), borderRadius: px(w.radius || 0) });
      if (w.radius_rect_independent) box.style.borderRadius = [w.radius_rect_tl, w.radius_rect_tr, w.radius_rect_br, w.radius_rect_bl].map(px).join(' ');
      if (w.borders) box.style.border = `${w.borders}px ${w.stroke || 'solid'} ${rgba(w.color)}`;
    } else if (w.tp === 'line') {
      const i = el('i', null, { height: px(w.weight || 1), marginTop: px(-(w.weight || 1) / 2), background: rgba(w.bg_color, w.bg_opacity ?? 1) });
      if (w.stroke && w.stroke !== 'solid') { i.style.background = 'none'; i.style.borderTop = `${w.weight}px ${w.stroke} ${rgba(w.bg_color)}`; }
      box.appendChild(i);
    } else if (w.tp === 'icon' && w.src) {
      const img = el('img'); img.src = w.src; img.alt = ''; box.appendChild(img);
    }
    const t = [];
    if (w.angle) t.push(`rotate(${w.angle}deg)`);
    if (w.flip_h) t.push('scaleX(-1)');
    if (w.flip_v) t.push('scaleY(-1)');
    if (t.length) box.dataset.base = t.join(' ');
    return box;
  };

  R.button = w => {
    const box = el('div', 'w btn');
    const st = (pre = '') => ({
      background: rgba(w[pre + 'background-color'] ?? w['background-color'], (w[pre + 'background-color-opacity'] ?? w['background-color-opacity'] ?? 100) / 100),
      color: rgba(w[pre + 'color'] ?? w.color, (w[pre + 'color-opacity'] ?? w['color-opacity'] ?? 100) / 100),
      borderColor: rgba(w[pre + 'border-color'] ?? w['border-color'], (w[pre + 'border-color-opacity'] ?? w['border-color-opacity'] ?? 100) / 100),
      borderWidth: px(w[pre + 'border-width'] ?? w['border-width'] ?? 0),
      borderRadius: px(w[pre + 'border-radius'] ?? w['border-radius'] ?? 0),
    });
    Object.assign(box.style, st(), {
      borderStyle: 'solid', fontFamily: font(w['font-family']), fontSize: px(w['font-size']), fontWeight: w['font-weight'],
      fontStyle: w['font-style'], letterSpacing: px(w['letter-spacing'] || 0),
    });
    box.textContent = w.text || '';
    if ('hover-background-color' in w || 'hover-color' in w) {
      const hov = st('hover-'), def = st();
      box.addEventListener('mouseenter', () => Object.assign(box.style, hov));
      box.addEventListener('mouseleave', () => Object.assign(box.style, def));
    }
    return box;
  };

  R.iframe = w => {
    const box = el('div', 'w code');
    const code = (w.code || '').trim();
    if (!code) return box;
    const f = el('iframe');
    f.title = /<iframe/i.test(code) ? 'Street View of Volume 33 Music Store' : 'Volume Browser install log';
    f.setAttribute('allow', 'autoplay; fullscreen');
    f.setAttribute('scrolling', 'no');
    if (/^<iframe[\s>]/i.test(code) && code.split('<iframe').length === 2) {
      // a bare embed (Street View): show it full size
      const src = /src="([^"]+)"/.exec(code); f.src = src ? src[1] : 'about:blank';
      f.setAttribute('allowfullscreen', ''); f.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
    } else {
      // System font: the embeds ask for 'Retro Gaming' by name, which Readymag never registered (it called the
      // upload custom_75223), so they fell back to Times/Arial. Register it under its real name and make form
      // controls inherit it (inputs don't by default).
      const fontUrl = new URL(SYSTEM_FONT_FILE, location.href).href;
      const base = '<style>@font-face{font-family:"Retro Gaming";src:url("' + fontUrl + '") format("truetype");font-display:block}' +
        'html,body{background:transparent!important;margin:0}input,button,textarea,select{font-family:inherit}' +
        (D.customCss || '') + '</style>';
      f.srcdoc = /<head>/i.test(code) ? code.replace(/<head>/i, '<head>' + base) : base + code;
    }
    box.appendChild(f);
    return box;
  };

  R.shots = w => {
    const box = el('div', 'w shots');
    const c = el('canvas'); box.appendChild(c);
    if (w.playbackType === 'mousemove') { c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Rotating 3D figure wearing the T-shirt'); } else c.setAttribute('aria-hidden', 'true');
    const n = w.numberOfImages, frames = new Array(n + 1);
    let idx = 1, alive = true, drawn = 0, started = false, busy = 0;
    const MAX_BUSY = 6;
    // every 2nd frame is published (every 6th is used on phones): the motion reads the same at a fraction of the weight
    const STEP = innerWidth < PHONE_BREAK ? 6 : 2, snap = i => 1 + Math.floor((i - 1) / STEP) * STEP;
    const ready = i => { const im = frames[i]; return im && im.complete && im.naturalWidth > 0; };
    const load = i => {
      if (frames[i]) return;
      const im = frames[i] = new Image(); busy++;
      im.decoding = 'async';
      const done = () => { busy--; if (alive) { draw(); pump(); } };
      im.onload = done; im.onerror = done;
      im.src = `${w.frames}${String(i).padStart(6, '0')}.jpg`;
    };
    // the rest of the frames wait for the first interaction, then arrive coarse to fine:
    // the whole range answers early and fills in while the visitor is already using it
    const order = [48, 12, STEP].flatMap(step => Array.from({ length: Math.ceil(n / step) }, (_, i) => 1 + i * step));
    let next = 0;
    const pump = () => {
      if (!started) return;
      if (busy < MAX_BUSY) load(snap(idx));
      while (busy < MAX_BUSY && next < order.length) load(order[next++]);
    };
    const start = () => { started = true; pump(); };
    /** the loaded frame closest to the wanted one */
    const nearest = () => {
      for (let d = 0; d < n; d++) { if (ready(idx - d)) return idx - d; if (ready(idx + d)) return idx + d; }
      return 0;
    };
    const draw = () => {
      const f = nearest();
      if (!f || (drawn === f && c.width)) return;
      const im = frames[f];
      const cw = c.width = Math.round(box.clientWidth * devicePixelRatio) || im.naturalWidth;
      const ch = c.height = Math.round(box.clientHeight * devicePixelRatio) || im.naturalHeight;
      const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
      const g = c.getContext('2d'); const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      g.drawImage(im, (cw - dw) / 2, (ch - dh) / 2, dw, dh); drawn = f;
    };
    load(1); // only the first frame comes with the page
    cleanup.push(() => frames.forEach(im => { if (im && !im.complete) im.src = ''; }));
    if (w.playbackType === 'mousemove') {
      // frames follow the pointer across the window
      const mv = e => { const f = (e.clientX / innerWidth); idx = 1 + Math.min(n - 1, Math.max(0, Math.floor(f * n))); start(); draw(); };
      addEventListener('pointermove', mv); cleanup.push(() => removeEventListener('pointermove', mv));
    } else {
      // hover: plays while the pointer is over it
      let playing = false, last = 0;
      const tick = t => { if (!alive) return; if (playing && t - last > 1000 / 24) { idx = idx % n + 1; draw(); last = t; } requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      const on = () => { playing = true; start(); }, offf = () => { playing = false; };
      box.addEventListener('pointerenter', on); box.addEventListener('pointerleave', offf);
      box.addEventListener('pointermove', on);
    }
    cleanup.push(() => { alive = false; });
    requestAnimationFrame(draw);
    return box;
  };

  R.form = w => {
    const box = el('div', 'w form');
    const fs = w['style-colored-fields'] || {}, bd = w['style-colored-button-default'] || {}, bh = w['style-colored-button-hover'] || {};
    const inh = (v, k) => (v === 'inherit' || v == null ? fs[k] : v);
    const fieldCss = {
      background: rgba(fs.color, (fs.opacity ?? 100) / 100), border: `${fs['border-width'] || 0}px solid ${rgba(fs['border-color'], (fs['border-opacity'] ?? 100) / 100)}`,
      borderRadius: px(fs['border-radius'] || 0), fontFamily: font(fs['font-family']), fontSize: px(fs['font-size']), fontWeight: fs['font-weight'],
      color: rgba(fs['text-color'], (fs['text-opacity'] ?? 100) / 100), letterSpacing: px(fs['letter-spacing'] || 0), textAlign: fs['text-align'] || 'left',
      padding: '0 12px', height: px(fs['field-height'] || 50),
    };
    const form = el('form', null, { gap: px(fs.gutter ?? 20) });
    form.noValidate = false;
    const ph = document.createElement('style');
    ph.textContent = `.form .fld::placeholder{color:${fieldCss.color};opacity:1}`;
    box.appendChild(ph);
    for (const f of [...(w.fields || [])].sort((a, b) => a.sort - b.sort)) {
      let inp;
      if (f.tp === 'dropdown') {
        const wrap = el('div', 'sel', { color: fieldCss.color });
        inp = el('select', 'fld', fieldCss);
        inp.innerHTML = `<option value="" disabled selected>${f.caption}</option>` + f.items.map(i => `<option>${i}</option>`).join('');
        wrap.appendChild(inp); form.appendChild(wrap);
      } else if (f.tp === 'text') {
        inp = el('textarea', 'fld', { ...fieldCss, height: 'auto', flex: '1', padding: '10px 12px' });
        inp.placeholder = f.caption; inp.rows = f.rows || 5; form.appendChild(inp);
      } else {
        inp = el('input', 'fld', fieldCss);
        inp.type = f.tp === 'phone' ? 'tel' : f.tp === 'email' ? 'email' : 'text';
        inp.placeholder = f.caption; form.appendChild(inp);
      }
      inp.name = f.caption; inp.required = !f.optional;
    }
    const btnCss = s => ({
      background: rgba(s.color ?? bd.color, ((s.opacity ?? bd.opacity) ?? 100) / 100),
      border: `${inh(s['border-width'] ?? bd['border-width'], 'border-width')}px solid ${rgba(s['border-color'] ?? bd['border-color'], (s['border-opacity'] ?? 100) / 100)}`,
      color: rgba(s['text-color'] ?? bd['text-color'], (s['text-opacity'] ?? 100) / 100),
    });
    const btn = el('button', null, {
      ...btnCss(bd), height: px(fs['field-height'] || 50), flex: 'none', borderRadius: px(inh(bd['border-radius'], 'border-radius')), fontFamily: font(inh(bd['font-family'], 'font-family')),
      fontSize: px(inh(bd['font-size'], 'font-size')), letterSpacing: px(bd['letter-spacing'] ?? 0), textAlign: 'center',
    });
    btn.type = 'submit'; btn.textContent = w['button-caption'] || 'Send';
    btn.addEventListener('mouseenter', () => Object.assign(btn.style, btnCss(bh)));
    btn.addEventListener('mouseleave', () => Object.assign(btn.style, btnCss(bd)));
    form.appendChild(btn);
    form.noValidate = true; // Send always answers, even with empty fields
    form.addEventListener('submit', e => {
      e.preventDefault();
      // The collection is sold out, so nothing is sent.
      btn.textContent = 'Sold out'; btn.disabled = true; form.reset();
    });
    box.appendChild(form);
    return box;
  };

  /* ---------- animations (load / click / hover; opacity + scale) ---------- */
  function setupAnim(node, w, byId) {
    const anims = w.animation || [];
    const base = { opacity: w.opacity ?? 1, scale: 1 };
    // starting state: load animations win, then click, then hover
    const order = [...anims].sort((a, b) => ['load', 'click', 'hover'].indexOf(a.type) - ['load', 'click', 'hover'].indexOf(b.type));
    const init = { ...base }; let setO = false, setS = false;
    for (const a of order) {
      const s = (a.steps || [])[0]; if (!s) continue;
      if (s.use_opacity && !setO) { init.opacity = (s.from_opacity ?? 100) / 100; setO = true; }
      if (s.use_scale && !setS) { init.scale = (s.from_scale ?? 100) / 100; setS = true; }
    }
    const state = { ...init };
    const paint = (dur = 0, ease = 'linear') => {
      node.style.transition = dur ? `opacity ${dur}s ${ease}, transform ${dur}s ${ease}` : 'none';
      node.style.opacity = state.opacity;
      node.style.transform = [node.dataset.base || '', state.scale !== 1 ? `scale(${state.scale})` : ''].join(' ').trim();
      node.classList.toggle('off', state.opacity <= 0.01);
    };
    paint();
    if (!anims.length) return;
    node.classList.add('anim');
    const run = async (steps, reverse) => {
      if (reverse) { Object.assign(state, init); paint(steps[0]?.duration || 0.3, EASE[steps[0]?.acceleration] || 'ease'); return; }
      for (const s of steps) {
        if (s.delay) await wait(s.delay * 1000);
        if (s.use_opacity) state.opacity = (s.opacity ?? 100) / 100;
        if (s.use_scale) state.scale = (s.scale ?? 100) / 100;
        paint(s.duration || 0, EASE[s.acceleration] || 'linear');
        if (s.duration) await wait(s.duration * 1000);
      }
    };
    for (const a of anims) {
      const steps = a.steps || [];
      const targets = (a.trigger && a.trigger.length ? a.trigger.map(id => byId[id]).filter(Boolean) : [node]);
      if (a.type === 'load') run(steps, false);
      else if (a.type === 'click') {
        let on = false; const toggle = steps.length === 1;
        const h = e => { e.preventDefault(); if (toggle && on) { on = false; run(steps, true); } else { on = true; run(steps, false); } };
        targets.forEach(t => { t.addEventListener('click', h); t.style.cursor = 'pointer'; });
      } else if (a.type === 'hover') {
        targets.forEach(t => { t.addEventListener('mouseenter', () => run(steps, false)); t.addEventListener('mouseleave', () => run(steps, true)); });
      }
    }
  }

  /* ---------- page ---------- */
  function render(uri) {
    const page = PAGES[uri] || PAGES[(D.redirects || {})[uri]] || PAGES[D.start];
    cleanup.forEach(f => f()); cleanup = [];
    stage.innerHTML = '';
    current = page;
    const phone = innerWidth < PHONE_BREAK;
    const W = phone ? D.phoneWidth : D.desktopWidth;
    const scale = Math.min(viewW(), D.scaleWidth) / W;
    const H = phone ? page.phoneHeight : page.height;
    document.title = 'Volume';

    const bg = page.wids.find(w => w.type === 'background');
    const bgCss = bg ? rgba(bg.color, bg.opacity ?? 1) : '#000';
    document.body.style.background = '#000';
    stage.style.background = bgCss;
    stage.style.height = Math.max(H * scale, viewH()) + 'px';
    if (bg && (bg.video || bg.src)) {
      // page background media is fixed to the viewport, like Readymag's background layer
      const m = el(bg.video ? 'video' : 'div', 'bgmedia');
      if (bg.video) { Object.assign(m, { src: bg.video, muted: true, loop: bg.loop !== false, autoplay: true, playsInline: true }); m.style.opacity = bg.videoOpacity ?? 1; m.play().catch(() => {}); }
      else m.style.backgroundImage = `url("${bg.src}")`;
      stage.appendChild(m);
    }

    const pg = el('div', 'page', { width: W + 'px', height: H + 'px', transform: `scale(${scale})` });
    pg.dataset.uri = page.uri;
    stage.appendChild(pg);
    let pageH = H;
    growPage = h => { // a component got taller (grid, shop): stretch the page and the scroll area with it
      pageH = Math.max(H, h); pg.style.height = pageH + 'px';
      stage.style.height = Math.max(pageH * scale, viewH()) + 'px';
    };

    const byId = {}, list = [];
    // a search opens the All page with the answer as its first entry, where the translate card starts
    let wids = page.wids;
    const anchor = RM_QUERY() && wids.find(w => w.kind === 'translate');
    if (anchor) {
      const pos = o => ({ x: o.x, y: o.y, w: o.w, h: 0 });
      wids = [...wids, { type: 'ui', kind: 'answer', id: 'vb-answer', z: 6, ...pos(anchor), phone: anchor.phone && { ...pos({ ...anchor, ...anchor.phone }), x: 10, w: 300 } }]; // phone: the search bar's gutter
    }
    shiftBelow = (self, dy) => {
      const gap = dy ? 16 : 0;
      for (const [node, w] of list) if (w !== self && w.y >= self.y - 1) node.style.top = px(w.y + dy + gap);
      growPage(H + dy + gap);
    };
    for (const raw of wids) {
      if (raw.type === 'background' || !R[raw.type] || raw.role === 'settingsPanel') continue;
      const w = phone && raw.phone ? { ...raw, ...raw.phone, src: raw.phone.src || raw.src } : raw;
      if (w.hidden) continue;
      const node = R[w.type](w);
      Object.assign(node.style, { left: px(w.x), top: px(w.y), width: px(w.w), height: px(w.h), zIndex: w.z || 1 });
      node.dataset.id = w.id;
      if (w.cls) node.classList.add(...w.cls.split(' '));
      if (w.link) {
        node.classList.add('link');
        node.addEventListener('click', e => {
          if (e.defaultPrevented && !w.link.href.startsWith('#')) return;
          if (w.link.target === '_blank') open(w.link.href, '_blank', 'noopener'); else location.href = w.link.href;
        });
      }
      // decorative shapes (the header divider's 24px box sits over the tab labels) must not swallow clicks
      if (w.type === 'shape' && !w.link && !(w.animation || []).some(a => a.type !== 'load' && !(a.trigger || []).length))
        node.style.pointerEvents = 'none';
      if (w.role === 'settings') {
        node.classList.add('link');
        node.addEventListener('click', e => { e.preventDefault(); dispatchEvent(new CustomEvent('volume:cmd')); });
      }
      if (w.id === D.randomButton) node.addEventListener('click', () => {
        const others = D.pages.map(p => p.uri).filter(u => u !== page.uri);
        location.hash = '#' + others[Math.floor(Math.random() * others.length)];
      });
      pg.appendChild(node);
      byId[w.id] = node; list.push([node, w]);
    }
    list.forEach(([node, w]) => setupAnim(node, w, byId));
    scrollTo(0, 0);
    dispatchEvent(new CustomEvent('rm:render', { detail: { uri: page.uri, title: page.title } }));
  }

  // hashes look like #zuhause or #zuhause?q=trust: the part before ? is the page, the rest is the search
  const route = () => render(decodeURIComponent(location.hash.slice(1)).split('?')[0] || D.start);
  RM_QUERY = () => new URLSearchParams(location.hash.split('?')[1] || '').get('q') || '';
  addEventListener('hashchange', route);
  let rt; let lastPhone = innerWidth < PHONE_BREAK;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      const phone = innerWidth < PHONE_BREAK;
      if (phone !== lastPhone) { lastPhone = phone; route(); return; }
      // rescale without rebuilding (keeps popups, audio and typing state)
      const pg = stage.querySelector('.page'); if (!pg || !current) return;
      const W = phone ? D.phoneWidth : D.desktopWidth, s = Math.min(viewW(), D.scaleWidth) / W;
      pg.style.transform = `scale(${s})`;
      stage.style.height = Math.max(parseFloat(pg.style.height) * s, viewH()) + 'px'; // keeps any growth (grids, answer)
    }, 120);
  });
  window.RM = { route, pages: D.pages.map(p => p.uri), query: () => RM_QUERY() };
  route();
})();
