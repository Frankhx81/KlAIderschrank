/* App-Version 1.8.18 */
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
  const STORAGE_STATE = 'klaiderschrank_state';
  const STORAGE_SINCE = 'klaiderschrank_seit';
  const STORAGE_SUGGESTIONS = 'klaiderschrank_vorschlaege';

  // Diese Felder gehören dem Nutzer. Der Katalog darf sie beim Laden nicht überschreiben.
  const USER_FIELDS = ['status', 'bewertung', 'preis'];

  // Diese Angaben sind geschätzt oder abgelesen. Der Nutzer kann sie korrigieren,
  // seine Korrektur hat Vorrang vor dem Katalog, auch nach dessen Aktualisierung.
  const CORRECTABLE = {
    name: 'text', kategorie: 'kategorie', farbe: 'text', farbe2: 'text', muster: 'text',
    foermlichkeit: 'stufe', waerme: 'stufe', regenfest: 'ja_nein', marke: 'text', groesse: 'text',
    foto_falsch: 'ja_nein', hinweis: 'text', ansicht_von: 'teil',
  };

  // Vor jeder Änderung wird der vorherige Nutzerstand gesichert
  const BACKUP_PREFIX = 'kleiderschrank-backup-';
  const MAX_BACKUPS = 3;

  const STATUSES = ['verfuegbar', 'waesche', 'weg', 'verkaufen', 'inseriert', 'verkauft'];

  const OCCASIONS = ['buero', 'homeoffice', 'freizeit', 'ausgehen', 'sport'];
  const LOOK_SLOTS = ['oberteil', 'hose', 'schuh', 'jacke', 'krawatte'];

  const REQUIRED_FIELDS = ['id', 'kategorie', 'name', 'bild'];

  // Auswahl in der Anamnese: jede Farbe steht für mehrere Katalogfarben
  const FAVOURITE_COLORS = [
    { key: 'schwarz', label: 'Schwarz', farben: ['schwarz'] },
    { key: 'grau',    label: 'Grau',    farben: ['grau', 'hellgrau', 'dunkelgrau', 'silber', 'silbergrau', 'graublau', 'blaugrau', 'anthrazit'] },
    { key: 'weiss',   label: 'Weiß',    farben: ['weiß'] },
    { key: 'beige',   label: 'Beige',   farben: ['beige', 'hellbeige', 'khaki'] },
    { key: 'braun',   label: 'Braun',   farben: ['braun', 'dunkelbraun', 'cognac', 'graubraun'] },
    { key: 'navy',    label: 'Navy',    farben: ['navy', 'dunkelblau'] },
    { key: 'blau',    label: 'Blau',    farben: ['blau', 'hellblau', 'petrol', 'graublau', 'blaugrau', 'türkis'] },
    { key: 'gruen',   label: 'Grün',    farben: ['grün', 'oliv', 'grünblau', 'khaki'] },
    { key: 'rot',     label: 'Rot',     farben: ['rot', 'coral'] },
    { key: 'rosa',    label: 'Rosa',    farben: ['rosa', 'lachs', 'flieder', 'lila'] },
    { key: 'orange',  label: 'Orange',  farben: ['orange', 'coral'] },
    { key: 'gelb',    label: 'Gelb',    farben: ['gelb', 'gold'] },
  ];

  let garments = [];
  let catalog = new Map(); // Katalogwerte ohne Nutzerstand, je id
  let profile = null;
  let wearHistory = [];
  let userState = {}; // { [id]: { status, bewertung, preis, korrektur: { Feld: Wert } } }
  let appFeedback = ''; // freier Text zur App
  let lookFeedback = {}; // { 'Oberteil-id|Hosen-id': 1 (gefällt) oder -1 (nicht mein Fall) }

  let plan = {}; // { 'JJJJ-MM-TT': { anlass, look: { Slot: id } oder null } }
  let events = []; // besondere Anlässe: [{ id, art, name, datum, look }]
  // Vorschläge aus einer Bildprüfung. Sie gelten erst, wenn der Nutzer sie annimmt.
  const NO_SUGGESTIONS = { stand: '', teile: {}, bilder: {}, stil: {} };

  // Stilprofil eines Teils: fachliche Einschätzung aus der Bildprüfung, steuert nur die Vorschläge
  const STYLE_USES = { business: 'Business', executive: 'Executive Casual', premium: 'Premium Casual', freizeit: 'Freizeit', reise: 'Reise', sport: 'Sport' };
  const STYLE_ONLY = { tracht: 'Tracht', weihnachten: 'Weihnachten', verein: 'Verein und Stadion', nacht: 'die Nacht', abend: 'große Abendanlässe' };
  const STYLE_SEASONS = { ganz: 'ganzjährig', sommer: 'Sommer', winter: 'Winter', 'übergang': 'Übergangszeit' };
  const STYLE_ROLES = { basis: 'Basisteil', akzent: 'Akzent', statement: 'Blickfang' };
  let suggestions = NO_SUGGESTIONS;
  let checked = {}; // { [id]: Stand der Vorschläge, über die der Nutzer schon entschieden hat }

  let lastState = null; // zuletzt gelesener oder geschriebener Nutzerstand als Text
  let liking = null; // gelernte Vorlieben je Stilrichtung, wird nach jeder Änderung neu berechnet
  let trips = []; // Reisen: [{ id, name, von, bis, groesse, sport, wetter, anlass, looks, gepackt }]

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
    socken:         { waerme: 2, foermlichkeit: 1, regenfest: false },
    schlafanzug:    { waerme: 2, foermlichkeit: 1, regenfest: false },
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
    zubehoer: ['guertel', 'krawatte', 'muetze', 'schal', 'hut', 'handschuh', 'hosentraeger', 'manschettenknopf', 'einstecktuch', 'skitasche', 'socken', 'schlafanzug'],
  };

  /**
   * Kleidung aus JSON laden (lokal oder Datei) und den gespeicherten
   * Nutzerstand (Status, Bewertung, Tragehistorie) darüberlegen.
   * Gibt die Anzahl geladener Teile zurück.
   */
  async function load(url) {
    const migrated = loadUserState();
    [garments, suggestions] = await Promise.all([loadCatalog(url || 'kleidung.json', migrated), loadSuggestions()]);
    garments.forEach(g => {
      g.gross = suggestions.gross?.includes(g.id) || false;
      if (suggestions.bilder[g.id]) {
        g.katalogBild = g.bild;
        g.bild = suggestions.bilder[g.id];
      }
    });
    garments.forEach(setStyle);
    catalog = new Map(garments.map(g => [g.id, { ...g }]));
    applyUserState();
    liking = null;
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
    const stored = validateCatalog(readJson(STORAGE_KEY) || []);
    if (stored.length) {
      // Ältere Versionen haben die Tragezähler mitgespeichert; sie stehen auch in der Historie.
      return migrated
        ? stored.map(g => ({ ...g, zuletzt_getragen: '', anzahl_getragen: 0 }))
        : stored;
    }

    // Letzter Fallback: Demo-Daten
    return getDemoData();
  }

  /** Mitgelieferte und selbst eingelesene Vorschläge: Der neuere Stand zählt. Bilder gibt es nur mitgeliefert. */
  async function loadSuggestions() {
    let served = NO_SUGGESTIONS;
    try {
      const res = await fetch('vorschlaege.json', { cache: 'no-cache' });
      if (res.ok) served = readSuggestions(await res.json());
    } catch (e) {
      console.warn('Keine Vorschläge geladen:', e);
    }
    let own = NO_SUGGESTIONS;
    try { own = readSuggestions(readJson(STORAGE_SUGGESTIONS)); } catch (e) { /* nichts eingelesen */ }
    return { ...(own.stand > served.stand ? own : served), bilder: served.bilder, gross: served.gross };
  }

  /** Prüft eine Vorschlagsdatei und lässt nur bekannte, gültige Angaben übrig. */
  function readSuggestions(raw) {
    if (!raw || raw.art !== 'klaiderschrank-vorschlaege' || typeof raw.stand !== 'string') throw new Error('Diese Datei enthält keine Vorschläge für den KlAIderschrank.');
    const teile = {};
    Object.entries(raw.teile || {}).forEach(([id, entry]) => {
      const werte = cleanCorrection(entry && entry.werte);
      if (Object.keys(werte).length) teile[id] = { werte, unsicher: Array.isArray(entry.unsicher) ? entry.unsicher : [] };
    });
    const bilder = Object.fromEntries(Object.entries(raw.bilder || {}).filter(([, path]) => /^bilder-neu\/[\w-]+\.webp$/.test(path)));
    const stil = Object.fromEntries(Object.entries(raw.stil || {}).map(([id, entry]) => [id, cleanStyle(entry)]).filter(([, entry]) => entry));
    // Erst nach Freigabe enthält die mitgelieferte Datei die IDs mit gross/<Dateiname>.
    const gross = Array.isArray(raw.gross) ? raw.gross.filter(id => typeof id === 'string') : [];
    return { stand: raw.stand, teile, bilder, stil, gross };
  }

  function cleanStyle(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const known = (list, value) => (Object.hasOwn(list, value) ? value : '');
    const clean = {
      einsatz: (Array.isArray(raw.einsatz) ? raw.einsatz : []).filter(use => known(STYLE_USES, use)),
      nur: known(STYLE_ONLY, raw.nur),
      rolle: known(STYLE_ROLES, raw.rolle) || 'basis',
      saison: known(STYLE_SEASONS, raw.saison) || 'ganz',
      kommentar: typeof raw.kommentar === 'string' ? raw.kommentar.trim().slice(0, 300) : '',
    };
    return clean.einsatz.length || clean.nur ? clean : null;
  }

  function setStyle(g) {
    if (suggestions.stil[g.id]) g.stil = suggestions.stil[g.id];
    else delete g.stil;
  }

  /** Übernimmt eine mit readSuggestions geprüfte Datei. Gibt die Zahl der offenen Vorschläge zurück. */
  function importSuggestions(next) {
    suggestions = { ...next, bilder: suggestions.bilder };
    catalog.forEach(setStyle);
    recalculate();
    try {
      localStorage.setItem(STORAGE_SUGGESTIONS, JSON.stringify({ art: 'klaiderschrank-vorschlaege', stand: next.stand, teile: next.teile, stil: next.stil }));
    } catch (e) {
      reportStorageError(e);
    }
    return getSuggestions().length;
  }

  /** Offene Vorschläge. Was der Nutzer selbst korrigiert hat, wird nicht noch einmal angefasst. */
  function getSuggestions() {
    return garments.filter(g => suggestions.teile[g.id] && checked[g.id] !== suggestions.stand).map(g => {
      const { werte, unsicher } = suggestions.teile[g.id];
      const own = (userState[g.id] && userState[g.id].korrektur) || {};
      return {
        id: g.id,
        aenderungen: Object.entries(werte)
          .filter(([feld, neu]) => !(feld in own) && (g[feld] || '') !== (neu || ''))
          .filter(([feld, neu]) => feld !== 'ansicht_von' || (neu !== g.id && getById(neu)))
          .map(([feld, neu]) => ({ feld, alt: g[feld] ?? null, neu, unsicher: unsicher.includes(feld) })),
      };
    }).filter(entry => entry.aenderungen.length);
  }

  /** Nimmt Vorschläge an oder lehnt sie ab, mit einem Speichervorgang. Gibt den Stand davor für undoDecision zurück. */
  function decideSuggestions(ids, accept) {
    const before = JSON.stringify({ userState, checked });
    getSuggestions().filter(entry => ids.includes(entry.id)).forEach(({ id, aenderungen }) => {
      if (accept) {
        const own = (userState[id] && userState[id].korrektur) || {};
        storeCorrection(id, { ...own, ...Object.fromEntries(aenderungen.map(({ feld, neu }) => [feld, neu])) });
      }
      checked[id] = suggestions.stand;
    });
    recalculate();
    save();
    return before;
  }

  function undoDecision(before) {
    ({ userState, checked } = JSON.parse(before));
    recalculate();
    save();
  }

  function cacheCatalog(data) {
    const valid = validateCatalog(data);
    if (data.length && !valid.length) throw new Error('Katalog enthält keine gültigen Teile');
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(valid));
    } catch (e) {
      console.warn('Katalog konnte nicht zwischengespeichert werden:', e);
    }
    return valid;
  }

  /** Lässt fehlerhafte Einträge weg und meldet sie, damit ein einzelner Fehler nicht die App stoppt. */
  function validateCatalog(data) {
    if (!Array.isArray(data)) throw new Error('Katalog ist kein Array');
    const ids = new Set();
    return data.filter((item, index) => {
      const missing = REQUIRED_FIELDS.filter(f => !item || typeof item[f] !== 'string' || !item[f].trim());
      if (missing.length) {
        console.warn(`Katalogeintrag ${index} (${(item && item.id) || 'ohne id'}) übersprungen, es fehlt: ${missing.join(', ')}`);
        return false;
      }
      if (ids.has(item.id)) {
        console.warn(`Katalogeintrag ${index} übersprungen, id ${item.id} ist doppelt`);
        return false;
      }
      ids.add(item.id);
      return true;
    }).map(item => {
      const defaults = getDefaults(item.kategorie);
      return {
        ...item,
        status: item.status || 'verfuegbar',
        foermlichkeit: toLevel(item.foermlichkeit, defaults.foermlichkeit),
        waerme: toLevel(item.waerme, defaults.waerme),
        bewertung: toLevel(item.bewertung, 0),
      };
    });
  }

  function toLevel(value, fallback) {
    return Number.isFinite(value) ? Math.max(0, Math.min(5, Math.round(value))) : fallback;
  }

  function readRaw(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  /**
   * Übernimmt, was ein zweites Fenster inzwischen gespeichert hat. Sonst würde
   * dieses Fenster beim nächsten Speichern dessen Änderungen überschreiben.
   */
  function syncState() {
    profile = null;
    const raw = readRaw(STORAGE_STATE);
    if (!raw || raw === lastState) return false;
    const state = readJson(STORAGE_STATE);
    if (!state) return false;
    lastState = raw;
    setUserState(state);
    recalculate();
    return true;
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
    appFeedback = state && typeof state.appFeedback === 'string' ? state.appFeedback : '';
    lookFeedback = state && state.lookFeedback && typeof state.lookFeedback === 'object' ? state.lookFeedback : {};
    checked = cleanChecked(state && state.geprueft);
    ({ plan, events, trips } = cleanPlanung(state));
  }

  function cleanChecked(raw) {
    return Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(([, stand]) => typeof stand === 'string'));
  }

  /** Liest den Nutzerstand. Gibt true zurück, wenn er aus dem alten Format übernommen wurde. */
  function loadUserState() {
    const state = readJson(STORAGE_STATE);
    lastState = readRaw(STORAGE_STATE);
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
      if (!byId.has(id)) return;
      const { korrektur, ...rest } = own;
      Object.assign(byId.get(id), cleanCorrection(korrektur), rest);
    });
    wearHistory.forEach(event => {
      const g = byId.get(event.garmentId);
      if (g) countWear(g, event.date);
    });
  }

  /** Rechnet alle Teile neu aus Katalog und Nutzerstand. Die Objekte bleiben dieselben. */
  function recalculate() {
    liking = null;
    garments.forEach(g => {
      const base = catalog.get(g.id);
      Object.keys(g).forEach(field => delete g[field]);
      Object.assign(g, base);
    });
    applyUserState();
  }

  function countWear(g, date) {
    g.anzahl_getragen = (g.anzahl_getragen || 0) + 1;
    if (!g.zuletzt_getragen || date > g.zuletzt_getragen) g.zuletzt_getragen = date;
  }

  /** Gibt false zurück, wenn der Browser nicht speichern konnte. */
  function save() {
    liking = null;
    const next = JSON.stringify({ version: 1, items: userState, wearHistory, lookFeedback, appFeedback, plan, events, trips, geprueft: checked });
    let previous;
    try {
      previous = localStorage.getItem(STORAGE_STATE);
      if (previous === next) return true;
      localStorage.setItem(STORAGE_STATE, next);
      lastState = next;
    } catch (e) {
      reportStorageError(e);
      return false;
    }
    if (previous) writeBackup(previous);
    return true;
  }

  /** Die App zeigt dann einen Hinweis, sonst gehen Eingaben unbemerkt verloren. */
  function reportStorageError(e) {
    console.warn('Speichern fehlgeschlagen:', e);
    document.dispatchEvent(new CustomEvent('speicherfehler'));
  }

  /** Seit wann dieses Gerät die Daten behält. Ohne nutzbaren Speicher null. */
  function storedSince() {
    try {
      if (!localStorage.getItem(STORAGE_SINCE)) localStorage.setItem(STORAGE_SINCE, new Date().toISOString());
      return localStorage.getItem(STORAGE_SINCE);
    } catch (e) {
      return null;
    }
  }

  /** Schlüssel der Sicherungen, älteste zuerst. */
  function backupKeys() {
    return Object.keys(localStorage)
      .filter(key => key.startsWith(BACKUP_PREFIX))
      .sort((a, b) => Number(a.slice(BACKUP_PREFIX.length)) - Number(b.slice(BACKUP_PREFIX.length)));
  }

  function writeBackup(previous) {
    try {
      const keys = backupKeys();
      const last = keys.length ? Number(keys[keys.length - 1].slice(BACKUP_PREFIX.length)) : 0;
      localStorage.setItem(BACKUP_PREFIX + Math.max(Date.now(), last + 1), previous);
      backupKeys().slice(0, -MAX_BACKUPS).forEach(key => localStorage.removeItem(key));
    } catch (e) {
      console.warn('Sicherung fehlgeschlagen:', e);
    }
  }

  /** Heutiges Datum in Ortszeit, auf Wunsch `offset` Tage später (toISOString liefert kurz nach Mitternacht noch den Vortag). */
  function today(offset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  /** Volle Kalendertage seit einem Datum (JJJJ-MM-TT), ohne Datum Infinity. */
  function daysSince(date) {
    if (!date) return Infinity;
    return Math.round((new Date(`${today()}T12:00`) - new Date(`${date}T12:00`)) / 86400000);
  }

  function getAll() {
    return garments;
  }

  function getById(id) {
    return garments.find(g => g.id === id);
  }

  /** Weiteres Foto eines anderen Teils, zum Beispiel die Rückseite. Zeigen zwei aufeinander, bleiben beide sichtbar. */
  function isView(g) {
    const main = g.ansicht_von && g.ansicht_von !== g.id && getById(g.ansicht_von);
    return !!main && !main.ansicht_von;
  }

  /** Die weiteren Fotos eines Teils. */
  function getViews(id) {
    return garments.filter(g => g.ansicht_von === id && isView(g));
  }

  /** Jedes Kleidungsstück einmal, ohne weitere Fotos. */
  function getPieces() {
    return garments.filter(g => !isView(g));
  }

  function getByFilter(filterKey) {
    const pieces = getPieces();
    if (filterKey === 'alle') return pieces;
    if (filterKey === 'waesche') return pieces.filter(g => g.status === 'waesche');
    const cats = CATEGORY_GROUPS[filterKey] || [filterKey];
    return pieces.filter(g => cats.includes(g.kategorie));
  }

  function getAvailable() {
    return getPieces().filter(g => g.status === 'verfuegbar');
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

  /** Ändert ein oder mehrere Teile mit einem einzigen Speichervorgang. */
  function update(ids, changes) {
    const items = [].concat(ids).map(getById).filter(Boolean);
    if (!items.length) return false;
    const previous = items.map(g => ({ garment: g, fields: { ...g }, state: userState[g.id] }));
    items.forEach(g => {
      Object.assign(g, changes);
      USER_FIELDS.forEach(field => {
        if (field in changes) userState[g.id] = { ...userState[g.id], [field]: changes[field] };
      });
    });
    if (save()) return true;
    // Ein fehlgeschlagener Schreibvorgang darf keinen nur scheinbar geänderten
    // Verkaufsstatus oder Preis im aktuellen Fenster hinterlassen.
    previous.forEach(({ garment, fields, state }) => {
      Object.keys(garment).forEach(key => { if (!Object.hasOwn(fields, key)) delete garment[key]; });
      Object.assign(garment, fields);
      if (state === undefined) delete userState[garment.id];
      else userState[garment.id] = state;
    });
    return false;
  }

  /** Lässt nur bekannte Felder mit gültigen Werten übrig. */
  function cleanCorrection(raw) {
    const clean = {};
    if (!raw || typeof raw !== 'object') return clean;
    Object.entries(CORRECTABLE).forEach(([field, type]) => {
      const value = raw[field];
      if (type === 'stufe') {
        if (Number.isFinite(value)) clean[field] = toLevel(value, 0);
      } else if (type === 'ja_nein') {
        if (typeof value === 'boolean') clean[field] = value;
      } else if (typeof value === 'string') {
        const trimmed = value.trim().slice(0, 1000);
        const valid = type === 'kategorie' ? Object.hasOwn(CATEGORY_DEFAULTS, trimmed) : trimmed || field !== 'name';
        if (valid) clean[field] = trimmed;
      }
    });
    return clean;
  }

  /**
   * Speichert die Korrekturen zu einem Teil. Gemerkt wird nur, was vom
   * Katalog abweicht. Ein leeres Objekt setzt alles auf den Katalog zurück.
   * Gibt false zurück, wenn es das Teil nicht gibt oder der Browser nicht speichert.
   */
  function correct(id, values) {
    if (!catalog.has(id)) return false;
    storeCorrection(id, values);
    recalculate();
    return save();
  }

  function storeCorrection(id, values) {
    const base = catalog.get(id);
    const changed = Object.fromEntries(Object.entries(cleanCorrection(values))
      .filter(([field, value]) => (value || '') !== (base[field] || '')));

    const { korrektur, ...rest } = userState[id] || {};
    if (Object.keys(changed).length) rest.korrektur = changed;
    if (Object.keys(rest).length) userState[id] = rest;
    else delete userState[id];
  }

  /** Alle Korrekturen mit altem und neuem Wert, je Teil ein Eintrag. */
  function getCorrections() {
    return garments
      .filter(g => userState[g.id] && userState[g.id].korrektur)
      .map(g => {
        const base = catalog.get(g.id);
        return {
          id: g.id,
          name: base.name,
          aenderungen: Object.entries(cleanCorrection(userState[g.id].korrektur))
            .map(([feld, neu]) => ({ feld, alt: base[feld] ?? null, neu })),
        };
      });
  }

  function getAppFeedback() {
    return appFeedback;
  }

  function setAppFeedback(value) {
    appFeedback = value.trim();
    save();
  }

  /** Vermerkt ein oder mehrere Teile als getragen. Je Teil und Tag zählt nur ein Eintrag. */
  function markWorn(ids, date = today()) {
    const added = [].concat(ids).filter(id => {
      const g = getById(id);
      if (!g || wearHistory.some(event => event.garmentId === id && event.date === date)) return false;
      countWear(g, date);
      wearHistory.push({ id: `${date}:${id}`, garmentId: id, date });
      return true;
    });
    if (added.length) save();
    return added.length > 0;
  }

  /** Nimmt einen Trageeintrag zurück, zum Beispiel nach versehentlichem Tippen. */
  function unmarkWorn(ids, date = today()) {
    wearHistory = wearHistory.filter(event => event.date !== date || !ids.includes(event.garmentId));
    recalculate();
    save();
  }

  // Feedback gilt für die Kombination aus Oberteil und Hose, sie prägt den Look am stärksten
  function getLookFeedback(topId, pantsId) {
    return lookFeedback[`${topId}|${pantsId}`] || 0;
  }

  /** 1 = gefällt, -1 = nicht mein Fall, 0 = Feedback löschen. */
  function setLookFeedback(topId, pantsId, value) {
    const key = `${topId}|${pantsId}`;
    if (value) lookFeedback[key] = value;
    else delete lookFeedback[key];
    save();
  }

  function getLikedLooks() {
    return Object.keys(lookFeedback).filter(key => lookFeedback[key] === 1).map(key => key.split('|'));
  }

  /** Was der Nutzer zu einem Teil gezeigt hat: Sterne, Tragen und Look-Urteile. 0 = noch nichts. */
  function signal(g) {
    const looks = Object.entries(lookFeedback).reduce((sum, [key, value]) => sum + (key.split('|').includes(g.id) ? value : 0), 0);
    return (g.bewertung ? g.bewertung - 3 : 0) + Math.min(g.anzahl_getragen || 0, 4) / 2 + Math.max(-2, Math.min(2, looks));
  }

  /**
   * Stil-DNA: wofür der Schrank taugt und was der Nutzer davon wirklich mag.
   * `gern` gibt es erst ab drei Teilen einer Richtung mit eigenem Urteil, sonst null.
   */
  function getStyleProfile() {
    const pieces = getPieces().filter(g => g.stil && !g.stil.nur && ['verfuegbar', 'waesche'].includes(g.status));
    const judged = pieces.map(g => [g, signal(g)]).filter(([, value]) => value);
    return {
      teile: pieces.length,
      beurteilt: judged.length,
      richtungen: Object.entries(STYLE_USES).map(([key, label]) => {
        const values = judged.filter(([g]) => g.stil.einsatz.includes(key)).map(([, value]) => value);
        return {
          key,
          label,
          anzahl: pieces.filter(g => g.stil.einsatz.includes(key)).length,
          gern: values.length >= 3 ? values.reduce((a, b) => a + b, 0) / values.length : null,
        };
      }),
      farben: FAVOURITE_COLORS
        .map(c => ({ key: c.key, label: c.label, anzahl: pieces.filter(g => c.farben.includes((g.farbe || '').toLowerCase())).length }))
        .sort((a, b) => b.anzahl - a.anzahl),
    };
  }

  /** Gelernter Zuschlag oder Abzug für ein Teil, höchstens 2 Punkte. */
  function getLiking(g) {
    if (!g.stil) return 0;
    if (!liking) liking = Object.fromEntries(getStyleProfile().richtungen.filter(r => r.gern !== null).map(r => [r.key, Math.max(-2, Math.min(2, r.gern))]));
    const values = g.stil.einsatz.filter(use => use in liking).map(use => liking[use]);
    return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  }

  /** Lässt nur gültige Einträge von Wochenplanung, besonderen Anlässen und Reisen übrig. */
  function cleanPlanung(raw) {
    const isDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
    const cleanLook = look => {
      const slots = Object.entries(look || {}).filter(([slot, id]) => LOOK_SLOTS.includes(slot) && typeof id === 'string');
      return slots.length ? Object.fromEntries(slots) : null;
    };
    return {
      plan: Object.fromEntries(Object.entries((raw && raw.plan) || {})
        .filter(([date, day]) => isDate(date) && day && OCCASIONS.includes(day.anlass))
        .map(([date, day]) => [date, { anlass: day.anlass, look: cleanLook(day.look) }])),
      events: (raw && Array.isArray(raw.events) ? raw.events : [])
        .filter(event => event && typeof event.id === 'string' && isDate(event.datum))
        .map(event => ({
          id: event.id,
          art: String(event.art || ''),
          name: String(event.name || '').trim().slice(0, 60),
          datum: event.datum,
          look: cleanLook(event.look),
        })),
      trips: (raw && Array.isArray(raw.trips) ? raw.trips : [])
        .filter(trip => trip && typeof trip.id === 'string' && isDate(trip.von) && isDate(trip.bis) && trip.von <= trip.bis && OCCASIONS.includes(trip.anlass))
        .map(trip => ({
          id: trip.id,
          name: String(trip.name || '').trim().slice(0, 60),
          von: trip.von,
          bis: trip.bis,
          groesse: String(trip.groesse || ''),
          sport: Number.isFinite(trip.sport) ? Math.max(0, Math.min(90, trip.sport)) : 0, // Anteil am Platz in Prozent
          wetter: String(trip.wetter || ''),
          anlass: trip.anlass,
          looks: (Array.isArray(trip.looks) ? trip.looks : []).map(cleanLook).filter(Boolean),
          gepackt: (Array.isArray(trip.gepackt) ? trip.gepackt : []).filter(key => typeof key === 'string'),
        })),
    };
  }

  /** Kopie von Wochenplan, Anlässen und Reisen. Änderungen gelten erst mit setPlanung. */
  function getPlanung() {
    return cleanPlanung({ plan, events, trips });
  }

  /** Speichert Wochenplan, Anlässe und Reisen. Vergangene Tage fallen aus dem Wochenplan. */
  function setPlanung(planung) {
    ({ plan, events, trips } = cleanPlanung(planung));
    Object.keys(plan).filter(date => date < today()).forEach(date => delete plan[date]);
    save();
  }

  /** Die letzten Tragetermine eines Teils, neueste zuerst. */
  function getWearDates(id, limit = 5) {
    return wearHistory
      .filter(event => event.garmentId === id)
      .map(event => event.date)
      .sort()
      .reverse()
      .slice(0, limit);
  }

  function getWearHistory() {
    return wearHistory.slice();
  }

  function exportState() {
    return JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      garments,
      items: userState,
      profile: getProfile(),
      wearHistory,
      lookFeedback,
      appFeedback,
      plan,
      events,
      trips,
      geprueft: checked,
      korrekturen: getCorrections(), // zum Übernehmen in den Katalog
    }, null, 2);
  }

  /** Prüft eine Exportdatei und gibt nur bekannte, gültige Angaben zurück. */
  function readExport(text) {
    let raw = null;
    try { raw = JSON.parse(text); } catch (e) { /* Meldung folgt unten */ }
    if (!raw || raw.version !== 1 || !Array.isArray(raw.garments) || !Array.isArray(raw.wearHistory)) {
      throw new Error('Diese Datei ist kein Export aus dem KlAIderschrank.');
    }

    // Exporte der Version 1.0 enthalten nur die fertigen Teile. Eigene Angabe ist, was vom Katalog abweicht.
    const own = raw.items && typeof raw.items === 'object' ? Object.entries(raw.items) : raw.garments
      .filter(g => g && catalog.has(g.id))
      .map(g => [g.id, Object.fromEntries(USER_FIELDS
        .filter(field => (g[field] || '') !== (catalog.get(g.id)[field] || ''))
        .map(field => [field, g[field]]))]);

    const items = {};
    own.forEach(([id, value]) => {
      const clean = {};
      if (value && STATUSES.includes(value.status)) clean.status = value.status;
      if (value && Number.isFinite(value.bewertung)) clean.bewertung = toLevel(value.bewertung, 0);
      if (value && typeof value.preis === 'string') clean.preis = value.preis;
      const korrektur = cleanCorrection(value && value.korrektur);
      if (Object.keys(korrektur).length) clean.korrektur = korrektur;
      if (Object.keys(clean).length) items[id] = clean;
    });

    const worn = new Map(); // je Teil und Tag nur ein Eintrag
    raw.wearHistory.forEach(event => {
      if (!event || typeof event.garmentId !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(event.date)) return;
      const id = `${event.date}:${event.garmentId}`;
      worn.set(id, { id, garmentId: event.garmentId, date: event.date });
    });

    return {
      exportedAt: raw.exportedAt,
      items,
      wearHistory: [...worn.values()],
      lookFeedback: Object.fromEntries(Object.entries(raw.lookFeedback || {})
        .filter(([key, value]) => key.includes('|') && [1, -1].includes(value))),
      appFeedback: typeof raw.appFeedback === 'string' ? raw.appFeedback : '',
      profile: raw.profile,
      geprueft: cleanChecked(raw.geprueft),
      ...cleanPlanung(raw),
    };
  }

  /** Ersetzt den Nutzerstand durch einen mit readExport geprüften Export. */
  function importState(state) {
    setUserState(state);
    recalculate();
    save();
    if (state.profile) saveProfile(state.profile);
  }

  /** Setzt den Nutzerstand auf die jüngste Sicherung zurück. */
  async function restoreBackup() {
    const backup = readJson(backupKeys().pop());
    if (!backup || !backup.items) return false;
    setUserState(backup);
    save();
    await load();
    return true;
  }

  /** Aussortierte und mit einem Stern bewertete Teile, am längsten nicht getragene zuerst. */
  function getSellCandidates() {
    return garments
      .filter(g => ['weg', 'verkaufen', 'inseriert', 'verkauft'].includes(g.status) || g.bewertung === 1)
      .sort((a, b) =>
        (a.zuletzt_getragen || '').localeCompare(b.zuletzt_getragen || '') ||
        a.name.localeCompare(b.name, 'de'));
  }

  function keep(id) {
    const g = getById(id);
    if (!g) return false;
    const changes = { status: 'verfuegbar' };
    if (g.bewertung === 1) changes.bewertung = 0; // sonst bliebe das Teil auf der Verkaufsliste
    return update(id, changes);
  }

  // Gerätebezogene Anzeigeoptionen bleiben unabhängig vom Stilprofil.
  function getPreference(key) {
    return readJson('klaiderschrank_ui_' + key);
  }

  function setPreference(key, value) {
    try { localStorage.setItem('klaiderschrank_ui_' + key, JSON.stringify(value)); }
    catch (e) { document.dispatchEvent(new Event('speicherfehler')); }
  }

  // Profil (Anamnese)
  function getProfile() {
    if (!profile) profile = normalizeProfile(readJson(STORAGE_PROFILE));
    return profile;
  }

  /** Übernimmt auch Profile der ersten Version (Freitextfarben, Feld "style"). */
  function normalizeProfile(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const oldStyles = { business: 'elegant', smart_casual: 'casual', casual: 'casual' };
    const words = Array.isArray(raw.lieblingsfarben)
      ? raw.lieblingsfarben
      : String(raw.lieblingsfarben || '').toLowerCase().split(/[,;\s]+/);
    return {
      stil: raw.stil || oldStyles[raw.style] || 'casual',
      lieblingsfarben: FAVOURITE_COLORS
        .filter(c => words.includes(c.key) || words.includes(c.label.toLowerCase()) || words.includes(c.farben[0]))
        .map(c => c.key),
    };
  }

  function saveProfile(p) {
    profile = normalizeProfile(p);
    try {
      localStorage.setItem(STORAGE_PROFILE, JSON.stringify(profile));
    } catch (e) {
      reportStorageError(e);
    }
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
    syncState,
    today,
    daysSince,
    getAll,
    getById,
    getPieces,
    getViews,
    readSuggestions,
    importSuggestions,
    getSuggestions,
    decideSuggestions,
    undoDecision,
    getByFilter,
    getAvailable,
    search,
    update,
    correct,
    getCorrections,
    getAppFeedback,
    setAppFeedback,
    markWorn,
    unmarkWorn,
    getLookFeedback,
    setLookFeedback,
    getLikedLooks,
    getStyleProfile,
    getLiking,
    getPlanung,
    setPlanung,
    storedSince,
    getWearDates,
    getSellCandidates,
    keep,
    getWearHistory,
    exportState,
    readExport,
    importState,
    restoreBackup,
    getPreference, setPreference,
    getProfile,
    saveProfile,
    getDefaults,
    CATEGORY_GROUPS,
    CATEGORY_DEFAULTS,
    FAVOURITE_COLORS,
    STYLE_USES,
    STYLE_ONLY,
    STYLE_SEASONS,
    STYLE_ROLES,
  };
})();
