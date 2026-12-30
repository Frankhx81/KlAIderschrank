/**
 * KlAIderschrank – Outfit-Vorschläge (regelbasiert)
 *
 * Erstellt Look-Vorschläge ohne KI-Aufruf, nur mit
 * festen Regeln aus dem Briefing:
 * 1. Verfügbar
 * 2. Temperatur und Regen passend
 * 3. Anlass passend
 * 4. Farben vertragen sich
 * 5. Nicht gerade erst getragen
 * 6. Vorlieben aus Anamnese und Bewertung
 */

const KAOutfits = (() => {

  // Anlass → mindestens diese Förmlichkeit
  const OCCASION_FORMALITY = {
    buero: 3,
    homeoffice: 1,
    freizeit: 1,
    ausgehen: 3,
    sport: 1,
  };

  // Für Sport zählt die Art des Teils, nicht nur die Förmlichkeit
  const OCCASION_CATEGORIES = {
    sport: ['tshirt', 'longsleeve', 'hoodie', 'sweatshirt', 'fleece',
            'shorts', 'jogginghose', 'sneaker', 'softshell', 'regenjacke', 'jacke'],
  };

  // Unter dieser Temperatur keine kurzen Hosen und offenen Schuhe
  const MIN_TEMP_KURZ = 15;
  const KURZE_TEILE = ['shorts', 'sandale'];

  // Slots, die ein Outfit braucht
  const OUTFIT_SLOTS = {
    oberteil: ['hemd', 'tshirt', 'polo', 'pullover', 'hoodie', 'longsleeve', 'sweatshirt', 'strickjacke', 'fleece'],
    hose:     ['hose', 'jeans', 'chino', 'shorts', 'jogginghose', 'lederhose'],
    schuh:    ['schuh', 'sneaker', 'stiefel', 'slipper', 'boot', 'sandale'],
    jacke:    ['jacke', 'mantel', 'sakko', 'blazer', 'parka', 'anorak', 'weste', 'tracht_weste', 'softshell', 'regenjacke'],
  };

  // Farben, die zu fast allem passen
  const NEUTRAL_COLORS = ['schwarz', 'weiß', 'grau', 'dunkelblau', 'navy', 'beige', 'braun', 'anthrazit'];

  // Farben, die gut zusammenpassen
  const COLOR_HARMONY = {
    'navy':       ['weiß', 'beige', 'hellblau', 'grau', 'braun', 'rot'],
    'dunkelblau': ['weiß', 'beige', 'hellblau', 'grau', 'braun'],
    'schwarz':    ['weiß', 'grau', 'rot', 'beige'],
    'grau':       ['weiß', 'schwarz', 'navy', 'dunkelblau', 'blau', 'rot'],
    'braun':      ['beige', 'weiß', 'grau', 'dunkelblau', 'grün'],
    'beige':      ['navy', 'dunkelblau', 'braun', 'weiß', 'schwarz'],
  };

  /**
   * Generiert bis zu `count` Outfit-Vorschläge.
   */
  function suggest(occasion, weather, count = 3) {
    const available = KAData.getAvailable();
    if (available.length < 2) return [];

    const minFormality = OCCASION_FORMALITY[occasion] || 1;
    const condition = weather || KAWeather.getCondition();

    // Teile nach Slot sortieren
    const bySlot = {};
    for (const [slot, cats] of Object.entries(OUTFIT_SLOTS)) {
      bySlot[slot] = narrow(available.filter(g => cats.includes(g.kategorie)), [
        g => slot !== 'jacke' || !condition.regen || g.regenfest,
        g => condition.temp === null || condition.temp >= MIN_TEMP_KURZ || !KURZE_TEILE.includes(g.kategorie),
        g => !condition.warm || g.waerme <= 2,
        g => !OCCASION_CATEGORIES[occasion] || OCCASION_CATEGORIES[occasion].includes(g.kategorie),
        g => occasion !== 'sport' || g.foermlichkeit <= 2,
        g => g.foermlichkeit >= minFormality,
      ]);
    }

    // Wenn ein Slot leer ist (außer Jacke), können wir kein Outfit bauen
    if (!bySlot.oberteil.length || !bySlot.hose.length) return [];

    const outfits = [];
    const usedCombos = new Set();

    for (let attempt = 0; attempt < count * 10 && outfits.length < count; attempt++) {
      const outfit = buildOutfit(bySlot, minFormality, condition, usedCombos);
      if (outfit) {
        const key = outfit.items.map(i => i.id).sort().join(',');
        if (!usedCombos.has(key)) {
          usedCombos.add(key);
          outfits.push(outfit);
        }
      }
    }

    // Nach Score sortieren
    outfits.sort((a, b) => b.score - a.score);
    return outfits;
  }

  /**
   * Wendet die Regeln der Reihe nach an. Würde eine Regel gar nichts
   * übrig lassen, wird sie übersprungen, damit es immer einen Vorschlag gibt.
   */
  function narrow(items, rules) {
    return rules.reduce((rest, rule) => {
      const matching = rest.filter(rule);
      return matching.length ? matching : rest;
    }, items);
  }

  function buildOutfit(bySlot, minFormality, condition, usedCombos) {
    const items = [];
    let score = 0;
    const reasons = [];

    // 1. Oberteil wählen
    const tops = scoreItems(bySlot.oberteil, minFormality, condition);
    if (!tops.length) return null;
    const top = pickWeighted(tops);
    items.push(top.item);
    score += top.score;

    // 2. Hose wählen (Farbe zum Oberteil passend)
    const pants = scoreItems(bySlot.hose, minFormality, condition)
      .map(p => ({
        ...p,
        score: p.score + colorBonus(top.item.farbe, p.item.farbe),
      }));
    if (!pants.length) return null;
    const pant = pickWeighted(pants);
    items.push(pant.item);
    score += pant.score;

    // 3. Schuhe
    if (bySlot.schuh.length) {
      const shoes = scoreItems(bySlot.schuh, minFormality, condition)
        .map(s => ({
          ...s,
          score: s.score + colorBonus(pant.item.farbe, s.item.farbe),
        }));
      if (shoes.length) {
        const shoe = pickWeighted(shoes);
        items.push(shoe.item);
        score += shoe.score;
      }
    }

    // 4. Jacke (bei Kälte oder Regen)
    if (condition.kalt || condition.regen) {
      if (bySlot.jacke.length) {
        const jackets = scoreItems(bySlot.jacke, minFormality, condition)
          .filter(j => !condition.regen || j.item.regenfest)
          .map(j => ({
            ...j,
            score: j.score + colorBonus(top.item.farbe, j.item.farbe),
          }));
        if (jackets.length) {
          const jacket = pickWeighted(jackets);
          items.push(jacket.item);
          score += jacket.score;
          if (condition.regen && jacket.item.regenfest) {
            reasons.push('Regenfeste Jacke');
          }
        }
      }
    }

    // Begründung bauen
    if (condition.temp !== null) reasons.push(`Ausgewählt für ${condition.temp}°C`);
    reasons.push(formalityLabel(Math.min(...items.map(i => i.foermlichkeit))));

    return { items, score, reason: reasons.join(' · ') };
  }

  function scoreItems(items, minFormality, condition) {
    const profile = KAData.getProfile() || {};
    const favourites = (profile.lieblingsfarben || '').toLowerCase().split(/[,;\s]+/).filter(Boolean);

    return items
      .map(item => {
        let score = 10; // Basis

        // Förmlichkeit passend?
        if (item.foermlichkeit < minFormality) score -= 5;

        // Temperatur passend?
        if (condition.kalt && item.waerme < 2) score -= 3;
        if (condition.warm && item.waerme > 2) score -= 3;

        // Kürzlich getragen? Abwertung
        if (item.zuletzt_getragen) {
          const days = daysSince(item.zuletzt_getragen);
          if (days < 3) score -= 4;
          else if (days < 7) score -= 2;
        }

        // Bewertung
        score += (item.bewertung || 3) - 3;

        // Vorlieben aus der Anamnese
        const colors = `${item.farbe || ''} ${item.farbe2 || ''}`.toLowerCase();
        if (favourites.some(f => colors.includes(f))) score += 3;
        if (profile.style === 'business' && item.foermlichkeit >= 4) score += 2;
        if (profile.style === 'casual' && item.foermlichkeit <= 2) score += 2;

        // Regen
        if (condition.regen && item.regenfest) score += 2;

        return { item, score: Math.max(0, score) };
      })
      .filter(x => x.score > 0);
  }

  function colorBonus(color1, color2) {
    if (!color1 || !color2) return 0;
    const c1 = color1.toLowerCase();
    const c2 = color2.toLowerCase();

    // Gleiche Farbe: neutral (nicht schlecht, nicht optimal)
    if (c1 === c2) return 0;

    // Neutralfarben passen immer
    if (NEUTRAL_COLORS.includes(c1) || NEUTRAL_COLORS.includes(c2)) return 1;

    // Harmonische Paare
    const harmonies = COLOR_HARMONY[c1];
    if (harmonies && harmonies.includes(c2)) return 2;

    return 0;
  }

  function pickWeighted(scored) {
    if (!scored.length) return null;
    const total = scored.reduce((s, x) => s + x.score, 0);
    if (total === 0) return scored[Math.floor(Math.random() * scored.length)];

    let r = Math.random() * total;
    for (const item of scored) {
      r -= item.score;
      if (r <= 0) return item;
    }
    return scored[scored.length - 1];
  }

  function daysSince(dateStr) {
    if (!dateStr) return 999;
    const d = new Date(dateStr);
    const now = new Date();
    return Math.floor((now - d) / (1000 * 60 * 60 * 24));
  }

  function formalityLabel(level) {
    if (level >= 4) return 'Business-tauglich';
    if (level >= 3) return 'Smart Casual';
    return 'Lässig';
  }

  return { suggest };
})();
