import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { getMockWeather } from "../lib/weather";
import { AGRI_ARTICLES } from "../lib/agriNews";
import {
  ArrowRightIcon,
  CheckIcon,
  DiaryIcon,
  MarketIcon,
  PhoneIcon,
  ScanIcon,
  SproutIcon,
  WeatherIcon,
} from "../components/Icons";
import type { CallLog, Diagnosis, DiaryEntry } from "../types";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function SunriseArc() {
  return (
    <div className="pt-3 border-t border-sage-200/80 flex items-end justify-between gap-3">
      <div className="shrink-0">
        <p className="text-[11px] font-semibold text-ink tabular-nums">6:18 am</p>
        <p className="text-[10px] text-ink/50">Sunrise</p>
      </div>

      <svg viewBox="0 0 180 42" className="flex-1 max-w-[190px] h-10 overflow-visible" aria-hidden="true">
        <path
          d="M8 38 Q90 -6 172 38"
          fill="none"
          stroke="#d7e1da"
          strokeWidth="1.8"
          strokeDasharray="4 4"
        />
        <path
          d="M8 38 Q56 11 108 16"
          fill="none"
          stroke="#e5a922"
          strokeWidth="2.2"
          strokeDasharray="3 3"
        />
        <circle cx="108" cy="16" r="7" fill="#f8e6b4" />
        <circle cx="108" cy="16" r="4.2" fill="#e5a922" />
      </svg>

      <div className="shrink-0 text-right">
        <p className="text-[11px] font-semibold text-ink tabular-nums">6:04 pm</p>
        <p className="text-[10px] text-ink/50">Sunset</p>
      </div>
    </div>
  );
}

