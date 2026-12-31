/* App-Version 1.8.14 */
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
 * 6. Vorlieben aus Anamnese, Bewertung und Look-Feedback
 * 7. Stilprofil: Einsatz, Saison und höchstens ein Blickfang je Look
 * Ein Anzug bringt seine Hose mit und belegt deshalb im Look den Platz der Hose.
 */

const KAOutfits = (() => {

  // Anlass → mindestens diese Förmlichkeit
  const OCCASION_FORMALITY = {
    buero: 3,
    homeoffice: 1,
    freizeit: 1,
    ausgehen: 3,
    sport: 1,
    schick: 3,
    festlich: 4,
    trauer: 4,
  };

  // Anlass → passende Stilrichtungen aus dem Stilprofil
  const OCCASION_USES = {
    buero: ['business', 'executive'],
    homeoffice: ['premium', 'freizeit'],
    freizeit: ['freizeit', 'premium'],
    ausgehen: ['premium', 'executive'],
    sport: ['sport'],
    schick: ['business', 'executive'],
    festlich: ['business'],
    trauer: ['business'],
  };
  const CALM_PATTERNS = ['', 'uni', 'meliert', 'ripp']; // zählen nicht als Muster
  const WARM_FROM = 18; // ab hier keine ausgesprochenen Winterteile

  // Hier zählt die Art des Teils, nicht nur die Förmlichkeit
  const FESTIVE_CATEGORIES = ['hemd', 'hose', 'schuh', 'sakko', 'krawatte'];
  const DRESSY_CATEGORIES = [...FESTIVE_CATEGORIES, 'chino'];
  const OCCASION_CATEGORIES = {
    schick: DRESSY_CATEGORIES,
    festlich: FESTIVE_CATEGORIES,
    trauer: FESTIVE_CATEGORIES,
    sport: ['tshirt', 'longsleeve', 'hoodie', 'sweatshirt', 'fleece',
            'shorts', 'jogginghose', 'sneaker', 'softshell', 'regenjacke', 'jacke'],
  };

  // Besondere Anlässe: immer mit Sakko, je nach Anlass mit Krawatte und bevorzugten Farben
  const DARK = ['schwarz', 'navy', 'dunkelblau', 'dunkelgrau', 'anthrazit'];
  const DRESS_CODES = {
    schick:   { krawatte: false, farben: {} },
    festlich: { krawatte: true, farben: { oberteil: ['weiß', 'hellblau'], hose: [...DARK, 'grau'] } },
    trauer:   { krawatte: true, farben: { oberteil: ['weiß'], hose: DARK, jacke: DARK, schuh: ['schwarz'], krawatte: DARK } },
  };

  // Im Katalog stehen sie als normale Hose oder normaler Schuh, fürs Büro und für Feiern taugen sie nicht
  const NEVER_DRESSY = /skihose|lederhose|cargo|tracht/i;

  // Unter dieser Temperatur keine kurzen Hosen und offenen Schuhe
  const MIN_TEMP_KURZ = 15;
  const KURZE_TEILE = ['shorts', 'sandale'];
  const VESTS = ['weste', 'tracht_weste']; // ersetzen bei Kälte keine Jacke

  // Slots, die ein Outfit braucht
  const OUTFIT_SLOTS = {
    oberteil: ['hemd', 'tshirt', 'polo', 'pullover', 'hoodie', 'longsleeve', 'sweatshirt', 'strickjacke', 'fleece'],
    hose:     ['hose', 'jeans', 'chino', 'shorts', 'jogginghose', 'lederhose'],
    schuh:    ['schuh', 'sneaker', 'stiefel', 'slipper', 'boot', 'sandale'],
    jacke:    ['jacke', 'mantel', 'sakko', 'blazer', 'parka', 'anorak', 'weste', 'tracht_weste', 'softshell', 'regenjacke'],
    krawatte: ['krawatte'], // nur bei besonderen Anlässen
  };

  // Stil aus der Anamnese → bevorzugte Förmlichkeit (von, bis)
  const STYLE_FORMALITY = { sportlich: [1, 2], casual: [1, 3], elegant: [3, 5] };
  const FAVOURITE_COLOR_FACTOR = 1.2;

  // Die Farbe eines Teils wird mit diesem anderen Teil abgestimmt
  const SUIT_OCCASIONS = ['buero', 'schick', 'festlich', 'trauer'];
  const OVER_SUIT = ['mantel', 'jacke', 'parka', 'regenjacke']; // darüber passt kein zweites Sakko
  const COLOR_PARTNER = { oberteil: 'hose', hose: 'oberteil', schuh: 'hose', jacke: 'oberteil', krawatte: 'jacke' };
  const REQUIRED_SLOTS = ['oberteil', 'hose'];

  // Abstufungen zählen bei der Farbharmonie wie ihre Grundfarbe
  const BASE_COLOR = {
    hellgrau: 'grau', dunkelgrau: 'grau', silber: 'grau', silbergrau: 'grau', anthrazit: 'grau',
    hellbeige: 'beige', khaki: 'beige', dunkelbraun: 'braun', cognac: 'braun', graubraun: 'braun',
  };

  // Farben, die zu fast allem passen
  const NEUTRAL_COLORS = ['schwarz', 'weiß', 'grau', 'dunkelblau', 'navy', 'beige', 'braun'];

  // Farben, die gut zusammenpassen
  const COLOR_HARMONY = {
    'navy':       ['weiß', 'beige', 'hellblau', 'grau', 'braun', 'rot'],
    'dunkelblau': ['weiß', 'beige', 'hellblau', 'grau', 'braun'],
    'schwarz':    ['weiß', 'grau', 'rot', 'beige'],
    'grau':       ['weiß', 'schwarz', 'navy', 'dunkelblau', 'blau', 'rot'],
    'braun':      ['beige', 'weiß', 'grau', 'dunkelblau', 'grün'],
    'beige':      ['navy', 'dunkelblau', 'braun', 'weiß', 'schwarz'],
    'oliv':       ['weiß', 'beige', 'dunkelblau', 'braun', 'schwarz'],
    'graublau':   ['weiß', 'beige', 'dunkelblau', 'braun'],
    'hellblau':   ['navy', 'dunkelblau', 'grau', 'beige', 'braun', 'weiß'],
    'rosa':       ['dunkelblau', 'navy', 'grau', 'weiß'],
    'lachs':      ['dunkelblau', 'navy', 'grau', 'beige', 'weiß'],
    'flieder':    ['dunkelblau', 'navy', 'grau', 'weiß'],
  };

  /**
   * Generiert bis zu `count` Outfit-Vorschläge. Passt ein Look mit
   * „Gefällt mir“ zu Wetter und Anlass, ist einer davon dabei.
   * Teile in `avoid` (ids) kommen nur vor, wenn sonst nichts passt.
   */
  function suggest(occasion, weather, count = 3, avoid = new Set()) {
    const condition = forOccasion(weather, occasion);
    const bySlot = candidates(occasion, condition, avoid);
    if (REQUIRED_SLOTS.some(slot => !bySlot[slot].length)) return [];

    const outfits = [];
    const usedCombos = new Set();
    const add = outfit => {
      if (!outfit) return;
      const key = outfit.items.map(i => i.id).sort().join(',');
      if (usedCombos.has(key)) return;
      usedCombos.add(key);
      outfits.push(outfit);
    };

    const liked = likedLooks(bySlot);
    if (liked.length) add(buildOutfit(bySlot, occasion, condition, liked[Math.floor(Math.random() * liked.length)]));
    for (let attempt = 0; attempt < count * 10 && outfits.length < count; attempt++) {
      add(buildOutfit(bySlot, occasion, condition));
    }

    return outfits.sort((a, b) => b.score - a.score);
  }

  /** Zum besonderen Anlass gehört das Sakko bei jedem Wetter. Gegen Regen hilft dann Mantel oder Schirm. */
  function forOccasion(weather, occasion) {
    const condition = weather || KAWeather.getCondition();
    return DRESS_CODES[occasion] ? { ...condition, regen: false, sakko: true } : condition;
  }

  function needsJacket(condition, slots = {}) {
    return condition.kalt || condition.regen || (condition.sakko && !isSuit(slots.hose));
  }

  const isSuit = item => !!item && item.kategorie === 'sakko' && /anzug|smoking/i.test(item.name);

  /** Gehört das Teil an diesen Platz im Look? */
  function fitsSlot(item, slot) {
    if (isSuit(item)) return slot === 'hose';
    return OUTFIT_SLOTS[slot].includes(item.kategorie);
  }

  /** Nach dem Wechsel zu einem Anzug hat ein einzelnes Sakko oder eine Weste darüber nichts zu suchen. */
  function withoutDoubleJacket(slots) {
    if (!isSuit(slots.hose) || !slots.jacke || OVER_SUIT.includes(slots.jacke.kategorie)) return slots;
    const { jacke, ...rest } = slots;
    return rest;
  }

  /** Verfügbare Teile je Slot, die zu Wetter und Anlass passen. */
  function candidates(occasion, condition, avoid = new Set()) {
    const code = DRESS_CODES[occasion];
    const colors = (code && code.farben) || {};
    const available = everyday();
    const bySlot = {};
    for (const slot of Object.keys(OUTFIT_SLOTS)) {
      bySlot[slot] = narrow(available.filter(g => fitsSlot(g, slot) && (!isSuit(g) || SUIT_OCCASIONS.includes(occasion))), [
        g => slot !== 'jacke' || !condition.regen || g.regenfest,
        g => slot !== 'jacke' || !condition.kalt || !VESTS.includes(g.kategorie),
        g => condition.temp === null || condition.temp >= MIN_TEMP_KURZ || !KURZE_TEILE.includes(g.kategorie),
        g => inSeason(g, condition),
        g => !condition.warm || g.waerme <= 2 || (code && isSuit(g)),
        g => !OCCASION_CATEGORIES[occasion] || OCCASION_CATEGORIES[occasion].includes(g.kategorie),
        g => occasion !== 'sport' || g.foermlichkeit <= 2,
        g => occasion !== 'sport' || !g.stil || g.stil.einsatz.includes('sport'),
        g => minFormality(occasion) < 3 || !NEVER_DRESSY.test(g.name),
        g => g.foermlichkeit >= minFormality(occasion),
        g => !colors[slot] || colors[slot].includes((g.farbe || '').toLowerCase()),
        g => !code || !code.krawatte || slot !== 'oberteil' || !g.muster || g.muster === 'uni',
        g => !avoid.has(g.id),
      ]);
    }
    return bySlot;
  }

  /** Verfügbare Teile ohne Tracht, Weihnachtshemd, Vereinskleidung und Schlafanzug. */
  function everyday() {
    return KAData.getAvailable().filter(g => !g.stil || !g.stil.nur);
  }

  function inSeason(item, condition) {
    if (!item.stil || condition.temp === null) return true;
    if (item.stil.saison === 'sommer') return condition.temp >= MIN_TEMP_KURZ;
    return item.stil.saison !== 'winter' || condition.temp < WARM_FROM;
  }

  /** Wie gut ein Teil nach seinem Stilprofil zu Anlass und übrigem Look passt. */
  function styleBonus(item, others, occasion, condition) {
    const loud = g => !CALM_PATTERNS.includes(g.muster || '');
    const eye = g => !!g.stil && g.stil.rolle === 'statement';
    let bonus = loud(item) && others.some(loud) ? -4 : 0;
    // Jogginghose zum Lederschuh, Shorts zum Sakko
    if (others.some(g => Math.abs(g.foermlichkeit - item.foermlichkeit) >= 3)) bonus -= 8;
    if (!item.stil) return bonus;
    bonus += item.stil.einsatz.some(use => (OCCASION_USES[occasion] || []).includes(use)) ? 5 : -5;
    if (condition.reise && item.stil.einsatz.includes('reise')) bonus += 3;
    if (eye(item) && others.some(eye)) bonus -= 14;
    return bonus + KAData.getLiking(item);
  }

  function minFormality(occasion) {
    return OCCASION_FORMALITY[occasion] || 1;
  }

  /** Looks mit „Gefällt mir“, die gerade passen und nicht erst in den letzten Tagen dran waren. */
  function likedLooks(bySlot) {
    const find = (slot, id) => bySlot[slot].find(g => g.id === id && KAData.daysSince(g.zuletzt_getragen) >= 3);
    return KAData.getLikedLooks()
      .map(([topId, pantsId]) => ({ oberteil: find('oberteil', topId), hose: find('hose', pantsId) }))
      .filter(look => look.oberteil && look.hose);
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

  /** Stellt ein Outfit zusammen. Teile in `fixed` sind vorgegeben. */
  function buildOutfit(bySlot, occasion, condition, fixed = {}) {
    const order = ['oberteil', 'hose', 'schuh'];
    if (condition.kalt || condition.regen || condition.sakko) order.push('jacke');
    if (DRESS_CODES[occasion] && DRESS_CODES[occasion].krawatte) order.push('krawatte');

    const slots = {};
    let score = 0;
    for (const slot of order) {
      if (slot === 'jacke' && !fixed.jacke && !needsJacket(condition, slots)) continue;
      const options = fixed[slot] ? [fixed[slot]] : bySlot[slot];
      const choice = pickWeighted(rank(slot, options, slots, occasion, condition));
      if (!choice) {
        if (REQUIRED_SLOTS.includes(slot)) return null;
        continue;
      }
      slots[slot] = choice.item;
      score += choice.score;
    }
    return describe(slots, score, condition);
  }

  /** Bewertet die Auswahl für einen Slot im Zusammenspiel mit den übrigen Teilen des Looks. */
  function rank(slot, items, slots, occasion, condition) {
    const partner = slots[COLOR_PARTNER[slot]] || (slot === 'krawatte' ? slots.hose : null);
    const feedback = item => {
      const look = { ...slots, [slot]: item };
      return look.oberteil && look.hose ? KAData.getLookFeedback(look.oberteil.id, look.hose.id) : 0;
    };

    let options = items;
    if (slot === 'jacke' && isSuit(slots.hose)) options = narrow(options.filter(g => OVER_SUIT.includes(g.kategorie)), [g => g.kategorie === 'mantel']);
    if (slot === 'jacke' && condition.regen) options = options.filter(g => g.regenfest);
    if (REQUIRED_SLOTS.includes(slot)) options = narrow(options, [g => feedback(g) !== -1]);

    return scoreItems(options, minFormality(occasion), condition).map(({ item, score }) => ({
      item,
      score: Math.max(0.1, score
        + styleBonus(item, Object.entries(slots).filter(([name]) => name !== slot).map(([, other]) => other), occasion, condition)
        + (partner ? colorBonus(partner.farbe, item.farbe) : 0)
        + (REQUIRED_SLOTS.includes(slot) && feedback(item) === 1 ? 3 : 0)),
    }));
  }

  /** Ergänzt Teileliste und Begründung. */
  function describe(slots, score, condition) {
    const items = Object.values(slots);
    const reasons = [];
    if (condition.regen && slots.jacke && slots.jacke.regenfest) reasons.push('Regenfeste Jacke');
    if (condition.temp !== null) reasons.push(`Ausgewählt für ${condition.temp}°C`);
    reasons.push(formalityLabel(Math.min(...items.map(i => i.foermlichkeit))));
    const eye = items.find(i => i.stil && i.stil.rolle === 'statement');
    if (eye) reasons.push(`Blickfang: ${eye.name}`);
    return { items, slots, score, reason: reasons.join(' · ') };
  }

  /**
   * Tauscht ein einzelnes Teil gegen ein anderes passendes. Teile in `seen`
   * werden ausgelassen. Ohne Alternative ist das Ergebnis null.
   */
  function swap(outfit, slot, occasion, weather, seen = []) {
    const condition = forOccasion(weather, occasion);
    const current = outfit.slots[slot];
    const options = candidates(occasion, condition)[slot]
      .filter(g => g.id !== current.id && !seen.includes(g.id));
    const choice = pickWeighted(rank(slot, options, outfit.slots, occasion, condition));
    return choice && describe(withoutDoubleJacket({ ...outfit.slots, [slot]: choice.item }), outfit.score, condition);
  }

  /**
   * Ersetzt Teile, die nicht mehr verfügbar sind oder nach einer Korrektur
   * nicht mehr passen, und ergänzt eine Jacke, wenn es kalt oder nass geworden ist.
   * Ohne Oberteil oder Hose ist das Ergebnis null.
   */
  function repair(outfit, occasion, weather) {
    const condition = forOccasion(weather, occasion);
    const bySlot = candidates(occasion, condition);
    let slots = outfit.slots;
    const fits = (slot, item) => bySlot[slot].includes(item)
      && (slot !== 'jacke' || !condition.regen || item.regenfest)
      && (slot !== 'jacke' || !isSuit(slots.hose) || OVER_SUIT.includes(item.kategorie));

    for (const [slot, item] of Object.entries(outfit.slots)) {
      if (!slots[slot] || fits(slot, item)) continue;
      const swapped = swap({ slots, score: outfit.score }, slot, occasion, condition);
      if (!swapped && REQUIRED_SLOTS.includes(slot)) return null;
      if (swapped) {
        slots = swapped.slots;
      } else {
        const { [slot]: gone, ...rest } = slots;
        slots = rest;
      }
    }
    if (needsJacket(condition, slots) && !slots.jacke) {
      const choice = pickWeighted(rank('jacke', bySlot.jacke, slots, occasion, condition));
      if (choice) slots = { ...slots, jacke: choice.item };
    }
    return describe(slots, outfit.score, condition);
  }

  /** Geschätzter Platzbedarf im Gepäck in Litern. */
  function volume(item) {
    if (OUTFIT_SLOTS.schuh.includes(item.kategorie)) return 6;
    if (OUTFIT_SLOTS.jacke.includes(item.kategorie)) return 8;
    if (OUTFIT_SLOTS.hose.includes(item.kategorie)) return 3;
    return item.waerme >= 3 ? 4 : 2;
  }

  /**
   * Looks für eine Reise mit möglichst wenigen Teilen. Der erste Look wird am
   * Reisetag getragen und braucht keinen Platz, alles Weitere muss in `liter` passen.
   * Reicht der Platz nicht oder dauert die Reise länger als eine Woche, wiederholen sich Teile.
   */
  function pack(days, occasion, weather, liter, avoid = new Set()) {
    const condition = { ...forOccasion(weather, occasion), reise: true };
    const first = suggest(occasion, condition, 1, avoid)[0];
    if (!first) return [];

    const bySlot = candidates(occasion, condition, avoid);
    const chosen = Object.fromEntries(['oberteil', 'hose', 'schuh'].map(slot => [slot, first.slots[slot] ? [first.slots[slot]] : []]));
    let left = liter;
    const add = slot => {
      const options = bySlot[slot].filter(item => !chosen[slot].includes(item) && volume(item) <= left);
      const choice = pickWeighted(rank(slot, options, first.slots, occasion, condition));
      if (!choice) return;
      chosen[slot].push(choice.item);
      left -= volume(choice.item);
    };

    // Oberteile zuerst, nach jedem zweiten eine Hose, Schuhe nur wenn dann noch Platz ist
    for (let day = 1; day < Math.min(days, 7); day++) {
      add('oberteil');
      if (day % 3 === 2) add('hose');
    }
    if (days >= 3) add('schuh');

    return Array.from({ length: days }, (_, day) => {
      const turn = (list, step) => list[Math.floor(day / step) % list.length];
      const slots = { ...first.slots, oberteil: turn(chosen.oberteil, 1), hose: turn(chosen.hose, 2) };
      if (chosen.schuh.length) slots.schuh = turn(chosen.schuh, 1);
      if (KAData.getLookFeedback(slots.oberteil.id, slots.hose.id) === -1) {
        slots.hose = chosen.hose.find(item => KAData.getLookFeedback(slots.oberteil.id, item.id) !== -1) || slots.hose;
      }
      return describe(withoutDoubleJacket(slots), first.score, condition);
    });
  }

  /**
   * Bis zu drei passende Teile aus verschiedenen Bereichen. Taugt das Teil nicht
   * für den gewählten Anlass oder das Wetter, zählt der nächste passende Anlass.
   */
  function matchesFor(item, occasion, weather) {
    const own = slotOf(item);
    if (!own) return [];
    const order = [occasion, ...MATCH_OCCASIONS.filter(o => o !== occasion)];
    for (const base of [weather, ANY_WEATHER]) {
      for (const name of order) {
        const condition = forOccasion(base, name);
        const pool = candidates(name, condition);
        if (!pool[own].some(g => g.id === item.id)) continue;
        const partners = partnersIn(pool, own, item, name, condition);
        if (partners.length) return partners;
      }
    }
    return [];
  }

  /** Aus jedem Bereich das beste Teil, davon die drei besten. */
  function partnersIn(pool, own, item, occasion, condition) {
    return Object.entries(pool).flatMap(([slot, items]) => {
      if (slot === own) return [];
      const partners = items.filter(g => g.id !== item.id && inSeason(g, condition)
        && Math.abs(g.foermlichkeit - item.foermlichkeit) < 3
        && !(isSuit(item) && slot === 'jacke' && !OVER_SUIT.includes(g.kategorie))
        && !(isSuit(g) && own === 'jacke' && !OVER_SUIT.includes(item.kategorie)));
      return rank(slot, partners, { [own]: item }, occasion, condition).slice(0, 1);
    }).sort((a, b) => b.score - a.score).slice(0, 3).map(entry => entry.item);
  }

  /** Look um ein vorgegebenes Teil herum. */
  function around(item, occasion, weather) {
    const condition = forOccasion(weather, occasion);
    const slot = slotOf(item);
    const bySlot = candidates(occasion, condition);
    if (!slot || REQUIRED_SLOTS.some(name => name !== slot && !bySlot[name].length)) return null;
    return buildOutfit(bySlot, occasion, slot === 'jacke' ? { ...condition, kalt: true } : condition, { [slot]: item });
  }

  const MATCH_OCCASIONS = ['homeoffice', 'freizeit', 'ausgehen', 'buero', 'schick', 'sport'];
  const ANY_WEATHER = { temp: null, kalt: false, warm: false, regen: false };

  function slotOf(item) {
    return Object.keys(OUTFIT_SLOTS).find(slot => fitsSlot(item, slot));
  }

  /** Passende Teile, die am längsten nicht dran waren, aus jedem Bereich eines. */
  function rediscover(occasion, weather) {
    const condition = forOccasion(weather, occasion);
    const bySlot = candidates(occasion, condition);
    return ['oberteil', 'hose', 'schuh', ...(needsJacket(condition) ? ['jacke'] : [])]
      .map(slot => {
        const age = item => KAData.daysSince(item.zuletzt_getragen);
        const oldest = Math.max(...bySlot[slot].map(age));
        const options = bySlot[slot].filter(item => age(item) === oldest);
        return options[Math.floor(Math.random() * options.length)];
      })
      .filter(Boolean);
  }

  /** Wo es für einen Anlass höchstens ein wirklich passendes Teil gibt. */
  function gaps(occasions) {
    const available = everyday();
    return occasions.flatMap(occasion => ['oberteil', 'hose', 'schuh', 'jacke'].map(slot => ({
      occasion,
      slot,
      items: available.filter(g => fitsSlot(g, slot)
        && (!OCCASION_CATEGORIES[occasion] || OCCASION_CATEGORIES[occasion].includes(g.kategorie))
        && g.foermlichkeit >= minFormality(occasion)
        && (occasion !== 'sport' || g.foermlichkeit <= 2)
        && (minFormality(occasion) < 3 || !NEVER_DRESSY.test(g.name))),
    }))).filter(gap => gap.items.length <= 1);
  }

  function scoreItems(items, minLevel, condition) {
    const profile = KAData.getProfile() || {};
    const [styleMin, styleMax] = STYLE_FORMALITY[profile.stil] || [0, 5];
    const favourites = KAData.FAVOURITE_COLORS
      .filter(c => (profile.lieblingsfarben || []).includes(c.key))
      .flatMap(c => c.farben);

    return items
      .map(item => {
        let score = 10; // Basis

        // Förmlichkeit passend?
        if (item.foermlichkeit < minLevel) score -= 5;

        // Temperatur passend?
        if (condition.kalt && item.waerme < 2) score -= 3;
        if (condition.warm && item.waerme > 2) score -= 3;

        // Kürzlich getragen? Abwertung
        if (item.zuletzt_getragen) {
          const days = KAData.daysSince(item.zuletzt_getragen);
          if (days < 3) score -= 4;
          else if (days < 7) score -= 2;
        }

        // Bewertung
        score += (item.bewertung || 3) - 3;

        // Stil aus der Anamnese
        score += item.foermlichkeit >= styleMin && item.foermlichkeit <= styleMax ? 2 : -2;

        // Regen
        if (condition.regen && item.regenfest) score += 2;

        // Lieblingsfarben aus der Anamnese
        if ([item.farbe, item.farbe2].some(f => f && favourites.includes(f.toLowerCase()))) {
          score *= FAVOURITE_COLOR_FACTOR;
        }

        return { item, score: Math.max(0, score) };
      })
      .filter(x => x.score > 0);
  }

  /** 2 = harmoniert gut, 1 = eine neutrale Farbe ist dabei, 0 = gleich oder ohne Regel. */
  function colorBonus(color1, color2) {
    if (!color1 || !color2) return 0;
    const [c1, c2] = [color1, color2].map(c => BASE_COLOR[c.toLowerCase()] || c.toLowerCase());

    if (c1 === c2) return 0;
    if ((COLOR_HARMONY[c1] || []).includes(c2) || (COLOR_HARMONY[c2] || []).includes(c1)) return 2;
    if (NEUTRAL_COLORS.includes(c1) || NEUTRAL_COLORS.includes(c2)) return 1;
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

  function formalityLabel(level) {
    if (level >= 4) return 'Business-tauglich';
    if (level >= 3) return 'Smart Casual';
    return 'Lässig';
  }

  return { matchesFor, isSuit, suggest, swap, repair, pack, around, rediscover, gaps, volume, colorBonus, scoreItems };
})();
