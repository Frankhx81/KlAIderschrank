/**
 * KlAIderschrank – Haupt-App-Logik
 *
 * Navigation, Event-Handler, Seiten-Rendering, Anamnese.
 */

const KAApp = (() => {

  const VERSION = 'App-Version 1.8.18';

  const STYLES = [
    { key: 'sportlich', label: 'Sportlich' },
    { key: 'casual',    label: 'Casual' },
    { key: 'elegant',   label: 'Elegant' },
  ];
  // Besondere Anlässe und die Kleiderregel dahinter (siehe DRESS_CODES in outfits.js)
  const EVENT_TYPES = {
    hochzeit:     { label: 'Hochzeit', regel: 'festlich' },
    konfirmation: { label: 'Konfirmation, Kommunion, Taufe', regel: 'festlich' },
    feier:        { label: 'Andere festliche Feier', regel: 'festlich' },
    schick:       { label: 'Theater, gutes Essen, Einladung', regel: 'schick' },
    trauer:       { label: 'Trauerfeier', regel: 'trauer' },
  };
  // Richtwerte für das Reisegepäck, Platz in Litern
  const LUGGAGE = {
    handgepaeck: { label: 'Handgepäck', liter: 40 },
    koffer:      { label: 'Kleiner Koffer', liter: 65 },
    auto:        { label: 'Auto', liter: 130 },
  };
  const TRIP_WEATHER = {
    kalt: { label: 'kalt (unter 10°C)', condition: { kalt: true, warm: false, regen: false, temp: 4 } },
    mild: { label: 'mild (10 bis 20°C)', condition: { kalt: false, warm: false, regen: false, temp: 15 } },
    warm: { label: 'warm (über 20°C)', condition: { kalt: false, warm: true, regen: false, temp: 25 } },
  };
  const SPORT_SHARES = [[60, 'Ja, viel (Winter, 60 %)'], [50, 'Ja, etwa die Hälfte'], [40, 'Ja, wenig (Sommer, 40 %)'], [0, 'Nein']];
  const MAX_TRIP_DAYS = 30;
  const SWAP_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h15l-4-4M20 15H5l4 4"/></svg>';

  const COLLAGE_SLOTS = ['jacke', 'oberteil', 'hose', 'schuh'];
  const PULL_DISTANCE = 90; // Pixel bis zum Aktualisieren
  const MISSING = '[bitte ergänzen]';

  const CATEGORY_LABELS = {
    sakko: 'Sakko', hemd: 'Hemd', tshirt: 'T-Shirt', polo: 'Polo', longsleeve: 'Langarmshirt',
    pullover: 'Pullover', hoodie: 'Hoodie', sweatshirt: 'Sweatshirt', strickjacke: 'Strickjacke', fleece: 'Fleece',
    weste: 'Weste', tracht_weste: 'Trachtenweste', jacke: 'Jacke', mantel: 'Mantel', softshell: 'Softshell',
    regenjacke: 'Regenjacke', parka: 'Parka', hose: 'Hose', jeans: 'Jeans', chino: 'Chino', shorts: 'Shorts',
    jogginghose: 'Jogginghose', lederhose: 'Lederhose', badehose: 'Badehose', schuh: 'Schuh', sneaker: 'Sneaker',
    stiefel: 'Stiefel', sandale: 'Sandale', boot: 'Boot', guertel: 'Gürtel', krawatte: 'Krawatte', muetze: 'Mütze',
    schal: 'Schal', hut: 'Hut', hosentraeger: 'Hosenträger', manschettenknopf: 'Manschettenknöpfe',
    einstecktuch: 'Einstecktuch', skitasche: 'Skitasche', socken: 'Socken', schlafanzug: 'Schlafanzug',
  };
  const FORMALITY_LEVELS = [[1, 'sehr leger'], [2, 'leger'], [3, 'Smart Casual'], [4, 'Business'], [5, 'festlich']];
  const WARMTH_LEVELS = [[0, 'wärmt nicht'], [1, 'sehr leicht'], [2, 'leicht'], [3, 'mittel'], [4, 'warm'], [5, 'sehr warm']];
  const FIELD_LABELS = {
    name: 'Name', kategorie: 'Kategorie', farbe: 'Farbe', farbe2: 'Zweitfarbe', muster: 'Muster',
    foermlichkeit: 'Förmlichkeit', waerme: 'Wärme', regenfest: 'Regenfest', marke: 'Marke', groesse: 'Größe',
    foto_falsch: 'Foto passt nicht', hinweis: 'Hinweis', ansicht_von: 'Weiteres Foto von',
  };

  const DETAIL_FIELDS = ['kategorie', 'marke', 'groesse', 'farbe', 'farbe2', 'muster', 'foermlichkeit', 'waerme', 'regenfest'];

  let currentPage = 'heute';
  let currentOccasion = 'buero';
  let currentOutfits = [];
  let currentOutfitIndex = 0;
  let swapChoices = [];
  let swapSlot = null;
  let outfitDay = null;
  let modalOpener = null;
  let formStart = null; // Inhalt des Formulars im Fenster beim Öffnen
  let reloadPending = false; // neue Fassung wartet, bis das Fenster zu ist
  let noteUndo = null;
  let pendingImport = null;
  let planUndo = null;
  let reviewUndo = null; // Stand vor der letzten Entscheidung über Vorschläge
  let reviewSkipped = []; // in dieser Sitzung auf später verschoben
  let rediscovered = [];
  let tripNote = null; // Hinweis nach einem Tausch: { trip, part, text }
  const tripSeen = new Map(); // je Reise und Teil: was an dieser Stelle schon dran war

  const byId = id => document.getElementById(id);

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function offerInstall(agent, standalone) {
    return /iPhone/i.test(agent) && !standalone && !KAData.getPreference('installSeen');
  }

  async function init() {
    if (offerInstall(navigator.userAgent, navigator.standalone || window.matchMedia('(display-mode: standalone)').matches)) {
      const note = byId('install-note');
      note.hidden = false;
      KAData.setPreference('installSeen', true);
      byId('dismiss-install').addEventListener('click', () => { note.hidden = true; });
    }
    setupNavigation();
    setupHeute();
    setupStylist();
    setupSchrank();
    setupEntdecken();
    setupVerkaufen();
    setupProfil();
    setupModal();
    setupAnamnese();
    setupPullToRefresh();
    setupStorage();
    document.addEventListener('visibilitychange', refreshOnReturn);
    window.addEventListener('storage', adoptOtherWindow);
    setupServiceWorker();

    // Fehlende Bilder durch ein Symbol ersetzen (error-Ereignisse steigen nicht auf)
    document.addEventListener('error', e => {
      if (e.target.matches && e.target.matches('img[data-kategorie]')) retryImage(e.target);
    }, true);

    await loadAll();
    document.body.classList.remove('is-loading');
  }

  async function loadAll(forceWeather = false) {
    const [count] = await Promise.all([KAData.load(), KAWeather.fetch(forceWeather)]);
    console.log(`${count} Kleidungsstücke geladen`);
    if (location.protocol === 'https:' && navigator.serviceWorker && navigator.onLine && !navigator.connection?.saveData) {
      navigator.serviceWorker.ready.then(({ active }) => {
        active?.postMessage({ type: 'photos', paths: KAData.getAll().map(g => g.bild) });
      });
    }
    renderWeather();
    generateOutfits();
    renderPage();
  }

  // ─── Navigation ───────────────────────────

  function setupNavigation() {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.page));
    });
  }

  function navigate(page) {
    currentPage = page;

    document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
    document.querySelectorAll('.nav-item').forEach(n => {
      const active = n.dataset.page === page;
      n.classList.toggle('active', active);
      if (active) n.setAttribute('aria-current', 'page');
      else n.removeAttribute('aria-current');
    });

    renderPage();
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  }

  /** Am selben Tag bleibt der Look stehen, an einem neuen Tag oder nach geänderter Planung gibt es neue. */
  function renderHeute() {
    if (outfitDay === KAData.today()) refreshOutfits();
    else generateOutfits();
  }

  function renderPage() {
    if (currentPage === 'heute') renderHeute();
    if (currentPage === 'stylist') { renderPlanen(); renderEntdecken(); }
    if (currentPage === 'schrank') { renderSchrank(); renderProfil(); }
    if (currentPage === 'verkaufen') renderVerkaufen();
  }

  // ─── Wetter ───────────────────────────────

  function renderWeather() {
    const el = byId('weather-info');
    const w = KAWeather.getCurrent();
    const known = w && !w.error;
    const day = KAWeather.getDay(KAData.today());

    el.title = known ? '' : 'Wetter unbekannt – Vorschlag ohne Wetterannahme';
    byId('weather-day').textContent = dayLabel(KAData.today());
    el.querySelector('.weather-icon').textContent = known ? w.icon : '🌡️';
    el.querySelector('.weather-temp').textContent = !known
      ? 'Wetter unbekannt'
      : `${w.temp}°C` + (day ? ` · ${day.min} bis ${day.max}°C` : '')
        + (w.stale ? ` (${new Date(w.time).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr)` : '');
  }

  // ─── Heute: Outfits ───────────────────────

  function setupHeute() {
    byId('occasion-select').addEventListener('change', e => {
      currentOccasion = e.target.value;
      generateOutfits();
    });
    byId('btn-wear').addEventListener('click', wearOutfit);
    byId('btn-next').addEventListener('click', () => showOutfit((currentOutfitIndex + 1) % currentOutfits.length));
    byId('btn-like').addEventListener('click', likeOutfit);
    byId('btn-dislike').addEventListener('click', dislikeOutfit);
    byId('note-undo').addEventListener('click', () => {
      const undo = noteUndo;
      hideNote();
      if (undo) undo();
    });
    byId('outfit-collage').addEventListener('click', e => {
      const swap = e.target.closest('.collage-swap');
      const part = e.target.closest('.collage-open');
      if (swap) openSwapChoices(swap.dataset.slot);
      if (part) openDetail(part.dataset.id);
    });
    byId('alt-outfits').addEventListener('click', e => {
      const card = e.target.closest('.alt-card');
      if (card) showOutfit(Number(card.dataset.index));
    });
    byId('outfit-empty').addEventListener('click', e => {
      if (e.target.closest('button')) navigate('schrank');
    });
  }

  /** Der für heute geplante Look steht vorn, danach kommen neue Vorschläge. */
  function generateOutfits() {
    const planned = KAData.getPlanung().plan[KAData.today()];
    if (planned && outfitDay !== KAData.today()) {
      currentOccasion = planned.anlass;
      byId('occasion-select').value = currentOccasion;
    }
    outfitDay = KAData.today();

    const condition = KAWeather.getCondition();
    const look = planned && planned.anlass === currentOccasion ? restoreLook(planned.look, currentOccasion, condition) : null;
    currentOutfits = [...(look ? [look] : []), ...KAOutfits.suggest(currentOccasion, condition, 5)].slice(0, 5);
    showOutfit(0);
  }

  /** Ersetzt Teile, die nicht mehr verfügbar sind oder nach einer Korrektur nicht mehr passen. Der übrige Look bleibt. */
  function refreshOutfits() {
    const shown = currentOutfits[currentOutfitIndex];
    const checked = currentOutfits
      .map(outfit => ({ outfit, fixed: KAOutfits.repair(outfit, currentOccasion, KAWeather.getCondition()) }))
      .filter(entry => entry.fixed);
    if (!checked.length) return generateOutfits();
    currentOutfits = checked.map(({ outfit, fixed }) => ({ ...fixed, seen: outfit.seen }));
    currentOutfitIndex = Math.max(0, checked.findIndex(entry => entry.outfit === shown));
    renderOutfit();
  }

  function showOutfit(index) {
    currentOutfitIndex = index;
    hideNote();
    renderOutfit();
  }

  function swapPart(slot) {
    const outfit = currentOutfits[currentOutfitIndex];
    const seen = { ...outfit.seen, [slot]: [...((outfit.seen || {})[slot] || []), outfit.slots[slot].id] };
    const swap = skip => KAOutfits.swap(outfit, slot, currentOccasion, KAWeather.getCondition(), skip);

    let swapped = swap(seen[slot]);
    if (!swapped) {
      // Alle passenden Teile waren schon dran, also wieder von vorn
      seen[slot] = [];
      swapped = swap([]);
    }
    if (swapped) {
      currentOutfits[currentOutfitIndex] = { ...swapped, seen };
      showOutfit(currentOutfitIndex);
    }
    const btn = byId('outfit-collage').querySelector(`.collage-swap[data-slot="${slot}"]`);
    if (swapped) {
      btn.focus({ preventScroll: true });
    } else {
      btn.disabled = true;
      showNote('Dafür gibt es gerade kein anderes passendes Teil.');
    }
  }

  function openSwapChoices(slot) {
    const outfit = currentOutfits[currentOutfitIndex];
    if (!outfit || !outfit.slots[slot]) return;
    swapSlot = slot;
    const skip = [outfit.slots[slot].id];
    swapChoices = [];
    for (let i = 0; i < 8; i++) {
      const alternative = KAOutfits.swap(outfit, slot, currentOccasion, KAWeather.getCondition(), skip);
      if (!alternative || skip.includes(alternative.slots[slot].id)) break;
      skip.push(alternative.slots[slot].id);
      swapChoices.push(alternative);
    }
    openModal(`<h2 id="modal-title">${escapeHtml(outfit.slots[slot].name)} tauschen</h2>
      <p class="listing-hint">Wähle ein passendes Teil. Der übrige Look bleibt erhalten.</p>
      <p id="swap-status" role="status" aria-live="polite"></p>
      <div class="garment-grid">${swapChoices.map((look, index) => {
        const item = look.slots[slot];
        return `<button type="button" class="garment-tile" data-action="outfit-swap" data-value="${index}">
          <span class="garment-img">${imageTag(item)}</span>
          <span class="tile-label">${escapeHtml(item.name)}</span></button>`;
      }).join('')}</div>
      ${swapChoices.length ? '' : '<p>Gerade ist kein anderes passendes Teil verfügbar.</p>'}`);
  }

  function validateSwapChoice(chosen, occasion, condition) {
    const checked = KAOutfits.repair(chosen, occasion, condition);
    // Ein veralteter Kandidat darf nicht unbemerkt durch einen anderen ersetzt
    // werden. In diesem Fall bleibt der Dialog zur erneuten Auswahl offen.
    if (!checked) return null;
    const ids = look => Object.entries(look.slots).map(([slot, item]) => `${slot}:${item.id}`).sort().join('|');
    return ids(checked) === ids(chosen) ? checked : null;
  }

  function lookIds(outfit) {
    return [outfit.slots.oberteil.id, outfit.slots.hose.id];
  }

  function likeOutfit() {
    const ids = lookIds(currentOutfits[currentOutfitIndex]);
    const liked = KAData.getLookFeedback(...ids) === 1;
    KAData.setLookFeedback(...ids, liked ? 0 : 1);
    renderFeedback();
    if (liked) hideNote();
    else showNote('Gemerkt. Oberteil und Hose werden öfter zusammen vorgeschlagen.');
  }

  function dislikeOutfit() {
    const before = { outfits: currentOutfits, index: currentOutfitIndex };
    const ids = lookIds(currentOutfits[currentOutfitIndex]);
    const previous = KAData.getLookFeedback(...ids);
    KAData.setLookFeedback(...ids, -1);

    currentOutfits = currentOutfits.filter(outfit => KAData.getLookFeedback(...lookIds(outfit)) !== -1);
    if (currentOutfits.length) showOutfit(Math.min(before.index, currentOutfits.length - 1));
    else generateOutfits();

    showNote('Diese Kombination kommt nicht mehr.', () => {
      KAData.setLookFeedback(...ids, previous);
      currentOutfits = before.outfits;
      showOutfit(before.index);
    });
  }

  function renderFeedback() {
    const liked = KAData.getLookFeedback(...lookIds(currentOutfits[currentOutfitIndex])) === 1;
    byId('btn-like').setAttribute('aria-pressed', liked);
  }

  /** Hinweis unter dem Look, auf Wunsch mit „Rückgängig“. */
  function showNote(text, undo = null) {
    noteUndo = undo;
    byId('note-text').textContent = text;
    byId('note-undo').hidden = !undo;
    byId('note').hidden = false;
    byId('note').scrollIntoView({ block: 'nearest' });
  }

  function hideNote() {
    noteUndo = null;
    byId('note').hidden = true;
  }

  function renderOutfit() {
    const outfit = currentOutfits[currentOutfitIndex];

    byId('outfit-layout').hidden = !outfit;
    byId('outfit-empty').hidden = !!outfit;
    byId('alternatives').hidden = currentOutfits.length <= 1;
    byId('btn-next').hidden = currentOutfits.length <= 1;
    if (!outfit) {
      byId('outfit-empty-text').textContent = emptyOutfitText();
      return;
    }

    const collage = byId('outfit-collage');
    collage.classList.toggle('ohne-jacke', !outfit.slots.jacke);
    collage.classList.toggle('ohne-schuh', !outfit.slots.schuh);
    collage.classList.toggle('mit-anzug', KAOutfits.isSuit(outfit.slots.hose));
    collage.innerHTML = COLLAGE_SLOTS.filter(slot => outfit.slots[slot]).map(slot => {
      const item = outfit.slots[slot];
      return `
        <div class="collage-item collage-${slot}">
          <button type="button" class="collage-open" data-id="${escapeHtml(item.id)}"
                  title="${escapeHtml(item.name)}" aria-label="${escapeHtml(item.name)} ansehen">
            ${imageTag(item)}
          </button>
          <button type="button" class="collage-swap" data-slot="${slot}" title="Tauschen" aria-label="${escapeHtml(item.name)} tauschen">
            ${SWAP_ICON}
          </button>
        </div>`;
    }).join('');
    renderFeedback();

    byId('outfit-items').textContent = outfit.items.map(item => item.name).join(' · ');
    byId('outfit-reason').textContent = outfit.reason;

    byId('alt-outfits').innerHTML = currentOutfits
      .map((alt, index) => ({ alt, index }))
      .filter(({ index }) => index !== currentOutfitIndex)
      .slice(0, 3)
      .map(({ alt, index }) => `
        <button type="button" class="alt-card" data-index="${index}" aria-label="Alternative: ${escapeHtml(alt.items.map(i => i.name).join(', '))}">
          <span class="alt-preview">${alt.items.slice(0, 4).map(item => imageTag(item)).join('')}</span>
        </button>
      `).join('');
  }

  function emptyOutfitText() {
    if (!KAData.getAll().length) return 'Dein Katalog ist leer oder konnte nicht geladen werden. Ziehe die Seite nach unten, um es noch einmal zu versuchen.';
    return 'Für einen Vorschlag braucht es mindestens ein verfügbares Oberteil und eine verfügbare Hose. Sieh im Schrank nach, was in der Wäsche oder aussortiert ist.';
  }

  function wearOutfit() {
    const outfit = currentOutfits[currentOutfitIndex];
    if (!outfit) return;
    const fresh = outfit.items.map(item => item.id).filter(id => KAData.getWearDates(id, 1)[0] !== KAData.today());
    KAData.markWorn(fresh);
    if (fresh.length) {
      confirmWearFeedback();
      showNote('Als heute getragen vermerkt.', () => {
        KAData.unmarkWorn(fresh);
        resetWearButton();
      });
    }
    else showNote('War für heute schon vermerkt.');

    const btn = byId('btn-wear');
    btn.textContent = '✓ Angezogen!';
    btn.disabled = true;
    setTimeout(resetWearButton, 2000);
  }

  // Optionale Rückmeldung; ein fehlendes oder gesperrtes Vibrations-API
  // darf eine bereits gespeicherte Tragebestätigung niemals unterbrechen.
  function confirmWearFeedback(device = navigator, reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (reduced || typeof device.vibrate !== 'function') return false;
    try { return device.vibrate(15); } catch { return false; }
  }

  function resetWearButton() {
    byId('btn-wear').textContent = 'Das ziehe ich an';
    byId('btn-wear').disabled = false;
  }

  // ─── Stylist: Woche, Anlässe und Reisen ───

  function setupStylist() {
    byId('btn-plan-week').addEventListener('click', planWeek);
    byId('btn-event').addEventListener('click', openEventForm);
    byId('btn-trip').addEventListener('click', openTripForm);
    byId('btn-plan-undo').addEventListener('click', undoPlanung);
    byId('page-stylist').addEventListener('change', e => {
      if (e.target.matches('.occasion-picker')) setDayOccasion(e.target.dataset.date, e.target.value);
      if (e.target.matches('[data-pack]')) setPacked(e.target.dataset.trip, e.target.dataset.pack, e.target.checked);
    });
    byId('page-stylist').addEventListener('click', e => {
      const btn = e.target.closest('[data-plan]');
      if (!btn) return;
      const { plan, key } = btn.dataset;
      if (plan === 'detail') openDetail(key);
      if (plan === 'other-day') otherDayLook(key);
      if (plan === 'other-event') otherEventLook(key);
      if (plan === 'remove-event') removeEvent(key);
      if (plan === 'other-trip') otherTripLooks(key);
      if (plan === 'remove-trip') removeTrip(key);
      if (plan === 'swap-trip') swapTripPart(btn.dataset.trip, key);
      if (plan === 'undo') undoPlanung();
    });
  }

  const weekDates = () => Array.from({ length: 7 }, (_, n) => KAData.today(n));
  const eventRule = event => (EVENT_TYPES[event.art] || EVENT_TYPES.feier).regel;

  function defaultOccasion(date) {
    return [0, 6].includes(new Date(`${date}T12:00`).getDay()) ? 'freizeit' : 'buero';
  }

  /** Baut aus gespeicherten ids wieder einen Look und ersetzt, was nicht mehr passt. Sonst null. */
  function restoreLook(ids, occasion, condition) {
    const slots = Object.fromEntries(Object.entries(ids || {})
      .map(([slot, id]) => [slot, KAData.getById(id)])
      .filter(([, item]) => item));
    if (!slots.oberteil || !slots.hose) return null;
    if (KAData.getLookFeedback(slots.oberteil.id, slots.hose.id) === -1) return null;
    return KAOutfits.repair({ slots, score: 0 }, occasion, condition);
  }

  const toIds = outfit => outfit && Object.fromEntries(Object.entries(outfit.slots).map(([slot, item]) => [slot, item.id]));

  /** Teile, die schon an einem anderen Tag, für einen Anlass oder eine Reise in den nächsten 7 Tagen eingeplant sind. */
  function takenIds(planung, except) {
    const days = Object.entries(planung.plan)
      .filter(([date, day]) => date !== except && day.look)
      .flatMap(([, day]) => [day.look.oberteil, day.look.hose]);
    const reserved = planung.events
      .filter(event => event.id !== except && event.look && event.datum >= KAData.today() && event.datum <= KAData.today(7))
      .flatMap(event => Object.values(event.look));
    const luggage = planung.trips
      .filter(trip => trip.id !== except && trip.bis >= KAData.today() && trip.von <= KAData.today(7))
      .flatMap(trip => trip.looks.flatMap(look => Object.values(look)));
    return new Set([...days, ...reserved, ...luggage]);
  }

  /** Neuer Look für einen Tag oder Anlass. `current` ist der bisherige, seine Teile werden möglichst vermieden. */
  function newLook(planung, key, occasion, date, current) {
    const avoid = takenIds(planung, key);
    Object.values(current || {}).forEach(id => avoid.add(id));
    return toIds(KAOutfits.suggest(occasion, KAWeather.getCondition(date), 1, avoid)[0]) || null;
  }

  /** Speichert eine Änderung an der Planung. `undo` ist der Stand davor, null blendet „Rückgängig“ aus. */
  function changePlanung(planung, undo, note = null) {
    KAData.setPlanung(planung);
    planUndo = undo;
    tripNote = note;
    outfitDay = null; // „Heute“ übernimmt die geänderte Planung
    renderPlanen();
  }

  function undoPlanung() {
    if (planUndo) changePlanung(planUndo, null);
  }

  function planWeek() {
    const before = KAData.getPlanung();
    const planung = KAData.getPlanung();
    const old = planung.plan;
    planung.plan = {};
    weekDates().forEach(date => {
      const { anlass = defaultOccasion(date), look = null } = old[date] || {};
      planung.plan[date] = { anlass, look: tripOn(planung, date) ? null : newLook(planung, date, anlass, date, look) };
    });
    changePlanung(planung, before);
  }

  function setDayOccasion(date, anlass) {
    const before = KAData.getPlanung();
    const planung = KAData.getPlanung();
    const planned = planung.plan[date] && planung.plan[date].look;
    planung.plan[date] = { anlass, look: planned ? newLook(planung, date, anlass, date) : null };
    changePlanung(planung, before);
  }

  function otherDayLook(date) {
    const before = KAData.getPlanung();
    const planung = KAData.getPlanung();
    const { anlass = defaultOccasion(date), look = null } = planung.plan[date] || {};
    planung.plan[date] = { anlass, look: newLook(planung, date, anlass, date, look) };
    changePlanung(planung, before);
  }

  function otherEventLook(id) {
    const before = KAData.getPlanung();
    const planung = KAData.getPlanung();
    const event = planung.events.find(e => e.id === id);
    event.look = newLook(planung, id, eventRule(event), event.datum, event.look);
    changePlanung(planung, before);
  }

  function removeEvent(id) {
    const before = KAData.getPlanung();
    changePlanung({ ...before, events: before.events.filter(event => event.id !== id) }, before);
  }

  function openEventForm() {
    openModal(`
      <h2 id="modal-title">Besonderer Anlass</h2>
      <form id="event-form">
        <div class="form-grid">
          <label class="field field-wide">Was steht an?
            <select name="art">${Object.entries(EVENT_TYPES).map(([key, type]) => `<option value="${key}">${type.label}</option>`).join('')}</select></label>
          <label class="field field-wide">Name (freiwillig)
            <input type="text" name="name" maxlength="60" placeholder="z.B. Feier bei Oma"></label>
          <label class="field field-wide">Datum
            <input type="date" name="datum" min="${KAData.today()}" required></label>
        </div>
        <div class="detail-actions">
          <button type="submit" class="btn btn-primary">Look vorschlagen</button>
          <button type="button" class="btn btn-secondary" data-action="close">Abbrechen</button>
        </div>
      </form>`);
  }

  function saveEvent(form) {
    const { art, name, datum } = Object.fromEntries(new FormData(form));
    const before = KAData.getPlanung();
    const planung = KAData.getPlanung();
    const event = { id: `anlass-${Date.now()}`, art, name, datum };
    event.look = newLook(planung, event.id, eventRule(event), datum);
    planung.events.push(event);
    closeModal();
    changePlanung(planung, before);
  }

  // ─── Reisegepäck ───

  const tripOn = (planung, date) => planung.trips.find(trip => trip.von <= date && date <= trip.bis);
  const tripTitle = trip => trip.name || 'Reise';

  function tripDays(trip) {
    return Math.round((new Date(`${trip.bis}T12:00`) - new Date(`${trip.von}T12:00`)) / 86400000) + 1;
  }

  /** Vorauswahl nach Jahreszeit: im Winter viel Sportgepäck, im Sommer wenig. */
  function tripSeason(date) {
    const month = Number(date.slice(5, 7));
    if (month >= 11 || month <= 3) return { wetter: 'kalt', sport: 60 };
    if (month >= 6 && month <= 8) return { wetter: 'warm', sport: 40 };
    return { wetter: 'mild', sport: 50 };
  }

  /** Platz für Kleidung: Gepäck ohne Sportsachen, Kulturbeutel und Wäsche. */
  function tripSpace(trip) {
    const { liter } = LUGGAGE[trip.groesse] || LUGGAGE.koffer;
    return Math.max(0, Math.round(liter * (1 - trip.sport / 100) - 4 - Math.min(tripDays(trip), 7)));
  }

  function planTrip(planung, trip) {
    const weather = (TRIP_WEATHER[trip.wetter] || TRIP_WEATHER.mild).condition;
    const avoid = takenIds(planung, trip.id);
    trip.looks.forEach(look => Object.values(look).forEach(id => avoid.add(id)));
    return KAOutfits.pack(tripDays(trip), trip.anlass, weather, tripSpace(trip), avoid).map(toIds);
  }

  function openTripForm() {
    const options = (list, chosen) => list.map(([key, label]) => `<option value="${key}"${key === chosen ? ' selected' : ''}>${label}</option>`).join('');
    const labels = source => Object.entries(source).map(([key, { label }]) => [key, label]);
    const season = tripSeason(KAData.today());
    openModal(`
      <h2 id="modal-title">Reise anlegen</h2>
      <form id="trip-form">
        <div class="form-grid">
          <label class="field field-wide">Wohin? (freiwillig, bleibt auf diesem Gerät)
            <input type="text" name="name" maxlength="60" placeholder="z.B. Skiurlaub"></label>
          <label class="field">Von
            <input type="date" name="von" min="${KAData.today()}" required></label>
          <label class="field">Bis
            <input type="date" name="bis" min="${KAData.today()}" required></label>
          <label class="field field-wide">Womit reist du?
            <select name="groesse">${options(labels(LUGGAGE), 'koffer')}</select></label>
          <label class="field field-wide">Kommt Sportgepäck mit?
            <select name="sport">${options(SPORT_SHARES, season.sport)}</select></label>
          <label class="field field-wide">Wie wird das Wetter dort?
            <select name="wetter">${options(labels(TRIP_WEATHER), season.wetter)}</select></label>
          <label class="field field-wide">Überwiegend für
            <select name="anlass">${options([['freizeit', 'Freizeit'], ['buero', 'Büro'], ['ausgehen', 'Ausgehen']], 'freizeit')}</select></label>
        </div>
        <p class="form-error" id="trip-error" role="alert" hidden></p>
        <div class="detail-actions">
          <button type="submit" class="btn btn-primary">Packliste erstellen</button>
          <button type="button" class="btn btn-secondary" data-action="close">Abbrechen</button>
        </div>
      </form>`);

    // Reisedatum bestimmt die Vorauswahl, bis der Nutzer selbst etwas anderes wählt
    const { von, bis, sport, wetter } = byId('trip-form').elements;
    [sport, wetter, bis].forEach(field => field.addEventListener('change', () => { field.dataset.own = '1'; }));
    von.addEventListener('change', () => {
      if (!von.value) return;
      const suggestion = tripSeason(von.value);
      if (!sport.dataset.own) sport.value = suggestion.sport;
      if (!wetter.dataset.own) wetter.value = suggestion.wetter;
      bis.min = von.value;
      if (!bis.dataset.own || bis.value < von.value) bis.value = von.value;
    });
  }

  function saveTrip(form) {
    const values = Object.fromEntries(new FormData(form));
    const trip = { ...values, id: `reise-${Date.now()}`, sport: Number(values.sport), looks: [], gepackt: [] };
    const days = tripDays(trip);
    const before = KAData.getPlanung();
    const planung = KAData.getPlanung();
    let error = '';
    if (!(days >= 1)) error = 'Das Ende liegt vor dem Anfang.';
    else if (days > MAX_TRIP_DAYS) error = `Bitte höchstens ${MAX_TRIP_DAYS} Tage angeben.`;
    else {
      trip.looks = planTrip(planung, trip);
      if (!trip.looks.length) error = 'Dafür fehlt ein verfügbares Oberteil oder eine Hose. Sieh im Schrank nach.';
    }
    if (error) {
      byId('trip-error').textContent = error;
      byId('trip-error').hidden = false;
      return;
    }
    planung.trips.push(trip);
    // An Reisetagen braucht es zu Hause keinen Look
    Object.keys(planung.plan).filter(date => trip.von <= date && date <= trip.bis).forEach(date => { planung.plan[date].look = null; });
    closeModal();
    changePlanung(planung, before);
  }

  function otherTripLooks(id) {
    const before = KAData.getPlanung();
    const planung = KAData.getPlanung();
    const trip = planung.trips.find(t => t.id === id);
    trip.looks = planTrip(planung, trip);
    const parts = new Set(trip.looks.flatMap(look => Object.values(look)));
    trip.gepackt = trip.gepackt.filter(key => parts.has(key) || key.startsWith('extra-'));
    changePlanung(planung, before);
  }

  const usedSpace = items => items.reduce((sum, item) => sum + KAOutfits.volume(item), 0);

  /** Tauscht ein Teil gegen ein anderes passendes, an allen Reisetagen zugleich. Es muss in den Koffer passen. */
  function swapTripPart(id, partId) {
    const before = KAData.getPlanung();
    const planung = KAData.getPlanung();
    const trip = planung.trips.find(t => t.id === id);
    const slotOf = look => Object.keys(look).find(slot => look[slot] === partId);
    const look = trip.looks.find(slotOf);
    const part = KAData.getById(partId);
    if (!look || !part) return;

    const slot = slotOf(look);
    const slots = Object.fromEntries(Object.entries(look).map(([s, itemId]) => [s, KAData.getById(itemId)]).filter(([, item]) => item));
    const replaced = newId => trip.looks.map(l => (l[slot] === partId ? { ...l, [slot]: newId } : l));
    // Was am Reisetag getragen wird, braucht keinen Platz
    const space = Object.values(trip.looks[0]).includes(partId)
      ? Infinity
      : tripSpace(trip) - usedSpace(packingList(trip).items) + KAOutfits.volume(part);
    const excluded = [
      ...trip.looks.flatMap(l => Object.values(l)),
      ...KAData.getAvailable().filter(item => KAOutfits.volume(item) > space).map(item => item.id),
    ];
    const weather = (TRIP_WEATHER[trip.wetter] || TRIP_WEATHER.mild).condition;
    const find = skip => {
      const seen = [...excluded, ...skip];
      for (;;) {
        const swapped = KAOutfits.swap({ slots, score: 0 }, slot, trip.anlass, weather, seen);
        if (!swapped) return null;
        const newId = swapped.slots[slot].id;
        if (!replaced(newId).some(l => KAData.getLookFeedback(l.oberteil, l.hose) === -1)) return newId;
        seen.push(newId);
      }
    };

    // Erst Neues, das nirgends sonst eingeplant ist, dann Neues, zuletzt wieder von vorn
    const taken = [...takenIds(planung, id)];
    const seen = [...(tripSeen.get(`${id}|${partId}`) || []), partId];
    let newId = find([...seen, ...taken]) || find(seen);
    if (newId) {
      tripSeen.set(`${id}|${newId}`, seen);
    } else {
      newId = find(taken) || find([]);
      if (newId) tripSeen.set(`${id}|${newId}`, [partId]);
    }

    if (!newId) {
      tripNote = { trip: id, part: partId, text: 'Dafür gibt es gerade kein anderes Teil, das passt und Platz hat.' };
      renderTrips(planung);
    } else {
      trip.looks = replaced(newId);
      trip.gepackt = trip.gepackt.filter(key => key !== partId);
      changePlanung(planung, before, { trip: id, part: newId, text: `Statt ${part.name}`, undo: true });
    }
    const button = [...byId('trip-list').querySelectorAll('[data-plan="swap-trip"]')].find(b => b.dataset.trip === id && b.dataset.key === (newId || partId));
    if (button) button.focus({ preventScroll: true });
  }

  function removeTrip(id) {
    const before = KAData.getPlanung();
    changePlanung({ ...before, trips: before.trips.filter(trip => trip.id !== id) }, before);
  }

  function setPacked(id, key, packed) {
    const planung = KAData.getPlanung();
    const trip = planung.trips.find(t => t.id === id);
    trip.gepackt = trip.gepackt.filter(k => k !== key);
    if (packed) trip.gepackt.push(key);
    KAData.setPlanung(planung);
    // „Rückgängig“ würde sonst auch die Häkchen zurücknehmen
    planUndo = null;
    tripNote = null;
    byId('btn-plan-undo').hidden = true;
    byId('trip-list').querySelectorAll('.note').forEach(note => note.remove());
    byId('trip-list').querySelector(`[data-trip-count="${CSS.escape(id)}"]`).textContent = packedText(trip);
  }

  /** Alles, was in den Koffer kommt: Teile aus dem Schrank und das Übliche. */
  function packingList(trip) {
    const worn = Object.values(trip.looks[0] || {});
    const ids = [...new Set(trip.looks.flatMap(look => Object.values(look)))].filter(id => !worn.includes(id));
    const items = ids.map(KAData.getById).filter(Boolean);
    const days = Math.min(tripDays(trip), 7);
    const extras = [
      ['extra-waesche', `Unterwäsche und Socken für ${days} ${days === 1 ? 'Tag' : 'Tage'}`],
      ['extra-kultur', 'Kulturbeutel'],
      ['extra-laden', 'Ladegerät'],
      ...(trip.sport ? [['extra-sport', 'Sportgepäck']] : []),
    ];
    return { items, entries: [...items.map(item => [item.id, item.name]), ...extras] };
  }

  function packedText(trip) {
    const { entries } = packingList(trip);
    return `${entries.filter(([key]) => trip.gepackt.includes(key)).length} von ${entries.length} eingepackt`;
  }

  function tripHints(trip, items) {
    const hints = [];
    const tops = new Set(trip.looks.map(look => look.oberteil)).size;
    const days = tripDays(trip);
    if (tops < days) hints.push(`${tops} ${tops === 1 ? 'Oberteil' : 'Oberteile'} für ${days} Tage: Unterwegs einmal waschen oder etwas doppelt tragen.`);
    const parts = [...Object.values(trip.looks[0] || {}).map(KAData.getById).filter(Boolean), ...items];
    const missing = parts.filter(item => item.status !== 'verfuegbar').map(item => item.name);
    if (missing.length) hints.push(`Gerade nicht verfügbar: ${missing.join(', ')}.`);
    return hints;
  }

  function swapButton(trip, item) {
    return `<button type="button" class="pack-swap" data-plan="swap-trip" data-trip="${escapeHtml(trip.id)}" data-key="${escapeHtml(item.id)}" title="Tauschen" aria-label="${escapeHtml(item.name)} tauschen">${SWAP_ICON}</button>`;
  }

  /** Hinweis direkt unter dem getauschten Teil, auf Wunsch mit „Rückgängig“. */
  function swapNote(trip, partId) {
    if (!tripNote || tripNote.trip !== trip.id || tripNote.part !== partId) return '';
    return `<div class="note" role="status"><span>${escapeHtml(tripNote.text)}</span>${tripNote.undo ? '<button type="button" class="note-undo" data-plan="undo">Rückgängig</button>' : ''}</div>`;
  }

  function wornRows(trip) {
    const look = trip.looks[0] || {};
    return [...COLLAGE_SLOTS, 'krawatte'].map(slot => KAData.getById(look[slot])).filter(Boolean).map(item => `
      <div class="pack-row">
        <button type="button" class="pack-item" data-plan="detail" data-key="${escapeHtml(item.id)}" aria-label="${escapeHtml(item.name)} ansehen"><span class="pack-img">${imageTag(item)}</span><span>${escapeHtml(item.name)}</span></button>
        ${swapButton(trip, item)}
      </div>${swapNote(trip, item.id)}`).join('');
  }

  function renderTrips(planung) {
    byId('trip-list').innerHTML = [...planung.trips].sort((a, b) => a.von.localeCompare(b.von)).map(trip => {
      const key = escapeHtml(trip.id);
      const { items, entries } = packingList(trip);
      const past = trip.bis < KAData.today();
      const facts = [
        `${formatDate(trip.von)} bis ${formatDate(trip.bis)}${past ? ' (vorbei)' : ''}`,
        (LUGGAGE[trip.groesse] || LUGGAGE.koffer).label,
        trip.sport ? `Sportgepäck ${trip.sport} %` : 'ohne Sportgepäck',
        (TRIP_WEATHER[trip.wetter] || TRIP_WEATHER.mild).label,
      ];
      return `
        <div class="plan-card">
          <h3>${escapeHtml(tripTitle(trip))}</h3>
          <p class="plan-weather">${facts.join(' · ')}</p>
          <h4>Am Reisetag anziehen</h4>
          <div class="pack-list">${wornRows(trip)}</div>
          <h4>Einpacken</h4>
          <p class="plan-weather"><span data-trip-count="${key}">${packedText(trip)}</span> · Kleidung etwa ${usedSpace(items)} von ${tripSpace(trip)} Litern</p>
          <div class="pack-list">${entries.map(([entry, label]) => {
            const item = KAData.getById(entry);
            return `
            <div class="pack-row">
              <label class="check"><input type="checkbox" data-trip="${key}" data-pack="${escapeHtml(entry)}"${trip.gepackt.includes(entry) ? ' checked' : ''}>
                ${item ? `<span class="pack-img">${imageTag(item)}</span>` : ''}<span>${escapeHtml(label)}</span></label>
              ${item ? swapButton(trip, item) : ''}
            </div>${item ? swapNote(trip, entry) : ''}`;
          }).join('')}
          </div>
          ${tripHints(trip, items).map(hint => `<p class="plan-hint">${escapeHtml(hint)}</p>`).join('')}
          <details class="trip-looks"><summary>Looks je Tag</summary>
            <ol>${trip.looks.map(look => `<li>${COLLAGE_SLOTS.map(slot => KAData.getById(look[slot])).filter(Boolean).map(item => escapeHtml(item.name)).join(' · ')}</li>`).join('')}</ol>
          </details>
          <div class="plan-actions">
            ${past ? '' : `<button type="button" class="btn btn-secondary btn-small" data-plan="other-trip" data-key="${key}">Alles neu vorschlagen</button>`}
            <button type="button" class="btn btn-secondary btn-small" data-plan="remove-trip" data-key="${key}">Entfernen</button>
          </div>
        </div>`;
    }).join('');
  }

  /** Hält gespeicherte Looks aktuell, zum Beispiel bei neuer Vorhersage oder wenn ein Teil in der Wäsche ist. */
  function refreshPlanung() {
    const planung = KAData.getPlanung();
    const before = JSON.stringify(planung);
    const refresh = (entry, key, occasion, date) => {
      if (!entry.look) return;
      entry.look = toIds(restoreLook(entry.look, occasion, KAWeather.getCondition(date))) || newLook(planung, key, occasion, date);
    };
    weekDates().forEach(date => {
      if (planung.plan[date]) refresh(planung.plan[date], date, planung.plan[date].anlass, date);
    });
    planung.events.filter(event => event.datum >= KAData.today())
      .forEach(event => refresh(event, event.id, eventRule(event), event.datum));
    if (JSON.stringify(planung) !== before) KAData.setPlanung(planung);
    return planung;
  }

  function renderPlanen() {
    const planung = refreshPlanung();
    byId('btn-plan-week').textContent = Object.values(planung.plan).some(day => day.look) ? 'Woche neu planen' : 'Woche planen';
    byId('btn-plan-undo').hidden = !planUndo;

    byId('week-list').innerHTML = weekDates().map(date => {
      const { anlass = defaultOccasion(date), look = null } = planung.plan[date] || {};
      const events = planung.events.filter(event => event.datum === date);
      const trip = tripOn(planung, date);
      return `
        <div class="plan-card" data-date="${date}">
          <div class="plan-head">
            <div><h3>${dayLabel(date)}</h3><p class="plan-weather">${dayWeather(date)}</p></div>
            <select class="occasion-picker" data-date="${date}" aria-label="Anlass für ${dayLabel(date)}">${[...byId('occasion-select').options].map(option =>
              `<option value="${option.value}"${option.value === anlass ? ' selected' : ''}>${option.textContent}</option>`).join('')}</select>
          </div>
          ${events.map(event => `<p class="plan-hint">An diesem Tag: ${escapeHtml(eventTitle(event))}, siehe unten</p>`).join('')}
          ${trip ? `<p class="plan-hint">Auf Reise: ${escapeHtml(tripTitle(trip))}, siehe unten</p>` : planLook(look)}
          ${look && !trip ? `<button type="button" class="btn btn-secondary btn-small" data-plan="other-day" data-key="${date}">Anderer Look</button>` : ''}
        </div>`;
    }).join('');

    byId('event-list').innerHTML = [...planung.events].sort((a, b) => a.datum.localeCompare(b.datum)).map(event => {
      const past = event.datum < KAData.today();
      const key = escapeHtml(event.id);
      return `
        <div class="plan-card">
          <h3>${escapeHtml(eventTitle(event))}</h3>
          <p class="plan-weather">${formatDate(event.datum)}${past ? ' · vorbei' : ` · ${KAWeather.getDay(event.datum) ? dayWeather(event.datum) : 'Vorhersage erst ab 6 Tage vorher'}`}</p>
          ${planLook(event.look)}
          ${past ? '' : eventHints(event).map(hint => `<p class="plan-hint">${escapeHtml(hint)}</p>`).join('')}
          <div class="plan-actions">
            ${past ? '' : `<button type="button" class="btn btn-secondary btn-small" data-plan="other-event" data-key="${key}">Anderer Look</button>`}
            <button type="button" class="btn btn-secondary btn-small" data-plan="remove-event" data-key="${key}">Entfernen</button>
          </div>
        </div>`;
    }).join('');

    renderTrips(planung);
  }

  function eventTitle(event) {
    return event.name || (EVENT_TYPES[event.art] || EVENT_TYPES.feier).label;
  }

  /** Sagt offen, wo der Schrank oder das Wetter nicht zum Anlass passt. */
  function eventHints(event) {
    if (!event.look) return [];
    const hints = [];
    if (KAWeather.getCondition(event.datum).regen) hints.push('Regen möglich: Mantel oder Schirm einplanen.');
    if (eventRule(event) !== 'schick') {
      const items = Object.values(event.look).map(KAData.getById).filter(Boolean);
      const low = items.filter(item => item.foermlichkeit < 4).map(item => item.name);
      if (low.length) hints.push(`Bitte prüfen, ob es festlich genug ist: ${low.join(', ')}.`);
      const missing = [['jacke', 'Sakko'], ['schuh', 'Schuhe'], ['krawatte', 'Krawatte']].filter(([slot]) => !event.look[slot] && !(slot === 'jacke' && KAOutfits.isSuit(KAData.getById(event.look.hose)))).map(([, label]) => label);
      if (missing.length) hints.push(`Nichts Passendes gefunden: ${missing.join(', ')}.`);
    }
    return hints;
  }

  function planLook(look) {
    const items = look ? [...COLLAGE_SLOTS, 'krawatte'].map(slot => KAData.getById(look[slot])).filter(Boolean) : [];
    if (!items.length) return '<p class="plan-empty">Noch kein Look</p>';
    return `
      <div class="plan-look">${items.map(item => `
        <button type="button" class="plan-part" data-plan="detail" data-key="${escapeHtml(item.id)}" title="${escapeHtml(item.name)}" aria-label="${escapeHtml(item.name)} ansehen">${imageTag(item)}</button>`).join('')}
      </div>
      <p class="plan-items">${items.map(item => escapeHtml(item.name)).join(' · ')}</p>`;
  }

  // ─── Schrank ──────────────────────────────

  function sortedGarments(items, key) {
    return [...items].sort((a, b) => {
      let diff = 0;
      if (key === 'farbe') diff = (a.farbe || '').localeCompare(b.farbe || '', 'de');
      if (key === 'anzahl') diff = (b.anzahl_getragen || 0) - (a.anzahl_getragen || 0);
      if (key === 'zuletzt') diff = (b.zuletzt_getragen || '').localeCompare(a.zuletzt_getragen || '');
      return diff || a.name.localeCompare(b.name, 'de');
    });
  }

  function setupSchrank() {
    const order = byId('sort-order');
    order.value = KAData.getPreference('sort') || 'name';
    if (!order.value) order.value = 'name';
    order.addEventListener('change', () => {
      KAData.setPreference('sort', order.value);
      renderSchrank();
    });
    byId('schrank-search').addEventListener('input', renderSchrank);
    byId('btn-review').addEventListener('click', startReview);
    byId('btn-laundry-done').addEventListener('click', () => {
      KAData.update(KAData.getByFilter('waesche').map(item => item.id), { status: 'verfuegbar' });
      renderSchrank();
    });
    document.querySelectorAll('.filter-chip').forEach(chip => {
      chip.setAttribute('aria-pressed', String(chip.classList.contains('active')));
      chip.addEventListener('click', () => {
        document.querySelectorAll('.filter-chip').forEach(c => {
          c.classList.toggle('active', c === chip);
          c.setAttribute('aria-pressed', String(c === chip));
        });
        renderSchrank();
      });
    });
    byId('garment-grid').addEventListener('click', e => {
      const tile = e.target.closest('.garment-tile');
      if (tile) openDetail(tile.dataset.id);
    });
  }

  function renderSchrank() {
    const filter = document.querySelector('.filter-chip.active').dataset.filter;
    const items = sortedGarments(KAData.search(byId('schrank-search').value, KAData.getByFilter(filter)), byId('sort-order').value);
    const open = KAData.getSuggestions().length;
    byId('btn-review').hidden = !open;
    byId('review-text').textContent = `${open} ${open === 1 ? 'Vorschlag' : 'Vorschläge'} zu deinen Angaben`;
    byId('schrank-count').textContent = `${items.length} ${items.length === 1 ? 'Teil' : 'Teile'}`;
    byId('btn-laundry-done').hidden = filter !== 'waesche' || !KAData.getByFilter('waesche').length;

    byId('garment-grid').innerHTML = items.length
      ? items.map((item, index) => `
        <button type="button" class="garment-tile" style="--entry-delay:${Math.min(index, 7) * 25}ms" data-id="${escapeHtml(item.id)}">
          <span class="garment-img">
            ${imageTag(item)}
            ${item.status !== 'verfuegbar' ? `<span class="status-badge ${statusCssClass(item.status)}">${escapeHtml(statusLabel(item.status))}</span>` : ''}
          </span>
          <span class="tile-label">${escapeHtml(item.name)}</span>
        </button>
      `).join('')
      : `<p class="empty-state">${filter === 'waesche' ? 'Nichts in der Wäsche.' : 'Keine Kleidungsstücke gefunden.'}</p>`;
  }

  function exportData() {
    const url = URL.createObjectURL(new Blob([KAData.exportState()], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `klaiderschrank-export-${KAData.today()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function openImport(file) {
    try {
      const text = await file.text();
      if (text.includes('"klaiderschrank-vorschlaege"')) {
        KAData.importSuggestions(KAData.readSuggestions(JSON.parse(text)));
        renderPage();
        return startReview();
      }
      pendingImport = KAData.readExport(text);
    } catch (e) {
      openModal(`
        <h2 id="modal-title">Einlesen nicht möglich</h2>
        <p class="modal-text">${escapeHtml(e.message)}</p>`);
      return;
    }
    const { exportedAt, items, wearHistory, lookFeedback } = pendingImport;
    const date = new Date(exportedAt);
    openModal(`
      <h2 id="modal-title">Daten einlesen?</h2>
      <p class="modal-text">
        ${Number.isNaN(date.getTime()) ? 'Der Export' : `Der Export vom ${date.toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })}`}
        ersetzt deinen jetzigen Stand. Inhalt:<br>
        Teile mit eigenen Angaben: ${Object.keys(items).length}<br>
        Trageeinträge: ${wearHistory.length}<br>
        Look-Bewertungen: ${Object.keys(lookFeedback).length}<br>
        Korrigierte Teile: ${Object.values(items).filter(own => own.korrektur).length}
      </p>
      <div class="detail-actions">
        <button type="button" class="btn btn-primary" data-action="import">Einlesen</button>
        <button type="button" class="btn btn-secondary" data-action="close">Abbrechen</button>
      </div>`);
  }

  function applyImport(state, undone = false) {
    const before = KAData.readExport(KAData.exportState());
    KAData.importState(state);
    generateOutfits();
    renderPage();
    if (undone) return closeModal();
    pendingImport = before;
    openModal(`
      <h2 id="modal-title">Daten eingelesen</h2>
      <p class="modal-text">Dein Stand aus der Datei ist jetzt aktiv.</p>
      <div class="detail-actions">
        <button type="button" class="btn btn-primary" data-action="close">Fertig</button>
        <button type="button" class="btn btn-secondary" data-action="import-undo">Rückgängig</button>
      </div>`);
  }

  // ─── Modal ────────────────────────────────

  function setupModal() {
    const modal = byId('detail-modal');
    byId('modal-close').addEventListener('click', closeModal);
    // Neben das Fenster tippen schließt es, aber nie ein Formular: So schließt man am Handy die Tastatur.
    // Beim Markieren mit der Maus kann der Klick außerhalb enden, deshalb zählt auch, wo er beginnt.
    let pressedOutside = false;
    modal.addEventListener('pointerdown', e => { pressedOutside = e.target === modal; });
    modal.addEventListener('click', e => {
      if (e.target === modal && pressedOutside && !modal.querySelector('form')) closeModal();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
    byId('detail-content').addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (btn) handleDetailAction(btn);
    });
    // Feedback-Text auch dann behalten, wenn das Fenster ohne „Speichern“ geschlossen wird
    byId('detail-content').addEventListener('change', e => {
      if (e.target.closest('#feedback-form')) KAData.setAppFeedback(e.target.value);
    });
    byId('detail-content').addEventListener('submit', e => {
      e.preventDefault();
      const start = formStart;
      formStart = null;
      if (e.target.id === 'correct-form') saveCorrection(e.target);
      if (e.target.id === 'event-form') saveEvent(e.target);
      if (e.target.id === 'trip-form') saveTrip(e.target);
      if (e.target.id === 'feedback-form') {
        KAData.setAppFeedback(new FormData(e.target).get('text'));
        closeModal();
      }
      if (e.target.isConnected && byId('detail-modal').classList.contains('open')) formStart = start; // Angaben fehlen noch
    });
  }

  const formText = form => JSON.stringify([...new FormData(form)]);

  /** Formular mit Eingaben, die noch nicht gespeichert sind. Das Feedback speichert sich selbst. */
  function unsavedForm() {
    const form = byId('detail-content').querySelector('form');
    return form && form.id !== 'feedback-form' && formStart !== null && formText(form) !== formStart ? form : null;
  }

  function askUnsaved(form) {
    if (!byId('unsaved')) {
      form.insertAdjacentHTML('afterbegin', `
        <div class="unsaved" id="unsaved" role="alert">
          <p>Deine Eingaben sind noch nicht gespeichert.</p>
          <div class="detail-actions">
            <button type="submit" class="btn btn-primary">Speichern</button>
            <button type="button" class="btn btn-secondary" data-action="discard">Verwerfen</button>
          </div>
        </div>`);
    }
    byId('unsaved').scrollIntoView({ block: 'center' });
    byId('unsaved').querySelector('button').focus({ preventScroll: true });
  }

  function openModal(html) {
    const modal = byId('detail-modal');
    const title = () => (byId('modal-title') || {}).textContent;
    const before = title();
    byId('detail-content').innerHTML = html;
    const form = byId('detail-content').querySelector('form');
    formStart = form ? formText(form) : null;
    // Neuer Inhalt beginnt oben, beim Aktualisieren desselben Teils bleibt die Position
    if (title() !== before) modal.querySelector('.modal-content').scrollTop = 0;
    if (modal.classList.contains('open')) return;
    modalOpener = document.activeElement;
    modal.classList.add('open');
    byId('app').inert = true;
    document.body.classList.add('no-scroll');
    byId('modal-close').focus();
  }

  function closeModal() {
    const modal = byId('detail-modal');
    if (!modal.classList.contains('open')) return;
    const unsaved = unsavedForm();
    if (unsaved) return askUnsaved(unsaved);
    formStart = null;
    modal.classList.remove('open');
    byId('app').inert = false;
    swapChoices = [];
    document.body.classList.remove('no-scroll');
    if (modalOpener && modalOpener.isConnected) modalOpener.focus({ preventScroll: true });
    if (reloadPending) location.reload();
  }

  /** `saved`: direkt nach einer Korrektur, true = gespeichert, false = der Browser speichert nicht. */
  function openDetail(id, saved = null) {
    const item = KAData.getById(id);
    if (!item) return;

    const dates = KAData.getWearDates(id, 5);
    const wornToday = dates[0] === KAData.today();
    const count = item.anzahl_getragen || 0;
    const corrected = correctedFields(id);
    const views = KAData.getViews(id);
    const matches = KAOutfits.matchesFor(item, currentOccasion, KAWeather.getCondition());
    const suggested = KAData.getSuggestions().find(entry => entry.id === id);

    openModal(`
      <button type="button" class="detail-image zoom" data-action="zoom" aria-pressed="false" aria-label="Foto vergrößern">${imageTag(item, true)}</button>
      ${views.length ? `<div class="detail-views">${views.map(view => `
        <button type="button" class="plan-part" data-action="detail" data-id="${escapeHtml(view.id)}" aria-label="Weiteres Foto ansehen">${imageTag(view)}</button>`).join('')}</div>` : ''}
      <h2 id="modal-title">${escapeHtml(item.name)}</h2>
      ${saved === null ? '' : `<p class="${saved ? 'saved' : 'form-error'}" role="status">${saved ? '✓ Gespeichert' : 'Nicht gespeichert: Dein Browser lässt das Speichern gerade nicht zu.'}</p>`}
      <div class="stars" role="group" aria-label="Bewertung">
        ${[1, 2, 3, 4, 5].map(n => `
          <button type="button" class="star${n <= item.bewertung ? ' on' : ''}" data-action="rate" data-id="${escapeHtml(id)}" data-value="${n}"
                  aria-label="${n} von 5 Sternen" aria-pressed="${n === item.bewertung}">★</button>`).join('')}
      </div>
      <div class="detail-meta">
        ${DETAIL_FIELDS.filter(field => item[field] || field === 'regenfest').map(field =>
          `<span${corrected.includes(field) ? ' class="corrected"' : ''}>${FIELD_LABELS[field]}: ${escapeHtml(fieldText(field, item[field]))}</span>`).join('')}
      </div>
      ${styleNote(item)}
      <div class="detail-note">
        ${suggested ? `<button type="button" class="link-btn" data-action="review" data-id="${escapeHtml(id)}">Dazu gibt es einen Vorschlag: ansehen</button>` : ''}
        ${corrected.length ? `<p>Von dir korrigiert: ${corrected.map(field => FIELD_LABELS[field]).join(', ')}</p>` : ''}
        ${item.hinweis ? `<p>Hinweis: ${escapeHtml(item.hinweis)}</p>` : ''}
        <button type="button" class="link-btn" data-action="correct" data-id="${escapeHtml(id)}">Stimmt etwas nicht? Angaben korrigieren</button>
      </div>
      ${matches.length ? `<h3>Passt gut zu</h3><div class="detail-views">${matches.map(g =>
        `<button type="button" class="plan-part" data-action="detail" data-id="${escapeHtml(g.id)}" aria-label="${escapeHtml(g.name)} ansehen">${imageTag(g)}</button>`).join('')}</div>` : ''}
      <div class="detail-history">
        <p>${count ? `${count}× getragen · Zuletzt getragen: ${relativeDay(item.zuletzt_getragen)}` : 'Noch nicht getragen'}</p>
        ${dates.length ? `<ul>${dates.map(d => `<li>${formatDate(d)}</li>`).join('')}</ul>` : ''}
      </div>
      <div class="detail-actions">
        <button type="button" class="btn btn-primary" data-action="wear" data-id="${escapeHtml(id)}" ${wornToday ? 'disabled' : ''}>${wornToday ? '✓ Heute getragen' : 'Heute getragen'}</button>
        ${item.status === 'verfuegbar' ? `<button type="button" class="btn btn-secondary" data-action="laundry" data-id="${escapeHtml(id)}">In die Wäsche</button>` : ''}
        ${item.status === 'waesche' ? `<button type="button" class="btn btn-secondary" data-action="clean" data-id="${escapeHtml(id)}">Wieder sauber</button>` : ''}
        ${['verfuegbar', 'waesche'].includes(item.status)
          ? `<button type="button" class="btn btn-danger" data-action="sort-out" data-id="${escapeHtml(id)}">Aussortieren</button>`
          : `<button type="button" class="btn btn-secondary" data-action="keep" data-id="${escapeHtml(id)}">Zurückholen</button>`}
      </div>
    `);
  }

  /** Fachliche Einschätzung zum Teil. Sie ist als solche beschriftet, denn sie ist keine feste Angabe. */
  function styleNote({ stil }) {
    if (!stil) return '';
    const uses = stil.nur ? `Nur für ${KAData.STYLE_ONLY[stil.nur]}` : stil.einsatz.map(use => KAData.STYLE_USES[use]).join(', ');
    return `
      <div class="detail-style">
        <h3>Stil-Einschätzung</h3>
        <p>${escapeHtml(stil.kommentar)}</p>
        <p class="detail-style-facts">${[uses, KAData.STYLE_SEASONS[stil.saison], KAData.STYLE_ROLES[stil.rolle]].map(escapeHtml).join(' · ')}</p>
      </div>`;
  }

  function handleDetailAction(btn) {
    const { action, id, value } = btn.dataset;
    if (action === 'outfit-swap') {
      const chosen = swapChoices[Number(value)];
      if (!chosen) return;
      const checked = validateSwapChoice(chosen, currentOccasion, KAWeather.getCondition());
      if (!checked) {
        byId('swap-status').textContent = 'Dieser Vorschlag passt inzwischen nicht mehr. Bitte schließe die Auswahl und öffne sie erneut.';
        return;
      }
      currentOutfits[currentOutfitIndex] = checked;
      const selectedSlot = swapSlot;
      swapChoices = [];
      closeModal();
      showOutfit(currentOutfitIndex);
      byId('outfit-collage').querySelector(`.collage-swap[data-slot="${selectedSlot}"]`)?.focus({ preventScroll: true });
      showNote('Teil ausgetauscht.');
      return;
    }
    if (action === 'zoom') {
      const zoom = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(zoom));
      btn.setAttribute('aria-label', zoom ? 'Foto verkleinern' : 'Foto vergrößern');
      return;
    }
    if (action === 'copy') return copyListing(btn);
    if (action === 'close' || action === 'discard') {
      formStart = null;
      return closeModal();
    }
    if (action === 'correct') return openCorrection(id);
    if (action === 'review') return openReview(id);
    if (action === 'review-yes' || action === 'review-no') return decideReview([id], action === 'review-yes');
    if (action === 'review-other') return openCorrection(id, true);
    if (action === 'review-later') { reviewSkipped.push(id); return openReview(); }
    if (action === 'review-all') return decideReview(sureSuggestions(), true);
    if (action === 'review-undo') {
      KAData.undoDecision(reviewUndo);
      reviewUndo = null;
      afterReview();
      return openReview(id);
    }
    if (action === 'detail') return openDetail(id);
    if (action === 'report') return openReport();
    if (action === 'reset-correction') {
      KAData.correct(id, {});
      renderPage();
      return openDetail(id);
    }
    if (action === 'import') return applyImport(pendingImport);
    if (action === 'import-undo') return applyImport(pendingImport, true);

    if (action === 'rate') {
      // Noch einmal auf denselben Stern tippen entfernt die Bewertung
      const stars = Number(value);
      KAData.update(id, { bewertung: KAData.getById(id).bewertung === stars ? 0 : stars });
    }
    if (action === 'wear') KAData.markWorn(id);
    if (action === 'laundry') KAData.update(id, { status: 'waesche' });
    if (action === 'clean') KAData.update(id, { status: 'verfuegbar' });
    if (action === 'sort-out') KAData.update(id, { status: 'weg' });
    if (action === 'keep') KAData.keep(id);

    renderPage();
    if (['sort-out', 'laundry', 'clean'].includes(action)) closeModal();
    else openDetail(id);
  }

  // ─── Korrekturen und Feedback ─────────────

  function correctedFields(id) {
    const entry = KAData.getCorrections().find(c => c.id === id);
    return entry ? entry.aenderungen.map(change => change.feld) : [];
  }

  function fieldText(field, value) {
    if (field === 'regenfest' || field === 'foto_falsch') return value ? 'ja' : 'nein';
    if (field === 'kategorie') return CATEGORY_LABELS[value] || value;
    if (field === 'ansicht_von' && KAData.getById(value)) return KAData.getById(value).name;
    const levels = { foermlichkeit: FORMALITY_LEVELS, waerme: WARMTH_LEVELS }[field];
    const level = levels && levels.find(([n]) => n === value);
    if (level) return `${level[0]} (${level[1]})`;
    return value === null || value === undefined || value === '' ? 'leer' : String(value);
  }

  function selectField(field, value, options) {
    const known = options.some(([key]) => key === value) ? options : [[value, fieldText(field, value)], ...options];
    return `<label class="field">${FIELD_LABELS[field]}
      <select name="${field}">${known.map(([key, label]) =>
        `<option value="${escapeHtml(key)}"${key === value ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select></label>`;
  }

  /** Alle im Katalog vorkommenden Werte, damit Farben und Muster einheitlich geschrieben bleiben. */
  function knownValues(...fields) {
    const values = new Set(KAData.getAll().flatMap(g => fields.map(field => g[field])));
    if (fields.includes('farbe')) KAData.FAVOURITE_COLORS.forEach(c => c.farben.forEach(f => values.add(f)));
    return [...values].filter(Boolean).sort((a, b) => a.localeCompare(b, 'de')).map(value => [value, value]);
  }

  /** `review`: aus der Prüfung heraus, dann stehen die vorgeschlagenen Werte schon im Formular. */
  function openCorrection(id, review = false) {
    const suggested = review ? KAData.getSuggestions().find(entry => entry.id === id) : null;
    const item = { ...KAData.getById(id), ...Object.fromEntries((suggested ? suggested.aenderungen : []).map(change => [change.feld, change.neu])) };
    const others = KAData.getPieces().filter(g => g.id !== id && !KAData.getViews(id).length).map(g => [g.id, g.name]).sort((a, b) => a[1].localeCompare(b[1], 'de'));
    const colors = knownValues('farbe', 'farbe2');
    const categories = Object.keys(KAData.CATEGORY_DEFAULTS)
      .map(key => [key, CATEGORY_LABELS[key] || key])
      .sort((a, b) => a[1].localeCompare(b[1], 'de'));
    const levels = list => list.map(([n, label]) => [n, `${n} – ${label}`]);

    openModal(`
      <h2 id="modal-title">Angaben korrigieren</h2>
      <form id="correct-form" data-id="${escapeHtml(id)}"${review ? ' data-review="1"' : ''}>
        <div class="form-grid">
          <label class="field field-wide">Name
            <input type="text" name="name" value="${escapeHtml(item.name)}" maxlength="80" required></label>
          ${selectField('kategorie', item.kategorie, categories)}
          ${selectField('muster', item.muster || '', [['', 'unbekannt'], ...knownValues('muster')])}
          ${selectField('farbe', item.farbe || '', [['', 'unbekannt'], ...colors])}
          ${selectField('farbe2', item.farbe2 || '', [['', 'keine'], ...colors])}
          ${selectField('foermlichkeit', item.foermlichkeit, levels(FORMALITY_LEVELS))}
          ${selectField('waerme', item.waerme, levels(WARMTH_LEVELS))}
          <label class="field">Marke
            <input type="text" name="marke" value="${escapeHtml(item.marke)}" maxlength="60" autocomplete="off" autocorrect="off" spellcheck="false"></label>
          <label class="field">Größe
            <input type="text" name="groesse" value="${escapeHtml(item.groesse)}" maxlength="30" autocomplete="off" autocorrect="off" spellcheck="false"></label>
          <label class="check field-wide"><input type="checkbox" name="regenfest" ${item.regenfest ? 'checked' : ''}>Regenfest</label>
          <label class="check field-wide"><input type="checkbox" name="foto_falsch" ${item.foto_falsch ? 'checked' : ''}>Foto passt nicht oder ist schlecht freigestellt</label>
          <div class="field-wide">${selectField('ansicht_von', item.ansicht_von || '', [['', 'eigenes Teil'], ...others])}</div>
          <label class="field field-wide">Hinweis
            <textarea name="hinweis" rows="2" maxlength="1000" placeholder="z.B. Knopf fehlt, gehört zum Anzug, ist doppelt">${escapeHtml(item.hinweis)}</textarea></label>
        </div>
        <div class="detail-actions">
          <button type="submit" class="btn btn-primary">Speichern</button>
          <button type="button" class="btn btn-secondary" data-action="${review ? 'review' : 'detail'}" data-id="${escapeHtml(id)}">Abbrechen</button>
          ${correctedFields(id).length ? `<button type="button" class="btn btn-secondary" data-action="reset-correction" data-id="${escapeHtml(id)}">Alle Korrekturen verwerfen</button>` : ''}
        </div>
      </form>`);
  }

  function saveCorrection(form) {
    const data = new FormData(form);
    const values = Object.fromEntries(data);
    const saved = KAData.correct(form.dataset.id, {
      ...values,
      foermlichkeit: Number(values.foermlichkeit),
      waerme: Number(values.waerme),
      regenfest: data.has('regenfest'),
      foto_falsch: data.has('foto_falsch'),
    });
    if (form.dataset.review) return decideReview([form.dataset.id], false);
    renderPage();
    openDetail(form.dataset.id, saved);
  }

  // ─── Vorschläge prüfen ────────────────────

  function startReview() {
    reviewSkipped = [];
    reviewUndo = null;
    openReview();
  }

  const sureSuggestions = () => KAData.getSuggestions().filter(entry => !entry.aenderungen.some(change => change.unsicher)).map(entry => entry.id);

  /** Zeigt einen Vorschlag nach dem anderen: Foto, bisherige und neue Angabe. */
  function openReview(id) {
    const open = KAData.getSuggestions();
    const entry = open.find(e => e.id === id) || open.find(e => !reviewSkipped.includes(e.id));
    const undo = reviewUndo ? '<button type="button" class="link-btn" data-action="review-undo">Letzte Entscheidung rückgängig</button>' : '';
    if (!entry) {
      return openModal(`
        <h2 id="modal-title">Alles geprüft</h2>
        <p class="modal-text">${open.length ? `${open.length} Vorschläge hast du auf später verschoben. Du findest sie im Schrank.` : 'Es sind keine Vorschläge offen.'}</p>
        <div class="detail-actions"><button type="button" class="btn btn-primary" data-action="close">Fertig</button></div>
        ${undo}`);
    }

    const item = KAData.getById(entry.id);
    const key = escapeHtml(entry.id);
    const view = entry.aenderungen.find(change => change.feld === 'ansicht_von');
    const main = view && KAData.getById(view.neu);
    const sure = sureSuggestions().length;
    openModal(`
      <h2 id="modal-title">Stimmt das?</h2>
      <p class="listing-hint">Noch ${open.length} offen. Die Vorschläge stammen aus einer Prüfung der Fotos. Nichts ändert sich ohne dein Ja.</p>
      <div class="review-images">
        <div class="detail-image">${imageTag(item)}</div>
        ${main ? `<div class="detail-image">${imageTag(main)}</div>` : ''}
      </div>
      ${main ? '<p class="review-question">Zeigen beide Fotos dasselbe Teil? Dann erscheint es im Schrank nur noch einmal.</p>' : `
      <dl class="review-list">${entry.aenderungen.map(change => `
        <div><dt>${FIELD_LABELS[change.feld]}</dt>
          <dd><s>${escapeHtml(fieldText(change.feld, change.alt))}</s> <strong>${escapeHtml(fieldText(change.feld, change.neu))}</strong>${change.unsicher ? ' <span class="status-badge laundry">unsicher</span>' : ''}</dd></div>`).join('')}</dl>`}
      <div class="detail-actions review-actions">
        <button type="button" class="btn btn-primary" data-action="review-yes" data-id="${key}">Stimmt</button>
        <button type="button" class="btn btn-secondary" data-action="review-no" data-id="${key}">${main ? 'Nein, zwei Teile' : 'Nein, so lassen'}</button>
        <button type="button" class="btn btn-secondary" data-action="review-other" data-id="${key}">Anders</button>
        <button type="button" class="btn btn-secondary" data-action="review-later" data-id="${key}">Später</button>
      </div>
      ${undo}
      ${sure > 1 ? `<div class="review-all"><p class="listing-hint">Keine Lust auf Einzelprüfung? Unsichere Vorschläge bleiben dabei offen.</p>
        <button type="button" class="btn btn-secondary" data-action="review-all">Alle ${sure} sicheren übernehmen</button></div>` : ''}`);
  }

  function decideReview(ids, accept) {
    reviewUndo = KAData.decideSuggestions(ids, accept);
    afterReview();
    openReview();
  }

  /** Geänderte Angaben gelten sofort auch für die Looks von heute. */
  function afterReview() {
    renderPage();
    if (currentPage !== 'heute') outfitDay = null;
  }

  function changeText({ feld, alt, neu }) {
    if (feld === 'hinweis') return `Hinweis: ${neu}`;
    if (feld === 'foto_falsch') return FIELD_LABELS.foto_falsch;
    return `${FIELD_LABELS[feld]}: ${fieldText(feld, alt)} → ${fieldText(feld, neu)}`;
  }

  function openFeedback() {
    const corrections = KAData.getCorrections();
    openModal(`
      <h2 id="modal-title">Feedback</h2>
      <p class="modal-text">Einzelne Teile korrigierst du in ihrer Detailansicht. Hier ist Platz für alles andere. Es bleibt auf diesem Gerät, bis du den Bericht kopierst.</p>
      <form id="feedback-form">
        <label class="field">Was stört, fehlt oder stimmt nicht?
          <textarea name="text" rows="4" maxlength="5000">${escapeHtml(KAData.getAppFeedback())}</textarea></label>
        <div class="detail-actions form-actions">
          <button type="submit" class="btn btn-primary">Speichern</button>
          <button type="button" class="btn btn-secondary" data-action="report">Bericht für Claude oder Codex</button>
        </div>
      </form>
      <h3 class="section-subtitle">Korrigierte Teile: ${corrections.length}</h3>
      <ul class="correction-list">${corrections.map(c => `
        <li><button type="button" class="link-btn" data-action="detail" data-id="${escapeHtml(c.id)}">${escapeHtml(KAData.getById(c.id).name)}</button>
          ${c.aenderungen.map(change => `<div>${escapeHtml(changeText(change))}</div>`).join('')}</li>`).join('')}</ul>
      <p class="app-version">${VERSION}<br>${storageText()}</p>`);
  }

  function reportText() {
    const corrections = KAData.getCorrections();
    return [
      `KlAIderschrank – Feedback vom ${KAData.today()} (${VERSION})`,
      '',
      `Zur App: ${KAData.getAppFeedback() || 'nichts notiert'}`,
      '',
      `Korrigierte Teile: ${corrections.length}`,
      ...corrections.flatMap(c => ['', `${c.id} (${c.name})`, ...c.aenderungen.map(change => `- ${changeText(change)}`)]),
    ].join('\n');
  }

  function openReport() {
    // Noch nicht gespeicherten Text aus dem Feedback-Feld mitnehmen
    const form = byId('feedback-form');
    if (form) KAData.setAppFeedback(new FormData(form).get('text'));
    openModal(`
      <h2 id="modal-title">Bericht</h2>
      <p class="listing-hint">Kopiere den Text und füge ihn im Chat ein.</p>
      <textarea id="listing-text" class="listing-text" rows="12" aria-label="Bericht">${escapeHtml(reportText())}</textarea>
      <div class="detail-actions">
        <button type="button" class="btn btn-primary" data-action="copy">Text kopieren</button>
      </div>`);
  }

  // ─── Entdecken ────────────────────────────

  const SLOT_LABELS = { oberteil: 'Oberteile', hose: 'Hosen', schuh: 'Schuhe', jacke: 'Jacken' };
  const GAP_OCCASIONS = { buero: 'Büro', ausgehen: 'Ausgehen', sport: 'Sport', festlich: 'Festliche Anlässe' };

  function setupEntdecken() {
    byId('btn-rediscover').addEventListener('click', () => {
      rediscovered = [];
      renderEntdecken();
    });
    byId('rediscover-list').addEventListener('click', e => {
      const btn = e.target.closest('[data-id]');
      if (btn) lookAround(btn.dataset.id);
    });
  }

  function renderEntdecken() {
    const available = KAData.getAvailable();
    if (!rediscovered.length || rediscovered.some(item => !available.includes(item))) {
      rediscovered = KAOutfits.rediscover(currentOccasion, KAWeather.getCondition());
    }
    byId('btn-rediscover').hidden = !rediscovered.length;
    byId('rediscover-list').innerHTML = rediscovered.map(item => `
      <button type="button" class="plan-part" data-id="${escapeHtml(item.id)}" title="${escapeHtml(item.name)}" aria-label="Look mit ${escapeHtml(item.name)}">${imageTag(item)}</button>`).join('')
      || '<p class="plan-empty">Gerade ist nichts verfügbar.</p>';

    const gaps = KAOutfits.gaps(Object.keys(GAP_OCCASIONS));
    const open = KAData.getSuggestions().length;
    byId('gap-hint').textContent = (gaps.length ? 'Hier hast du höchstens ein Teil, das wirklich passt.' : 'Für Büro, Ausgehen, Sport und Feiern hast du überall Auswahl.')
      + (open ? ` Genauer wird es, wenn du die offenen Vorschläge im Schrank geprüft hast.` : '');
    const gapText = gap => (gap.items.length ? `nur ${escapeHtml(gap.items[0].name)}` : 'nichts Passendes');
    byId('gap-list').innerHTML = gaps.map(gap =>
      `<li><strong>${GAP_OCCASIONS[gap.occasion]}, ${SLOT_LABELS[gap.slot]}:</strong> ${gapText(gap)}</li>`).join('');

    renderStyleDna();
  }

  /** Wofür der Schrank taugt und was davon gut ankommt. Ohne Stilprofile bleibt der Abschnitt weg. */
  function renderStyleDna() {
    const { teile, beurteilt, richtungen, farben } = KAData.getStyleProfile();
    byId('dna').hidden = !teile;
    if (!teile) return;
    const share = r => Math.round(r.anzahl / teile * 100);
    byId('dna-list').innerHTML = richtungen.slice().sort((a, b) => b.anzahl - a.anzahl).map(r => `
      <div><dt>${r.label}</dt><dd><progress max="100" value="${share(r)}" aria-label="${r.label}">${share(r)} %</progress> ${r.anzahl}</dd></div>`).join('');
    const known = richtungen.filter(r => r.gern !== null).sort((a, b) => b.gern - a.gern);
    const [best, last] = [known[0], known[known.length - 1]];
    byId('dna-text').textContent = `Deine häufigsten Farben: ${farben.slice(0, 3).map(c => c.label).join(', ')}. `
      + (!best ? `Was du davon wirklich magst, lernt die App aus Sternen, Herzen und getragenen Looks (bisher ${beurteilt} ${beurteilt === 1 ? 'Teil' : 'Teile'}).`
        : best.gern <= 0 ? 'Bisher kommt noch keine Richtung richtig gut bei dir an.'
        : `Am liebsten magst du ${best.label}.${last !== best && last.gern < 0 ? ` ${last.label} schlägt die App seltener vor.` : ''}`);
  }

  /** Stellt einen Look mit diesem Teil zusammen und zeigt ihn auf „Heute“. */
  function lookAround(id) {
    const outfit = KAOutfits.around(KAData.getById(id), currentOccasion, KAWeather.getCondition());
    if (!outfit) return openDetail(id);
    if (outfitDay !== KAData.today()) generateOutfits();
    currentOutfits = [outfit, ...currentOutfits].slice(0, 5);
    currentOutfitIndex = 0;
    hideNote();
    navigate('heute');
  }

  // ─── Profil ───────────────────────────────

  function setupProfil() {
    byId('btn-feedback').addEventListener('click', openFeedback);
    byId('btn-review-profile').addEventListener('click', startReview);
    byId('btn-export').addEventListener('click', exportData);
    byId('btn-import').addEventListener('click', () => byId('import-file').click());
    byId('import-file').addEventListener('change', e => {
      const file = e.target.files[0];
      e.target.value = ''; // sonst löst dieselbe Datei beim zweiten Mal nichts aus
      if (file) openImport(file);
    });
  }

  function renderProfil() {
    const profile = KAData.getProfile();
    const colors = KAData.FAVOURITE_COLORS.filter(c => profile && profile.lieblingsfarben.includes(c.key)).map(c => c.label);
    const style = profile && STYLES.find(s => s.key === profile.stil);
    byId('profile-style').textContent = profile
      ? `${style ? style.label : 'Casual'} · Lieblingsfarben: ${colors.join(', ') || 'keine gewählt'}`
      : 'Noch nicht festgelegt. Mit Stil und Lieblingsfarben werden die Vorschläge passender.';

    const pieces = KAData.getPieces();
    const worn = pieces.filter(item => item.anzahl_getragen).sort((a, b) => b.anzahl_getragen - a.anzahl_getragen);
    const open = KAData.getSuggestions().length;
    const rows = [
      ['Teile', pieces.length],
      ['Davon in der Wäsche', pieces.filter(item => item.status === 'waesche').length],
      ['Schon getragen', worn.length],
      ...(worn.length ? [['Am häufigsten', `${worn[0].name} (${worn[0].anzahl_getragen}×)`]] : []),
      ['Von dir bestätigt oder korrigiert', KAData.getCorrections().length],
      ['Offene Vorschläge', open],
    ];
    byId('profile-numbers').innerHTML = rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join('');
    byId('btn-review-profile').hidden = !open;
    byId('profile-version').innerHTML = `${VERSION}<br>${storageText()}`;
  }

  // ─── Verkaufen ────────────────────────────

  function saleSummary(items) {
    const active = items.filter(item => item.status !== 'verkauft');
    let cents = 0, missing = 0;
    for (const item of active) {
      const match = String(item.preis || '').trim().match(/^(\d+)(?:[,.](\d{1,2}))?\s*(?:€|EUR)?\s*(?:VB)?$/i);
      if (match) cents += Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
      else missing++;
    }
    const value = (cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
    return `${active.length} offen · ${items.length - active.length} verkauft · Geschätzter Gesamtwert der offenen Teile ${value}`
      + (missing ? ` (${missing} ohne auswertbaren Preis)` : '');
  }

  /** Noch nicht markierte Teile zeigen zuerst ihren wirklichen Status. */
  function saleStages(item) {
    const stages = ['verkaufen', 'inseriert', 'verkauft'];
    return stages.includes(item.status) ? stages : [item.status, ...stages];
  }

  function setupVerkaufen() {
    const list = byId('sell-list');
    list.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'listing') openListing(btn.dataset.id);
      if (btn.dataset.action === 'detail') openDetail(btn.dataset.id);
      if (btn.dataset.action === 'keep') {
        const saved = KAData.keep(btn.dataset.id);
        if (saved) renderVerkaufen();
        byId('sale-save-note').textContent = saved ? 'Wieder im Schrank.' : 'Nicht gespeichert. Der bisherige Status bleibt erhalten.';
      }
    });
    list.addEventListener('change', e => {
      const field = e.target.matches('.price-input') ? 'preis' : e.target.matches('.sale-stage') ? 'status' : null;
      if (!field) return;
      const item = KAData.getById(e.target.dataset.id);
      if (!item) return;
      const previous = item[field];
      const saved = KAData.update(item.id, { [field]: e.target.value.trim() });
      if (!saved) e.target.value = previous || '';
      byId('sale-save-note').textContent = saved ? 'Gespeichert.' : 'Nicht gespeichert. Der bisherige Wert bleibt erhalten.';
      if (field === 'status' && saved) {
        refreshOutfits();
      }
      byId('sale-summary').textContent = saleSummary(KAData.getSellCandidates());
    });
  }

  function renderVerkaufen() {
    const candidates = KAData.getSellCandidates();

    byId('sale-summary').textContent = saleSummary(candidates);
    byId('sell-list').innerHTML = candidates.length
      ? candidates.map(item => {
        const id = escapeHtml(item.id);
        const worn = item.zuletzt_getragen ? `Zuletzt getragen: ${relativeDay(item.zuletzt_getragen)}` : 'Noch nicht getragen';
        return `
        <div class="sell-item">
          <button type="button" class="sell-item-img" data-action="detail" data-id="${id}" aria-label="${escapeHtml(item.name)} ansehen">${imageTag(item)}</button>
          <div class="sell-item-info">
            <div class="sell-item-name">${escapeHtml(item.name)}</div>
            <div class="sell-item-hint">${item.marke ? escapeHtml(item.marke) + ' · ' : ''}${worn}</div>
            <label>Status
              <select class="sale-stage" data-id="${id}">
                ${saleStages(item).map(stage =>
                  `<option value="${stage}" ${item.status === stage ? 'selected' : ''}>${statusLabel(stage)}</option>`).join('')}
              </select>
            </label>
            <label class="sell-item-price">Preisvorschlag
              <input type="text" class="price-input" data-id="${id}" value="${escapeHtml(item.preis)}" placeholder="z.B. 15 € VB" maxlength="40">
            </label>
          </div>
          <div class="sell-item-actions">
            <button type="button" class="btn btn-primary btn-small" data-action="listing" data-id="${id}">Anzeige erstellen</button>
            <button type="button" class="btn btn-secondary btn-small" data-action="keep" data-id="${id}">Doch behalten</button>
          </div>
        </div>`;
      }).join('')
      : '<p class="empty-state">Keine Verkaufskandidaten.<br>Sortiere Teile im Schrank aus oder gib ihnen einen Stern.</p>';
  }

  function listingText(item) {
    const color = [item.farbe, item.farbe2].filter(Boolean).join(' / ');
    const price = /^\d+([.,]\d+)?$/.test(item.preis || '') ? `${item.preis} €` : item.preis;
    return [
      item.name,
      '',
      `Marke: ${item.marke || MISSING}`,
      `Größe: ${item.groesse || MISSING}`,
      `Farbe: ${color || MISSING}`,
      `Zustand: gebraucht, ${MISSING}`,
      `Preis: ${price || MISSING}`,
    ].join('\n');
  }

  function openListing(id) {
    const item = KAData.getById(id);
    if (!item) return;
    const text = listingText(item);
    openModal(`
      <h2 id="modal-title">Verkaufsanzeige</h2>
      <p class="listing-hint">Prüfe Name und Farbe am Foto und ergänze die offenen Angaben.</p>
      <textarea id="listing-text" class="listing-text" rows="${text.split('\n').length + 2}" aria-label="Anzeigentext">${escapeHtml(text)}</textarea>
      <div class="detail-actions">
        <button type="button" class="btn btn-primary" data-action="copy">Text kopieren</button>
      </div>
    `);
  }

  async function copyListing(btn) {
    const area = byId('listing-text');
    try {
      await navigator.clipboard.writeText(area.value);
      btn.textContent = '✓ Kopiert';
    } catch (e) {
      // Ohne Zugriff auf die Zwischenablage: Text markieren, damit er sich von Hand kopieren lässt
      area.focus();
      area.select();
      btn.textContent = 'Text ist markiert';
    }
    setTimeout(() => { btn.textContent = 'Text kopieren'; }, 2000);
  }

  // ─── Anamnese ─────────────────────────────

  function setupAnamnese() {
    byId('style-chips').innerHTML = STYLES.map(s => `
      <label class="choice-chip"><input type="radio" name="stil" value="${s.key}"><span>${s.label}</span></label>`).join('');
    byId('color-swatches').innerHTML = KAData.FAVOURITE_COLORS.map(c => `
      <label class="swatch"><input type="checkbox" name="farbe" value="${c.key}">
        <span class="swatch-dot" style="background:var(--swatch-${c.key})"></span><span>${c.label}</span></label>`).join('');

    byId('anamnese-form').addEventListener('submit', e => {
      e.preventDefault();
      finishAnamnese(new FormData(e.target));
    });
    // Sofort speichern, damit nichts verloren geht, wenn die App ohne „Fertig“ geschlossen wird
    byId('anamnese-form').addEventListener('change', e => saveProfile(new FormData(e.currentTarget)));
    byId('btn-style').addEventListener('click', showAnamnese);
  }

  function showAnamnese() {
    const profile = KAData.getProfile() || { stil: 'casual', lieblingsfarben: [] };
    byId('anamnese-form').querySelectorAll('input').forEach(input => {
      input.checked = input.name === 'stil'
        ? input.value === profile.stil
        : profile.lieblingsfarben.includes(input.value);
    });
    byId('anamnese-overlay').classList.add('open');
    document.body.classList.add('no-scroll');
  }

  function saveProfile(data) {
    KAData.saveProfile({ stil: data.get('stil'), lieblingsfarben: data.getAll('farbe') });
  }

  function finishAnamnese(data) {
    saveProfile(data);
    byId('anamnese-overlay').classList.remove('open');
    document.body.classList.remove('no-scroll');
    generateOutfits();
    if (currentPage === 'schrank') renderProfil();
  }

  // ─── Aktualisieren und Offline-Betrieb ────

  /** Meldet sichtbar, wenn der Browser nichts speichert, und bittet ihn, die Daten dauerhaft zu behalten. */
  function setupStorage() {
    const warn = () => { byId('storage-warning').hidden = false; };
    document.addEventListener('speicherfehler', warn);
    if (!KAData.storedSince()) warn();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }

  function storageText() {
    const since = new Date(KAData.storedSince() || NaN);
    return Number.isNaN(since.getTime())
      ? 'Dieses Gerät speichert deine Daten nicht.'
      : `Gespeichert auf diesem Gerät seit ${since.toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })}`;
  }

  /** Auf dem Handy bleibt die App oft tagelang offen. Beim Zurückkehren gilt sonst das Wetter von gestern. */
  async function refreshOnReturn() {
    if (document.hidden) {
      // Preis und Feedback speichern beim Verlassen des Felds. Das Handy beendet die App sonst ohne dieses Ereignis.
      if (document.activeElement && document.activeElement.matches('.price-input, #feedback-form textarea')) document.activeElement.blur();
      return;
    }
    if (document.body.classList.contains('is-loading')) return;
    adoptOtherWindow();
    await KAWeather.fetch();
    renderWeather();
    if (currentPage === 'stylist') renderPlanen();
    renderHeute();
  }

  /** Zweites Fenster derselben App: dessen Änderungen übernehmen. Ein offenes Formular bleibt unberührt. */
  function adoptOtherWindow() {
    if (!document.body.classList.contains('is-loading') && KAData.syncState()) renderPage();
  }

  /** Vom oberen Rand nach unten ziehen lädt Katalog und Wetter neu. */
  function setupPullToRefresh() {
    const indicator = byId('pull-indicator');
    let startY = null;
    let ready = false;

    document.addEventListener('touchstart', e => {
      const blocked = document.body.classList.contains('no-scroll') || document.body.classList.contains('is-loading');
      startY = window.scrollY <= 0 && !blocked && e.touches.length === 1 ? e.touches[0].clientY : null;
      ready = false;
    }, { passive: true });

    document.addEventListener('touchmove', e => {
      if (startY === null) return;
      const distance = e.touches[0].clientY - startY;
      ready = distance > PULL_DISTANCE;
      indicator.hidden = distance < 30;
      indicator.textContent = ready ? 'Loslassen zum Aktualisieren' : 'Zum Aktualisieren ziehen';
    }, { passive: true });

    document.addEventListener('touchend', async () => {
      if (startY === null) return;
      startY = null;
      if (ready) {
        indicator.textContent = 'Wird aktualisiert…';
        await loadAll(true);
      }
      indicator.hidden = true;
    });
  }

  function setupServiceWorker() {
    // Lokal nicht, sonst zeigt der Testserver nach Änderungen alte Dateien
    if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
    const updating = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .catch(e => console.warn('Offline-Betrieb nicht verfügbar:', e));
    if (updating) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        // Nicht mitten in einer Eingabe neu laden
        if (byId('detail-modal').classList.contains('open')) reloadPending = true;
        else location.reload();
      }, { once: true });
    }
  }

  // ─── Hilfsfunktionen ──────────────────────

  function imageSources(item, detail) {
    // Nur freigegebene große Bilder anfordern, sonst käme pro Detail ein 404.
    const large = detail && item.gross === true && item.bild?.match(/^bilder(?:-neu)?\/([\w-]+\.webp)$/);
    return [...new Set([large && 'gross/' + large[1], item.bild, item.katalogBild].filter(Boolean))];
  }

  function imageTag(item, detail = false) {
    const [src, ...fallback] = imageSources(item, detail);
    return `<img src="${escapeHtml(src)}" data-fallback="${escapeHtml(JSON.stringify(fallback))}" alt="${escapeHtml(item.name)}" loading="lazy" data-kategorie="${escapeHtml(item.kategorie)}">`;
  }

  function retryImage(img) {
    const paths = JSON.parse(img.dataset.fallback || '[]');
    if (!paths.length) return showEmoji(img);
    img.src = paths.shift();
    img.dataset.fallback = JSON.stringify(paths);
  }

  function showEmoji(img) {
    const span = document.createElement('span');
    span.className = 'img-fallback';
    span.textContent = categoryEmoji(img.dataset.kategorie);
    img.replaceWith(span);
  }

  function categoryEmoji(cat) {
    const map = {
      hemd: '👔', tshirt: '👕', polo: '👕', longsleeve: '👕',
      pullover: '🧶', hoodie: '🧥', sweatshirt: '🧥', strickjacke: '🧶', fleece: '🧥',
      jacke: '🧥', mantel: '🧥', sakko: '🤵', softshell: '🧥', regenjacke: '🧥', parka: '🧥',
      weste: '🦺', tracht_weste: '🦺',
      hose: '👖', jeans: '👖', chino: '👖', shorts: '🩳', jogginghose: '👖', lederhose: '👖', badehose: '🩳',
      schuh: '👞', sneaker: '👟', stiefel: '🥾', sandale: '🩴', boot: '🥾',
      guertel: '🪢', krawatte: '👔', muetze: '🧢', schal: '🧣', hut: '🎩',
      hosentraeger: '🪢', manschettenknopf: '💎', einstecktuch: '🪹',
      socken: '🧦', skitasche: '🎿', schlafanzug: '🛏️',
    };
    return map[cat] || '👔';
  }

  function statusLabel(status) {
    return { verfuegbar: 'Im Schrank', waesche: 'Wäsche', weg: 'Aussortiert', verkaufen: 'Markiert', inseriert: 'Inseriert', verkauft: 'Verkauft' }[status] || status;
  }

  function statusCssClass(status) {
    return status === 'waesche' ? 'laundry' : 'dislike';
  }

  function relativeDay(date) {
    const days = KAData.daysSince(date);
    if (days <= 0) return 'heute';
    return days === 1 ? 'gestern' : `vor ${days} Tagen`;
  }

  function dayLabel(date) {
    const short = new Date(`${date}T12:00`).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
    const near = { [KAData.today()]: 'Heute, ', [KAData.today(1)]: 'Morgen, ' }[date] || '';
    return near + short;
  }

  function dayWeather(date) {
    const day = KAWeather.getDay(date);
    return day ? `${day.icon} ${day.min} bis ${day.max}°C${day.rainSum > 2 ? ' · Regen' : ''}` : 'Vorhersage nicht verfügbar';
  }

  function formatDate(date) {
    return new Date(`${date}T12:00`).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }

  // ─── Start ────────────────────────────────

  // Die Testseite lädt dieselben Skripte, hat aber keine App-Oberfläche
  document.addEventListener('DOMContentLoaded', () => { if (byId('app')) init(); });

  return { validateSwapChoice, confirmWearFeedback, saleStages, imageSources, retryImage, sortedGarments, saleSummary, offerInstall, navigate, escapeHtml, listingText, reportText, relativeDay, dayLabel };
})();
