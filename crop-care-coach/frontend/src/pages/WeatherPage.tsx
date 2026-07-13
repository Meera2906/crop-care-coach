import { useState, useEffect } from "react";
import {
  fetchWeatherByCoords,
  fetchWeatherByCity,
  getMockWeather,
  getFarmAdvice,
} from "../lib/weather";
import type { WeatherData } from "../types";

const CONDITION_EMOJI: Record<string, string> = {
  Clear: "☀️",
  Cloudy: "☁️",
  "Partly Cloudy": "⛅",
  Rain: "🌧️",
  Drizzle: "🌦️",
  Thunderstorm: "⛈️",
  Snow: "❄️",
  Mist: "🌫️",
};

function conditionEmoji(condition: string) {
  return CONDITION_EMOJI[condition] ?? "🌤️";
}

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric" });
}

export function WeatherPage() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cityInput, setCityInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const hasApiKey = Boolean(import.meta.env.VITE_OPENWEATHER_KEY);

  useEffect(() => {
    loadWeather();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadWeather(city?: string) {
    setLoading(true);
    setError(null);
    try {
      if (city) {
        const data = await fetchWeatherByCity(city);
        setWeather(data);
      } else if (hasApiKey && "geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const data = await fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
            setWeather(data);
            setLoading(false);
          },
          async () => {
            // Geolocation denied — use mock
            setWeather(getMockWeather("Your Location"));
            setLoading(false);
          }
        );
        return; // loading will be set by callback
      } else {
        setWeather(getMockWeather("Your Location"));
      }
    } catch {
      setError("Could not load weather. Showing sample data.");
      setWeather(getMockWeather("Your Location"));
    }
    setLoading(false);
  }

  function handleCitySearch() {
    if (cityInput.trim()) loadWeather(cityInput.trim());
  }

  const advice = weather ? getFarmAdvice(weather) : [];

  return (
    <div className="px-5 pt-8 pb-32 max-w-sm mx-auto">
      <div className="mb-5">
        <h1 className="font-display text-2xl font-bold text-leaf-700">Weather</h1>
        <p className="text-sm text-ink/60 mt-0.5">
          {hasApiKey ? "Live weather data" : "Demo data · Add OpenWeatherMap key for live weather"}
        </p>
      </div>

      {/* City search */}
      <div className="flex gap-2 mb-5">
        <input
          id="city-search-input"
          value={cityInput}
          onChange={(e) => setCityInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCitySearch()}
          placeholder="Search city or district..."
          className="input flex-1 text-sm py-2"
        />
        <button
          id="city-search-btn"
          onClick={handleCitySearch}
          className="rounded-xl bg-leaf-600 px-4 py-2 text-white font-semibold text-sm hover:bg-leaf-700 transition-colors"
        >
          Go
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-rust-100 p-3 text-sm text-rust-600">{error}</div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="skeleton h-44 rounded-2xl" />
          <div className="skeleton h-24 rounded-2xl" />
          <div className="skeleton h-32 rounded-2xl" />
        </div>
      ) : weather ? (
        <div className="space-y-4">
          {/* Current weather card */}
          <div className="card-gradient-sky rounded-2xl p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-white/70 text-sm font-medium">{weather.city}</p>
                <p className="font-display text-5xl font-bold text-white mt-1">
                  {weather.temp}°C
                </p>
                <p className="text-white/80 text-sm mt-1">
                  {conditionEmoji(weather.condition)} {weather.condition}
                </p>
                <p className="text-white/60 text-xs mt-0.5">Feels like {weather.feelsLike}°C</p>
              </div>
              <div className="text-right space-y-1.5 pt-1">
                <p className="text-white/70 text-xs">💧 Humidity</p>
                <p className="text-white font-bold">{weather.humidity}%</p>
                <p className="text-white/70 text-xs mt-2">💨 Wind</p>
                <p className="text-white font-bold">{weather.windSpeed} km/h</p>
                <p className="text-white/70 text-xs mt-2">☀️ UV Index</p>
                <p className="text-white font-bold">{weather.uvIndex}</p>
              </div>
            </div>
          </div>

          {/* 5-day forecast */}
          <div className="card">
            <p className="text-xs font-bold uppercase tracking-wider text-ink/40 mb-3">5-Day Forecast</p>
            <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
              {weather.forecast.map((day) => (
                <div
                  key={day.date}
                  className="flex-shrink-0 flex flex-col items-center gap-1.5 rounded-xl bg-sage-200/40 px-3 py-3 min-w-[72px]"
                >
                  <p className="text-xs font-semibold text-ink/60">{formatDay(day.date)}</p>
                  <span className="text-xl">{conditionEmoji(day.condition)}</span>
                  <p className="font-display font-bold text-sm text-ink">{day.tempHigh}°</p>
                  <p className="text-xs text-ink/40">{day.tempLow}°</p>
                  {day.rainChance > 0 && (
                    <p className="text-xs text-sky-500 font-semibold">{day.rainChance}%🌧</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Farm advice */}
          <div className="card space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-ink/40">Farm Advisory</p>
            {advice.map((tip, i) => (
              <div
                key={i}
                className="rounded-xl border border-sage-200 bg-paper/60 px-3.5 py-3 text-sm text-ink/80 leading-relaxed"
              >
                {tip}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