const CATEGORIES = [
  { to: "/scan", label: "Scan", icon: ScanIcon, bg: "bg-leaf-50 text-leaf-600" },
  { to: "/diary", label: "Diary", icon: DiaryIcon, bg: "bg-amber-100 text-gold-600" },
  { to: "/crops", label: "Crops", icon: SproutIcon, bg: "bg-sky-100 text-sky-600" },
  { to: "/market", label: "Mandi", icon: MarketIcon, bg: "bg-rust-100 text-rust-600" },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [diaryCount, setDiaryCount] = useState<number>(0);
  const [callCount, setCallCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sosStatus, setSosStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");

  const weather = getMockWeather("Local Forecast");
  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.get<Diagnosis[]>("/api/diagnosis"),
      api.get<DiaryEntry[]>("/api/diary"),
      api.get<CallLog[]>("/api/calls"),
    ]).then(([diagRes, diaryRes, callRes]) => {
      if (!active) return;
      if (diagRes.status === "fulfilled") setDiagnoses(diagRes.value.data);
      if (diaryRes.status === "fulfilled") setDiaryCount(diaryRes.value.data.length);
      if (callRes.status === "fulfilled") setCallCount(callRes.value.data.length);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleEmergencyCall() {
    if (sosStatus === "loading" || sosStatus === "sent") return;
    setSosStatus("loading");
    try {
      await api.post("/api/calls/trigger", { callType: "LIVE_EXPERT" });
      setSosStatus("sent");
      setCallCount((c) => c + 1);
    } catch {
      setSosStatus("error");
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) return;
    if (q.includes("weather") || q.includes("rain")) navigate("/weather");
    else if (q.includes("market") || q.includes("mandi") || q.includes("price")) navigate("/market");
    else if (q.includes("diary") || q.includes("note")) navigate("/diary");
    else if (q.includes("call") || q.includes("expert")) navigate("/calls");
    else if (q.includes("crop") || q.includes("track")) navigate("/crops");
    else navigate("/scan");
  }

  return (
    <div className="pb-28 lg:pb-12 animate-fade-in-up">
      {/* Signature Emerald Curved Hero Band */}
      <div className="bg-leaf-600 text-white rounded-b-[28px] px-4 sm:px-6 lg:px-8 pt-6 pb-20 lg:pb-20">
        <div className="mx-auto max-w-4xl space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold leading-tight">
                <span className="font-normal text-white/85">Hello, </span>
                {getGreeting()}
              </h1>
              <p className="text-xs text-white/75 mt-0.5">{todayLabel}</p>
            </div>
            <Link
              to="/settings"
              aria-label="Open profile settings"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 ring-2 ring-white/30 font-display text-sm font-bold text-white hover:bg-white/25 transition-colors"
            >
              {(user?.name ?? "F").slice(0, 1).toUpperCase()}
            </Link>
          </div>

          {/* Search Pill */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4 text-white/70 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scans, mandi, weather, diary..."
              className="w-full rounded-full bg-white/15 border border-white/20 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/65 focus:bg-white/20 focus:outline-none transition-colors"
            />
          </form>
        </div>
      </div>

      {/* Main Content Overlapping the Hero Band */}
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 -mt-14 space-y-6">
        {/* Floating Weather Summary Card */}
        <Link
          to="/weather"
          className="block rounded-[24px] bg-white border border-sage-200/70 p-4 sm:p-5 shadow-[0_12px_32px_rgba(11,93,59,0.09)] hover:shadow-[0_16px_38px_rgba(11,93,59,0.12)] transition-shadow space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-ink/70">
                <WeatherIcon size={14} className="text-leaf-600" />
                <span>{weather.city}</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-semibold uppercase text-gold-600">
                  Demo
                </span>
              </div>
              <div className="flex items-center gap-3">
                <p className="font-display text-4xl font-bold text-ink tabular-nums leading-none">
                  {weather.temp}°C
                </p>
                <div className="text-[11px] text-ink/55 tabular-nums leading-snug">
                  <p>H: {weather.forecast[0]?.tempHigh ?? 32}°C</p>
                  <p>L: {weather.forecast[0]?.tempLow ?? 22}°C</p>
                </div>
              </div>
            </div>

            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
              <WeatherIcon size={28} />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center sm:text-left">
            <div>
              <p className="text-[10px] text-ink/50">Humidity</p>
              <p className="text-xs font-bold text-ink tabular-nums mt-0.5">{weather.humidity}%</p>
            </div>
            <div>
              <p className="text-[10px] text-ink/50">Rain</p>
              <p className="text-xs font-bold text-ink tabular-nums mt-0.5">
                {weather.forecast[0]?.rainChance ?? 0}%
              </p>
            </div>
            <div>
              <p className="text-[10px] text-ink/50">UV Index</p>
              <p className="text-xs font-bold text-ink tabular-nums mt-0.5">{weather.uvIndex}</p>
            </div>
            <div>
              <p className="text-[10px] text-ink/50">Wind</p>
              <p className="text-xs font-bold text-ink tabular-nums mt-0.5">{weather.windSpeed} km/h</p>
            </div>
          </div>

          <SunriseArc />
        </Link>

        {/* 4-Tile Quick Categories (matching reference!) */}
        <section className="space-y-2.5">
          <h2 className="font-display text-sm font-bold text-ink">Quick Access</h2>
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
            {CATEGORIES.map(({ to, label, icon: Icon, bg }) => (
              <Link
                key={to}
                to={to}
                className="rounded-2xl bg-white border border-sage-200/80 p-3 sm:p-4 flex flex-col items-center gap-2 shadow-[0_3px_12px_rgba(11,93,59,0.04)] hover:border-leaf-400 active:scale-[0.97] transition-all"
              >
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${bg}`}>
                  <Icon size={20} />
                </span>
                <span className="font-display text-xs font-semibold text-ink">{label}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Live Account Stats + Expert Support */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <section className="card lg:col-span-3 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-ink">Your Activity</h2>
              <Link
                to="/scan"
                className="inline-flex items-center gap-1 text-xs font-semibold text-leaf-600 hover:underline"
              >
                New scan <ArrowRightIcon size={12} />
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <Link to="/scan" className="rounded-xl bg-sage-50 border border-sage-200/70 p-3 text-center hover:border-leaf-400 transition-colors">
                <p className="font-display text-xl font-bold text-ink tabular-nums">
                  {loading ? "–" : diagnoses.length}
                </p>
                <p className="text-[11px] text-ink/55 mt-0.5">Scans</p>
              </Link>
              <Link to="/diary" className="rounded-xl bg-sage-50 border border-sage-200/70 p-3 text-center hover:border-leaf-400 transition-colors">
                <p className="font-display text-xl font-bold text-ink tabular-nums">
                  {loading ? "–" : diaryCount}
                </p>
                <p className="text-[11px] text-ink/55 mt-0.5">Diary</p>
              </Link>
              <Link to="/calls" className="rounded-xl bg-sage-50 border border-sage-200/70 p-3 text-center hover:border-leaf-400 transition-colors">
                <p className="font-display text-xl font-bold text-ink tabular-nums">
                  {loading ? "–" : callCount}
                </p>
                <p className="text-[11px] text-ink/55 mt-0.5">Calls</p>
              </Link>
            </div>

            {diagnoses.length > 0 && (
              <div className="pt-2 border-t border-sage-200/80 space-y-2">
                {diagnoses.slice(0, 2).map((d) => {
                  const healthy = d.condition.toLowerCase() === "healthy";
                  return (
                    <div key={d.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-ink truncate">
                        {d.crop} — {d.condition}
                      </span>
                      <span
                        className={
                          d.lowConfidence
                            ? "badge-severity-high"
                            : healthy
                            ? "badge-severity-low"
                            : "badge-stage"
                        }
                      >
                        {Math.round(d.confidence * 100)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-[20px] bg-leaf-600 text-white p-5 lg:col-span-2 flex flex-col justify-between gap-3 shadow-[0_8px_24px_rgba(11,93,59,0.18)]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
                Expert Support
              </p>
              <h2 className="font-display text-base font-bold mt-1">
                Unsure about a leaf scan?
              </h2>
              <p className="text-xs text-white/75 mt-1 leading-relaxed">
                Speak directly with an agriculture expert instead of guessing treatment advice.
              </p>
            </div>
            <button
              id="dash-emergency-card"
              onClick={handleEmergencyCall}
              disabled={sosStatus === "loading" || sosStatus === "sent"}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 font-display text-xs font-semibold transition-colors ${
                sosStatus === "sent"
                  ? "bg-white/20 text-white"
                  : sosStatus === "error"
                  ? "bg-rust-500 text-white"
                  : "bg-white text-leaf-700 hover:bg-leaf-50"
              }`}
            >
              {sosStatus === "sent" ? <CheckIcon size={15} /> : <PhoneIcon size={15} />}
              <span>
                {sosStatus === "loading"
                  ? "Connecting..."
                  : sosStatus === "sent"
                  ? "Expert requested"
                  : sosStatus === "error"
                  ? "Retry call"
                  : "Request expert call"}
              </span>
            </button>
          </section>
        </div>

        {/* Field Updates Photo Cards (matching reference "Best Offers" horizontal cards!) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-ink">Field Updates</h2>
            <Link to="/market" className="text-xs font-semibold text-leaf-600 hover:underline">
              View all
            </Link>
          </div>
          <div
            className="flex sm:grid sm:grid-cols-3 gap-3 overflow-x-auto pb-1 -mx-1 px-1 snap-x"
            style={{ scrollbarWidth: "none" }}
          >
            {AGRI_ARTICLES.slice(0, 3).map((article) => (
              <Link
                key={article.id}
                to={article.section === "market" ? "/market" : "/weather"}
                className="snap-start shrink-0 w-[235px] sm:w-auto overflow-hidden rounded-2xl bg-white border border-sage-200/80 shadow-[0_4px_14px_rgba(11,93,59,0.05)] hover:border-leaf-400 transition-colors"
              >
                <div className="aspect-[16/9] w-full bg-sage-50 overflow-hidden">
                  <img
                    src={article.image}
                    alt={article.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-3">
                  <p className="text-[10px] font-semibold text-leaf-600">{article.category}</p>
                  <p className="font-display text-xs font-bold text-ink line-clamp-2 mt-0.5 leading-snug">
                    {article.title}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
