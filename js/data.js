/**
 * KlAIderschrank – Datenverwaltung
 *
 * Lädt kleidung.json und verwaltet den lokalen Zustand.
 * Später: Anbindung an das private GitHub-Repository.
 */

const KAData = (() => {
  const STORAGE_KEY = 'klaiderschrank_data';
  const STORAGE_PROFILE = 'klaiderschrank_profile';
  const STORAGE_HISTORY = 'klaiderschrank_history';
  const STORAGE_BACKUP = 'klaiderschrank_backup';
  const STORAGE_STATE = 'klaiderschrank_state';

  // Diese Felder gehören dem Nutzer. Der Katalog darf sie beim Laden nicht überschreiben.
  const USER_FIELDS = ['status', 'bewertung'];

  let garments = [];
  let profile = null;
  let wearHistory = [];
  let userState = {}; // { [id]: { status, bewertung } }

  // Kategorien mit Standardwerten
  const CATEGORY_DEFAULTS = {
    // Oberkörper
    sakko:          { waerme: 3, foermlichkeit: 4, regenfest: false },
    hemd:           { waerme: 2, foermlichkeit: 4, regenfest: false },
    tshirt:         { waerme: 1, foermlichkeit: 1, regenfest: false },
    polo:           { waerme: 1, foermlichkeit: 2, regenfest: false },
    longsleeve:     { waerme: 2, foermlichkeit: 1, regenfest: false },
    pullover:       { waerme: 3, foermlichkeit: 2, regenfest: false },
    hoodie:         { waerme: 3, foermlichkeit: 1, regenfest: false },
    sweatshirt:     { waerme: 3, foermlichkeit: 1, regenfest: false },
    strickjacke:    { waerme: 3, foermlichkeit: 2, regenfest: false },
    fleece:         { waerme: 4, foermlichkeit: 1, regenfest: false },
    weste:          { waerme: 2, foermlichkeit: 3, regenfest: false },
    tracht_weste:   { waerme: 2, foermlichkeit: 3, regenfest: false },
    // Jacken & Mäntel
    jacke:          { waerme: 4, foermlichkeit: 2, regenfest: true },
    mantel:         { waerme: 5, foermlichkeit: 4, regenfest: true },
    softshell:      { waerme: 3, foermlichkeit: 1, regenfest: true },
    regenjacke:     { waerme: 1, foermlichkeit: 1, regenfest: true },
    parka:          { waerme: 5, foermlichkeit: 2, regenfest: true },
    // Hosen
    hose:           { waerme: 2, foermlichkeit: 3, regenfest: false },
    jeans:          { waerme: 2, foermlichkeit: 2, regenfest: false },
    chino:          { waerme: 2, foermlichkeit: 3, regenfest: false },
    shorts:         { waerme: 1, foermlichkeit: 1, regenfest: false },
    jogginghose:    { waerme: 2, foermlichkeit: 1, regenfest: false },
    lederhose:      { waerme: 2, foermlichkeit: 3, regenfest: false },
    badehose:       { waerme: 0, foermlichkeit: 1, regenfest: false },
    // Schuhe
    schuh:          { waerme: 2, foermlichkeit: 3, regenfest: false },
    sneaker:        { waerme: 1, foermlichkeit: 1, regenfest: false },
    stiefel:        { waerme: 3, foermlichkeit: 3, regenfest: true },
    sandale:        { waerme: 0, foermlichkeit: 1, regenfest: false },
    boot:           { waerme: 3, foermlichkeit: 2, regenfest: true },
    // Zubehör
    guertel:        { waerme: 0, foermlichkeit: 3, regenfest: false },
    krawatte:       { waerme: 0, foermlichkeit: 5, regenfest: false },
    muetze:         { waerme: 3, foermlichkeit: 1, regenfest: false },
    schal:          { waerme: 3, foermlichkeit: 2, regenfest: false },
    hut:            { waerme: 1, foermlichkeit: 3, regenfest: false },
    hosentraeger:   { waerme: 0, foermlichkeit: 4, regenfest: false },
    manschettenknopf: { waerme: 0, foermlichkeit: 5, regenfest: false },
    einstecktuch:   { waerme: 0, foermlichkeit: 5, regenfest: false },
    // Sonstiges
    skitasche:      { waerme: 0, foermlichkeit: 1, regenfest: true },
  };

  // Kategorie-Gruppen für Filter
  const CATEGORY_GROUPS = {
    sakko:    ['sakko', 'blazer'],
    jacke:    ['jacke', 'mantel', 'weste', 'tracht_weste', 'parka', 'anorak', 'softshell', 'regenjacke'],
    hemd:     ['hemd'],
    pullover: ['pullover', 'hoodie', 'sweatshirt', 'strickjacke', 'fleece', 'cardigan'],
    tshirt:   ['tshirt', 'polo', 'longsleeve'],
    hose:     ['hose', 'jeans', 'chino', 'shorts', 'jogginghose', 'lederhose', 'badehose'],
    schuh:    ['schuh', 'sneaker', 'stiefel', 'sandale', 'slipper', 'boot'],
    zubehoer: ['guertel', 'krawatte', 'muetze', 'schal', 'hut', 'handschuh', 'hosentraeger', 'manschettenknopf', 'einstecktuch', 'skitasche'],
  };

  /**
   * Kleidung aus JSON laden (lokal oder Datei) und den gespeicherten
   * Nutzerstand (Status, Bewertung, Tragehistorie) darüberlegen.
   * Gibt die Anzahl geladener Teile zurück.
   */
  async function load(url) {
    const migrated = loadUserState();
    garments = await loadCatalog(url || 'kleidung.json', migrated);
    applyUserState();
    if (migrated) save();
    return garments.length;
  }

  async function loadCatalog(source, migrated) {
    // 1. Versuch: fetch (funktioniert mit Webserver)
    try {
      const res = await fetch(source, { cache: 'no-cache' });
      if (res.ok) return cacheCatalog(await res.json());
    } catch (e) {
      console.warn('fetch fehlgeschlagen (file://?), versuche XMLHttpRequest:', e);
    }

    // 2. Versuch: XMLHttpRequest (funktioniert auch mit file://)
    try {
      const data = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', source, true);
        xhr.onload = () => {
          if (xhr.status === 0 || xhr.status === 200) {
            try { resolve(JSON.parse(xhr.responseText)); } catch (e) { reject(e); }
          } else {
            reject(new Error('XHR Status ' + xhr.status));
          }
        };
        xhr.onerror = () => reject(new Error('XHR fehlgeschlagen'));
        xhr.send();
      });
      return cacheCatalog(data);
    } catch (e) {
      console.warn('XMLHttpRequest fehlgeschlagen:', e);
    }

    // Fallback: zuletzt geladener Katalog
    const stored = readJson(STORAGE_KEY);
    if (Array.isArray(stored)) {
      // Ältere Versionen haben die Tragezähler mitgespeichert; sie stehen auch in der Historie.
      return migrated
        ? stored.map(g => ({ ...g, zuletzt_getragen: '', anzahl_getragen: 0 }))
        : stored;
    }

    // Letzter Fallback: Demo-Daten
    return getDemoData();
  }

  function cacheCatalog(data) {
    if (!Array.isArray(data)) throw new Error('Katalog ist kein Array');
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Katalog konnte nicht zwischengespeichert werden:', e);
    }
    return data;
  }

  function readJson(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn(`${key} ist nicht lesbar:`, e);
      return null;
    }
  }

  function setUserState(state) {
    userState = state && state.items && typeof state.items === 'object' ? state.items : {};
    wearHistory = state && Array.isArray(state.wearHistory) ? state.wearHistory : [];
  }

  /** Liest den Nutzerstand. Gibt true zurück, wenn er aus dem alten Format übernommen wurde. */
  function loadUserState() {
    const state = readJson(STORAGE_STATE);
    if (state) {
      setUserState(state);
      return false;
    }
    const items = {};
    const old = readJson(STORAGE_KEY);
    if (Array.isArray(old)) {
      old.forEach(g => {
        const own = {};
        if (g.status && g.status !== 'verfuegbar') own.status = g.status;
        if (g.bewertung) own.bewertung = g.bewertung;
        if (Object.keys(own).length) items[g.id] = own;
      });
    }
    setUserState({ items, wearHistory: readJson(STORAGE_HISTORY) });
    return true;
  }

  function applyUserState() {
    const byId = new Map(garments.map(g => [g.id, g]));
    Object.entries(userState).forEach(([id, own]) => {
      if (byId.has(id)) Object.assign(byId.get(id), own);
    });
    wearHistory.forEach(event => {
      const g = byId.get(event.garmentId);
      if (g) countWear(g, event.date);
    });
  }

  function countWear(g, date) {
    g.anzahl_getragen = (g.anzahl_getragen || 0) + 1;
    if (!g.zuletzt_getragen || date > g.zuletzt_getragen) g.zuletzt_getragen = date;
  }

  function save() {
    try {
      const previous = localStorage.getItem(STORAGE_STATE);
      const next = JSON.stringify({ version: 1, items: userState, wearHistory });
      if (previous === next) return;
      if (previous) localStorage.setItem(STORAGE_BACKUP, previous);
      localStorage.setItem(STORAGE_STATE, next);
    } catch (e) {
      console.warn('Speichern fehlgeschlagen:', e);
    }
  }

  /** Heutiges Datum in Ortszeit (toISOString liefert kurz nach Mitternacht noch den Vortag). */
  function today() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function getAll() {
    return garments;
  }

  function getById(id) {
    return garments.find(g => g.id === id);
  }

  function getByFilter(filterKey) {
    if (filterKey === 'alle') return garments;
    const cats = CATEGORY_GROUPS[filterKey] || [filterKey];
    return garments.filter(g => cats.includes(g.kategorie));
  }

  function getAvailable() {
    return garments.filter(g => g.status === 'verfuegbar');
  }

  function search(query, items = garments) {
    const q = query.toLowerCase().trim();
    if (!q) return items;
    return items.filter(g =>
      (g.name && g.name.toLowerCase().includes(q)) ||
      (g.kategorie && g.kategorie.toLowerCase().includes(q)) ||
      (g.farbe && g.farbe.toLowerCase().includes(q)) ||
      (g.marke && g.marke.toLowerCase().includes(q))
    );
  }

  function update(id, changes) {
    const g = garments.find(g => g.id === id);
    if (!g) return false;
    Object.assign(g, changes);
    USER_FIELDS.forEach(field => {
      if (field in changes) userState[id] = { ...userState[id], [field]: changes[field] };
    });
    save();
    return true;
  }

  function markWorn(id, date = today(), eventId = `${date}:${id}`) {
    const g = getById(id);
    if (!g || wearHistory.some(event => event.id === eventId)) return false;
    countWear(g, date);
    wearHistory.push({ id: eventId, garmentId: id, date });
    save();
    return true;
  }

  function getWearHistory() {
    return wearHistory.slice();
  }

  function exportState() {
    return JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      garments,
      profile: getProfile(),
      wearHistory,
    }, null, 2);
  }

  /** Setzt den Nutzerstand auf den vorletzten Speicherstand zurück. */
  async function restoreBackup() {
    const backup = readJson(STORAGE_BACKUP);
    if (!backup || !backup.items) return false;
    setUserState(backup);
    save();
    await load();
    return true;
  }

  function getSellCandidates() {
    return garments.filter(g => g.status === 'weg' || g.bewertung === 1);
  }

  // Profil (Anamnese)
  function getProfile() {
    if (!profile) {
      profile = readJson(STORAGE_PROFILE);
    }
    return profile;
  }

  function saveProfile(p) {
    profile = p;
    try {
      localStorage.setItem(STORAGE_PROFILE, JSON.stringify(p));
    } catch (e) {
      console.warn('Profil konnte nicht gespeichert werden:', e);
    }
  }

  function hasProfile() {
    return !!getProfile();
  }

  // Defaults für eine Kategorie
  function getDefaults(kategorie) {
    return CATEGORY_DEFAULTS[kategorie] || { waerme: 2, foermlichkeit: 2, regenfest: false };
  }

  // Demo-Daten zum Testen
  function getDemoData() {
    return [
      { id: 'demo_01', kategorie: 'hemd', name: 'Weißes Hemd', farbe: 'weiß', farbe2: '', muster: 'uni', foermlichkeit: 4, waerme: 2, regenfest: false, groesse: 'L', marke: '', status: 'verfuegbar', zuletzt_getragen: '', anzahl_getragen: 0, bewertung: 4, bild: '' },
      { id: 'demo_02', kategorie: 'jeans', name: 'Dunkle Jeans', farbe: 'dunkelblau', farbe2: '', muster: 'uni', foermlichkeit: 2, waerme: 2, regenfest: false, groesse: '34/32', marke: '', status: 'verfuegbar', zuletzt_getragen: '', anzahl_getragen: 0, bewertung: 5, bild: '' },
      { id: 'demo_03', kategorie: 'sakko', name: 'Dunkles Sakko', farbe: 'navy', farbe2: '', muster: 'uni', foermlichkeit: 4, waerme: 3, regenfest: false, groesse: '50', marke: '', status: 'verfuegbar', zuletzt_getragen: '', anzahl_getragen: 0, bewertung: 4, bild: '' },
      { id: 'demo_04', kategorie: 'sneaker', name: 'Weiße Sneaker', farbe: 'weiß', farbe2: '', muster: 'uni', foermlichkeit: 1, waerme: 1, regenfest: false, groesse: '44', marke: '', status: 'verfuegbar', zuletzt_getragen: '', anzahl_getragen: 0, bewertung: 3, bild: '' },
      { id: 'demo_05', kategorie: 'pullover', name: 'Grauer Strickpullover', farbe: 'grau', farbe2: '', muster: 'uni', foermlichkeit: 2, waerme: 3, regenfest: false, groesse: 'L', marke: '', status: 'verfuegbar', zuletzt_getragen: '', anzahl_getragen: 0, bewertung: 4, bild: '' },
      { id: 'demo_06', kategorie: 'tshirt', name: 'Schwarzes T-Shirt', farbe: 'schwarz', farbe2: '', muster: 'uni', foermlichkeit: 1, waerme: 1, regenfest: false, groesse: 'L', marke: '', status: 'verfuegbar', zuletzt_getragen: '', anzahl_getragen: 0, bewertung: 3, bild: '' },
    ];
  }

  return {
    load,
    today,
    getAll,
    getById,
    getByFilter,
    getAvailable,
    search,
    update,
    markWorn,
    getSellCandidates,
    getWearHistory,
    exportState,
    restoreBackup,
    getProfile,
    saveProfile,
    hasProfile,
    getDefaults,
    CATEGORY_GROUPS,
  };
})();
