import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getCrops, daysUntilHarvest, cropProgress } from "../lib/cropStorage";
import { getMockWeather } from "../lib/weather";
import { getMockMandiPrices } from "../lib/market";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import type { WeatherData, MandiPrice, CropRecord } from "../types";

const TECH_UPDATES = [
  {
    id: "t1",
    emoji: "🛸",
    title: "Drone Spraying Subsidies",
    desc: "Government announces 40% subsidy on agri-drone purchases for small farmers under PM Kisan scheme.",
    tag: "Policy",
    date: "Jul 2026",
  },
  {
    id: "t2",
    emoji: "🌡️",
    title: "AI Weather Forecasting",
    desc: "ICAR deploys hyperlocal AI weather models with district-level 10-day forecasts for crop planning.",
    tag: "Technology",
    date: "Jul 2026",
  },
  {
    id: "t3",
    emoji: "💊",
    title: "Bio-Pesticide Push",
    desc: "New bio-pesticide derived from neem extract shows 85% efficacy against aphids in field trials.",
    tag: "Research",
    date: "Jun 2026",
  },
  {
    id: "t4",
    emoji: "📱",
    title: "E-NAM 2.0 Launched",
    desc: "Upgraded National Agriculture Market with real-time price alerts and digital payment in 1000+ mandis.",
    tag: "Market",
    date: "Jun 2026",
  },
];

function GreetingBanner({ name }: { name: string }) {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return (
    <div className="mb-5">
      <p className="text-sm text-ink/50 font-medium">{greeting},</p>
      <h1 className="font-display text-2xl font-bold text-ink">{name} 👋</h1>
    </div>
  );
}

// ─── Quick-access dashboard cards ────────────────────────────────────────────

function WeatherSnippet({ weather }: { weather: WeatherData }) {
  const EMOJI: Record<string, string> = {
    Clear: "☀️", Cloudy: "☁️", "Partly Cloudy": "⛅",
    Rain: "🌧️", Drizzle: "🌦️", Thunderstorm: "⛈️",
  };
  return (
    <div className="space-y-0.5">
      <p className="text-white/70 text-xs">{weather.city}</p>
      <p className="font-display text-3xl font-bold text-white">{weather.temp}°C</p>
      <p className="text-white/80 text-sm">{EMOJI[weather.condition] ?? "🌤️"} {weather.condition}</p>
      <p className="text-white/60 text-xs">💧 {weather.humidity}%  💨 {weather.windSpeed}km/h</p>
    </div>
  );
}

function CropSummary({ crops }: { crops: CropRecord[] }) {
  const upcoming = crops
    .map((c) => ({ ...c, days: daysUntilHarvest(c) }))
    .filter((c) => c.days >= 0)
    .sort((a, b) => a.days - b.days)[0];

  return (
    <div className="space-y-1">
      <p className="text-white/70 text-xs">{crops.length} crop{crops.length !== 1 ? "s" : ""} tracked</p>
      {upcoming ? (
        <>
          <p className="font-display text-2xl font-bold text-white">{upcoming.cropName}</p>
          <p className="text-white/80 text-sm">
            🌾 {upcoming.days === 0 ? "Harvest today!" : `${upcoming.days}d to harvest`}
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white"
              style={{ width: `${cropProgress(upcoming)}%` }}
            />
          </div>
        </>
      ) : (
        <p className="text-white/70 text-sm">No upcoming harvests</p>
      )}
    </div>
  );
}

