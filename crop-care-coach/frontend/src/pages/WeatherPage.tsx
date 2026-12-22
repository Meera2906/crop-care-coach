import { useEffect, useState } from "react";
import {
  fetchWeatherByCity,
  fetchWeatherByCoords,
  getFarmAdvice,
  getMockWeather,
} from "../lib/weather";
import { getArticlesFor } from "../lib/agriNews";
import { NewsSection } from "../components/NewsSection";
import { WeatherIcon } from "../components/Icons";
import type { WeatherData } from "../types";

const QUICK_CITIES = ["Bengaluru", "Hyderabad", "Pune", "Nashik", "Coimbatore"];

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { weekday: "short" });
}

function formatDateNum(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function ConditionGlyph({ condition, className = "" }: { condition: string; className?: string }) {
  const c = condition.toLowerCase();
  if (c.includes("rain") || c.includes("drizzle") || c.includes("thunder")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16.5 15H7a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 8.5a3.5 3.5 0 0 1-.5 6.5Z" />
        <path d="M8 19l-1 2" />
        <path d="M12 19l-1 2" />
        <path d="M16 19l-1 2" />
      </svg>
    );
  }
  if (c.includes("clear")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.5 19H7a4 4 0 0 1-.8-7.92A5.5 5.5 0 0 1 16.7 9a4 4 0 0 1 .8 10Z" />
    </svg>
  );
}

