/* Collections — groupings formed automatically from each deck's recorded details. */
(function () {
  'use strict';
  const C = window.C;
  const M = () => C.model;
  const esc = C.esc;

  /* A 1–4 image mosaic for a collection. */
  function mosaic(decks) {
    const pick = decks.slice().sort((a, b) => (!!b.photoId - !!a.photoId)).slice(0, 4);
    const n = pick.length;
    return '<div class="mosaic n' + n + '">' + pick.map((d) => '<div class="m">' + C.ui.deckImage(d) + '</div>').join('') + '</div>';
  }
  C.ui.mosaic = mosaic;

  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  function tile(c) {
    return '<a class="coll-tile" href="' + M().collectionHref(c.facet, c.key) + '">' + mosaic(c.decks) +
      '<div class="t-meta"><h3>' + (c.facet === 'type' ? C.ui.typeTab(c.decks[0]) : '') + esc(c.label) + '</h3><span class="n">' + C.pad(c.decks.length, 2) + '</span></div></a>';
  }
  function row(c) {
    return '<a class="coll-row" href="' + M().collectionHref(c.facet, c.key) + '">' + mosaic(c.decks) +
      '<span class="name">' + esc(c.label) + '</span><span class="n">' + C.pad(c.decks.length, 2) + '</span>' + C.icon('right') + '</a>';
  }

  const expanded = new Set();
  const LIMIT = 6;

  C.views.collections = {
    title: 'Collections',
    nav: 'library',
    restoreScroll: true,
    render() {
      let out = C.libraryHeader('collections');
      const groups = M().collections();
      if (!C.store.decks.length) {
        return out + '<div class="empty">' + C.ui.emptyDrawer + '<h3>No collections yet</h3><p>Collections form on their own as you file decks. Add a deck with its type, creator or publisher and it will be shelved automatically.</p>' +
          '<a class="btn primary" href="#/add">' + C.icon('plus') + ' Add a deck</a></div>';
      }
      out += '<p class="coll-intro">Formed automatically from what you’ve recorded. Fill in a creator, a publisher or an interview answer and the deck files itself here. Nothing is guessed.</p>';
      groups.forEach((g, i) => {
        const f = g.facet;
        const total = g.items.length;
        out += '<section class="facet" aria-labelledby="f-' + f.id + '"><div class="facet-head"><span class="num">' + C.pad(i + 1, 2) + '</span>' +
          '<h2 id="f-' + f.id + '">' + esc(f.title) + '</h2><span class="meta">' + plural(total, 'collection') + '</span></div>';
        if (f.lead) {
          out += '<div class="coll-grid">' + g.items.map(tile).join('') + '</div>';
        } else {
          const open = expanded.has(f.id);
          const shown = open ? g.items : g.items.slice(0, LIMIT);
          out += '<div class="coll-index">' + shown.map(row).join('') + '</div>';
          if (total > LIMIT) {
            out += '<button class="link-btn coll-more" data-expand="' + f.id + '">' + (open ? 'Show fewer' : 'Show all ' + total) + '</button>';
          }
        }
        out += '</section>';
      });
      const missing = M().FACETS.filter((f) => !groups.some((g) => g.facet.id === f.id) && !['status'].includes(f.id));
      if (missing.length) {
        out += '<p class="footnote">Not yet in use: ' + missing.map((f) => esc(f.title)).join(' · ') + '. These appear once a deck records them.</p>';
      }
      return out;
    },
    mount(el) {
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-expand]');
        if (!b) return;
        const id = b.getAttribute('data-expand');
        if (expanded.has(id)) expanded.delete(id); else expanded.add(id);
        C.rerender();
      });
    }
  };

  C.views.collection = {
    title: (p) => { const c = M().collection(p.facet, p.key); return c ? c.label : 'Collection'; },
    nav: 'library',
    restoreScroll: true,
    render(p) {
      const c = M().collection(p.facet, p.key);
      const head = C.ui.pageHead({ back: '#/collections', title: 'Collections' });
      if (!c) {
        return head + '<div class="empty"><h3>This collection is empty</h3><p>No deck records this any more, so the collection has closed itself.</p><a class="btn" href="#/collections">All collections</a></div>';
      }
      const decks = c.decks;
      const interviewed = decks.filter((d) => M().status(d) === 'complete').length;
      const photos = decks.filter((d) => d.photoId).length;
      const view = C.store.settings.view === 'list' ? 'list' : 'gallery';
      return head +
        '<header class="coll-hero"><span class="label">Collection · ' + esc(c.facetDef.title) + '</span>' +
        '<h1>' + esc(c.label) + '</h1>' +
        '<div class="facts"><span>' + plural(decks.length, 'deck') + '</span><span>' + interviewed + ' interviewed</span><span>' + photos + ' photographed</span></div></header>' +
        '<div class="toolbar"><span class="count">' + esc(c.facetDef.note) + '</span><div class="tools"><div class="seg" role="group" aria-label="View">' +
        '<button data-view="gallery" aria-pressed="' + (view === 'gallery') + '" aria-label="Gallery view">' + C.icon('grid') + '</button>' +
        '<button data-view="list" aria-pressed="' + (view === 'list') + '" aria-label="List view">' + C.icon('list') + '</button></div></div></div>' +
        (view === 'list' ? '<div class="deck-list">' + decks.map(C.ui.deckRow).join('') + '</div>' : '<div class="gallery">' + decks.map(C.ui.deckCard).join('') + '</div>');
    },
    mount(el) {
      el.addEventListener('click', (e) => {
        const vb = e.target.closest('[data-view]');
        if (!vb) return;
        C.store.settings.view = vb.getAttribute('data-view');
        C.store.saveSettings();
        C.rerender();
      });
    }
  };
})();
