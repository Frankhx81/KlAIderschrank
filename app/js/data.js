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

  let garments = [];
  let profile = null;
  let wearHistory = [];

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
   * Kleidung aus JSON laden (lokal oder Datei).
   * Gibt die Anzahl geladener Teile zurück.
   */
  async function load(url) {
    loadWearHistory();
    // Standard: kleidung.json aus dem gleichen Verzeichnis
    const source = url || 'kleidung.json';

    // 1. Versuch: fetch (funktioniert mit Webserver)
    try {
      const res = await fetch(source);
      if (res.ok) {
        garments = await res.json();
        if (!Array.isArray(garments)) throw new Error('Katalog ist kein Array');
        save();
        return garments.length;
      }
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
            resolve(JSON.parse(xhr.responseText));
          } else {
            reject(new Error('XHR Status ' + xhr.status));
          }
        };
        xhr.onerror = () => reject(new Error('XHR fehlgeschlagen'));
        xhr.send();
      });
      if (!Array.isArray(data)) throw new Error('Katalog ist kein Array');
      garments = data;
      save();
      return garments.length;
    } catch (e) {
      console.warn('XMLHttpRequest fehlgeschlagen:', e);
    }

    // Fallback: LocalStorage
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        garments = JSON.parse(stored);
        if (!Array.isArray(garments)) throw new Error('Gespeicherter Katalog ist ungültig');
        return garments.length;
      }
    } catch (e) {
      console.warn('LocalStorage lesen fehlgeschlagen:', e);
    }

    // Letzter Fallback: Demo-Daten
    garments = getDemoData();
    return garments.length;
  }

  function save() {
    try {
      const previous = localStorage.getItem(STORAGE_KEY);
      if (previous) localStorage.setItem(STORAGE_BACKUP, previous);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(garments));
    } catch (e) {
      console.warn('Speichern fehlgeschlagen:', e);
    }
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

  function search(query) {
    const q = query.toLowerCase().trim();
    if (!q) return garments;
    return garments.filter(g =>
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
    save();
    return true;
  }

  function markWorn(id) {
    const date = arguments[1] || new Date().toISOString().slice(0, 10);
    const eventId = arguments[2] || `${date}:${id}`;
    const g = getById(id);
    if (!g || wearHistory.some(event => event.id === eventId)) return false;
    g.zuletzt_getragen = date;
    g.anzahl_getragen = (g.anzahl_getragen || 0) + 1;
    wearHistory.push({ id: eventId, garmentId: id, date });
    try { localStorage.setItem(STORAGE_HISTORY, JSON.stringify(wearHistory)); } catch (e) { console.warn('Tragehistorie konnte nicht gespeichert werden:', e); }
    save();
    return true;
  }

  function loadWearHistory() {
    try {
      const stored = localStorage.getItem(STORAGE_HISTORY);
      wearHistory = stored ? JSON.parse(stored) : [];
      if (!Array.isArray(wearHistory)) wearHistory = [];
    } catch (e) {
      wearHistory = [];
    }
  }

  function getWearHistory() {
    return wearHistory.slice();
  }

  function exportState() {
    return JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      garments,
      profile,
      wearHistory,
    }, null, 2);
  }

  function restoreBackup() {
    try {
      const backup = localStorage.getItem(STORAGE_BACKUP);
      if (!backup) return false;
      const restored = JSON.parse(backup);
      if (!Array.isArray(restored) || !restored.length) return false;
      garments = restored;
      save();
      return true;
    } catch (e) {
      console.warn('Backup konnte nicht wiederhergestellt werden:', e);
      return false;
    }
  }

  function getSellCandidates() {
    return garments.filter(g => g.status === 'weg' || g.bewertung === 1);
  }

  // Profil (Anamnese)
  function getProfile() {
    if (!profile) {
      const stored = localStorage.getItem(STORAGE_PROFILE);
      profile = stored ? JSON.parse(stored) : null;
    }
    return profile;
  }

  function saveProfile(p) {
    profile = p;
    localStorage.setItem(STORAGE_PROFILE, JSON.stringify(p));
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
    save,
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
