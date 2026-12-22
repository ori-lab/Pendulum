/* The Cabinet — core utilities, persistence and in-memory store.
   Everything hangs off a single global namespace: window.C */
(function () {
  'use strict';
  const C = (window.C = window.C || {});
  C.views = C.views || {};
  C.state = C.state || {};

  /* ------------------------------------------------------------------ utils */

  C.esc = function (s) {
    if (s === undefined || s === null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };
  C.attr = C.esc;

  C.uid = function (prefix) {
    const r = Math.random().toString(36).slice(2, 8);
    return (prefix || 'id') + '_' + Date.now().toString(36) + r;
  };

  C.now = () => new Date().toISOString();
  C.today = function () {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  C.MONTHS = MONTHS;
  C.parseDate = function (s) {
    if (!s) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      const [y, m, d] = s.split('-').map(Number);
      return new Date(y, m - 1, d);
    }
    const d = new Date(s);
    return isNaN(d) ? null : d;
  };
  C.fmtDate = function (s, opts) {
    const d = C.parseDate(s);
    if (!d) return '';
    if (opts === 'short') return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear();
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  };
  C.relDays = function (iso) {
    const d = C.parseDate(iso);
    if (!d) return null;
    return Math.floor((Date.now() - d.getTime()) / 86400000);
  };

  C.debounce = function (fn, ms) {
    let t;
    const wrapped = function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), ms);
    };
    wrapped.flush = function (...args) { clearTimeout(t); fn.apply(this, args); };
    return wrapped;
  };

  C.getPath = function (obj, path) {
    return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  };
  C.setPath = function (obj, path, value) {
    const keys = path.split('.');
    let o = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      if (o[keys[i]] == null || typeof o[keys[i]] !== 'object') o[keys[i]] = {};
      o = o[keys[i]];
    }
    o[keys[keys.length - 1]] = value;
  };

  C.clone = (o) => JSON.parse(JSON.stringify(o));
  C.uniq = (arr) => Array.from(new Set(arr.filter((x) => x !== undefined && x !== null && x !== '')));
  C.splitCards = function (s) {
    if (!s) return [];
    return String(s)
      .split(/\n|,|;/)
      .map((x) => x.trim())
      .filter(Boolean);
  };
  C.pad = (n, w) => String(n).padStart(w || 3, '0');

  /* ------------------------------------------------------------------ icons */

  const P = {
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    library: '<path d="M3.5 4h4v16h-4zM9.5 4h4v16h-4zM15.2 5.1l3.6-.9 3.3 15.4-3.6.9z"/>',
    collections: '<rect x="3.5" y="8" width="17" height="12.5"/><path d="M5.5 5h13M7.5 2.5h9"/>',
    interview: '<path d="M4 4h16v12H10l-4 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
    finder: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3"/><circle cx="12" cy="12" r="1.5"/>',
    journal: '<path d="M5 3h14v18H5z"/><path d="M9 3v18M12 8h4M12 11h4"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    close: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>',
    grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
    list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
    bookmark: '<path d="M6.5 3h11v18L12 16.5 6.5 21z"/>',
    camera: '<path d="M3 7.5h4l1.5-2.5h7L17 7.5h4V19H3z"/><circle cx="12" cy="13" r="3.5"/>',
    chevron: '<path d="M5.5 9l6.5 6.5L18.5 9"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    filter: '<path d="M3.5 6h17M7 12h10M10.5 18h3"/>',
    archive: '<path d="M3 4h18v5H3zM4.5 9v11h15V9M9.5 13h5"/>',
    edit: '<path d="M15.5 4.5l4 4L9 19H5v-4z"/>',
    trash: '<path d="M4 6.5h16M9.5 6.5V3.5h5v3M6.5 6.5L7.5 21h9l1-14.5"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    download: '<path d="M12 3.5v12M6.5 10L12 15.5 17.5 10M4 20.5h16"/>',
    upload: '<path d="M12 16V4M6.5 9.5L12 4l5.5 5.5M4 20.5h16"/>',
    share: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 11.5v9h14v-9"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    image: '<path d="M3.5 4.5h17v15h-17z"/><circle cx="9" cy="10" r="1.75"/><path d="M3.5 17l5.5-4.5 4 3.5 3-2.5 4.5 3.5"/>',
    sparkle: '<path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>',
    eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    drawer: '<path d="M2.5 3.5h19v17h-19zM2.5 12h19"/><path d="M9.5 7.5h5M9.5 16h5"/>'
  };
  C.icon = function (name, cls) {
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || '') + '</svg>';
  };

  /* --------------------------------------------------------------- feedback */

  let toastTimer;
  C.toast = function (msg, kind) {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-wrap';
      wrap.setAttribute('role', 'status');
      wrap.setAttribute('aria-live', 'polite');
      wrap.innerHTML = '<div class="toast"><span class="dot"></span><span class="msg"></span></div>';
      document.body.appendChild(wrap);
    }
    const t = wrap.querySelector('.toast');
    t.className = 'toast ' + (kind || 'saved');
    t.querySelector('.msg').textContent = msg;
    requestAnimationFrame(() => t.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1600);
  };

  /* Inline "Saved" indicators — any element with [data-save-state] */
  C.markSaving = function () {
    document.querySelectorAll('[data-save-state]').forEach((el) => {
      el.innerHTML = 'Saving…';
    });
  };
  C.markSaved = function () {
    const failed = !C.db.persistent;
    document.querySelectorAll('[data-save-state]').forEach((el) => {
      el.innerHTML = failed
        ? '<span style="color:var(--ink);text-decoration:underline">Not saved to device</span>'
        : '<span class="tick">' + C.icon('check') + '</span> Saved';
    });
  };

  /* ------------------------------------------------------------------ sheets */

  C.openSheet = function (html, onMount) {
    C.closeSheet();
    const back = document.createElement('div');
    back.className = 'sheet-backdrop';
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.innerHTML = '<div class="grip"></div>' + html;
    back.addEventListener('click', C.closeSheet);
    document.body.appendChild(back);
    document.body.appendChild(sheet);
    document.body.style.overflow = 'hidden';
    C._sheet = { back, sheet };
    const esc = (e) => { if (e.key === 'Escape') C.closeSheet(); };
    document.addEventListener('keydown', esc);
    C._sheet.esc = esc;
    if (onMount) onMount(sheet);
    const f = sheet.querySelector('[autofocus]');
    if (f) setTimeout(() => f.focus(), 50);
    return sheet;
  };
  C.closeSheet = function () {
    if (!C._sheet) return;
    C._sheet.back.remove();
    C._sheet.sheet.remove();
    document.removeEventListener('keydown', C._sheet.esc);
    document.body.style.overflow = '';
    C._sheet = null;
  };

  C.confirm = function (opts) {
    return new Promise((resolve) => {
      C.openSheet(
        '<h3>' + C.esc(opts.title) + '</h3>' +
          (opts.body ? '<p class="muted">' + opts.body + '</p>' : '') +
          '<div class="actions-row stack">' +
          '<button class="btn ' + (opts.danger ? 'primary' : 'primary') + '" data-ok>' + C.esc(opts.ok || 'Confirm') + '</button>' +
          '<button class="btn quiet" data-cancel>' + C.esc(opts.cancel || 'Cancel') + '</button>' +
          '</div>',
        (sheet) => {
          sheet.querySelector('[data-ok]').onclick = () => { C.closeSheet(); resolve(true); };
          sheet.querySelector('[data-cancel]').onclick = () => { C.closeSheet(); resolve(false); };
        }
      );
    });
  };

  C.prompt = function (opts) {
    return new Promise((resolve) => {
      C.openSheet(
        '<h3>' + C.esc(opts.title) + '</h3>' +
          (opts.body ? '<p class="muted">' + opts.body + '</p>' : '') +
          '<form data-form>' +
          (opts.multiline
            ? '<textarea class="textarea" name="v" autofocus placeholder="' + C.attr(opts.placeholder || '') + '">' + C.esc(opts.value || '') + '</textarea>'
            : '<input class="input" name="v" autofocus value="' + C.attr(opts.value || '') + '" placeholder="' + C.attr(opts.placeholder || '') + '">') +
          '<div class="actions-row stack"><button class="btn primary" type="submit">' + C.esc(opts.ok || 'Save') + '</button>' +
          '<button class="btn quiet" type="button" data-cancel>Cancel</button></div></form>',
        (sheet) => {
          sheet.querySelector('[data-form]').onsubmit = (e) => {
            e.preventDefault();
            const v = sheet.querySelector('[name=v]').value.trim();
            C.closeSheet();
            resolve(v);
          };
          sheet.querySelector('[data-cancel]').onclick = () => { C.closeSheet(); resolve(null); };
        }
      );
    });
  };

  C.lightbox = function (src) {
    const el = document.createElement('div');
    el.className = 'lightbox';
    el.innerHTML = '<img alt="" src="' + C.attr(src) + '"><button class="icon-btn" aria-label="Close">' + C.icon('close') + '</button>';
    el.onclick = () => el.remove();
    document.body.appendChild(el);
  };

  /* ------------------------------------------------------------------ images */

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { resolve({ img, url }); };
      img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
      img.src = url;
    });
  }
  function toBlob(img, max, quality) {
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/jpeg', quality));
  }
  /* Resizes an uploaded image and stores full + thumbnail versions. Returns photo id. */
  C.ingestPhoto = async function (file) {
    const { img, url } = await loadImage(file);
    try {
      const full = await toBlob(img, 1800, 0.86);
      const thumb = await toBlob(img, 640, 0.8);
      const id = C.uid('ph');
      await C.db.put('photos', { id, full, thumb, type: 'image/jpeg', createdAt: C.now() });
      return id;
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const urlCache = {};
  C.photoURL = function (id, size) {
    const key = id + ':' + (size || 'thumb');
    return urlCache[key] || null;
  };
  C.loadPhotoURL = async function (id, size) {
    if (!id) return null;
    const key = id + ':' + (size || 'thumb');
    if (urlCache[key]) return urlCache[key];
    const rec = await C.db.get('photos', id);
    if (!rec) return null;
    const blob = size === 'full' ? rec.full : rec.thumb || rec.full;
    if (!blob) return null;
    urlCache[key] = URL.createObjectURL(blob);
    return urlCache[key];
  };
  C.forgetPhoto = function (id) {
    ['thumb', 'full'].forEach((s) => {
      const k = id + ':' + s;
      if (urlCache[k]) { URL.revokeObjectURL(urlCache[k]); delete urlCache[k]; }
    });
  };
  /* After a render, fill every <img data-photo="id"> from IndexedDB. */
  C.hydratePhotos = function (root) {
    (root || document).querySelectorAll('img[data-photo]').forEach(async (img) => {
      const id = img.getAttribute('data-photo');
      const size = img.getAttribute('data-size') || 'thumb';
      const cached = C.photoURL(id, size);
      if (cached) { img.src = cached; return; }
      const url = await C.loadPhotoURL(id, size);
      if (url) img.src = url;
    });
  };

  C.blobToDataURL = function (blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  };
  C.dataURLToBlob = async function (dataURL) {
    const res = await fetch(dataURL);
    return res.blob();
  };

  /* --------------------------------------------------------------- database */
  /* IndexedDB with a transparent in-memory fallback. When the fallback is in
     use, C.db.persistent is false and the interface says so plainly. */

  const DB_NAME = 'the-cabinet';
  const DB_VERSION = 1;
  const STORES = ['decks', 'journal', 'photos', 'meta'];

  const memory = { decks: new Map(), journal: new Map(), photos: new Map(), meta: new Map() };
  let idb = null;

  function req(r) {
    return new Promise((resolve, reject) => {
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }

  C.db = {
    persistent: false,
    async open() {
      if (!('indexedDB' in window)) return false;
      try {
        idb = await new Promise((resolve, reject) => {
          const r = indexedDB.open(DB_NAME, DB_VERSION);
          r.onupgradeneeded = () => {
            const d = r.result;
            STORES.forEach((s) => {
              if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: s === 'meta' ? 'key' : 'id' });
            });
          };
          r.onsuccess = () => resolve(r.result);
          r.onerror = () => reject(r.error);
          r.onblocked = () => reject(new Error('blocked'));
        });
        // Probe a write — some private modes open but refuse writes.
        await req(idb.transaction('meta', 'readwrite').objectStore('meta').put({ key: '_probe', at: C.now() }));
        this.persistent = true;
      } catch (e) {
        console.warn('IndexedDB unavailable, using memory only', e);
        idb = null;
        this.persistent = false;
      }
      return this.persistent;
    },
    async all(store) {
      if (!idb) return Array.from(memory[store].values());
      return req(idb.transaction(store).objectStore(store).getAll());
    },
    async get(store, id) {
      if (!idb) return memory[store].get(id);
      return req(idb.transaction(store).objectStore(store).get(id));
    },
    async put(store, value) {
      if (!idb) { memory[store].set(value.id || value.key, value); return; }
      return req(idb.transaction(store, 'readwrite').objectStore(store).put(value));
    },
    async del(store, id) {
      if (!idb) { memory[store].delete(id); return; }
      return req(idb.transaction(store, 'readwrite').objectStore(store).delete(id));
    },
    async clear(store) {
      if (!idb) { memory[store].clear(); return; }
      return req(idb.transaction(store, 'readwrite').objectStore(store).clear());
    }
  };

  /* ------------------------------------------------------------------ store */

  const DEFAULT_SETTINGS = () => ({
    key: 'settings',
    nextCatalogNo: 1,
    view: 'gallery',
    sort: 'added',
    customQuestions: [],
    tags: [],
    lastBackupAt: null,
    persistGranted: null,
    finderLast: null
  });

  C.store = {
    decks: [],
    journal: [],
    settings: DEFAULT_SETTINGS(),

    async load() {
      await C.db.open();
      const [decks, journal, meta] = await Promise.all([C.db.all('decks'), C.db.all('journal'), C.db.get('meta', 'settings')]);
      this.decks = (decks || []).map(C.model.normalizeDeck);
      this.journal = (journal || []).map(C.model.normalizeEntry);
      this.settings = Object.assign(DEFAULT_SETTINGS(), meta || {});
      // Ask the browser not to evict our data (best effort; silent).
      try {
        if (navigator.storage && navigator.storage.persist && C.db.persistent) {
          const already = await navigator.storage.persisted();
          this.settings.persistGranted = already || (await navigator.storage.persist());
        }
      } catch (e) { /* not supported */ }
    },

    deck(id) { return this.decks.find((d) => d.id === id); },
    entry(id) { return this.journal.find((e) => e.id === id); },
    entriesFor(deckId) {
      return this.journal.filter((e) => (e.deckIds || []).includes(deckId)).sort(C.model.byEntryDateDesc);
    },

    async saveDeck(deck, opts) {
      deck.updatedAt = C.now();
      if (!this.deck(deck.id)) this.decks.push(deck);
      C.markSaving();
      await C.db.put('decks', C.clone(deck));
      C.markSaved();
      if (!opts || !opts.silent) C.toast('Saved');
      return deck;
    },
    async deleteDeck(id) {
      const d = this.deck(id);
      if (!d) return;
      if (d.photoId) { await C.db.del('photos', d.photoId); C.forgetPhoto(d.photoId); }
      this.decks = this.decks.filter((x) => x.id !== id);
      await C.db.del('decks', id);
      // Detach from journal entries but keep the entries themselves.
      for (const e of this.journal) {
        if ((e.deckIds || []).includes(id)) {
          e.deckIds = e.deckIds.filter((x) => x !== id);
          e.deletedDeckNames = C.uniq([...(e.deletedDeckNames || []), d.name]);
          await C.db.put('journal', C.clone(e));
        }
      }
      // Remove pairing references
      for (const other of this.decks) {
        if ((other.pairings || []).some((p) => p.deckId === id)) {
          other.pairings = other.pairings.filter((p) => p.deckId !== id);
          await C.db.put('decks', C.clone(other));
        }
      }
    },

    async saveEntry(entry, opts) {
      entry.updatedAt = C.now();
      if (!this.entry(entry.id)) this.journal.push(entry);
      C.markSaving();
      await C.db.put('journal', C.clone(entry));
      C.markSaved();
      if (!opts || !opts.silent) C.toast('Saved');
      return entry;
    },
    async deleteEntry(id) {
      const e = this.entry(id);
      if (!e) return;
      for (const pid of e.photoIds || []) { await C.db.del('photos', pid); C.forgetPhoto(pid); }
      this.journal = this.journal.filter((x) => x.id !== id);
      await C.db.del('journal', id);
      // Remove discoveries that came from this entry
      for (const d of this.decks) {
        const before = (d.discoveries || []).length;
        d.discoveries = (d.discoveries || []).filter((x) => x.entryId !== id);
        if (d.discoveries.length !== before) await C.db.put('decks', C.clone(d));
      }
    },

    async saveSettings(opts) {
      await C.db.put('meta', C.clone(this.settings));
      if (opts && opts.toast) C.toast('Saved');
    },

    allTags() {
      const t = new Set(this.settings.tags || []);
      this.decks.forEach((d) => (d.tags || []).forEach((x) => t.add(x)));
      this.journal.forEach((e) => (e.tags || []).forEach((x) => t.add(x)));
      return Array.from(t).sort((a, b) => a.localeCompare(b));
    },

    nextCatalogNo() {
      const used = this.decks.filter((d) => !d.sample).map((d) => d.catalogNo || 0);
      const n = Math.max(this.settings.nextCatalogNo || 1, (used.length ? Math.max(...used) : 0) + 1);
      this.settings.nextCatalogNo = n + 1;
      this.saveSettings();
      return n;
    }
  };
})();
