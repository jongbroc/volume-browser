/* Volume Browser UI components: live, token-styled replacements for the text that Readymag held as PNG exports.
   Each builder returns { html, dw, dh }: markup laid out in a design box of dw x dh px, which rm.js scales
   uniformly into the widget's box (so the same component works in the desktop and phone layouts).
   Copy is transcribed 1:1 from the original exports; only the typeface and colours follow the system. */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svg = (name, size, extra = '') => window.PX.svg(name, size, extra);
  const UI = {};

  /* ---- search engine header tab ---- */
  UI.tab = (w, p) => ({
    dw: w.w, dh: w.h,
    html: `<div class="ui-tab${p.tight ? ' tight' : ''}">${p.tight && w.w < 36 ? '' : svg(p.icon, p.tight ? 7 : 9)}<span>${esc(p.label)}</span></div>`,
  });

  /* ---- the search tabs: one even, scrollable row ---- */
  const TABS = [['All', 'all', 'home'], ['Images', 'images', 'images'], ['Videos', 'videos', 'videos'], ['Define', 'delta', 'define'], ['Shopping', 'shopping', 'shopping'], ['Maps', 'maps', 'maps']];
  UI.tabbar = (w, p) => ({
    dw: w.w, dh: w.h,
    html: `<nav class="ui-tabs${w.w <= 320 ? ' narrow' : ''}" aria-label="Search tabs">${TABS.map(([label, icon, uri]) =>
      `<a ${uri ? `data-go="${uri}"` : 'data-act="video"'} class="${uri === p.active ? 'on' : ''}">${svg(icon, 8)}<span>${label}</span></a>`).join('')}</nav>`,
    init(root) { const n = root.querySelector('.ui-tabs'), on = n.querySelector('.on'); if (on) n.scrollLeft = Math.max(0, on.offsetLeft - 20); },
  });

  /* ---- translation card (design = the 705x635 export) ---- */
  UI.translate = () => ({
    dw: 705, dh: 635,
    html: `<div class="ui-tr">
      <p class="ui-dim" style="left:20px;top:18px;font-size:15px">About 18,400,000 results (0.32 seconds)</p>
      <div class="ui-sel" style="left:20px;top:55px;width:301px">User - detected<i>${svg('chev', 12)}</i></div>
      <span class="ui-dim" style="position:absolute;left:334px;top:64px">${svg('swap', 22)}</span>
      <div class="ui-sel" style="left:371px;top:55px;width:300px">Volume<i>${svg('chev', 12)}</i></div>
      <p style="left:30px;top:116px;font-size:27px">Volume</p>
      <span class="ui-dim" style="position:absolute;left:302px;top:120px">${svg('close', 22)}</span>
      <p style="left:37px;top:157px;font-size:16px">ˈvälyəm</p>
      <button class="ui-ico ui-dim" data-say="Volume" style="left:38px;top:262px">${svg('speaker', 22)}</button>
      <div class="ui-card" style="left:371px;top:107px;width:300px;height:190px"></div>
      <p style="left:378px;top:118px;font-size:27px">“What is Volume?”</p>
      <span class="ui-dim" style="position:absolute;left:390px;top:263px">${svg('copy', 21)}</span>
      <button class="ui-ico ui-dim" data-say="What is Volume?" style="left:445px;top:262px">${svg('speaker', 22)}</button>
      <span style="position:absolute;left:502px;top:261px;width:26px;height:26px;border-radius:50%;background:var(--vb-line)"></span>
      <p style="left:20px;top:311px;font-size:16px">Translations of volume</p>
      <p style="left:20px;top:351px;font-size:14px">noun</p>
      <i class="ui-rule" style="left:20px;top:374px;width:651px"></i>
      <div style="position:absolute;left:20px;top:375px;width:3px;height:56px;background:var(--vb-red)"></div>
      <p style="left:34px;top:384px;font-size:14px;line-height:19px">the word<br>volume</p>
      <i class="ui-rule" style="left:20px;top:431px;width:651px"></i>
      <p style="left:20px;top:441px;font-size:14px;line-height:19px">the loudness<br>volume, loudness</p>
      <i class="ui-rule" style="left:20px;top:488px;width:651px"></i>
      <p style="left:20px;top:498px;font-size:14px;line-height:19px">the unknown<br>unknown, undiscovered, volume</p>
      <i class="ui-rule" style="left:20px;top:553px;width:651px"></i>
      <p style="left:20px;top:564px;font-size:16px">Show more</p>
      <i class="ui-rule" style="left:20px;top:607px;width:420px"></i>
      <p style="left:455px;top:600px;font-size:12px">Open in Volume Translate</p>
    </div>`,
  });

  /* ---- images block on "All" (design = the 712x445 export) ---- */
  UI.imageBlock = () => {
    const chip = (x, wd, img, label) =>
      `<span class="ui-chip" style="left:${x}px;width:${wd}px"><img src="rm/ui/${img}" alt="">${esc(label)}</span>`;
    const source = (x, img, label) =>
      `<p style="left:${x}px;top:401px;font-size:12px;display:flex;align-items:center;gap:11px"><img src="rm/ui/${img}" alt="" style="width:24px;height:24px">${label}</p>`;
    return {
      dw: 712, dh: 445,
      html: `<div class="ui-tr">
        <p style="left:31px;top:18px;font-size:26px">Images</p>
        ${chip(188, 84, 'chip-math.png', 'math')}${chip(279, 100, 'chip-spirit.png', 'spirit')}
        ${chip(386, 161, 'chip-science.png', 'scientific definition')}${chip(554, 86, 'chip-liquid.png', 'liquid')}
        <span class="ui-chip round" style="left:646px;width:36px">${svg('chev', 16)}</span>
        <div class="ui-card" style="left:30px;top:72px;width:311px;height:285px;border-radius:12px"></div>
        <div class="ui-card" style="left:371px;top:72px;width:311px;height:285px;border-radius:12px"></div>
        <p style="left:37px;top:369px;font-size:14px">Trust</p><p style="left:378px;top:369px;font-size:14px">Trauma</p>
        ${source(36, 'src-speaker.png', 'INDIVIDUAL VOLUME')}${source(380, 'src-cube.png', 'COLLECTIVE VOLUME')}
        <p class="ui-dim" style="left:314px;top:398px;font-size:18px">${svg('kebab', 14)}</p><p class="ui-dim" style="left:655px;top:398px;font-size:18px">${svg('kebab', 14)}</p>
      </div>`,
    };
  };

  /* ---- search result ---- */
  UI.result = (w, p) => ({
    dw: w.w, dh: w.h,
    html: `<article class="ui-res">
      <div class="ui-site"><span class="ui-fav ${p.fav === 'NIH' ? 'nih' : p.fav === 'gold' ? 'gold' : ''}">${p.fav === 'NIH' ? 'NIH' : 'V'}</span>
        <div>${esc(p.site)}<br><small>${esc(p.url)} ${svg('kebab', 5)}</small></div></div>
      <h3 class="${p.style || ''}">${esc(p.title)}</h3>
      <p>${p.body.map(esc).join('<br>')}</p>
    </article>`,
  });

  UI.relatedHead = (w) => ({ dw: w.w, dh: w.h, html: `<div class="ui-relh">Related searches <span>${svg('kebab', 7)}</span></div>` });
  UI.pill = (w, p) => ({ dw: w.w, dh: w.h, html: `<div class="ui-pill">${svg('search', 7)}<span>${esc(p.text)}</span></div>` });
  UI.more = (w) => ({ dw: w.w, dh: w.h, html: `<div class="ui-more"><i></i><span>More results ${svg('chev', 5)}</span><i></i></div>` });

  /* ---- shopping filter sidebar (design = the 248x1496 export) ---- */
  UI.filters = () => {
    const box = (top, h, title, rows, extra = '') =>
      `<fieldset class="ui-fs" style="top:${top}px;height:${h}px"><legend>${title}</legend>${rows}${extra}</fieldset>`;
    const cb = items => items.map(t => `<label><i class="cb"></i>${t}</label>`).join('');
    const rb = items => items.map(t => `<label><i class="rb"></i>${t}</label>`).join('');
    return {
      dw: 248, dh: 1496,
      html: `<div class="ui-filters">
        <p style="left:17px;top:26px"><i class="dot"></i> Mountain View ${svg('help', 13, 'class="ui-dim"')}</p>
        ${box(70, 105, 'Show only', cb([`${svg('pin', 13)} Available ne`, `${svg('tag', 13)} On sale`]))}
        ${box(184, 216, 'Price', rb(['Up to 10.-', '10.- - 25.-', '25.- - 60.-', 'Over 100.-']), '<div class="mm"><span>Min</span>-<span>Max</span></div>')}
        ${box(409, 153, 'Purpose', cb(['Volumizing', 'Holdin', 'Heat Protecting', 'Texturiz']))}
        ${box(571, 105, 'Ingredient', cb(['Love', 'Cotton']))}
        ${box(685, 105, 'Sustainability', cb(['Cruelty-free', 'Organ']))}
        ${box(799, 150, 'Size', rb(['S', 'M', 'L', 'XL']))}
        ${box(957, 153, 'Brand', cb(['Volume', 'Volume', 'Volume', 'Volume']))}
        ${box(1119, 129, 'Shipping &amp; returns', cb(['No returns', 'Meetup', 'Free shipping']))}
        ${box(1257, 110, 'Product rating', rb([`<span class="star">${svg('star', 12).repeat(4)}</span>&nbsp; 4 and up`]), '<p class="more">More</p>')}
        ${box(1375, 105, 'Condition', cb(['New item', 'Used ite']))}
      </div>`,
    };
  };

  /* ---- product card (design = the 272x581 export; photo = top 270px of that export) ---- */
  UI.product = (w, p) => ({
    dw: 272, dh: 581,
    html: `<div class="ui-prod">
      <div class="ph" style="background-image:url('${p.photo}')"><span class="sold">SOLD OUT</span></div>
      <h4>${esc(p.title)}</h4>
      <div class="rate"><span>${p.rating}<b class="star">${svg('star', 12)}</b></span><span><b class="wstar">${svg(p.reviewIcon === 'star' ? 'star' : 'cursor', 12)}</b> ${esc(p.reviews)}</span></div>
      <div class="info">${esc(p.price)}${p.was ? `&nbsp; <s>${esc(p.was)}</s>` : ''}<br>${esc(p.seller)}<br>${esc(p.delivery)}
        ${p.quality ? `<br><span class="q"><b class="badge"></b> Top Quality S · 4.6/5<b class="star">${svg('star', 10)}</b> ${esc(p.quality)}</span>` : ''}</div>
      <div class="cmp">40 of 40 sold</div>
    </div>`,
  });

  /* ---- system message window, close and ok buttons ---- */
  UI.win = (w, p) => ({
    dw: w.w, dh: w.h,
    html: `<div class="ui-win" style="left:${p.inset[0]}px;top:${p.inset[1]}px;right:${p.inset[2]}px;bottom:${p.inset[3]}px">
      <div class="bar" style="top:${p.bar[0] - p.inset[1]}px;height:${p.bar[1]}px"><i>&gt;_</i>${esc(p.title || 'System message')}</div></div>`,
  });
  UI.winX = (w) => ({ dw: w.w, dh: w.h, html: `<div class="ui-winx">${svg('close', 18)}</div>` });
  UI.winOk = (w) => ({ dw: w.w, dh: w.h, html: `<div class="ui-ok">Ok</div>` });

  /* ---- "Scientific volume" article (trust / trauma definitions; design = the 1024x574 page) ---- */
  UI.article = (w, p) => {
    const self = p.title.toLowerCase(), other = self === 'trust' ? 'trauma' : 'trust', Other = other[0].toUpperCase() + other.slice(1);
    const go = (uri, label, cls = 'lnk') => `<a class="${cls}" data-go="${esc(uri)}">${label}</a>`;
    const more = [[Other, `${other}def`, 'The other half of the collection'], ['Δ', 'define', 'From Δ to VOL(U)ME'], ['What is Volume?', 'home', 'Volume Search']];
    const narrow = w.w < 500;
    return {
      dw: narrow ? w.w : 1024, dh: narrow ? w.h : 574,
      init: narrow ? (root, api) => api.setHeight(root.firstElementChild.offsetHeight + 16) : undefined,
      html: `<div class="ui-art${narrow ? ' narrow' : ''}">
        <header>${go('home', 'VOLUME', 'logo')}<span class="sp"></span>${go('images', 'Images', 'ui-dim')}
          ${go(`home?q=${self}`, `Search Scientific Volume ${svg('search', 13)}`, 'srch')}${go('shopping', 'Sold out', 'btn')}${go('browser', 'New Tab', 'btn on')}</header>
        <nav>${go(self, `View ${p.title} T-shirt`, 'pdf')}${go('images', 'View images')}</nav>
        <aside class="outline"><p class="ui-dim">Outline</p><p>Abstract</p><p>${go(`home?q=${self}`, 'Keywords')}</p><p>${go('define', 'References')}</p><hr><p class="big">${go(`${other}def`, 'Cited by (1)')}</p><hr></aside>
        <main>
          <div class="journal"><b class="logo">VOLUME</b><div><p class="ui-dim">Scientific Volume</p><p><span>Issue 01</span> <span class="ui-dim">TRAUMA &amp; TRUST</span></p></div><span class="cover"></span></div>
          <h1>${esc(p.title)}</h1>
          <p class="ui-dim u">Volume</p><p>${go(`home?q=${self}`, `Show more ${svg('chev', 11)}`)}</p>
          <p class="doi"><span class="ui-dim">volume://scholar/${self}</span>${go(self, `See the T-shirt ${svg('arrow', 9)}`)}</p>
          <p class="ui-dim doi">From the TRAUMA &amp; TRUST collection</p>
          <h2>Abstract</h2>
          <div class="abs" style="${p.absSize ? `--abs-size:${p.absSize}px` : ''}">${p.abstract.map(t => `<p>${esc(t)}</p>`).join('')}</div>
          <p class="pager">${go(`${other}def`, `${svg('left', 14)} Previous article in issue`, 'ui-dim')}${go(`${other}def`, `Next article in issue ${svg('right', 14)}`, 'ui-dim')}</p>
        </main>
        <aside class="side"><p class="ui-dim">Part of special issue</p><p class="big">${go('shopping', 'TRAUMA &amp; TRUST: 2 prints, 40 pieces')}</p>
          <p class="ui-dim sm">Edited by Volume</p><p class="dl">${go('images', `${svg('down', 16)} View full issue`, 'ui-dim')}</p><p class="ui-dim">Other articles from this issue</p>
          ${more.map(([t, u, a]) => `<p>${go(u, esc(t))}</p><p class="ui-dim sm">${esc(a)}</p>`).join('')}
          <hr><p>${go('shopping', 'Recommended: the T-shirts')}</p><hr></aside>
      </div>`,
    };
  };

  /* ---- search bars: answers instead of a redirect ---- */
  // every bar, the boot screen's too, searches like Google: Enter opens All with the answer as the first entry
  function searchInit(w, root, api, { boot = false } = {}) {
    const input = root.querySelector('input');
    const q = api.query();
    if (q && !boot) input.value = q;
    input.addEventListener('keydown', e => {
      if (e.key === 'Escape') input.blur();
      if (e.key !== 'Enter') return;
      const v = input.value.trim(); if (!v) return;
      input.blur(); // closes the phone keyboard
      location.hash = `#home?q=${encodeURIComponent(v)}`;
    });
  }
  /* the answer block at the top of All (inserted by rm.js when there is a query) */
  UI.answer = (w) => ({
    dw: w.w, dh: 1,
    html: `<div class="va-panel va-inline" hidden></div>`,
    init(root, api) {
      const panel = root.querySelector('.va-panel'), A = window.VolumeAnswers;
      A.wire(panel); A.render(panel, api.query());
      const fit = () => api.push(panel.offsetHeight);
      const ro = new ResizeObserver(fit); ro.observe(panel); fit();
      return () => { ro.disconnect(); clearInterval(panel._t); };
    },
  });
  UI.search = (w) => ({
    dw: w.w, dh: w.h, init: (r, api) => searchInit(w, r, api),
    html: `<div class="ui-search"><label>${svg('search', 10)}<input placeholder="What is Volume?" spellcheck="false" autocomplete="off" enterkeyhint="search"></label></div>`,
  });
  UI.bootSearch = (w) => ({
    dw: w.w, dh: w.h, init: (r, api) => searchInit(w, r, api, { boot: true }),
    html: `<div class="ui-search boot${w.w <= 320 ? ' small' : ''}"><label><input placeholder="Search Volume or type a URL" spellcheck="false" autocomplete="off" enterkeyhint="search"></label></div>`,
  });

  UI._svg = svg; UI._esc = esc; // shared with pages.js
  window.UI = UI;
})();
