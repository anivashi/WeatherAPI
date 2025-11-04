import { useState, useEffect, useMemo, useRef } from "react";
import SearchBar from "./SearchBar";
import CurrentWeather from "./CurrentWeather";
import HourlyForecast from "./HourlyForecast";
import DailyForecast from "./DailyForecast";
import Section from "./Section";
import Pill from "./Pill";
import TempChart from "./TempChart";
import SkeletonBox from "./SkeletonBox";
import useDebouncedValue from "../utils/useDebounce";
import { geocodeCity, fetchWeather } from "../utils/weatherAPI";

export default function WeatherApp() {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState([]);
  const [selected, setSelected] = useState(null);
  const [units, setUnits] = useState("metric");
  const [darkMode, setDarkMode] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const debounced = useDebouncedValue(query, 350);
  const listRef = useRef(null);

  useEffect(() => {
    if (!debounced) return setPlaces([]);
    geocodeCity(debounced).then(setPlaces).catch(() => setPlaces([]));
  }, [debounced]);

  useEffect(() => {
  if (darkMode) {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
}, [darkMode]);


  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    setError("");

    fetchWeather(selected)
      .then(setData)
      .catch(() => setError("Failed to fetch weather"))
      .finally(() => setLoading(false));
  }, [selected]);

  const { current, hourly, daily } = data || {};

  const next24 = useMemo(() => {
    if (!hourly?.time) return [];
    const now = new Date();
    return hourly.time
      .map((t, i) => ({
        time: new Date(t),
        t: hourly.temperature_2m[i],
        wc: hourly.weather_code[i],
      }))
      .filter((x) => x.time >= now)
      .slice(0, 24);
  }, [hourly]);

  const displayTemp = (c) =>
    units === "metric" ? `${Math.round(c)}°C` : `${Math.round((c * 9) / 5 + 32)}°F`;

  const useMyLocation = () => {
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude, longitude } = pos.coords;
      setSelected({ latitude, longitude, timezone: "auto", name: "My Location" });
    });
  };

  return (
    <div className={darkMode ? "dark min-h-screen" : "min-h-screen"}>
      <div className="bg-linear-to-b from-blue-200 to-indigo-200 dark:from-gray-900 dark:to-gray-800 min-h-screen p-5 text-gray-800 dark:text-gray-100 transition">
        <div className="max-w-4xl mx-auto">

          {/* Header */}
          <div className="flex justify-between mb-4 items-center">
            <h1 className="text-3xl font-bold">Weather App</h1>

            <div className="flex gap-2">
              <button onClick={() => setUnits(units === "metric" ? "imperial" : "metric")}
                      className="px-3 py-2 bg-white dark:bg-gray-700 rounded-md border">
                {units === "metric" ? "°C → °F" : "°F → °C"}
              </button>

              <button onClick={() => setDarkMode(!darkMode)}
                      className="px-3 py-2 bg-gray-200 dark:bg-gray-700 rounded-md border">
                {darkMode ? "☀️" : "🌙"}
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <SearchBar
            query={query}
            setQuery={setQuery}
            onClear={() => setQuery("")}
            onLocation={useMyLocation}
            onGo={() => places[0] && setSelected(places[0])}
          />

          {/* Suggestions */}
          {places.length > 0 && (
            <ul ref={listRef}
                className="bg-white dark:bg-gray-800 rounded-lg shadow max-h-44 overflow-y-auto border dark:border-gray-700">
              {places.map((p) => (
                <li key={p.id}>
                  <button
                    onClick={() => {
                      setSelected(p);
                      setQuery(`${p.name}, ${p.country}`);
                      setPlaces([]);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 flex justify-between"
                  >
                    <span>{p.name}</span>
                    <span className="opacity-70">{p.country}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {error && <div className="text-red-600 mt-2">{error}</div>}

          <Section title={selected?.name || "Weather"}>
            {loading ? (
              <SkeletonBox height="h-24" />
            ) : current ? (
              <>
                <CurrentWeather data={current} displayTemp={displayTemp} />
                <Pill>Updated {new Date(current.time).toLocaleTimeString()}</Pill>
              </>
            ) : (
              "Search a city to load weather"
            )}
          </Section>

          {next24.length > 0 && (
            <Section title="Temperature Chart">
              <TempChart data={next24} displayTemp={displayTemp} />
            </Section>
          )}

          {next24.length > 0 && (
            <Section title="Next 24 hours">
              <HourlyForecast hours={next24} displayTemp={displayTemp} />
            </Section>
          )}

          {daily?.time && (
            <Section title="7-Day Forecast">
              <DailyForecast daily={daily} displayTemp={displayTemp} />
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
