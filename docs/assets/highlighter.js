/* Highlighter: select text to highlight it (3 colours). Highlights are saved in this
   browser (localStorage) per page, can be listed, jumped to, copied and cleared.
   Shortcut: press H to toggle highlighter mode. Click a highlight (in highlighter mode) to remove it. */
(function () {
  const BLOCKS = window.HL_BLOCKS || 'p, li, td, th, h1, h2, h3, h4, figcaption, .hl-ok';
  const KEY = 'hl:' + location.pathname;
  let color = 'yellow', on = false;
  let store = [];
  try { store = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { store = []; }

  const blocks = () => Array.from(document.querySelectorAll(BLOCKS))
    .filter(b => !b.closest('.hlbar,.hlpanel,.topbar,script,style') && !b.querySelector(BLOCKS));

  function textNodes(el) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    const out = []; let n; while ((n = w.nextNode())) out.push(n); return out;
  }
  function offsetOf(block, node, off) {
    let total = 0;
    for (const t of textNodes(block)) { if (t === node) return total + off; total += t.nodeValue.length; }
    return null;
  }
  function wrap(block, start, end, c, id) {
    let pos = 0;
    for (const t of textNodes(block)) {
      const len = t.nodeValue.length, a = Math.max(start, pos), b = Math.min(end, pos + len);
      if (a < b) {
        let node = t;
        if (a - pos > 0) node = node.splitText(a - pos);
        if (b - a < node.nodeValue.length) node.splitText(b - a);
        const m = document.createElement('mark');
        m.className = 'hl'; m.dataset.c = c; m.dataset.id = id;
        node.parentNode.insertBefore(m, node); m.appendChild(node);
      }
      pos += len;
    }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(store)); count(); renderPanel(); }

  function restore() {
    const bs = blocks();
    store = store.filter(h => bs[h.b] && bs[h.b].textContent.slice(h.s, h.e) === h.t);
    store.forEach(h => wrap(bs[h.b], h.s, h.e, h.c, h.id));
    count();
  }

  function addFromSelection() {
    const sel = getSelection();
    if (!sel.rangeCount || sel.isCollapsed) return;
    const r = sel.getRangeAt(0);
    const bs = blocks(); const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    let added = 0;
    bs.forEach((b, i) => {
      if (!r.intersectsNode(b)) return;
      let s = 0, e = b.textContent.length;
      if (b.contains(r.startContainer)) { const o = r.startContainer.nodeType === 3 ? offsetOf(b, r.startContainer, r.startOffset) : null; if (o !== null) s = o; }
      if (b.contains(r.endContainer)) { const o = r.endContainer.nodeType === 3 ? offsetOf(b, r.endContainer, r.endOffset) : null; if (o !== null) e = o; }
      const txt = b.textContent.slice(s, e);
      if (!txt.trim()) return;
      store.push({ b: i, s, e, t: txt, c: color, id });
      added++;
    });
    sel.removeAllRanges();
    // re-apply from scratch so offsets stay consistent
    if (added) { rebuild(); save(); toast('Highlighted'); }
    else toast('Select text inside the page content');
  }
  function unwrapAll() {
    document.querySelectorAll('mark.hl').forEach(m => { const p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize(); });
  }
  function rebuild() { unwrapAll(); const bs = blocks(); store.forEach(h => bs[h.b] && wrap(bs[h.b], h.s, h.e, h.c, h.id)); }

  // UI
  const bar = document.createElement('div'); bar.className = 'hlbar';
  bar.innerHTML = `<button class="tog" title="Toggle highlighter (H)">🖍 Highlight</button>
    <span class="sw on" data-c="yellow" title="Yellow"></span><span class="sw" data-c="green" title="Green"></span><span class="sw" data-c="pink" title="Pink"></span>
    <button class="list" title="Show my highlights">☰ <span class="count">0</span></button>`;
  const panel = document.createElement('div'); panel.className = 'hlpanel';
  const tst = document.createElement('div'); tst.className = 'toast';
  document.addEventListener('DOMContentLoaded', () => { document.body.append(bar, panel, tst); restore(); });

  function count() { const n = new Set(store.map(h => h.id)).size; const el = bar.querySelector('.count'); if (el) el.textContent = n; }
  function toast(msg) { tst.textContent = msg; tst.classList.add('show'); clearTimeout(tst._t); tst._t = setTimeout(() => tst.classList.remove('show'), 1400); }
  function setOn(v) { on = v; document.body.classList.toggle('hl-on', on); bar.querySelector('.tog').classList.toggle('on', on); toast(on ? 'Highlighter on: select any text' : 'Highlighter off'); }
  function renderPanel() {
    const groups = {}; store.forEach(h => { (groups[h.id] = groups[h.id] || { c: h.c, t: [] }).t.push(h.t); });
    const ids = Object.keys(groups);
    const sw = { yellow: '#e6c200', green: '#3cb44b', pink: '#e8589a' };
    panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b>My highlights (${ids.length})</b>
      <span><button class="iconbtn cp">Copy all</button> <button class="iconbtn clr">Clear</button></span></div>` +
      (ids.length ? ids.map(id => `<div class="item" data-id="${id}" style="border-color:${sw[groups[id].c]}">${groups[id].t.join(' … ').slice(0, 220).replace(/</g, '&lt;')}</div>`).join('')
        : '<p class="muted small">Nothing yet. Turn on 🖍 Highlight (or press H) and select text. Highlights stay in this browser.</p>');
  }
  bar.addEventListener('click', e => {
    if (e.target.closest('.tog')) setOn(!on);
    const s = e.target.closest('.sw');
    if (s) { color = s.dataset.c; bar.querySelectorAll('.sw').forEach(x => x.classList.toggle('on', x === s)); if (!on) setOn(true); }
    if (e.target.closest('.list')) { renderPanel(); panel.classList.toggle('show'); }
  });
  panel.addEventListener('click', e => {
    if (e.target.closest('.clr')) { if (confirm('Remove all highlights on this page?')) { store = []; unwrapAll(); save(); } }
    if (e.target.closest('.cp')) {
      const groups = {}; store.forEach(h => (groups[h.id] = groups[h.id] || []).push(h.t));
      navigator.clipboard.writeText(Object.values(groups).map(t => '• ' + t.join(' ')).join('\n')).then(() => toast('Copied'));
    }
    const it = e.target.closest('.item');
    if (it) { const m = document.querySelector(`mark.hl[data-id="${it.dataset.id}"]`); if (m) { m.scrollIntoView({ behavior: 'smooth', block: 'center' }); m.animate([{ outline: '3px solid #f47230' }, { outline: '0' }], 1200); } }
  });
  document.addEventListener('mouseup', e => { if (on && !e.target.closest('.hlbar,.hlpanel')) setTimeout(addFromSelection, 0); });
  document.addEventListener('click', e => {
    const m = e.target.closest('mark.hl');
    if (m && on && getSelection().isCollapsed) { store = store.filter(h => h.id !== m.dataset.id); rebuild(); save(); toast('Highlight removed'); }
  });
  document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'h' && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea|select/i.test(e.target.tagName)) setOn(!on);
    if (e.key === 'Escape' && on) setOn(false);
  });
})();
