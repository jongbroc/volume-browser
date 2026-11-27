/* Volume answer engine: every search bar asks this instead of leaving for DuckDuckGo.
   Small, hand-written knowledge base about the Trauma & Trust collection; facts come from the original site's copy
   (popups, abstracts, manifesto, boot text) and the project archive. */
(() => {
  const KB = [
    { k: ['trauma', 'red', 'circle'], t: 'TRAUMA',
      a: 'TRAUMA is one of the two prints of the collection: a red circle of bodies, screen-printed on a custom-cut white T-shirt. "Collective trauma is what affects us all and connects us deeply together."',
      links: [['TRAUMA - T-Shirt', 'trauma'], ['Trauma - Scientific volume', 'traumadef']] },
    { k: ['trust', 'seven', 'heads', 'meditat'], t: 'TRUST',
      a: 'TRUST is the second print: a seated figure that grows seven heads. "Trust is letting go and letting things fall into place. When the path finds itself."',
      links: [['TRUST - T-Shirt', 'trust'], ['Trust - Scientific volume', 'trustdef']] },
    { k: ['price', 'cost', 'how much', '24.99', 'chf', 'cheap', 'expensive'], t: 'Price',
      a: 'Each T-shirt was 24.99. All 40 are sold, so orders are closed.',
      links: [['volume - Shopping', 'shopping']] },
    { k: ['buy', 'order', 'purchase', 'get one', 'checkout', 'cart'], t: 'How to order',
      a: 'Orders are closed: all 40 pieces are sold.',
      links: [['volume - Shopping', 'shopping'], ['volume - Images', 'images']] },
    { k: ['size', 'sizes', 'fit', 'oversized', 'xl', 'small', 'medium', 'large'], t: 'Sizes & fit',
      a: 'S, M, L and XL, with 5 pieces per size and print, all sold. Fits oversized: set-in sleeve, dropped shoulder, wide 1x1 rib neck collar with single topstitch, double-topstitched hems.',
      links: [['volume - Shopping', 'shopping']] },
    { k: ['made of', 'material', 'cotton', 'fabric', 'gsm', 'organic', 'quality', 'vegan', 'fair', 'certif'], t: 'Material',
      a: '100% Cotton - Organic Ring Spun Combed, fabric washed, 200 g/m². Certified GOTS organic, OEKO-TEX Standard 100, PETA-approved vegan, from a Fair Wear leader.',
      links: [['TRUST - T-Shirt', 'trust'], ['TRAUMA - T-Shirt', 'trauma']] },
    { k: ['how many', 'pieces', 'edition', 'limited', 'stock', 'sold', 'available', 'left'], t: 'Edition',
      a: '2 prints x 20 = 40 pieces, 5 per size. All 40 are sold.',
      links: [['volume - Shopping', 'shopping']] },
    { k: ['drop', 'release', 'date', 'when', 'february', 'launch', 'open'], t: 'Drop',
      a: 'FEEL FREE TO SEARCH THE LANDSCAPES OF VOLUME. WEBSITE ACCESSIBLE ON THE 20TH OF FEBRUARY.',
      links: [['New Tab', 'browser']] },
    { k: ['delta', 'δ', 'define', 'definition', 'manifesto', 'define'], t: 'Δ',
      a: 'Before we are brought into existence we are Δ. A context shapes us into an individual, from Δ to a YOU. VOLUME goes the same way: from Δ to VOL(U)ME.',
      links: [['Δ - definition', 'define']] },
    { k: ['formula', 'calculate'], t: 'Volume formula',
      a: 'V = 2 prints x 20 pieces = 40.', links: [['volume - Shopping', 'shopping']] },
    { k: ['maths', 'math'], t: 'Volume in maths',
      a: '2 prints x 4 sizes x 5 pieces = 40. Nothing left over.', links: [['volume - Shopping', 'shopping']] },
    { k: ['unit', 'units'], t: 'Volume unit',
      a: 'One unit of volume is one T-shirt. 40 units exist.', links: [['volume - Shopping', 'shopping']] },
    { k: ['volume in measurement', 'measurement', 'measure', 'weight'], t: 'Volume in measurement',
      a: '200 g/m², in S, M, L and XL. Fits oversized.', links: [['TRUST - T-Shirt', 'trust'], ['TRAUMA - T-Shirt', 'trauma']] },
    { k: ['chemistry'], t: 'Volume - chemistry',
      a: '100% Cotton - Organic Ring Spun Combed, fabric washed.', links: [['TRAUMA - T-Shirt', 'trauma'], ['TRUST - T-Shirt', 'trust']] },
    { k: ['examples', 'example'], t: 'Volume examples',
      a: 'There are two: TRAUMA and TRUST.', links: [['TRAUMA - T-Shirt', 'trauma'], ['TRUST - T-Shirt', 'trust']] },
    { k: ['what is volume', 'volume', 'meaning', 'brand', 'project', 'about'], t: 'Volume',
      a: 'Volume is a project which started at 15 and changed to become more of a process driven adventure. It encloses not only the product and the brand (the output) but also the process and the community behind it (input).',
      links: [['Vikipedia - Volume', 'home'], ['Δ - definition', 'define']] },
    { k: ['process', 'screen', 'print', 'printing', 'blender', 'render', '3d', 'made', 'how'], t: 'Process',
      a: 'Two prints, screen-printed by hand on custom-cut shirts. The way there ran through sketches, Blender renders, AI imagery, mockups and this website.',
      links: [['volume - Images', 'images']] },
    { k: ['image', 'images', 'picture', 'photo', 'shoot', 'lookbook', 'mockup', 'hoodie'], t: 'Images',
      a: 'The shoot, the final prints, every print study and the 3D work, followed by everything else the word volume means.',
      links: [['volume - Images', 'images']] },
    { k: ['where', 'meetup', 'location', 'map', 'maps', 'store', 'monterotondo', 'italy'], t: 'Maps',
      a: 'Maps opens on Volume 33 Music Store in Monterotondo, a record shop that happens to share the name. The closed order window sits on top of it.',
      links: [['Volume 33 Music Store - Maps', 'maps']] },
    { k: ['music', 'song', 'sound', 'komet', 'audio', 'play', 'loud'], t: 'Music', act: 'cmd',
      a: 'The browser plays Komet - Band. Open settings (>_) and type play, pause or volume 0-100.' },
    { k: ['instagram', 'insta', 'ig', 'social', 'follow'], t: 'Instagram', act: 'instagram',
      a: '@volumedesigns' },
    { k: ['video', 'videos', 'youtube', 'film', 'watch', 'clip'], t: 'Videos',
      a: 'Screen printing, the 3D characters, the interface and the logo loops all play in Videos.', links: [['volume - Videos', 'videos']] },
    { k: ['password', 'v01um3', 'access', 'login', 'enter'], t: 'Access',
      a: 'No password anymore: every search opens the landscapes of volume.' },
    { k: ['loudness', 'translate', 'translation', 'word'], t: 'Translation',
      a: 'the word: volume. the loudness: volume, loudness. the unknown: unknown, undiscovered, volume.',
      links: [['What is Volume?', 'home']] },
  ];

  const GENERIC = new Set(['volume', 'about', 'project', 'meaning', 'brand', 'how', 'open', 'when', 'where', 'made']);
  const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}δ. ]+/gu, ' ').replace(/\s+/g, ' ').trim();

  function ask(q) {
    const n = norm(q);
    if (!n) return null;
    const words = new Set(n.split(' '));
    let best = null, bestScore = 0;
    for (const e of KB) {
      let s = 0;
      for (const k of e.k) {
        // "volume" is in almost every query, so generic words only break ties
        if (k.includes(' ') ? n.includes(k) : words.has(k) || (k.length > 4 && n.includes(k))) s += GENERIC.has(k) ? 1 : k.length > 5 ? 3 : 2;
      }
      if (s > bestScore) { best = e; bestScore = s; }
    }
    if (!best) return { t: 'no volume found', miss: true,
      a: `No volume found for "${q}". The landscapes of volume only know one collection.`,
      links: [['trauma', 'home?q=trauma'], ['trust', 'home?q=trust'], ['sizes', 'home?q=sizes'], ['price', 'home?q=price'], ['Δ', 'home?q=delta']] };
    return best;
  }

  /* typed answer panel, shared by the header search and the boot search */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function render(panel, q, opts = {}) {
    const r = ask(q);
    if (!r) { panel.hidden = true; return; }
    panel.hidden = false;
    panel.classList.toggle('miss', !!r.miss);
    // the full text sits invisibly underneath, so the block has its final size before the typing starts
    const links = (r.links || []).map(([label, uri]) => `<a data-go="${esc(uri)}">${esc(label)} ${window.PX.svg('arrow', 7)}</a>`).join('')
      + (r.act ? `<a data-act="${r.act}">${{ cmd: '>_ open settings', instagram: 'open @volumedesigns', video: window.PX.svg('videos', 7) + ' open player' }[r.act]}</a>` : '');
    panel.innerHTML = `<div class="va-head"><span class="va-tag">${r.miss ? 'ERR' : 'Δ'}</span> Volume overview <span class="va-q">"${esc(q)}"</span></div>
      <div class="va-t">${esc(r.t)}</div><p class="va-a"><span class="va-ghost">${esc(r.a)}</span><span class="va-type"></span></p><div class="va-links" style="visibility:hidden">${links}</div>`;
    const p = panel.querySelector('.va-type'), linkRow = panel.querySelector('.va-links');
    let i = 0; const txt = r.a;
    clearInterval(panel._t);
    panel._t = setInterval(() => {
      i += 3; p.textContent = txt.slice(0, i) + (i < txt.length ? '█' : '');
      if (i >= txt.length) { clearInterval(panel._t); linkRow.style.visibility = ''; }
    }, 14);
    if (r.act && opts.autoAct !== false) setTimeout(() => window.VolumeShell?.act(r.act), 350);
    window.VolumeShell?.glitch(panel, r.miss ? 'glitch-hit' : 'glitch-tick');
  }
  function wire(panel) {
    panel.addEventListener('click', e => {
      const a = e.target.closest('a'); if (!a) return;
      e.preventDefault(); e.stopPropagation();
      if (a.dataset.go) location.hash = '#' + a.dataset.go;
      if (a.dataset.act) window.VolumeShell?.act(a.dataset.act);
    });
  }

  window.VolumeAnswers = { ask, render, wire, KB };
})();
