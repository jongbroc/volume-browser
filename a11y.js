/* Keyboard and screen-reader support for the parts of the site that are clickable but are not links or buttons.
   The pages redraw themselves, so roles are applied whenever new elements appear. */
(() => {
  const LINKS = '[data-go],.w.link';
  const BUTTONS = '[data-act],.pg-row figure,.pg-card,.pg-vcard,.pg-rel img,.vb-tab';
  const label = el => el.getAttribute('aria-label') || el.textContent.trim().replace(/\s+/g, ' ') || el.querySelector('img')?.alt || '';

  function mark(root = document) {
    for (const [sel, role] of [[LINKS, 'link'], [BUTTONS, 'button']]) {
      root.querySelectorAll(sel).forEach(el => {
        if (el.dataset.kb || el.matches('button,input,select,textarea,a[href]')) return;
        el.dataset.kb = '1'; el.tabIndex = 0; el.setAttribute('role', role);
        const name = label(el); if (name) el.setAttribute('aria-label', name.slice(0, 120));
      });
    }
    root.querySelectorAll('.ui-search input:not([aria-label])').forEach(i => i.setAttribute('aria-label', 'Search Volume'));
    root.querySelectorAll('.va-panel:not([role])').forEach(p => { p.setAttribute('role', 'status'); p.setAttribute('aria-live', 'polite'); });
  }
  addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.kb) { e.preventDefault(); e.target.click(); }
  });
  document.getElementById('stage')?.setAttribute('role', 'main');
  let queued = false;
  new MutationObserver(() => {
    if (queued) return; queued = true;
    setTimeout(() => { queued = false; mark(); }, 60);
  }).observe(document.body, { childList: true, subtree: true });
  mark();
})();
