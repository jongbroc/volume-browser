/* Volume Browser loading skeleton: every page is shown being built. Each element first appears as a wireframe with its
   markup and a stream of digits, then resolves into the real content, and its text types itself in.
   A view-source column logs the structure as it mounts. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const INNER = '.pg-row figure,.pg-card,.pg-fs,.pg-chips button,.pg-def-card,.pg-def-term,.pg-shop-top,.pg-vcard';
  const UI_TAG = { 'ui-res': 'result', 'ui-tabs': 'nav', 'ui-search': 'search', 'ui-tr': 'section', 'ui-pill': 'a', 'ui-relh': 'h2', 'ui-more': 'a',
    'ui-win': 'window', 'ui-winx': 'close', 'ui-ok': 'button', 'ui-art': 'article', 'pg-hud': 'hud', 'pg-imgs': 'grid', 'pg-shop': 'shop', 'pg-def': 'definition' };
  const DIGITS = '7 0 1 0 7 7 1 : / . 0 7 ';
  const rnd = n => Math.floor(Math.random() * n);
  const digits = n => { let s = ''; for (let i = 0; i < n; i++) s += DIGITS[rnd(DIGITS.length)]; return s; };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let run = 0, stop = null;

  function tagOf(el) {
    if (el.matches('figure')) return 'img';
    if (el.matches('.pg-card')) return 'product';
    if (el.matches('.pg-vcard')) return 'video';
    if (el.matches('.pg-fs')) return 'fieldset';
    if (el.matches('.pg-chips button')) return 'chip';
    if (el.matches('.pg-def-card')) return 'definition';
    if (el.matches('.pg-def-term')) return 'terminal';
    if (el.matches('.pg-shop-top')) return 'toolbar';
    for (const [c, t] of [['pic', 'img'], ['txt', 'text'], ['shape', 'div'], ['btn', 'button'], ['code', 'iframe'], ['shots', 'canvas'], ['form', 'form']])
      if (el.classList.contains(c)) return t;
    const first = el.querySelector('.ui-box > *');
    const cls = first && [...first.classList].find(c => UI_TAG[c]);
    return UI_TAG[cls] || 'div';
  }

  /* text resolves out of digits, without moving the layout */
  function typeIn(root, timers) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (!n.data.trim() || n.parentElement.closest('input,textarea,select,option,script,style,svg,.pg-type,iframe')
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes = []; let total = 0;
    while (walk.nextNode() && total < 900) { nodes.push(walk.currentNode); total += walk.currentNode.data.length; }
    if (!nodes.length) return;
    const parts = nodes.map(n => {
      const T = n.data, w = document.createElement('v-t'), done = document.createTextNode(''), m = document.createElement('v-m'), rest = document.createElement('v-r');
      rest.textContent = T; w.append(done, m, rest); n.replaceWith(w);
      return { T, w, done, m, rest };
    });
    let k = 0, i = 0; const step = Math.ceil(total / 12);
    const t = setInterval(() => {
      let left = step;
      while (left > 0 && k < parts.length) {
        const p = parts[k], take = Math.min(left, p.T.length - i); i += take; left -= take;
        if (i >= p.T.length) { p.w.replaceWith(p.T); k++; i = 0; continue; }
        const n = Math.min(2, p.T.length - i);
        p.done.data = p.T.slice(0, i); p.m.textContent = digits(n).replace(/ /g, '7'); p.rest.textContent = p.T.slice(i + n);
      }
      if (k >= parts.length) clearInterval(t);
    }, 32);
    timers.push(t);
  }

  function start(pg, id) {
    if (id !== run) return;
    const s = pg.getBoundingClientRect().width / pg.offsetWidth, top = pg.getBoundingClientRect().top, left = pg.getBoundingClientRect().left;
    const inView = r => r.width > 0 && r.bottom > 0 && r.top < innerHeight + 120;
    const targets = [];
    for (const w of pg.querySelectorAll(':scope > .w')) {
      const r = w.getBoundingClientRect();
      if (w.matches('.off,.line') || !inView(r)) { w.classList.add('sk-show'); continue; }
      const inner = w.querySelectorAll(INNER);
      if (inner.length) {
        w.classList.add('sk-show');
        inner.forEach(el => { const q = el.getBoundingClientRect(); if (inView(q) && !el.hidden) { el.classList.add('sk-hide'); targets.push({ el, r: q }); } });
      } else targets.push({ el: w, r, widget: true, hold: w.classList.contains('streetview') });
    }
    targets.sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left);

    const layer = document.createElement('div'); layer.className = 'sk-layer'; pg.appendChild(layer);
    const src = document.createElement('pre'); src.className = 'sk-src'; document.body.appendChild(src);
    let line = 0; const timers = [], lines = [];
    const log = text => {
      lines.push(`${String(++line).padStart(4, '0')}  ${text}`);
      src.textContent = lines.slice(-30).join('\n');
      src.scrollTop = src.scrollHeight;
    };
    log('<!doctype volume>'); log(`<page uri="${pg.dataset.uri}" w="${pg.offsetWidth}" h="${pg.offsetHeight}">`);

    const firstTop = targets[0]?.r.top ?? 0;
    targets.forEach((t, i) => {
      t.at = Math.min(650, (t.r.top - firstTop) * 0.4) + (i % 5) * 28;
      t.until = t.at + 240 + rnd(170);
      const img = t.el.matches('img') ? t.el : t.el.querySelector?.('img');
      if (img) { img.loading = 'eager'; t.img = img; }
      if (t.hold) { // Street View paints late: it runs under its wireframe and the digits lift once it has had time
        t.el.classList.add('sk-show'); t.until = 4600;
        t.el.querySelector('iframe')?.addEventListener('load', () => { t.until = Math.min(t.until, performance.now() - t0 + 2200); }, { once: true });
      }
    });

    const t0 = performance.now();
    let built = false;
    const finish = () => { // everything is on the page; only a slow embed may still be under its wireframe
      built = true; pg.classList.remove('sk-loading'); pg.querySelectorAll('.sk-hide').forEach(e => e.classList.remove('sk-hide'));
      log('</page>'); src.classList.add('out'); setTimeout(() => src.remove(), 400); layer.remove();
    };
    const clock = setInterval(() => {
      const now = performance.now() - t0; let open = 0, building = 0;
      for (const t of targets) {
        if (t.gone) continue;
        open++; if (!t.hold) building++;
        if (!t.box && now >= t.at) {
          const x = Math.round((t.r.left - left) / s), y = Math.round((t.r.top - top) / s), w = Math.round(t.r.width / s), h = Math.round(t.r.height / s), tag = tagOf(t.el);
          const b = t.box = document.createElement('div'); b.className = 'sk-box' + (h < 14 ? ' tiny' : '');
          Object.assign(b.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
          const attrs = `<${tag} x="${x}" y="${y}" w="${w}" h="${h}">`;
          b.innerHTML = `<b>${esc(attrs)}</b><span></span>${h > 34 ? `<em>${esc(`</${tag}>`)}</em>` : ''}`;
          t.n = b.querySelector('span'); t.len = Math.min(260, Math.floor(w * h / 34));
          if (t.hold) { Object.assign(b.style, { left: 0, top: 0, width: '100%', height: '100%' }); t.el.appendChild(b); } else layer.appendChild(b); // an embed's wireframe stays under the windows above it
          log(attrs);
        }
        if (t.box && t.len > 0) t.n.textContent = digits(t.len);
        const ready = !t.img || t.img.complete || now > t.until + 800;
        if (t.box && now >= t.until && ready) {
          t.gone = true; t.box.classList.add('out'); const b = t.box; setTimeout(() => b.remove(), 110);
          t.el.classList.remove('sk-hide'); if (t.widget) t.el.classList.add('sk-show');
          if (!t.hold) typeIn(t.el, timers);
          if (!built) log(`</${tagOf(t.el)}>`);
        }
      }
      if (!building && !built) finish();
      if (!open) clearInterval(clock);
    }, 70);
    stop = () => { clearInterval(clock); timers.forEach(clearInterval); src.remove(); layer.remove(); };
  }

  addEventListener('rm:render', e => {
    stop?.(); stop = null;
    const id = ++run, pg = document.querySelector('.page');
    if (!pg || e.detail.uri === 'browser' || window.RM?.query?.()) return; // the boot screen has its own terminal; answers open in place
    pg.classList.add('sk-loading');
    setTimeout(() => start(pg, id), 30); // live components build themselves first
  });
})();
