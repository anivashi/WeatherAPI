import { WMO_CODES } from "../utils/weatherCodes";

export default function DailyForecast({ daily, displayTemp }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {daily.time.map((day, i) => (
        <div key={day} className="p-3 bg-white dark:bg-gray-700 rounded shadow text-center">
          <div>{new Date(day).toLocaleDateString("en-US", { weekday: "short" })}</div>
          <div className="text-3xl">{WMO_CODES[daily.weather_code[i]]?.emoji}</div>
          <div>
            {displayTemp(daily.temperature_2m_max[i])} /{" "}
            {displayTemp(daily.temperature_2m_min[i])}
          </div>
        </div>
      ))}
    </div>
  );
}
