/* Volume Browser page components: Images grid, interactive Shopping, Δ definition, Maps overlay.
   They are `ui` widgets like the ones in ui.js, but laid out in page pixels (design box = widget box) and
   interactive: init() gets { setHeight, query, go } from rm.js. */
(() => {
  const UI = window.UI, svg = UI._svg, esc = UI._esc;
  const D = window.VOLUME;
  const glitch = (el, cls) => window.VolumeShell?.glitch(el, cls);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* FLIP: move things to their new layout, then animate from where they were, in hard steps with an RGB split */
  function flip(nodes, relayout) {
    const before = new Map(nodes.map(n => [n, n.getBoundingClientRect()]));
    relayout();
    if (reduce) return;
    for (const n of nodes) {
      const a = before.get(n), b = n.getBoundingClientRect();
      if (!a || (!b.width && !b.height)) continue;
      const dx = a.left - b.left, dy = a.top - b.top;
      const k = n.offsetWidth ? (a.width / b.width) || 1 : 1;
      n.animate([
        { transform: `translate(${dx}px,${dy}px) scale(${k})`, filter: 'drop-shadow(3px 0 #ff2a2a) drop-shadow(-3px 0 #ffffff)' },
        { transform: `translate(${dx * 0.4 + (Math.random() * 20 - 10)}px,${dy * 0.4}px)`, clipPath: 'inset(20% 0 30% 0)', offset: 0.4 },
        { transform: 'none', filter: 'none', clipPath: 'inset(0)' },
      ], { duration: 340 + Math.random() * 160, easing: 'steps(6, end)' });
    }
  }

  /* ================= Images: Google-style justified grid with an expanding preview row ================= */
  const TAGS = [['all', 'All'], ['trauma', 'Trauma'], ['trust', 'Trust'], ['shoot', 'Shoot'], ['prints', 'Prints'], ['artwork', 'Artwork'], ['3d', '3D'], ['mockups', 'Mockups'], ['references', 'References']];
  UI.imageGrid = (w) => ({
    dw: w.w, dh: w.h,
    html: `<div class="pg-imgs">
      <div class="pg-chips">${TAGS.map(([k, l], i) => `<button type="button" data-tag="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('')}</div>
      <p class="pg-count"></p><div class="pg-rows"></div></div>`,
    init(root, api) {
      const items = D.grid || [], rowsBox = root.querySelector('.pg-rows'), count = root.querySelector('.pg-count');
      const W = w.w, gap = 6, target = W < 500 ? 78 : 132;
      let tag = 'all', open = null;
      const match = g => tag === 'all' || g.tag === tag || g.uri === tag;
      function rows(list) { // justified rows: fill each row to the full width at roughly the target height
        const out = []; let row = [], sum = 0;
        for (const g of list) {
          row.push(g); sum += g.w / g.h;
          if (sum * target + gap * (row.length - 1) >= W) { out.push({ row, h: (W - gap * (row.length - 1)) / sum }); row = []; sum = 0; }
        }
        if (row.length) out.push({ row, h: Math.min(target, (W - gap * (row.length - 1)) / sum) });
        return out;
      }
      function preview(g) {
        const rel = items.filter(x => x !== g && (x.uri === g.uri || x.tag === g.tag)).slice(0, 6);
        return `<div class="pg-prev">
          <div class="pg-prev-img"><img src="${g.src}" alt="${esc(g.title)}"></div>
          <div class="pg-prev-info">
            <p class="dim"><span class="pg-fav">V</span> ${g.note ? 'volume reference' : 'volumedesigns.ch'}</p>
            <h3>${esc(g.title)}</h3>
            <p>${g.note ? `volume: ${esc(g.note)}` : `From the TRAUMA &amp; TRUST collection · ${esc(g.tag)}`}</p>
            <a class="pg-visit" data-go="${g.uri}">Visit ${svg('arrow', 8)}</a>
            <p class="dim pg-rel-h">Related images</p>
            <div class="pg-rel">${rel.map(x => `<img src="${x.src}" alt="${esc(x.title)}" data-i="${items.indexOf(x)}">`).join('')}</div>
          </div><button type="button" class="pg-x" aria-label="Close preview">${svg('close', 12)}</button></div>`;
      }
      function draw(animate) {
        const list = items.filter(match);
        count.textContent = `About ${list.length} results (0.0${list.length} seconds)`;
        const old = [...rowsBox.querySelectorAll('figure')];
        const doIt = () => {
          rowsBox.innerHTML = rows(list).map(({ row, h }) => `<div class="pg-row" style="height:${h + 26}px">${row.map(g => {
            const i = items.indexOf(g);
            return `<figure data-i="${i}" class="${open === i ? 'on' : ''}" style="width:${(g.w / g.h) * h}px"><img src="${g.src}" alt="${esc(g.title)}" loading="lazy" style="height:${h}px">
              <figcaption><span class="pg-fav">V</span>${esc(g.title)}</figcaption></figure>`;
          }).join('')}</div>${row.some(g => items.indexOf(g) === open) ? preview(items[open]) : ''}`).join('');
          if (!list.length) rowsBox.innerHTML = '<p class="pg-empty">No volume found.</p>';
        };
        if (animate && old.length) { doIt(); glitch(rowsBox, 'glitch-hit'); } else doIt();
        api.setHeight(root.firstElementChild.offsetHeight + 10);
      }
      root.addEventListener('click', e => {
        const chip = e.target.closest('[data-tag]');
        if (chip) { tag = chip.dataset.tag; open = null; root.querySelectorAll('.pg-chips button').forEach(b => b.classList.toggle('on', b === chip)); draw(true); return; }
        if (e.target.closest('.pg-x')) { open = null; draw(false); return; }
        const go = e.target.closest('[data-go]'); if (go) { api.go(go.dataset.go); return; }
        const rel = e.target.closest('.pg-rel img'); if (rel) { open = +rel.dataset.i; tag = 'all'; root.querySelectorAll('.pg-chips button').forEach((b, i) => b.classList.toggle('on', !i)); draw(true); return; }
        const fig = e.target.closest('figure'); if (fig) { const i = +fig.dataset.i; open = open === i ? null : i; draw(false); glitch(rowsBox.querySelector('.pg-prev'), 'glitch-tick'); }
      });
      draw(false);
    },
  });

  /* ================= Videos: result cards, and the player opens in place like the Images preview ================= */
  const clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  UI.videoGrid = (w) => {
    const items = D.videos || [], tags = [...new Set(items.map(v => v.tag))];
    return {
      dw: w.w, dh: w.h,
      html: `<div class="pg-vids">
        <div class="pg-chips">${['All', ...tags].map((t, i) => `<button type="button" data-tag="${esc(t)}" class="${i ? '' : 'on'}">${esc(t)}</button>`).join('')}</div>
        <p class="pg-count"></p><div class="pg-vlist"></div></div>`,
      init(root, api) {
        const list = root.querySelector('.pg-vlist'), count = root.querySelector('.pg-count'), cols = w.w < 500 ? 2 : 4;
        let tag = 'All', open = null, sheet = null;
        const narrow = cols === 2; // phones get a full-height player instead of a panel inside the list
        const duck = on => window.VolumeShell?.duck?.(on);
        const shown = () => items.map((v, i) => [v, i]).filter(([v]) => tag === 'All' || v.tag === tag);
        const card = ([v, i]) => `<article class="pg-vcard${open === i ? ' on' : ''}" data-i="${i}">
          <div class="pg-vthumb"><img src="${v.poster}" alt="" loading="lazy"><span class="pg-play">${svg('videos', 14)}</span><span class="pg-dur">${clock(v.d)}</span></div>
          <h3>${esc(v.title)}</h3><p class="dim"><span class="pg-fav">V</span>${esc(v.source || 'volumedesigns.ch')} · ${esc(v.tag)}</p></article>`;
        const preview = i => {
          const v = items[i], s = shown(), at = s.findIndex(x => x[1] === i), rel = s.filter(x => x[1] !== i && x[0].tag === v.tag).slice(0, 4);
          const stage = v.yt
            ? `<iframe src="https://www.youtube-nocookie.com/embed/${v.yt}?start=${v.start || 0}&autoplay=1&rel=0&hl=en&cc_lang_pref=en" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
            : `<video src="${v.src}" poster="${v.poster}" controls autoplay playsinline></video>`;
          return `<section class="pg-vprev"><div class="pg-vstage">${stage}</div>
            <div class="pg-vinfo"><p class="dim"><span class="pg-fav">V</span>${esc(v.source || 'volumedesigns.ch')}</p><h3>${esc(v.title)}</h3><p>${esc(v.note)}</p>
              <p class="dim">${clock(v.d)} · ${esc(v.tag)}</p>
              <div class="pg-vnav"><button type="button" data-step="${s[(at - 1 + s.length) % s.length][1]}">${svg('left', 9)} Previous</button><button type="button" data-step="${s[(at + 1) % s.length][1]}">Next ${svg('right', 9)}</button></div>
              ${rel.length ? `<p class="dim pg-rel-h">Related videos</p><div class="pg-vrel">${rel.map(([x, j]) => `<button type="button" data-step="${j}" title="${esc(x.title)}"><img src="${x.poster}" alt="${esc(x.title)}"><span>${clock(x.d)}</span></button>`).join('')}</div>` : ''}
            </div><button type="button" class="pg-x" aria-label="Close video">${svg('close', 11)}</button></section>`;
        };
        function draw(hit) {
          duck(false);
          const s = shown(); count.textContent = `About ${s.length} results (0.0${s.length} seconds)`;
          let html = '';
          for (let k = 0; k < s.length; k += cols) {
            const row = s.slice(k, k + cols);
            html += `<div class="pg-vrow" style="--cols:${cols}">${row.map(card).join('')}</div>`;
            if (!narrow && row.some(x => x[1] === open)) html += preview(open);
          }
          list.innerHTML = html;
          if (narrow) {
            if (open === null) closeSheet();
            else {
              if (!sheet) {
                sheet = document.createElement('div'); sheet.className = 'pg-vsheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Video player');
                sheet.addEventListener('click', onClick); document.body.appendChild(sheet); document.documentElement.classList.add('vsheet-open');
              }
              sheet.innerHTML = preview(open);
            }
          }
          const p = (narrow ? sheet : list)?.querySelector('.pg-vprev'), v = p?.querySelector('video');
          if (v && items[open].audio) { v.addEventListener('play', () => duck(true)); v.addEventListener('pause', () => duck(false)); v.addEventListener('ended', () => duck(false)); }
          else if (p && !v) duck(true); // the YouTube player can't report its state; silent clips leave the music on
          api.setHeight(root.firstElementChild.offsetHeight + 10);
          if (p) {
            if (!narrow) { // bring the whole player into view, directly under the browser bar
              const r = p.getBoundingClientRect(), top = (document.getElementById('chrome')?.offsetHeight || 0) + 10;
              if (r.top < top || r.bottom > innerHeight - 10) scrollTo({ top: scrollY + r.top - top });
            }
            glitch(p, 'glitch-tick');
          } else if (hit) glitch(list, 'glitch-hit');
        }
        function closeSheet() { sheet?.remove(); sheet = null; document.documentElement.classList.remove('vsheet-open'); }
        function onClick(e) {
          const chip = e.target.closest('[data-tag]');
          if (chip) { tag = chip.dataset.tag; open = null; root.querySelectorAll('.pg-chips button').forEach(b => b.classList.toggle('on', b === chip)); draw(true); return; }
          if (e.target.closest('.pg-x')) { open = null; draw(); return; }
          if (e.target.closest('.pg-vstage')) return;
          const step = e.target.closest('[data-step]'); if (step) { open = +step.dataset.step; draw(); return; }
          const c = e.target.closest('.pg-vcard'); if (c) { const i = +c.dataset.i; open = open === i ? null : i; draw(); }
        }
        const esc_ = e => { if (e.key === 'Escape' && open !== null) { open = null; draw(); } };
        root.addEventListener('click', onClick); addEventListener('keydown', esc_);
        draw();
        return () => { duck(false); closeSheet(); removeEventListener('keydown', esc_); };
      },
    };
  };

  /* ================= Shopping: filters that re-lay the grid, in glitches ================= */
  UI.shop = (w, p) => {
    const box = (title, rows) => `<fieldset class="pg-fs"><legend>${title}</legend>${rows}</fieldset>`;
    const opt = (type, name, value, label) => `<label><input type="${type}" name="${name}" value="${value}"><i class="${type === 'radio' ? 'rb' : 'cb'}"></i>${label}</label>`;
    return {
      dw: w.w, dh: w.h,
      html: `<div class="pg-shop">
        <div class="pg-shop-top"><span><i class="dot"></i> Mountain View ${svg('help', 11)}</span><span class="pg-n"></span><button type="button" class="pg-reset">All results</button></div>
        <button type="button" class="pg-ftoggle">Filters ${svg('chev', 8)}</button>
        <aside class="pg-side">
          ${box('Show only', opt('checkbox', 'near', '1', `${svg('pin', 11)} Available near`) + opt('checkbox', 'sale', '1', `${svg('tag', 11)} On sale`))}
          ${box('Price', opt('radio', 'price', 'lo', 'Up to 10.-') + opt('radio', 'price', 'mid', '10.- - 25.-') + opt('radio', 'price', 'hi', '25.- - 60.-') + opt('radio', 'price', 'top', 'Over 100.-'))}
          ${box('Purpose', opt('checkbox', 'fx', 'volumizing', 'Volumizing') + opt('checkbox', 'fx', 'holdin', 'Holdin') + opt('checkbox', 'fx', 'heat', 'Heat Protecting') + opt('checkbox', 'fx', 'texturiz', 'Texturiz'))}
          ${box('Ingredient', opt('checkbox', 'love', '1', 'Love') + opt('checkbox', 'cotton', '1', 'Cotton'))}
          ${box('Size', opt('radio', 'size', 'S', 'S') + opt('radio', 'size', 'M', 'M') + opt('radio', 'size', 'L', 'L') + opt('radio', 'size', 'XL', 'XL'))}
          ${box('Brand', [1, 2, 3, 4].map(i => opt('checkbox', 'brand', i, 'Volume')).join(''))}
          ${box('Shipping &amp; returns', opt('checkbox', 'meetup', '1', 'Meetup') + opt('checkbox', 'free', '1', 'Free shipping'))}
          ${box('Condition', opt('radio', 'cond', 'new', 'New item') + opt('radio', 'cond', 'used', 'Used item'))}
        </aside>
        <div class="pg-grid"></div></div>`,
      init(root, api) {
        const cards = (p.cards || []).map((c, i) => ({ ...c, i }));
        const grid = root.querySelector('.pg-grid'), side = root.querySelector('.pg-side'), shop = root.firstElementChild;
        const narrow = w.w < 500;
        grid.innerHTML = cards.map(c => {
          const { html } = UI.product({ w: 272, h: 581 }, c);
          return `<div class="pg-card" data-i="${c.i}" data-uri="${c.uri}"><div class="pg-card-in">${html}</div></div>`;
        }).join('');
        const nodes = [...grid.children];
        const fit = () => nodes.forEach(n => { n.firstElementChild.style.transform = `scale(${n.offsetWidth / 272})`; });
        const ro = new ResizeObserver(fit); ro.observe(grid);
        let order = cards.map(c => c.i);
        const COLS = { S: 6, M: 4, L: 3, XL: 2 };
        function state() {
          const f = new FormData(); side.querySelectorAll('input:checked').forEach(i => f.append(i.name, i.value)); return f;
        }
        function apply(animate) {
          const f = state(), fx = f.getAll('fx');
          const keep = c => {
            if (f.get('near')) return false; // nothing is available any more
            if (f.get('meetup') && !/meetup/i.test(c.delivery)) return false;
            if (f.get('sale') && !c.was) return false;
            if (f.get('love') && !/trust/i.test(c.title)) return false; // "Love yourself ... trust yourself in loving you."
            const pr = f.get('price');
            if (pr === 'lo' || pr === 'top') return false;
            if (pr === 'hi' && !c.was) return false;
            if (f.get('free')) return false;
            return true;
          };
          const cols = narrow ? 2 : COLS[f.get('size')] || 4;
          const visible = order.filter(i => keep(cards[i]));
          flip(nodes, () => {
            grid.style.setProperty('--cols', cols);
            shop.dataset.fx = fx.join(' ');
            shop.dataset.cond = f.get('cond') || '';
            nodes.forEach(n => { const i = +n.dataset.i, v = visible.indexOf(i); n.hidden = v < 0; n.style.order = v; });
          });
          root.querySelector('.pg-n').textContent = `40 of 40 sold · ${visible.length} shown`;
          let empty = grid.querySelector('.pg-empty');
          if (!visible.length && !empty) grid.insertAdjacentHTML('beforeend', '<div class="pg-empty"><b>0 results</b><p>All 40 pieces are sold.</p><button type="button" class="pg-reset">Reset filters</button></div>');
          if (visible.length && empty) empty.remove();
          if (animate) { glitch(grid, visible.length ? 'glitch-tick' : 'glitch-hit'); window.VolumeShell?.glitch(document.querySelector('.vb-tab.on .vb-name'), 'glitch-tick'); }
          fit();
          api.setHeight(Math.max(w.h, shop.offsetHeight + 20));
        }
        side.addEventListener('change', e => {
          if (e.target.name === 'brand') order = order.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]); // every "Volume" shuffles
          apply(true);
        });
        root.addEventListener('click', e => {
          if (e.target.closest('.pg-reset')) { side.querySelectorAll('input').forEach(i => { i.checked = false; }); order = cards.map(c => c.i); apply(true); return; }
          if (e.target.closest('.pg-ftoggle')) { shop.classList.toggle('open'); api.setHeight(Math.max(w.h, shop.offsetHeight + 20)); return; }
          const card = e.target.closest('.pg-card');
          if (card) api.go(card.dataset.uri);
        });
        if (narrow) shop.classList.add('narrow');
        apply(false);
        return () => ro.disconnect();
      },
    };
  };

  /* ================= Δ: volume://define/delta, a dictionary result ================= */
  const MANIFESTO = 'Before we are brought into existence, into awareness, into being, we are not shaped yet. Then we are brought into life. We are brought into a context. This context shapes us. This context includes relations, surroundings and situations. This moves us from being Δ to being individual. From Δ to a YOU. This individuality is not only shaped by the context but also by Δ. What Δ is, is the question and the answer. The journey and the ending. Everyone can/should be allowed to define Δ for themselves.\nSimilar to this process, VOLUME is a word which is brought into a context based on the individual that interprets it. The word moves from being just letters to having a purpose. From Δ to VOL(U)ME.\nVolume is the space which allows to be formed and shaped by the individual, by U. It encloses not only the product and the brand (the output) but also the process and the community behind it (input).\n\nVolume is just another word but with a depending on the context it might alter its existence.';
  UI.delta = (w) => ({
    dw: w.w, dh: w.h,
    html: `<div class="pg-def">
      <p class="dim pg-def-src">Dictionary · volume://define/delta</p>
      <div class="pg-def-card">
        <div class="pg-def-word"><b>Δ</b><span class="dim">/del-ta/</span><button type="button" class="pg-say" aria-label="Listen">${svg('speaker', 14)}</button></div>
        <p class="pg-pos">noun</p>
        <ol>
          <li>what we are before we are shaped: before existence, awareness, being.<span class="dim">"From Δ to a YOU."</span></li>
          <li>the question and the answer; the journey and the ending.<span class="dim">"Everyone can/should be allowed to define Δ for themselves."</span></li>
          <li>the first state of a word, before a context gives it a purpose.<span class="dim">"From Δ to VOL(U)ME."</span></li>
        </ol>
        <p class="pg-sim"><span class="dim">Similar:</span> <a data-go="home?q=volume">volume</a> <a data-go="home?q=vol(u)me">VOL(U)ME</a> <a data-go="trust">trust</a> <a data-go="trauma">trauma</a></p>
      </div>
      <div class="pg-def-term">
        <video src="rm/bg-def.mp4" muted loop autoplay playsinline></video>
        <div class="pg-term-bar"><i>&gt;_</i> V:\\VOLUME\\define\\delta.txt</div>
        <pre class="pg-type"></pre>
      </div></div>`,
    init(root, api) {
      const pre = root.querySelector('.pg-type'); let i = 0;
      pre.textContent = MANIFESTO; pre.style.minHeight = pre.offsetHeight + 'px'; pre.textContent = ''; // reserve the full text so the page is tall enough from the start
      const t = setInterval(() => { i += 2; pre.textContent = MANIFESTO.slice(0, i) + (i < MANIFESTO.length ? '█' : ''); if (i >= MANIFESTO.length) clearInterval(t); }, 18);
      root.querySelector('.pg-say').onclick = () => { if ('speechSynthesis' in window) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance('delta')); } };
      root.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) api.go(a.dataset.go); });
      root.querySelector('video').play().catch(() => {});
      api.setHeight(root.firstElementChild.offsetHeight + 10);
      return () => clearInterval(t);
    },
  });

  /* ================= Maps: the order window after the drop ================= */
  UI.soldOut = (w) => ({
    dw: w.w, dh: w.h,
    html: `<div class="pg-sold"><b>SOLD OUT</b><p class="big">40 of 40 pieces</p>
      <dl><dt>TRAUMA</dt><dd>20 / 20</dd><dt>TRUST</dt><dd>20 / 20</dd></dl>
      <p class="dim">5 pieces per print in S, M, L and XL.</p><p>Orders are closed.</p>
      <div class="pg-sold-go"><a data-go="shopping">See the collection</a><a data-go="images">View images</a></div></div>`,
  });

  /* ================= Maps: a HUD over the Street View, in the system ================= */
  UI.mapHud = (w) => ({
    dw: w.w, dh: w.h,
    html: `<div class="pg-hud${w.w < 500 ? ' narrow' : ''}">
      <div class="pg-hud-tl"><span class="red">${svg('dot', 8)}</span> REC · volume://maps/volume-33-music-store</div>
      <div class="pg-hud-tr">42.0521° N 12.6183° E <span class="dim">· Monterotondo, IT</span></div>
      <div class="pg-hud-x"></div>
      <div class="pg-hud-bl">VOLUME 33 MUSIC STORE <span class="dim">· drag to look around</span></div>
    </div>`,
    init(root) { // HUD and Street View always fill exactly the visible window
      const sv = document.querySelector('.w.streetview');
      const fit = () => {
        const s = root.getBoundingClientRect().width / w.w, chrome = document.getElementById('chrome')?.offsetHeight || 0;
        const h = Math.ceil((innerHeight - chrome) / s - w.y) + 'px';
        root.style.height = h; root.parentElement.style.height = h; if (sv) sv.style.height = h;
      };
      fit(); addEventListener('resize', fit);
      return () => removeEventListener('resize', fit);
    },
  });
})();
