import { WMO_CODES } from "../utils/weatherCodes";

export default function HourlyForecast({ hours, displayTemp }) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
      {hours.map((h, i) => (
        <div key={i} className="p-2 bg-white dark:bg-gray-700 rounded shadow text-center">
          <div className="text-sm">{h.time.getHours()}:00</div>
          <div className="text-2xl">{WMO_CODES[h.wc]?.emoji}</div>
          <div className="font-semibold">{displayTemp(h.t)}</div>
        </div>
      ))}
    </div>
  );
}
