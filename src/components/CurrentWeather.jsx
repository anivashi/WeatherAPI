import { WMO_CODES } from "../utils/weatherCodes";

export default function CurrentWeather({ data, displayTemp }) {
  return (
    <div className="flex items-center gap-4">
      <div className="text-6xl">{WMO_CODES[data.weather_code]?.emoji}</div>
      <div>
        <div className="text-4xl font-bold">{displayTemp(data.temperature_2m)}</div>
        <div className="text-sm opacity-70">
          Feels like {displayTemp(data.apparent_temperature)}
        </div>
      </div>
    </div>
  );
}
