/**
 * KlAIderschrank – Datenverwaltung
 *
 * Lädt kleidung.json und verwaltet den lokalen Zustand.
 * Später: Anbindung an das private GitHub-Repository.
 */

const KAData = (() => {
  const STORAGE_KEY = 'klaiderschrank_data';
  const STORAGE_PROFILE = 'klaiderschrank_profile';

  let garments = [];
  let profile = null;

  // Kategorien mit Standardwerten
  const CATEGORY_DEFAULTS = {
    sakko:    { waerme: 3, foermlichkeit: 4, regenfest: false },
    jacke:    { waerme: 4, foermlichkeit: 2, regenfest: true },
    mantel:   { waerme: 5, foermlichkeit: 4, regenfest: true },
    hemd:     { waerme: 2, foermlichkeit: 4, regenfest: false },
    tshirt:   { waerme: 1, foermlichkeit: 1, regenfest: false },
    polo:     { waerme: 1, foermlichkeit: 2, regenfest: false },
    pullover: { waerme: 3, foermlichkeit: 2, regenfest: false },
    hoodie:   { waerme: 3, foermlichkeit: 1, regenfest: false },
    weste:    { waerme: 2, foermlichkeit: 3, regenfest: false },
    hose:     { waerme: 2, foermlichkeit: 3, regenfest: false },
    jeans:    { waerme: 2, foermlichkeit: 2, regenfest: false },
    shorts:   { waerme: 1, foermlichkeit: 1, regenfest: false },
    schuh:    { waerme: 2, foermlichkeit: 3, regenfest: false },
    sneaker:  { waerme: 1, foermlichkeit: 1, regenfest: false },
    stiefel:  { waerme: 3, foermlichkeit: 3, regenfest: true },
    guertel:  { waerme: 0, foermlichkeit: 3, regenfest: false },
    krawatte: { waerme: 0, foermlichkeit: 5, regenfest: false },
    muetze:   { waerme: 3, foermlichkeit: 1, regenfest: false },
    schal:    { waerme: 3, foermlichkeit: 2, regenfest: false },
    hut:      { waerme: 1, foermlichkeit: 3, regenfest: false },
  };

  // Kategorie-Gruppen für Filter
  const CATEGORY_GROUPS = {
    sakko:    ['sakko', 'blazer'],
    jacke:    ['jacke', 'mantel', 'weste', 'parka', 'anorak'],
    hemd:     ['hemd'],
    pullover: ['pullover', 'hoodie', 'strickjacke', 'cardigan'],
    tshirt:   ['tshirt', 'polo', 'longsleeve'],
    hose:     ['hose', 'jeans', 'chino', 'shorts', 'jogginghose'],
    schuh:    ['schuh', 'sneaker', 'stiefel', 'sandale', 'slipper', 'boot'],
    zubehoer: ['guertel', 'krawatte', 'muetze', 'schal', 'hut', 'handschuh'],
  };

  /**
   * Kleidung aus JSON laden (lokal oder Datei).
   * Gibt die Anzahl geladener Teile zurück.
   */
  async function load(url) {
    try {
      // Versuche JSON-Datei zu laden
      if (url) {
        const res = await fetch(url);
        if (res.ok) {
          garments = await res.json();
          save();
          return garments.length;
        }
      }

      // Fallback: LocalStorage
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        garments = JSON.parse(stored);
        return garments.length;
      }

      // Demo-Daten, wenn nichts vorhanden
      garments = getDemoData();
      return garments.length;

    } catch (e) {
      console.warn('Datenladen fehlgeschlagen:', e);
      garments = getDemoData();
      return garments.length;
    }
  }

  function save() {
    try {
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
    const g = getById(id);
    if (!g) return;
    g.zuletzt_getragen = new Date().toISOString().slice(0, 10);
    g.anzahl_getragen = (g.anzahl_getragen || 0) + 1;
    save();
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
    getProfile,
    saveProfile,
    hasProfile,
    getDefaults,
    CATEGORY_GROUPS,
  };
})();
