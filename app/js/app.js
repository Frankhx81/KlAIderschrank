/**
 * KlAIderschrank – Haupt-App-Logik
 *
 * Navigation, Event-Handler, Seiten-Rendering, Anamnese.
 */

const KAApp = (() => {

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  let currentPage = 'heute';
  let currentOccasion = 'buero';
  let currentOutfits = [];
  let currentOutfitIndex = 0;

  async function init() {
    // Daten laden (kleidung.json oder LocalStorage)
    const count = await KAData.load();
    console.log(`${count} Kleidungsstücke geladen`);

    // Navigation
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.page));
    });

    // Anlass-Auswahl (Select-Dropdown)
    const occasionSelect = document.getElementById('occasion-select');
    if (occasionSelect) {
      occasionSelect.addEventListener('change', () => {
        currentOccasion = occasionSelect.value;
        generateOutfits();
      });
    }

    // Outfit-Buttons
    const wearBtn = document.getElementById('btn-wear');
    const nextBtn = document.getElementById('btn-next');
    if (wearBtn) wearBtn.addEventListener('click', wearOutfit);
    if (nextBtn) nextBtn.addEventListener('click', nextOutfit);

    // Schrank: Suche
    const searchInput = document.getElementById('schrank-search');
    if (searchInput) searchInput.addEventListener('input', renderSchrank);

    // Schrank: Filter
    document.querySelectorAll('.filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        renderSchrank();
      });
    });

    // Modal schließen
    const modalClose = document.querySelector('.modal-close');
    const modal = document.getElementById('detail-modal');
    if (modalClose) modalClose.addEventListener('click', () => modal.classList.remove('open'));
    if (modal) modal.addEventListener('click', e => {
      if (e.target === modal) modal.classList.remove('open');
    });

    // Anamnese prüfen
    if (!KAData.hasProfile()) {
      showAnamnese();
    }

    // Wetter laden und Seite rendern
    await KAWeather.fetch();
    renderWeather();
    generateOutfits();
    navigate('heute');
  }

  // ─── Navigation ───────────────────────────

  function navigate(page) {
    currentPage = page;

    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById('page-' + page);
    if (target) target.classList.add('active');

    document.querySelectorAll('.nav-item').forEach(n => {
      n.classList.toggle('active', n.dataset.page === page);
    });

    if (page === 'heute') refreshOutfits();
    if (page === 'schrank') renderSchrank();
    if (page === 'verkaufen') renderVerkaufen();
  }

  // ─── Wetter ───────────────────────────────

  function renderWeather() {
    const el = document.getElementById('weather-info');
    if (!el) return;

    const iconEl = el.querySelector('.weather-icon');
    const tempEl = el.querySelector('.weather-temp');

    const w = KAWeather.getCurrent();
    if (!w || w.error) {
      if (iconEl) iconEl.textContent = '🌡️';
      if (tempEl) tempEl.textContent = 'n/a';
      return;
    }
    if (iconEl) iconEl.textContent = w.icon;
    if (tempEl) {
      let text = `${w.temp}°C`;
      if (w.daily) text += ` · ${w.daily.min}–${w.daily.max}°C`;
      tempEl.textContent = text;
    }
  }

  // ─── Outfits ──────────────────────────────

  function generateOutfits() {
    const weather = KAWeather.getCondition();
    const weatherEl = document.getElementById('weather-info');
    if (weatherEl && weather.unknown) weatherEl.title = 'Wetter unbekannt – Vorschlag ohne Wetterannahme';
    currentOutfits = KAOutfits.suggest(currentOccasion, weather, 5);
    currentOutfitIndex = 0;
    renderOutfit();
  }

  /** Neue Vorschläge, falls ein Teil inzwischen aussortiert oder in der Wäsche ist. */
  function refreshOutfits() {
    const usable = outfit => outfit.items.every(item => item.status === 'verfuegbar');
    if (!currentOutfits.every(usable)) generateOutfits();
  }

  function renderOutfit() {
    const collage = document.getElementById('outfit-collage');
    const reason = document.getElementById('outfit-reason');
    const alts = document.getElementById('alt-outfits');
    const altSection = document.getElementById('alternatives');
    if (altSection) altSection.hidden = currentOutfits.length <= 1;
    document.querySelectorAll('.outfit-actions .btn').forEach(btn => { btn.hidden = !currentOutfits.length; });

    if (!collage || !reason) return;

    if (!currentOutfits.length) {
      collage.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--color-muted)">Kein Vorschlag möglich.<br>Dafür braucht es mindestens ein verfügbares Oberteil und eine Hose.</p>';
      reason.textContent = '';
      if (alts) alts.innerHTML = '';
      return;
    }

    const outfit = currentOutfits[currentOutfitIndex];
    collage.innerHTML = outfit.items.map(item => `
      <div class="collage-item" data-id="${escapeHtml(item.id)}">
        <img src="${escapeHtml(item.bild)}"
             alt="${escapeHtml(item.name)}"
             onerror="this.style.display='none'">
        <span>${escapeHtml(item.name)}</span>
      </div>
    `).join('');

    reason.textContent = outfit.reason;

    // Alternativen
    if (alts) {
      alts.innerHTML = currentOutfits
        .map((alt, index) => ({ alt, index }))
        .filter(({ index }) => index !== currentOutfitIndex)
        .slice(0, 3)
        .map(({ alt, index }) => `
          <button type="button" class="alt-card" data-index="${index}">
            <span class="alt-preview">
              ${alt.items.slice(0, 4).map(item =>
                `<img src="${escapeHtml(item.bild)}" alt="${escapeHtml(item.name)}">`
              ).join('')}
            </span>
          </button>
        `).join('');
      alts.querySelectorAll('.alt-card').forEach(card => {
        card.addEventListener('click', () => {
          currentOutfitIndex = Number(card.dataset.index);
          renderOutfit();
        });
      });
    }
  }

  function wearOutfit() {
    if (!currentOutfits.length) return;
    const outfit = currentOutfits[currentOutfitIndex];
    const today = KAData.today();
    const eventId = `${today}:${outfit.items.map(item => item.id).sort().join(',')}`;

    outfit.items.forEach(item => {
      KAData.markWorn(item.id, today, `${eventId}:${item.id}`);
    });

    // Feedback
    const btn = document.getElementById('btn-wear');
    if (btn) {
      btn.textContent = '✓ Angezogen!';
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = 'Das ziehe ich an';
        btn.disabled = false;
      }, 2000);
    }
  }

  function nextOutfit() {
    if (currentOutfits.length <= 1) return;
    currentOutfitIndex = (currentOutfitIndex + 1) % currentOutfits.length;
    renderOutfit();
  }

  // ─── Schrank ──────────────────────────────

  function renderSchrank() {
    const grid = document.getElementById('garment-grid');
    if (!grid) return;

    const searchInput = document.getElementById('schrank-search');
    const query = searchInput ? searchInput.value : '';
    const activeChip = document.querySelector('.filter-chip.active');
    const filter = activeChip ? activeChip.dataset.filter : 'alle';

    const items = KAData.search(query, KAData.getByFilter(filter || 'alle'));

    if (!items.length) {
      grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--color-muted);padding:2rem">Keine Kleidungsstücke gefunden.</p>';
      return;
    }

    grid.innerHTML = items.map(item => `
      <div class="garment-tile" data-id="${escapeHtml(item.id)}">
        <div class="garment-img">
          <img src="${escapeHtml(item.bild)}" alt="${escapeHtml(item.name)}" loading="lazy"
               data-kategorie="${escapeHtml(item.kategorie)}" onerror="KAApp.showEmoji(this)">
          ${item.status !== 'verfuegbar' ? `<span class="status-badge ${statusCssClass(item.status)}">${statusLabel(item.status)}</span>` : ''}
        </div>
        <div class="tile-label">${escapeHtml(item.name)}</div>
      </div>
    `).join('');

    // Klick-Handler für Detail
    grid.querySelectorAll('.garment-tile').forEach(tile => {
      tile.addEventListener('click', () => openDetail(tile.dataset.id));
    });
  }

  function openDetail(id) {
    const item = KAData.getById(id);
    if (!item) return;

    const content = document.getElementById('detail-content');
    if (!content) return;

    content.innerHTML = `
      <div class="detail-image">
        <img src="${escapeHtml(item.bild)}" alt="${escapeHtml(item.name)}"
             onerror="this.style.display='none'">
      </div>
      <h2>${escapeHtml(item.name)}</h2>
      <div class="detail-meta">
        ${item.marke ? `<span>Marke: ${escapeHtml(item.marke)}</span>` : ''}
        ${item.groesse ? `<span>Größe: ${escapeHtml(item.groesse)}</span>` : ''}
        <span>Farbe: ${escapeHtml(item.farbe)}${item.farbe2 ? ' / ' + escapeHtml(item.farbe2) : ''}</span>
        <span>Förmlichkeit: ${'★'.repeat(item.foermlichkeit)}${'☆'.repeat(5 - item.foermlichkeit)}</span>
        <span>Wärme: ${'★'.repeat(item.waerme)}${'☆'.repeat(5 - item.waerme)}</span>
        ${item.regenfest ? '<span>🌧️ Regenfest</span>' : ''}
        ${item.bewertung ? `<span>Bewertung: ${'★'.repeat(item.bewertung)}${'☆'.repeat(5 - item.bewertung)}</span>` : ''}
      </div>
      <div class="detail-stats">
        <span>${item.anzahl_getragen || 0}× getragen</span>
        ${item.zuletzt_getragen ? `<span>Zuletzt: ${formatDate(item.zuletzt_getragen)}</span>` : ''}
      </div>
      <div class="detail-actions">
        <button class="btn btn-secondary" aria-label="Gefällt mir" data-id="${escapeHtml(item.id)}" onclick="KAApp.rateItem(this.dataset.id, 'up')">👍</button>
        <button class="btn btn-secondary" aria-label="Gefällt mir nicht" data-id="${escapeHtml(item.id)}" onclick="KAApp.rateItem(this.dataset.id, 'down')">👎</button>
        ${item.status === 'weg'
          ? `<button class="btn btn-primary" data-id="${escapeHtml(item.id)}" onclick="KAApp.setStatus(this.dataset.id, 'verfuegbar')">Zurückholen</button>`
          : `<button class="btn btn-danger" data-id="${escapeHtml(item.id)}" onclick="KAApp.setStatus(this.dataset.id, 'weg')">Aussortieren</button>`}
      </div>
    `;

    document.getElementById('detail-modal').classList.add('open');
  }

  function rateItem(id, direction) {
    const item = KAData.getById(id);
    if (!item) return;
    const delta = direction === 'up' ? 1 : -1;
    const newRating = Math.max(1, Math.min(5, (item.bewertung || 3) + delta));
    KAData.update(id, { bewertung: newRating });
    openDetail(id); // Neu rendern
  }

  function setStatus(id, status) {
    KAData.update(id, { status });
    document.getElementById('detail-modal').classList.remove('open');
    if (currentPage === 'schrank') renderSchrank();
    if (currentPage === 'verkaufen') renderVerkaufen();
  }

  // ─── Verkaufen ────────────────────────────

  function renderVerkaufen() {
    const list = document.getElementById('sell-list');
    if (!list) return;

    const candidates = KAData.getSellCandidates();

    if (!candidates.length) {
      list.innerHTML = '<p style="text-align:center;color:var(--color-muted);padding:2rem">Keine Verkaufskandidaten.<br>Sortiere Teile im Schrank aus oder bewerte sie zweimal mit 👎.</p>';
      return;
    }

    list.innerHTML = candidates.map(item => `
      <div class="sell-item">
        <img src="${escapeHtml(item.bild)}" alt="${escapeHtml(item.name)}"
             onerror="this.style.display='none'">
        <div class="sell-item-info">
          <div class="sell-item-name">${escapeHtml(item.name)}</div>
          <div class="sell-item-hint">${escapeHtml(item.marke || item.kategorie)} · ${escapeHtml(item.farbe)}</div>
        </div>
        <button class="btn btn-secondary btn-small" aria-label="Zurück in den Schrank" data-id="${escapeHtml(item.id)}" onclick="KAApp.undoSell(this.dataset.id)">↩</button>
      </div>
    `).join('');
  }

  function undoSell(id) {
    KAData.update(id, { status: 'verfuegbar', bewertung: 3 });
    renderVerkaufen();
  }

  // ─── Anamnese ─────────────────────────────

  function showAnamnese() {
    const overlay = document.getElementById('anamnese-overlay');
    if (!overlay) return;
    overlay.classList.add('open');

    const steps = overlay.querySelectorAll('.anamnese-step');
    let current = 0;

    function showStep(n) {
      steps.forEach((s, i) => s.classList.toggle('active', i === n));
    }
    showStep(0);

    overlay.querySelectorAll('.anamnese-next').forEach(btn => {
      btn.addEventListener('click', () => {
        current++;
        if (current < steps.length) {
          showStep(current);
        } else {
          finishAnamnese(overlay);
        }
      });
    });
  }

  function finishAnamnese(overlay) {
    // Profil aus Formulareingaben sammeln
    const profile = {};
    overlay.querySelectorAll('[data-profile-key]').forEach(input => {
      const key = input.dataset.profileKey;
      if (input.type === 'checkbox') {
        profile[key] = input.checked;
      } else if (input.type === 'range') {
        profile[key] = parseInt(input.value, 10);
      } else {
        profile[key] = input.value;
      }
    });

    KAData.saveProfile(profile);
    overlay.classList.remove('open');
    generateOutfits();
  }

  // ─── Hilfsfunktionen ──────────────────────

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

  function showEmoji(img) {
    const span = document.createElement('span');
    span.style.fontSize = '2rem';
    span.textContent = categoryEmoji(img.dataset.kategorie);
    img.replaceWith(span);
  }

  function statusLabel(status) {
    const map = {
      verfuegbar: '', waesche: 'Wäsche', weg: 'Aussortiert',
    };
    return map[status] || status;
  }

  function statusCssClass(status) {
    const map = {
      waesche: 'laundry', weg: 'dislike', verfuegbar: 'available',
    };
    return map[status] || status;
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  }

  // ─── Start ────────────────────────────────

  document.addEventListener('DOMContentLoaded', init);

  return {
    navigate,
    rateItem,
    setStatus,
    undoSell,
    showEmoji,
  };
})();
