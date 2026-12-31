/* App-Version 1.8.14 */
/**
 * KlAIderschrank – Wetterdaten via Open-Meteo
 *
 * Holt aktuelle Temperatur, Regen und Wind für Lüneburg.
 * Kein API-Key nötig (private Nutzung).
 */

const KAWeather = (() => {
  // Lüneburg
  const LAT = 53.2464;
  const LON = 10.4115;

  const CACHE_KEY = 'klaiderschrank_weather';
  const CACHE_TTL = 30 * 60 * 1000; // 30 Minuten
  const MAX_AGE = 3 * 60 * 60 * 1000; // so lange gilt der letzte Stand, wenn der Dienst nicht antwortet

  const WMO_ICONS = {
    0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
    45: '🌫️', 48: '🌫️',
    51: '🌦️', 53: '🌧️', 55: '🌧️',
    61: '🌧️', 63: '🌧️', 65: '🌧️',
    71: '🌨️', 73: '🌨️', 75: '🌨️',
    80: '🌦️', 81: '🌧️', 82: '🌧️',
    95: '⛈️', 96: '⛈️', 99: '⛈️',
  };

  let current = null;

  async function fetch_weather(force = false) {
    // Cache prüfen
    const cached = getCached();
    if (cached && Array.isArray(cached.tage) && !force) {
      current = cached;
      return current;
    }

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,weather_code,wind_speed_10m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code&timezone=Europe/Berlin&forecast_days=7`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      current = {
        temp: Math.round(data.current.temperature_2m),
        code: data.current.weather_code,
        icon: WMO_ICONS[data.current.weather_code] || '🌡️',
        wind: Math.round(data.current.wind_speed_10m),
        rain: data.current.precipitation > 0,
        rainMm: data.current.precipitation,
        tage: data.daily.time.map((datum, i) => ({
          datum,
          max: Math.round(data.daily.temperature_2m_max[i]),
          min: Math.round(data.daily.temperature_2m_min[i]),
          rainSum: data.daily.precipitation_sum[i],
          icon: WMO_ICONS[data.daily.weather_code[i]] || '🌡️',
        })),
        time: Date.now(),
      };

      setCache(current);
      return current;

    } catch (e) {
      console.warn('Wetter konnte nicht geladen werden:', e);
      const last = getCached(MAX_AGE);
      if (last) {
        current = { ...last, stale: true };
        return current;
      }
      // Fallback: Standardwerte
      current = {
        temp: null,
        code: null,
        icon: '🌡️',
        wind: null,
        rain: false,
        rainMm: 0,
        tage: [],
        time: Date.now(),
        error: true,
      };
      return current;
    }
  }

  function getCurrent() {
    return current;
  }

  /** Vorhersage für einen Tag (JJJJ-MM-TT), höchstens 6 Tage im Voraus, sonst null. */
  function getDay(date) {
    return ((current && current.tage) || []).find(day => day.datum === date) || null;
  }

  /**
   * Gibt eine einfache Wetter-Einschätzung zurück, für heute oder einen anderen Tag.
   * Wird für die Outfit-Auswahl genutzt.
   */
  function getCondition(date = KAData.today()) {
    const day = getDay(date);
    const isToday = date === KAData.today();
    if (!current || current.error || (!isToday && !day)) {
      return { kalt: false, warm: false, regen: false, wind: false, unknown: true, temp: null };
    }
    if (!isToday) {
      // Angezogen wird für den Tag, nicht für die Nacht, deshalb zählt der Höchstwert
      return { kalt: day.max < 10, warm: day.max >= 20, regen: day.rainSum > 2, wind: false, unknown: false, temp: day.max };
    }
    return {
      kalt: current.temp < 10,
      warm: current.temp >= 20,
      regen: current.rain || !!(day && day.rainSum > 2),
      wind: current.wind > 30,
      unknown: false,
      temp: current.temp,
    };
  }

  function getCached(maxAge = CACHE_TTL) {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (Date.now() - data.time > maxAge) return null;
      return data;
    } catch {
      return null;
    }
  }

  function setCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {}
  }

  return {
    fetch: fetch_weather,
    getCurrent,
    getDay,
    getCondition,
  };
})();