export function WeatherPage() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cityInput, setCityInput] = useState("");
  const [activeCity, setActiveCity] = useState("");
  const [error, setError] = useState<string | null>(null);
  const hasApiKey = Boolean(import.meta.env.VITE_OPENWEATHER_KEY);
  const articles = getArticlesFor("weather");

  useEffect(() => {
    loadWeather();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadWeather(city?: string) {
    setLoading(true);
    setError(null);
    if (city) setActiveCity(city);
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
          () => {
            setWeather(getMockWeather("Your Location"));
            setLoading(false);
          }
        );
        return;
      } else {
        setWeather(getMockWeather("Your Location"));
      }
    } catch {
      setError("Could not load weather. Showing sample forecast.");
      setWeather(getMockWeather(city ?? "Your Location"));
    }
    setLoading(false);
  }

  function handleCitySearch() {
    const trimmed = cityInput.trim();
    if (trimmed) loadWeather(trimmed);
  }

  const advice = weather ? getFarmAdvice(weather) : [];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-5 lg:pt-8 pb-32 lg:pb-12 space-y-5 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Weather</h1>
          <p className="text-xs text-ink/55 mt-0.5">
            {hasApiKey
              ? "Live forecast & spraying windows"
              : "Demo forecast · Add OpenWeather key for live data"}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
            hasApiKey
              ? "bg-leaf-50 text-leaf-700 border border-leaf-100"
              : "bg-amber-100 text-gold-600 border border-gold-300"
          }`}
        >
          {hasApiKey ? "Live" : "Demo"}
        </span>
      </div>

      {/* Search + quick city chips */}
      <div className="space-y-2.5">
        <div className="flex gap-2">
          <input
            id="city-search-input"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCitySearch()}
            placeholder="Search city or district..."
            className="input flex-1 shadow-[0_1px_2px_rgba(25,34,27,0.03)]"
          />
          <button
            id="city-search-btn"
            onClick={handleCitySearch}
            className="btn-primary py-2.5 px-5 shrink-0"
          >
            Go
          </button>
        </div>

        <div
          className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
          style={{ scrollbarWidth: "none" }}
        >
          {QUICK_CITIES.map((city) => {
            const isSelected = activeCity.toLowerCase() === city.toLowerCase();
            return (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setCityInput(city);
                  loadWeather(city);
                }}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? "bg-leaf-600 border-leaf-600 text-white"
                    : "bg-white border-sage-200 text-ink/70 hover:border-leaf-400"
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rust-200 bg-rust-100 px-3.5 py-2.5 text-xs font-medium text-rust-700">
          {error}
        </div>
      )}

      {/* High-contrast weather hero */}
      {loading || !weather ? (
        <div className="skeleton h-48 w-full rounded-2xl" />
      ) : (
        <section
          className="relative overflow-hidden rounded-2xl p-5 sm:p-6 text-white shadow-[0_10px_28px_rgba(20,58,77,0.22)]"
          style={{
            background: "linear-gradient(135deg, #13384a 0%, #1d5773 55%, #277394 100%)",
          }}
        >
          <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/10 blur-2xl pointer-events-none" />

          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80">
                <WeatherIcon size={14} className="text-sky-100" />
                <span>{weather.city}</span>
              </div>
              <div className="flex items-end gap-3">
                <p className="font-display text-5xl sm:text-6xl font-bold leading-none tabular-nums text-white">
                  {weather.temp}°C
                </p>
                <div className="pb-1">
                  <p className="font-display text-sm font-semibold text-white">
                    {weather.condition}
                  </p>
                  <p className="text-xs text-white/75 tabular-nums">
                    Feels like {weather.feelsLike}°C
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:w-72">
              <HeroStat label="Humidity" value={`${weather.humidity}%`} />
              <HeroStat label="Wind" value={`${weather.windSpeed} km/h`} />
              <HeroStat label="UV Index" value={`${weather.uvIndex}`} />
            </div>
          </div>
        </section>
      )}

      {/* 5-Day Forecast */}
      {weather && !loading && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">5-Day Forecast</h2>
            <span className="text-[11px] text-ink/45 sm:hidden">Swipe →</span>
          </div>

          <div
            className="flex sm:grid sm:grid-cols-5 gap-2.5 overflow-x-auto pb-1 pr-2 sm:pr-0 snap-x snap-mandatory"
            style={{ scrollbarWidth: "none" }}
          >
            {weather.forecast.map((day, idx) => {
              const rainHigh = day.rainChance >= 50;
              return (
                <div
                  key={day.date}
                  className={`snap-start shrink-0 w-[104px] sm:w-auto rounded-2xl border p-3.5 text-center transition-colors shadow-[0_1px_4px_rgba(25,34,27,0.03)] ${
                    idx === 0
                      ? "border-leaf-600 bg-leaf-50"
                      : "border-sage-200 bg-white"
                  }`}
                >
                  <p className="font-display text-xs font-bold text-ink">
                    {idx === 0 ? "Today" : formatDay(day.date)}
                  </p>
                  <p className="text-[10px] text-ink/45 tabular-nums mt-0.5">
                    {formatDateNum(day.date)}
                  </p>
                  <div
                    className={`mx-auto my-2.5 flex h-9 w-9 items-center justify-center rounded-full ${
                      rainHigh
                        ? "bg-sky-100 text-sky-600"
                        : day.condition.toLowerCase().includes("clear")
                        ? "bg-amber-100 text-gold-600"
                        : "bg-sage-50 text-ink/70"
                    }`}
                  >
                    <ConditionGlyph condition={day.condition} className="h-5 w-5" />
                  </div>
                  <p className="font-display text-sm font-bold text-ink tabular-nums">
                    {day.tempHigh}°
                    <span className="ml-1 text-xs font-medium text-ink/45">{day.tempLow}°</span>
                  </p>
                  <span
                    className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                      rainHigh
                        ? "bg-sky-100 text-sky-600"
                        : "bg-sage-50 text-ink/55"
                    }`}
                  >
                    {day.rainChance}% rain
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Farm Advisory */}
      {weather && !loading && (
        <section className="rounded-2xl border border-sage-200 bg-white p-4 sm:p-5 shadow-[0_2px_8px_rgba(25,34,27,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">Field Advisory</h2>
            <span className="badge-severity-low">Today</span>
          </div>
          <ul className="space-y-2.5">
            {advice.map((tip, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 rounded-xl bg-leaf-50/70 border border-leaf-100 px-3.5 py-2.5 text-sm text-ink/85 leading-relaxed"
              >
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-leaf-600" />
                <span>{tip.replace(/^[\p{Emoji}\uFE0F\u200D]+\s*/u, "")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Weather & Crop News Blog Section */}
      <NewsSection
        title="Weather & Crop Updates"
        subtitle="Practical field notes timed around rain, humidity, and leaf health"
        articles={articles}
      />
    </div>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/12 backdrop-blur-sm border border-white/15 px-3 py-2.5">
      <p className="text-[10px] font-medium uppercase tracking-wider text-white/70">{label}</p>
      <p className="font-display text-sm sm:text-base font-bold text-white tabular-nums mt-0.5">
        {value}
      </p>
    </div>
  );
}
