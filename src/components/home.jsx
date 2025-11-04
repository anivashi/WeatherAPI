import React, { useEffect, useMemo, useRef, useState } from "react";

// A complete, dependency‑light React weather app using the free Open‑Meteo APIs
// (no API key needed): https://open-meteo.com/
// - City search via Open‑Meteo Geocoding
// - Current conditions, 7‑day forecast, and next‑24h hourly snapshot
// - Celsius/°F toggle, geolocation, graceful loading & error states
// Drop this component into any React app and render <WeatherApp />.
// Tailwind classes are used for styling. If you don't use Tailwind, replace classNames with your styles.

const WMO_CODES = {
  0: { label: "Clear sky", emoji: "☀️" },
  1: { label: "Mainly clear", emoji: "🌤️" },
  2: { label: "Partly cloudy", emoji: "⛅" },
  3: { label: "Overcast", emoji: "☁️" },
  45: { label: "Fog", emoji: "🌫️" },
  48: { label: "Depositing rime fog", emoji: "🌫️" },
  51: { label: "Light drizzle", emoji: "🌦️" },
  53: { label: "Drizzle", emoji: "🌦️" },
  55: { label: "Dense drizzle", emoji: "🌧️" },
  56: { label: "Freezing drizzle", emoji: "🌧️" },
  57: { label: "Dense freezing drizzle", emoji: "🌧️" },
  61: { label: "Slight rain", emoji: "🌧️" },
  63: { label: "Rain", emoji: "🌧️" },
  65: { label: "Heavy rain", emoji: "🌧️" },
  66: { label: "Freezing rain", emoji: "🌧️" },
  67: { label: "Heavy freezing rain", emoji: "🌧️" },
  71: { label: "Slight snow", emoji: "🌨️" },
  73: { label: "Snow", emoji: "🌨️" },
  75: { label: "Heavy snow", emoji: "🌨️" },
  77: { label: "Snow grains", emoji: "🌨️" },
  80: { label: "Rain showers", emoji: "🌦️" },
  81: { label: "Heavy rain showers", emoji: "🌧️" },
  82: { label: "Violent rain showers", emoji: "🌧️" },
  85: { label: "Snow showers", emoji: "🌨️" },
  86: { label: "Heavy snow showers", emoji: "🌨️" },
  95: { label: "Thunderstorm", emoji: "⛈️" },
  96: { label: "Thunderstorm w/ hail", emoji: "⛈️" },
  99: { label: "Thunderstorm w/ heavy hail", emoji: "⛈️" },
};

const storage = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  },
};

const cn = (...classes) => classes.filter(Boolean).join(" ");

function useDebouncedValue(value, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

async function geocodeCity(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=8&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Geocoding failed");
  const data = await res.json();
  return (data.results || []).map((r) => ({
    id: `${r.latitude},${r.longitude}`,
    name: r.name,
    admin1: r.admin1,
    country: r.country,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone,
  }));
}

async function fetchWeather({ latitude, longitude, timezone }) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    timezone: timezone || "auto",
    current: [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "precipitation",
      "wind_speed_10m",
      "weather_code",
    ].join(","),
    hourly: [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "precipitation_probability",
      "wind_speed_10m",
      "weather_code",
    ].join(","),
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_probability_max",
      "wind_speed_10m_max",
    ].join(","),
  });
  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather fetch failed");
  
  return res.json();
}


function formatPlace(p) {
  if (!p) return "";
  const parts = [p.name];
  if (p.admin1 && p.admin1 !== p.name) parts.push(p.admin1);
  if (p.country) parts.push(p.country);
  return parts.join(", ");
}

function toF(c) { return (c * 9) / 5 + 32; }

function Section({ title, children, right }) {
  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">{title}</h2>
        <div>{right}</div>
      </div>
      <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
        {children}
      </div>
      <div>
        {}
      </div>
    </div>
  );
}

function Pill({ children }) {
  return (
    <span className="px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-medium border border-gray-200 dark:border-gray-600">
      {children}
    </span>
  );
}

