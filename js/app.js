/**
 * KlAIderschrank – Haupt-App-Logik
 *
 * Navigation, Event-Handler, Seiten-Rendering, Anamnese.
 */

const KAApp = (() => {

  const VERSION = 'App-Version 1.2.2';

  const STYLES = [
    { key: 'sportlich', label: 'Sportlich' },
    { key: 'casual',    label: 'Casual' },
    { key: 'elegant',   label: 'Elegant' },
  ];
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
    einstecktuch: 'Einstecktuch', skitasche: 'Skitasche',
  };
  const FORMALITY_LEVELS = [[1, 'sehr leger'], [2, 'leger'], [3, 'Smart Casual'], [4, 'Business'], [5, 'festlich']];
  const WARMTH_LEVELS = [[0, 'wärmt nicht'], [1, 'sehr leicht'], [2, 'leicht'], [3, 'mittel'], [4, 'warm'], [5, 'sehr warm']];
  const FIELD_LABELS = {
    name: 'Name', kategorie: 'Kategorie', farbe: 'Farbe', farbe2: 'Zweitfarbe', muster: 'Muster',
    foermlichkeit: 'Förmlichkeit', waerme: 'Wärme', regenfest: 'Regenfest', marke: 'Marke', groesse: 'Größe',
    foto_falsch: 'Foto passt nicht', hinweis: 'Hinweis',
  };

  const DETAIL_FIELDS = ['kategorie', 'marke', 'groesse', 'farbe', 'farbe2', 'muster', 'foermlichkeit', 'waerme', 'regenfest'];

  let currentPage = 'heute';
  let currentOccasion = 'buero';
  let currentOutfits = [];
  let currentOutfitIndex = 0;
  let outfitDay = null;
  let modalOpener = null;
  let noteUndo = null;
  let pendingImport = null;

  const byId = id => document.getElementById(id);

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  async function init() {
    setupNavigation();
    setupHeute();
    setupSchrank();
    setupVerkaufen();
    setupModal();
    setupAnamnese();
    byId('btn-feedback').addEventListener('click', openFeedback);
    setupPullToRefresh();
    document.addEventListener('visibilitychange', refreshOnReturn);
    setupServiceWorker();

    // Fehlende Bilder durch ein Symbol ersetzen (error-Ereignisse steigen nicht auf)
    document.addEventListener('error', e => {
      if (e.target.matches && e.target.matches('img[data-kategorie]')) showEmoji(e.target);
    }, true);

    if (!KAData.hasProfile()) showAnamnese();
    await loadAll();
    document.body.classList.remove('is-loading');
  }

  async function loadAll(forceWeather = false) {
    const [count] = await Promise.all([KAData.load(), KAWeather.fetch(forceWeather)]);
    console.log(`${count} Kleidungsstücke geladen`);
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

  function renderPage() {
    if (currentPage === 'heute') refreshOutfits();
    if (currentPage === 'schrank') renderSchrank();
    if (currentPage === 'verkaufen') renderVerkaufen();
  }

  // ─── Wetter ───────────────────────────────

  function renderWeather() {
    const el = byId('weather-info');
    const w = KAWeather.getCurrent();
    const known = w && !w.error;

    el.title = known ? '' : 'Wetter unbekannt – Vorschlag ohne Wetterannahme';
    el.querySelector('.weather-icon').textContent = known ? w.icon : '🌡️';
    el.querySelector('.weather-temp').textContent = !known
      ? 'Wetter unbekannt'
      : `${w.temp}°C` + (w.daily ? ` · ${w.daily.min}–${w.daily.max}°C` : '')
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
      if (swap) swapPart(swap.dataset.slot);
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

  function generateOutfits() {
    currentOutfits = KAOutfits.suggest(currentOccasion, KAWeather.getCondition(), 5);
    outfitDay = KAData.today();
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
    collage.innerHTML = COLLAGE_SLOTS.filter(slot => outfit.slots[slot]).map(slot => {
      const item = outfit.slots[slot];
      return `
        <div class="collage-item collage-${slot}">
          <button type="button" class="collage-open" data-id="${escapeHtml(item.id)}"
                  title="${escapeHtml(item.name)}" aria-label="${escapeHtml(item.name)} ansehen">
            ${imageTag(item)}
          </button>
          <button type="button" class="collage-swap" data-slot="${slot}" title="Tauschen" aria-label="${escapeHtml(item.name)} tauschen">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h15l-4-4M20 15H5l4 4"/></svg>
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

  function resetWearButton() {
    byId('btn-wear').textContent = 'Das ziehe ich an';
    byId('btn-wear').disabled = false;
  }

  // ─── Schrank ──────────────────────────────

  function setupSchrank() {
    byId('schrank-search').addEventListener('input', renderSchrank);
    byId('btn-export').addEventListener('click', exportData);
    byId('btn-import').addEventListener('click', () => byId('import-file').click());
    byId('import-file').addEventListener('change', e => {
      const file = e.target.files[0];
      e.target.value = ''; // sonst löst dieselbe Datei beim zweiten Mal nichts aus
      if (file) openImport(file);
    });
    byId('btn-laundry-done').addEventListener('click', () => {
      KAData.update(KAData.getByFilter('waesche').map(item => item.id), { status: 'verfuegbar' });
      renderSchrank();
    });
    document.querySelectorAll('.filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.filter-chip').forEach(c => c.classList.toggle('active', c === chip));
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
    const items = KAData.search(byId('schrank-search').value, KAData.getByFilter(filter));
    byId('btn-laundry-done').hidden = filter !== 'waesche' || !KAData.getByFilter('waesche').length;

    byId('garment-grid').innerHTML = items.length
      ? items.map(item => `
        <button type="button" class="garment-tile" data-id="${escapeHtml(item.id)}">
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
      pendingImport = KAData.readExport(await file.text());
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
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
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
      if (e.target.id === 'correct-form') saveCorrection(e.target);
      if (e.target.id === 'feedback-form') {
        KAData.setAppFeedback(new FormData(e.target).get('text'));
        closeModal();
      }
    });
  }

  function openModal(html) {
    const modal = byId('detail-modal');
    const title = () => (byId('modal-title') || {}).textContent;
    const before = title();
    byId('detail-content').innerHTML = html;
    // Neuer Inhalt beginnt oben, beim Aktualisieren desselben Teils bleibt die Position
    if (title() !== before) modal.querySelector('.modal-content').scrollTop = 0;
    if (modal.classList.contains('open')) return;
    modalOpener = document.activeElement;
    modal.classList.add('open');
    document.body.classList.add('no-scroll');
    byId('modal-close').focus();
  }

  function closeModal() {
    const modal = byId('detail-modal');
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open');
    document.body.classList.remove('no-scroll');
    if (modalOpener && modalOpener.isConnected) modalOpener.focus({ preventScroll: true });
  }

  function openDetail(id) {
    const item = KAData.getById(id);
    if (!item) return;

    const dates = KAData.getWearDates(id, 5);
    const wornToday = dates[0] === KAData.today();
    const count = item.anzahl_getragen || 0;
    const corrected = correctedFields(id);

    openModal(`
      <div class="detail-image">${imageTag(item)}</div>
      <h2 id="modal-title">${escapeHtml(item.name)}</h2>
      <div class="stars" role="group" aria-label="Bewertung">
        ${[1, 2, 3, 4, 5].map(n => `
          <button type="button" class="star${n <= item.bewertung ? ' on' : ''}" data-action="rate" data-id="${escapeHtml(id)}" data-value="${n}"
                  aria-label="${n} von 5 Sternen" aria-pressed="${n === item.bewertung}">★</button>`).join('')}
      </div>
      <div class="detail-meta">
        ${DETAIL_FIELDS.filter(field => item[field] || field === 'regenfest').map(field =>
          `<span${corrected.includes(field) ? ' class="corrected"' : ''}>${FIELD_LABELS[field]}: ${escapeHtml(fieldText(field, item[field]))}</span>`).join('')}
      </div>
      <div class="detail-note">
        ${corrected.length ? `<p>Von dir korrigiert: ${corrected.map(field => FIELD_LABELS[field]).join(', ')}</p>` : ''}
        ${item.hinweis ? `<p>Hinweis: ${escapeHtml(item.hinweis)}</p>` : ''}
        <button type="button" class="link-btn" data-action="correct" data-id="${escapeHtml(id)}">Stimmt etwas nicht? Angaben korrigieren</button>
      </div>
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

  function handleDetailAction(btn) {
    const { action, id, value } = btn.dataset;
    if (action === 'copy') return copyListing(btn);
    if (action === 'close') return closeModal();
    if (action === 'correct') return openCorrection(id);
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

  function openCorrection(id) {
    const item = KAData.getById(id);
    const colors = knownValues('farbe', 'farbe2');
    const categories = Object.keys(KAData.CATEGORY_DEFAULTS)
      .map(key => [key, CATEGORY_LABELS[key] || key])
      .sort((a, b) => a[1].localeCompare(b[1], 'de'));
    const levels = list => list.map(([n, label]) => [n, `${n} – ${label}`]);

    openModal(`
      <h2 id="modal-title">Angaben korrigieren</h2>
      <form id="correct-form" data-id="${escapeHtml(id)}">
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
            <input type="text" name="marke" value="${escapeHtml(item.marke)}" maxlength="60"></label>
          <label class="field">Größe
            <input type="text" name="groesse" value="${escapeHtml(item.groesse)}" maxlength="30"></label>
          <label class="check field-wide"><input type="checkbox" name="regenfest" ${item.regenfest ? 'checked' : ''}>Regenfest</label>
          <label class="check field-wide"><input type="checkbox" name="foto_falsch" ${item.foto_falsch ? 'checked' : ''}>Foto passt nicht oder ist schlecht freigestellt</label>
          <label class="field field-wide">Hinweis
            <textarea name="hinweis" rows="2" maxlength="1000" placeholder="z.B. Knopf fehlt, gehört zum Anzug, ist doppelt">${escapeHtml(item.hinweis)}</textarea></label>
        </div>
        <div class="detail-actions">
          <button type="submit" class="btn btn-primary">Speichern</button>
          <button type="button" class="btn btn-secondary" data-action="detail" data-id="${escapeHtml(id)}">Abbrechen</button>
          ${correctedFields(id).length ? `<button type="button" class="btn btn-secondary" data-action="reset-correction" data-id="${escapeHtml(id)}">Alle Korrekturen verwerfen</button>` : ''}
        </div>
      </form>`);
  }

  function saveCorrection(form) {
    const data = new FormData(form);
    const values = Object.fromEntries(data);
    KAData.correct(form.dataset.id, {
      ...values,
      foermlichkeit: Number(values.foermlichkeit),
      waerme: Number(values.waerme),
      regenfest: data.has('regenfest'),
      foto_falsch: data.has('foto_falsch'),
    });
    renderPage();
    openDetail(form.dataset.id);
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
      <p class="app-version">${VERSION}</p>`);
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

  // ─── Verkaufen ────────────────────────────

  function setupVerkaufen() {
    const list = byId('sell-list');
    list.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'listing') openListing(btn.dataset.id);
      if (btn.dataset.action === 'detail') openDetail(btn.dataset.id);
      if (btn.dataset.action === 'keep') {
        KAData.keep(btn.dataset.id);
        renderVerkaufen();
      }
    });
    list.addEventListener('change', e => {
      if (e.target.matches('.price-input')) KAData.update(e.target.dataset.id, { preis: e.target.value.trim() });
    });
  }

  function renderVerkaufen() {
    const candidates = KAData.getSellCandidates();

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

  function finishAnamnese(data) {
    KAData.saveProfile({ stil: data.get('stil'), lieblingsfarben: data.getAll('farbe') });
    byId('anamnese-overlay').classList.remove('open');
    document.body.classList.remove('no-scroll');
    generateOutfits();
  }

  // ─── Aktualisieren und Offline-Betrieb ────

  /** Auf dem Handy bleibt die App oft tagelang offen. Beim Zurückkehren gilt sonst das Wetter von gestern. */
  async function refreshOnReturn() {
    if (document.hidden || document.body.classList.contains('is-loading')) return;
    await KAWeather.fetch();
    renderWeather();
    if (outfitDay !== KAData.today()) generateOutfits();
    else refreshOutfits();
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
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    }
  }

  // ─── Hilfsfunktionen ──────────────────────

  function imageTag(item) {
    return `<img src="${escapeHtml(item.bild)}" alt="${escapeHtml(item.name)}" loading="lazy" data-kategorie="${escapeHtml(item.kategorie)}">`;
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
      socken: '🧦', skitasche: '🎿',
    };
    return map[cat] || '👔';
  }

  function statusLabel(status) {
    return { waesche: 'Wäsche', weg: 'Aussortiert', verkaufen: 'Aussortiert' }[status] || status;
  }

  function statusCssClass(status) {
    return status === 'waesche' ? 'laundry' : 'dislike';
  }

  function relativeDay(date) {
    const days = KAData.daysSince(date);
    if (days <= 0) return 'heute';
    return days === 1 ? 'gestern' : `vor ${days} Tagen`;
  }

  function formatDate(date) {
    return new Date(`${date}T12:00`).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }

  // ─── Start ────────────────────────────────

  // Die Testseite lädt dieselben Skripte, hat aber keine App-Oberfläche
  document.addEventListener('DOMContentLoaded', () => { if (byId('app')) init(); });

  return { navigate, escapeHtml, listingText, reportText, relativeDay };
})();
