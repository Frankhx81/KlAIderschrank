/**
 * KlAIderschrank – Haupt-App-Logik
 *
 * Navigation, Event-Handler, Seiten-Rendering, Anamnese.
 */

const KAApp = (() => {

  const STYLES = [
    { key: 'sportlich', label: 'Sportlich' },
    { key: 'casual',    label: 'Casual' },
    { key: 'elegant',   label: 'Elegant' },
  ];
  const COLLAGE_SLOTS = ['jacke', 'oberteil', 'hose', 'schuh'];
  const PULL_DISTANCE = 90; // Pixel bis zum Aktualisieren
  const MISSING = '[bitte ergänzen]';

  let currentPage = 'heute';
  let currentOccasion = 'buero';
  let currentOutfits = [];
  let currentOutfitIndex = 0;
  let modalOpener = null;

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
    setupPullToRefresh();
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
      : `${w.temp}°C` + (w.daily ? ` · ${w.daily.min}–${w.daily.max}°C` : '');
  }

  // ─── Heute: Outfits ───────────────────────

  function setupHeute() {
    byId('occasion-select').addEventListener('change', e => {
      currentOccasion = e.target.value;
      generateOutfits();
    });
    byId('btn-wear').addEventListener('click', wearOutfit);
    byId('btn-next').addEventListener('click', () => showOutfit((currentOutfitIndex + 1) % currentOutfits.length));
    byId('outfit-collage').addEventListener('click', e => {
      const part = e.target.closest('[data-id]');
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
    showOutfit(0);
  }

  /** Neue Vorschläge, falls ein Teil inzwischen aussortiert oder in der Wäsche ist. */
  function refreshOutfits() {
    const usable = outfit => outfit.items.every(item => item.status === 'verfuegbar');
    if (!currentOutfits.length || !currentOutfits.every(usable)) generateOutfits();
  }

  function showOutfit(index) {
    currentOutfitIndex = index;
    renderOutfit();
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
        <button type="button" class="collage-item collage-${slot}" data-id="${escapeHtml(item.id)}"
                title="${escapeHtml(item.name)}" aria-label="${escapeHtml(item.name)} ansehen">
          ${imageTag(item)}
        </button>`;
    }).join('');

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
    return 'Für einen Vorschlag braucht es mindestens ein verfügbares Oberteil und eine verfügbare Hose. Hole im Schrank aussortierte Teile zurück.';
  }

  function wearOutfit() {
    const outfit = currentOutfits[currentOutfitIndex];
    if (!outfit) return;
    KAData.markWorn(outfit.items.map(item => item.id));

    const btn = byId('btn-wear');
    btn.textContent = '✓ Angezogen!';
    btn.disabled = true;
    setTimeout(() => {
      btn.textContent = 'Das ziehe ich an';
      btn.disabled = false;
    }, 2000);
  }

  // ─── Schrank ──────────────────────────────

  function setupSchrank() {
    byId('schrank-search').addEventListener('input', renderSchrank);
    byId('btn-export').addEventListener('click', exportData);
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
      : '<p class="empty-state">Keine Kleidungsstücke gefunden.</p>';
  }

  function exportData() {
    const url = URL.createObjectURL(new Blob([KAData.exportState()], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `klaiderschrank-export-${KAData.today()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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
  }

  function openModal(html) {
    const modal = byId('detail-modal');
    byId('detail-content').innerHTML = html;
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

    openModal(`
      <div class="detail-image">${imageTag(item)}</div>
      <h2 id="modal-title">${escapeHtml(item.name)}</h2>
      <div class="stars" role="group" aria-label="Bewertung">
        ${[1, 2, 3, 4, 5].map(n => `
          <button type="button" class="star${n <= item.bewertung ? ' on' : ''}" data-action="rate" data-id="${escapeHtml(id)}" data-value="${n}"
                  aria-label="${n} von 5 Sternen" aria-pressed="${n === item.bewertung}">★</button>`).join('')}
      </div>
      <div class="detail-meta">
        ${item.marke ? `<span>Marke: ${escapeHtml(item.marke)}</span>` : ''}
        ${item.groesse ? `<span>Größe: ${escapeHtml(item.groesse)}</span>` : ''}
        <span>Farbe: ${escapeHtml(item.farbe)}${item.farbe2 ? ' / ' + escapeHtml(item.farbe2) : ''}</span>
        <span>Förmlichkeit: ${item.foermlichkeit} von 5</span>
        <span>Wärme: ${item.waerme} von 5</span>
        ${item.regenfest ? '<span>🌧️ Regenfest</span>' : ''}
      </div>
      <div class="detail-history">
        <p>${count ? `${count}× getragen · Zuletzt getragen: ${relativeDay(item.zuletzt_getragen)}` : 'Noch nicht getragen'}</p>
        ${dates.length ? `<ul>${dates.map(d => `<li>${formatDate(d)}</li>`).join('')}</ul>` : ''}
      </div>
      <div class="detail-actions">
        <button type="button" class="btn btn-primary" data-action="wear" data-id="${escapeHtml(id)}" ${wornToday ? 'disabled' : ''}>${wornToday ? '✓ Heute getragen' : 'Heute getragen'}</button>
        ${item.status === 'verfuegbar'
          ? `<button type="button" class="btn btn-danger" data-action="sort-out" data-id="${escapeHtml(id)}">Aussortieren</button>`
          : `<button type="button" class="btn btn-secondary" data-action="keep" data-id="${escapeHtml(id)}">Zurückholen</button>`}
      </div>
    `);
  }

  function handleDetailAction(btn) {
    const { action, id, value } = btn.dataset;
    if (action === 'copy') return copyListing(btn);

    if (action === 'rate') {
      // Noch einmal auf denselben Stern tippen entfernt die Bewertung
      const stars = Number(value);
      KAData.update(id, { bewertung: KAData.getById(id).bewertung === stars ? 0 : stars });
    }
    if (action === 'wear') KAData.markWorn(id);
    if (action === 'sort-out') KAData.update(id, { status: 'weg' });
    if (action === 'keep') KAData.keep(id);

    renderPage();
    if (action === 'sort-out') closeModal();
    else openDetail(id);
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

  return { navigate, escapeHtml, listingText, relativeDay };
})();