export default function WeatherApp() {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState([]);
  const [selected, setSelected] = useState(() => storage.get("wa:lastPlace", null));
  const [units, setUnits] = useState(() => storage.get("wa:units", "metric")); // metric | imperial
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const debounced = useDebouncedValue(query, 350);
  const listRef = useRef(null);

  // Search cities as the user types
  useEffect(() => {
    let active = true;
    (async () => {
      if (!debounced?.trim()) { setPlaces([]); return; }
      try {
        const results = await geocodeCity(debounced.trim());
        if (active) setPlaces(results);
      } catch (e) {
        if (active) setPlaces([]);
      }
    })();
    return () => { active = false; };
  }, [debounced]);

  // Fetch weather when a place is selected
  useEffect(() => {
    let active = true;
    (async () => {
      if (!selected) return;
      setLoading(true); setError("");
      try {
        const wx = await fetchWeather(selected);
        if (!active) return;
        setData(wx);
        storage.set("wa:lastPlace", selected);
      } catch (e) {
        if (!active) return;
        setError(e.message || "Failed fetching weather");
        setData(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [selected]);

  useEffect(() => { storage.set("wa:units", units); }, [units]);

  const current = data?.current;
  const daily = data?.daily;
  const hourly = data?.hourly;

  const next24 = useMemo(() => {
    if (!hourly?.time) return [];
    const now = new Date();
    const items = hourly.time.map((t, i) => ({
      time: new Date(t),
      t: hourly.temperature_2m?.[i],
      ap: hourly.apparent_temperature?.[i],
      rh: hourly.relative_humidity_2m?.[i],
      pp: hourly.precipitation_probability?.[i],
      ws: hourly.wind_speed_10m?.[i],
      wc: hourly.weather_code?.[i],
    }));
    return items.filter(x => x.time.getTime() >= now.getTime()).slice(0, 24);
  }, [hourly]);

  function handleUseMyLocation() {
    if (!navigator.geolocation) { setError("Geolocation not supported"); return; }
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude, longitude } = pos.coords;
      // Build a pseudo place; timezone auto will handle tz.
      const place = { id: `${latitude},${longitude}` , name: "My location", admin1: "", country: "", latitude, longitude, timezone: "auto" };
      setSelected(place);
    }, (err) => {
      setError(err?.message || "Unable to get location");
    }, { enableHighAccuracy: true, maximumAge: 60000, timeout: 10000 });
  }

  function displayTemp(c) { return units === "metric" ? `${Math.round(c)}°C` : `${Math.round(toF(c))}°F`; }

  return (
    <div className="min-h-screen bg-linear-to-b from-sky-100 to-indigo-100 dark:from-gray-900 dark:to-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end gap-3 md:gap-6">
          <div className="flex-1">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Weather</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">Free weather app powered by Open‑Meteo (no API key required).</p>
          </div>

          <div className="flex items-center gap-2 self-stretch">
            <button onClick={() => setUnits(u => u === "metric" ? "imperial" : "metric")} className="px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-800/60 hover:bg-white/90 dark:hover:bg-gray-800">
              Units: <b>{units === "metric" ? "°C" : "°F"}</b>
            </button>
            <button onClick={handleUseMyLocation} className="px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-800/60 hover:bg-white/90 dark:hover:bg-gray-800">
              Use my location
            </button>
          </div>
        </header>

        {/* Search */}
        <div className="mt-4">
          <div className="relative">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city (e.g., Mumbai, London, Tokyo)"
              className="w-full px-4 py-3 pr-28 rounded-2xl border border-gray-300 dark:border-gray-700 bg-white/80 dark:bg-gray-800/70 backdrop-blur focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <div className="absolute top-1/2 -translate-y-1/2 right-2 flex gap-2">
              <button
                onClick={() => { if (places[0]) { setSelected(places[0]); setQuery(formatPlace(places[0])); }}}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-sm hover:bg-indigo-500"
              >Go</button>
              <button
                onClick={() => { setQuery(""); setPlaces([]); }}
                className="px-3 py-1.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-800/60 text-sm"
              >Clear</button>
            </div>
          </div>

          {places.length > 0 && (
            <ul ref={listRef} className="mt-2 max-h-56 overflow-auto rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 divide-y divide-gray-100/70 dark:divide-gray-700/60">
              {places.map((p) => (
                <li key={p.id}>
                  <button
                    onClick={() => { setSelected(p); setQuery(formatPlace(p)); setPlaces([]); }}
                    className="w-full text-left px-4 py-3 hover:bg-indigo-50 dark:hover:bg-gray-700/60"
                  >{formatPlace(p)}</button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Errors */}
        {error && (
          <div className="mt-4 p-3 rounded-xl border border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </div>
        )}

        {/* Current */}
        <Section title={selected ? formatPlace(selected) : "Pick a city"} right={
          current ? <Pill>Updated: {new Date(current.time).toLocaleString()}</Pill> : null
        }>
          {loading && (
            <div className="animate-pulse h-24 rounded-xl bg-gray-200 dark:bg-gray-700" />
          )}
          {!loading && current && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="col-span-2 flex items-center gap-4">
                <div className="text-5xl leading-none font-black">
                  {displayTemp(current.temperature_2m)}
                </div>
                <div>
                  <div className="text-xl font-semibold">
                    {WMO_CODES[current.weather_code]?.emoji} {WMO_CODES[current.weather_code]?.label || "Weather"}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Feels like {displayTemp(current.apparent_temperature)}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-700">
                  <div className="text-xs text-gray-500">Humidity</div>
                  <div className="font-semibold">{Math.round(current.relative_humidity_2m)}%</div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-700">
                  <div className="text-xs text-gray-500">Wind</div>
                  <div className="font-semibold">{Math.round(current.wind_speed_10m)} km/h</div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-700">
                  <div className="text-xs text-gray-500">Precip</div>
                  <div className="font-semibold">{current.precipitation ?? 0} mm</div>
                </div>
              </div>
            </div>
          )}

          {!loading && !current && (
            <div className="text-gray-600 dark:text-gray-400">Search for a city or use your location to see weather.</div>
          )}
        </Section>

        {/* Next 24 hours */}
        {next24?.length > 0 && (
          <Section title="Next 24 hours">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-8 gap-3">
              {next24.map((h, i) => (
                <div key={i} className="p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 text-center">
                  <div className="text-xs text-gray-500">{h.time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                  <div className="text-lg font-bold">{displayTemp(h.t)}</div>
                  <div className="text-xs">{WMO_CODES[h.wc]?.emoji}</div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">{h.pp ?? 0}% rain</div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* 7-Day Forecast */}
        {daily?.time && (
          <Section title="7‑day forecast" right={<Pill>Local TZ</Pill>}>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {daily.time.map((d, i) => (
                <div key={d} className="p-4 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold">{new Date(d).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}</div>
                    <div className="text-xl">{WMO_CODES[daily.weather_code?.[i]]?.emoji}</div>
                  </div>
                  <div className="mt-2 flex items-end gap-2">
                    <div className="text-2xl font-extrabold">{displayTemp(daily.temperature_2m_max?.[i])}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">/ {displayTemp(daily.temperature_2m_min?.[i])}</div>
                  </div>
                  <div className="mt-2 text-xs text-gray-600 dark:text-gray-400 flex gap-3">
                    <span>Wind max {Math.round(daily.wind_speed_10m_max?.[i] ?? 0)} km/h</span>
                    <span>Rain {daily.precipitation_probability_max?.[i] ?? 0}%</span>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Footer */}
        <div className="mt-10 text-center text-xs text-gray-500 dark:text-gray-500">
          Data: Open‑Meteo • Built with React. Tip: press “Use my location” for instant weather.
        </div>
      </div>
    </div>
  );
}