function MarketSnippet({ prices }: { prices: MandiPrice[] }) {
  const top = prices.slice(0, 3);
  return (
    <div className="space-y-1.5">
      {top.map((p) => (
        <div key={p.commodity} className="flex justify-between items-center">
          <span className="text-sm font-medium text-ink/80">{p.commodity}</span>
          <span className="font-display font-bold text-sm text-ink">
            ₹{p.modalPrice.toLocaleString("en-IN")}
            <span className={`ml-1 text-xs ${p.trend === "up" ? "text-leaf-600" : p.trend === "down" ? "text-rust-500" : "text-ink/40"}`}>
              {p.trend === "up" ? "↑" : p.trend === "down" ? "↓" : "→"}
            </span>
          </span>
        </div>
      ))}
      <p className="text-xs text-ink/35 pt-0.5">₹ per Quintal</p>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [weather] = useState<WeatherData>(getMockWeather("Your Location"));
  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [prices, setPrices] = useState<MandiPrice[]>([]);
  const [sosStatus, setSosStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");

  async function handleEmergencyCall() {
    if (sosStatus === "loading" || sosStatus === "sent") return;
    setSosStatus("loading");
    try {
      await api.post("/api/calls/trigger", { callType: "LIVE_EXPERT" });
      setSosStatus("sent");
    } catch {
      setSosStatus("error");
    }
  }

  useEffect(() => {
    setCrops(getCrops());
    setPrices(getMockMandiPrices());
  }, []);

  return (
    <div className="px-5 pt-8 pb-32 max-w-sm mx-auto">
      <GreetingBanner name={user?.name ?? "Farmer"} />

      {/* Row 1: Weather + Crop Tracker */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <button
          id="dash-weather-card"
          onClick={() => navigate("/weather")}
          className="card-gradient-sky rounded-2xl p-4 text-left hover:opacity-90 active:scale-95 transition-transform"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-white/60 mb-2">Weather</p>
          <WeatherSnippet weather={weather} />
        </button>

        <button
          id="dash-crops-card"
          onClick={() => navigate("/crops")}
          className="card-gradient-green rounded-2xl p-4 text-left hover:opacity-90 active:scale-95 transition-transform"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-white/60 mb-2">Crop Tracker</p>
          <CropSummary crops={crops} />
        </button>
      </div>

      {/* Row 2: Market Prices */}
      <button
        id="dash-market-card"
        onClick={() => navigate("/market")}
        className="w-full card text-left mb-3 hover:bg-leaf-50 active:scale-[0.98] transition-transform"
      >
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-bold uppercase tracking-wider text-ink/40">Mandi Prices</p>
          <span className="text-xs text-leaf-600 font-semibold">View all →</span>
        </div>
        <MarketSnippet prices={prices} />
      </button>

      {/* Row 3: Disease Detector */}
      <button
        id="dash-scan-card"
        onClick={() => navigate("/scan")}
        className="w-full rounded-2xl p-4 text-left mb-3 hover:opacity-90 active:scale-[0.98] transition-transform"
        style={{ background: "linear-gradient(135deg, #22401f 0%, #4f7a45 100%)" }}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/60 mb-1">Disease Detector</p>
            <p className="font-display text-lg font-bold text-white">Scan a Leaf</p>
            <p className="text-white/70 text-sm mt-0.5">AI-powered diagnosis with treatment plan</p>
          </div>
          <div className="text-4xl">🔬</div>
        </div>
      </button>

      {/* Row 4: Tech Updates */}
      <div className="card mb-3">
        <p className="text-xs font-bold uppercase tracking-wider text-ink/40 mb-3">Tech Updates</p>
        <div className="space-y-3">
          {TECH_UPDATES.slice(0, 2).map((item) => (
            <div key={item.id} className="flex gap-3">
              <span className="text-xl mt-0.5">{item.emoji}</span>
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="font-display font-semibold text-sm text-ink">{item.title}</p>
                  <span className="rounded-full bg-gold-300/50 px-2 py-0.5 text-[10px] font-semibold text-gold-600">
                    {item.tag}
                  </span>
                </div>
                <p className="text-xs text-ink/60 leading-relaxed">{item.desc}</p>
                <p className="text-xs text-ink/35 mt-1">{item.date}</p>
              </div>
            </div>
          ))}
        </div>
        <button
          id="see-all-updates-btn"
          className="w-full mt-3 rounded-xl border border-sage-200 py-2 text-xs font-semibold text-ink/50 hover:bg-sage-200/30 transition-colors"
        >
          See all updates
        </button>
      </div>

      {/* Row 5: Emergency Support */}
      <button
        id="dash-emergency-card"
        onClick={handleEmergencyCall}
        disabled={sosStatus === "loading"}
        className="w-full rounded-2xl p-4 text-left active:scale-[0.98] transition-transform disabled:opacity-80"
        style={{
          background:
            sosStatus === "sent"
              ? "linear-gradient(135deg, #2f5233 0%, #4f7a45 100%)"
              : "linear-gradient(135deg, #963f21 0%, #b5502d 100%)",
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/60 mb-1">Emergency Support</p>
            {sosStatus === "sent" ? (
              <>
                <p className="font-display text-lg font-bold text-white">✅ Expert Called</p>
                <p className="text-white/70 text-sm mt-0.5">You'll receive a call shortly</p>
              </>
            ) : sosStatus === "error" ? (
              <>
                <p className="font-display text-lg font-bold text-white">Couldn't place call</p>
                <p className="text-white/70 text-sm mt-0.5">Tap to retry connecting to an expert</p>
              </>
            ) : sosStatus === "loading" ? (
              <>
                <p className="font-display text-lg font-bold text-white">Connecting...</p>
                <p className="text-white/70 text-sm mt-0.5">Requesting a live agriculture expert</p>
              </>
            ) : (
              <>
                <p className="font-display text-lg font-bold text-white">Call an Expert Now</p>
                <p className="text-white/70 text-sm mt-0.5">Tap for immediate expert assistance</p>
              </>
            )}
          </div>
          <div
            className="text-3xl"
            style={{ animation: sosStatus === "sent" ? "none" : "pulse-ring 2s infinite" }}
          >
            {sosStatus === "sent" ? "✅" : "📞"}
          </div>
        </div>
      </button>
    </div>
  );
}
