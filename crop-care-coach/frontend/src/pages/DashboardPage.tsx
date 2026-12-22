import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { getCrops } from "../lib/cropStorage";
import { getMockWeather } from "../lib/weather";
import { getMockMandiPrices } from "../lib/market";
import {
  ArrowRightIcon,
  CheckIcon,
  DiaryIcon,
  MarketIcon,
  PhoneIcon,
  ScanIcon,
  ShieldAlertIcon,
  SproutIcon,
  WeatherIcon,
} from "../components/Icons";
import type { CallLog, Diagnosis, DiaryEntry } from "../types";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [diagnoses, setDiagnoses] = useState<Diagnosis[]>([]);
  const [diaryCount, setDiaryCount] = useState<number>(0);
  const [callCount, setCallCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [sosStatus, setSosStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");

  const weather = getMockWeather("Local forecast");
  const topPrice = getMockMandiPrices()[0];
  const trackedCrops = getCrops().length;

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

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 pb-28 lg:pb-12 space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-ink/55">{getGreeting()}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-0.5">
            {user?.name ?? "Farmer"}
          </h1>
        </div>
        <button
          id="dash-scan-card"
          onClick={() => navigate("/scan")}
          className="btn-primary sm:w-auto w-full"
        >
          <ScanIcon size={18} />
          <span>Scan a leaf</span>
        </button>
      </div>

      {/* Primary summary metrics (real database counts) */}
      <div className="grid grid-cols-3 gap-3">
        <Link to="/scan" className="card hover:border-leaf-400 transition-colors">
          <div className="flex items-center justify-between text-ink/45 mb-2">
            <span className="section-label">Scans</span>
            <ScanIcon size={16} />
          </div>
          {loading ? (
            <div className="skeleton h-7 w-10" />
          ) : (
            <p className="font-display text-2xl font-bold text-ink tabular-nums">
              {diagnoses.length}
            </p>
          )}
          <p className="text-[11px] text-ink/50 mt-0.5">Leaf checks</p>
        </Link>

        <Link to="/diary" className="card hover:border-leaf-400 transition-colors">
          <div className="flex items-center justify-between text-ink/45 mb-2">
            <span className="section-label">Diary</span>
            <DiaryIcon size={16} />
          </div>
          {loading ? (
            <div className="skeleton h-7 w-10" />
          ) : (
            <p className="font-display text-2xl font-bold text-ink tabular-nums">
              {diaryCount}
            </p>
          )}
          <p className="text-[11px] text-ink/50 mt-0.5">Field notes</p>
        </Link>

        <Link to="/calls" className="card hover:border-leaf-400 transition-colors">
          <div className="flex items-center justify-between text-ink/45 mb-2">
            <span className="section-label">Calls</span>
            <PhoneIcon size={16} />
          </div>
          {loading ? (
            <div className="skeleton h-7 w-10" />
          ) : (
            <p className="font-display text-2xl font-bold text-ink tabular-nums">
              {callCount}
            </p>
          )}
          <p className="text-[11px] text-ink/50 mt-0.5">Advisory log</p>
        </Link>
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Recent diagnoses */}
        <section className="card lg:col-span-3 flex flex-col">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-sage-200">
            <div>
              <h2 className="font-display text-sm font-bold text-ink">Recent leaf scans</h2>
              <p className="text-xs text-ink/50">Stored in your account history</p>
            </div>
            <Link
              to="/scan"
              className="inline-flex items-center gap-1 text-xs font-semibold text-leaf-700 hover:underline"
            >
              <span>New scan</span>
              <ArrowRightIcon size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="skeleton h-14 w-full" />
              <div className="skeleton h-14 w-full" />
            </div>
          ) : diagnoses.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-leaf-50 text-leaf-700 mb-3">
                <ScanIcon size={20} />
              </div>
              <p className="text-sm font-semibold text-ink">No leaf scans yet</p>
              <p className="text-xs text-ink/55 mt-1 max-w-xs">
                Upload a leaf photo to screen for 15 bell pepper, potato, and tomato conditions.
              </p>
              <Link to="/scan" className="btn-secondary mt-4 py-2 text-xs">
                Start first scan
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-sage-200">
              {diagnoses.slice(0, 4).map((d) => {
                const isHealthy = d.condition.toLowerCase() === "healthy";
                const confPct = Math.round(d.confidence * 100);
                return (
                  <li key={d.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">
                        {d.crop} — {d.condition}
                      </p>
                      <p className="text-xs text-ink/50 tabular-nums mt-0.5">
                        {new Date(d.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <div className="shrink-0 flex items-center gap-2">
                      <span
                        className={
                          d.lowConfidence
                            ? "badge-severity-high"
                            : isHealthy
                            ? "badge-severity-low"
                            : "badge-stage"
                        }
                      >
                        {d.lowConfidence
                          ? "Review"
                          : isHealthy
                          ? "Healthy"
                          : "Flagged"}
                      </span>
                      <span className="font-display text-xs font-semibold text-ink/70 tabular-nums w-9 text-right">
                        {confPct}%
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Expert support card */}
        <section className="card lg:col-span-2 bg-leaf-700 text-white border-leaf-700 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2 py-1 text-[11px] font-medium text-white/90">
              <ShieldAlertIcon size={13} />
              <span>Human-in-the-loop safety</span>
            </div>
            <h2 className="font-display text-lg font-bold text-white leading-snug">
              Need an agriculture expert?
            </h2>
            <p className="text-xs text-white/75 leading-relaxed">
              Low-confidence scans and emergency requests route directly to a live expert call instead of guessing treatment advice.
            </p>
          </div>

          <div className="space-y-2">
            <button
              id="dash-emergency-card"
              onClick={handleEmergencyCall}
              disabled={sosStatus === "loading" || sosStatus === "sent"}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 font-display text-sm font-semibold transition-colors ${
                sosStatus === "sent"
                  ? "bg-white/20 text-white"
                  : sosStatus === "error"
                  ? "bg-rust-500 text-white hover:bg-rust-600"
                  : "bg-white text-leaf-700 hover:bg-leaf-50"
              }`}
            >
              {sosStatus === "sent" ? <CheckIcon size={16} /> : <PhoneIcon size={16} />}
              <span>
                {sosStatus === "loading"
                  ? "Requesting call..."
                  : sosStatus === "sent"
                  ? "Expert call requested"
                  : sosStatus === "error"
                  ? "Failed — tap to retry"
                  : "Request expert call"}
              </span>
            </button>
            <Link
              to="/calls"
              className="block text-center text-xs text-white/70 hover:text-white transition-colors"
            >
              View call history
            </Link>
          </div>
        </section>
      </div>

      {/* Farm tools */}
      <section className="space-y-3">
        <h2 className="section-label px-0.5">Farm Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            id="dash-crops-card"
            onClick={() => navigate("/crops")}
            className="card text-left hover:border-leaf-400 transition-colors flex items-start gap-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-leaf-50 text-leaf-700">
              <SproutIcon size={18} />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold text-ink">Crop Tracker</p>
              <p className="text-xs text-ink/55 tabular-nums mt-0.5">
                {trackedCrops} crop{trackedCrops !== 1 ? "s" : ""} tracked locally
              </p>
            </div>
          </button>

          <button
            id="dash-market-card"
            onClick={() => navigate("/market")}
            className="card text-left hover:border-leaf-400 transition-colors flex items-start gap-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-gold-600">
              <MarketIcon size={18} />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold text-ink">Mandi Prices</p>
              <p className="text-xs text-ink/55 tabular-nums mt-0.5">
                {topPrice.commodity} ₹{topPrice.modalPrice.toLocaleString("en-IN")} · demo
              </p>
            </div>
          </button>

          <button
            id="dash-weather-card"
            onClick={() => navigate("/weather")}
            className="card text-left hover:border-leaf-400 transition-colors flex items-start gap-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-600">
              <WeatherIcon size={18} />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold text-ink">Weather</p>
              <p className="text-xs text-ink/55 tabular-nums mt-0.5">
                {weather.temp}°C · {weather.condition} · demo
              </p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
