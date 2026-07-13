import type { WeatherData, WeatherDay } from "../types";

const API_KEY = import.meta.env.VITE_OPENWEATHER_KEY ?? "";
const BASE = "https://api.openweathermap.org/data/2.5";

function conditionLabel(id: number): string {
  if (id >= 200 && id < 300) return "Thunderstorm";
  if (id >= 300 && id < 400) return "Drizzle";
  if (id >= 500 && id < 600) return "Rain";
  if (id >= 600 && id < 700) return "Snow";
  if (id >= 700 && id < 800) return "Mist";
  if (id === 800) return "Clear";
  if (id > 800) return "Cloudy";
  return "Unknown";
}

export async function fetchWeatherByCoords(
  lat: number,
  lon: number
): Promise<WeatherData> {
  if (!API_KEY) return getMockWeather("Your Location");

  const [currentRes, forecastRes] = await Promise.all([
    fetch(`${BASE}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`),
    fetch(`${BASE}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`),
  ]);

  if (!currentRes.ok || !forecastRes.ok) return getMockWeather("Your Location");

  const current = await currentRes.json();
  const forecast = await forecastRes.json();

  return parseWeather(current, forecast);
}

export async function fetchWeatherByCity(city: string): Promise<WeatherData> {
  if (!API_KEY) return getMockWeather(city);

  const [currentRes, forecastRes] = await Promise.all([
    fetch(`${BASE}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`),
    fetch(`${BASE}/forecast?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`),
  ]);

  if (!currentRes.ok || !forecastRes.ok) return getMockWeather(city);

  const current = await currentRes.json();
  const forecast = await forecastRes.json();

  return parseWeather(current, forecast);
}

function parseWeather(current: any, forecastData: any): WeatherData {
  // Group forecast list by day (take 12:00 entry per day)
  const dayMap = new Map<string, any>();
  for (const item of forecastData.list) {
    const date = item.dt_txt.slice(0, 10);
    if (!dayMap.has(date) || item.dt_txt.includes("12:00")) {
      dayMap.set(date, item);
    }
  }

  const forecast: WeatherDay[] = Array.from(dayMap.entries())
    .slice(0, 5)
    .map(([date, item]) => ({
      date,
      condition: conditionLabel(item.weather[0].id),
      icon: item.weather[0].icon,
      tempHigh: Math.round(item.main.temp_max),
      tempLow: Math.round(item.main.temp_min),
      humidity: item.main.humidity,
      rainChance: Math.round((item.pop ?? 0) * 100),
    }));

  return {
    city: current.name,
    temp: Math.round(current.main.temp),
    feelsLike: Math.round(current.main.feels_like),
    humidity: current.main.humidity,
    windSpeed: Math.round(current.wind.speed * 3.6), // m/s → km/h
    condition: conditionLabel(current.weather[0].id),
    icon: current.weather[0].icon,
    uvIndex: 4, // not in free tier; stub
    forecast,
  };
}

export function getMockWeather(city: string): WeatherData {
  const today = new Date();
  const forecast: WeatherDay[] = Array.from({ length: 5 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const conditions = ["Clear", "Partly Cloudy", "Rain", "Clear", "Cloudy"];
    const icons = ["01d", "02d", "10d", "01d", "03d"];
    return {
      date: d.toISOString().slice(0, 10),
      condition: conditions[i],
      icon: icons[i],
      tempHigh: 32 - i,
      tempLow: 22 - i,
      humidity: 65 + i * 3,
      rainChance: [5, 15, 80, 10, 30][i],
    };
  });

  return {
    city,
    temp: 29,
    feelsLike: 33,
    humidity: 70,
    windSpeed: 14,
    condition: "Partly Cloudy",
    icon: "02d",
    uvIndex: 7,
    forecast,
  };
}

/** Farm-specific advice based on weather */
export function getFarmAdvice(weather: WeatherData): string[] {
  const advice: string[] = [];
  const rain = weather.forecast[0]?.rainChance ?? 0;

  if (weather.temp > 35) advice.push("🌡️ High temperature — water crops in the early morning");
  if (weather.humidity > 80) advice.push("💧 High humidity — watch for fungal disease");
  if (rain > 60) advice.push("🌧️ Rain expected — avoid spraying pesticides today");
  if (rain < 20 && weather.temp < 35) advice.push("✅ Good conditions for spraying");
  if (weather.windSpeed > 20) advice.push("💨 High winds — delay foliar applications");
  if (weather.uvIndex >= 8) advice.push("☀️ Very high UV — irrigate in the evening");

  if (advice.length === 0) advice.push("🌿 Conditions look good for field work today");
  return advice;
}
