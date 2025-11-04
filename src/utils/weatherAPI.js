export async function geocodeCity(query) {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${query}&count=5`);
  const data = await res.json();
  return data.results || [];
}

export async function fetchWeather({ latitude, longitude, timezone }) {
  const params = new URLSearchParams({
    latitude, longitude, timezone: timezone || "auto",
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,wind_speed_10m,weather_code",
    hourly: "temperature_2m,weather_code",
    daily: "temperature_2m_max,temperature_2m_min,weather_code"
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  return res.json();
}
