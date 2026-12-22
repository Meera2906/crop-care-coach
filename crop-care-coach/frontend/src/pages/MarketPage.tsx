import { useCallback, useEffect, useState } from "react";
import { COMMODITIES, STATES, fetchMandiPrices } from "../lib/market";
import { getArticlesFor } from "../lib/agriNews";
import { NewsSection } from "../components/NewsSection";
import { MarketIcon } from "../components/Icons";
import type { MandiPrice } from "../types";

function TrendPill({ trend }: { trend: MandiPrice["trend"] }) {
  if (trend === "up") {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-full bg-leaf-50 border border-leaf-100 px-2 py-0.5 text-[10px] font-bold text-leaf-700">
        ↑ Up
      </span>
    );
  }
  if (trend === "down") {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-full bg-rust-100 border border-rust-200 px-2 py-0.5 text-[10px] font-bold text-rust-600">
        ↓ Down
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 rounded-full bg-sage-50 border border-sage-200 px-2 py-0.5 text-[10px] font-semibold text-ink/60">
      → Stable
    </span>
  );
}

function PriceCard({ price }: { price: MandiPrice }) {
  const spread = Math.max(1, price.maxPrice - price.minPrice);
  const modalPct = Math.min(100, Math.max(0, ((price.modalPrice - price.minPrice) / spread) * 100));

  return (
    <div className="rounded-2xl border border-sage-200 bg-white p-4 shadow-[0_2px_8px_rgba(25,34,27,0.03)] hover:border-leaf-400 transition-colors flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display text-base font-bold text-ink">{price.commodity}</h3>
            <TrendPill trend={price.trend} />
          </div>
          <p className="text-xs text-ink/60 mt-0.5 truncate">
            {price.variety} · {price.market}, {price.state}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="font-display text-xl font-bold text-ink tabular-nums leading-none">
            ₹{price.modalPrice.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] font-medium text-ink/45 mt-1">{price.unit}</p>
        </div>
      </div>

      {/* Min → Modal → Max range bar */}
      <div className="rounded-xl bg-sage-50 px-3 py-2.5 space-y-1.5">
        <div className="flex justify-between text-[11px] font-medium text-ink/55 tabular-nums">
          <span>Min ₹{price.minPrice.toLocaleString("en-IN")}</span>
          <span className="text-leaf-700 font-semibold">Modal</span>
          <span>Max ₹{price.maxPrice.toLocaleString("en-IN")}</span>
        </div>
        <div className="relative h-2 w-full rounded-full bg-sage-200">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-leaf-600/35"
            style={{ width: `${modalPct}%` }}
          />
          <div
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-leaf-700 border-2 border-white shadow-xs"
            style={{ left: `${modalPct}%` }}
          />
        </div>
      </div>

      <p className="text-[11px] text-ink/40 tabular-nums">
        Updated {new Date(price.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
      </p>
    </div>
  );
}

export function MarketPage() {
  const [prices, setPrices] = useState<MandiPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCommodity, setFilterCommodity] = useState("");
  const [filterState, setFilterState] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const hasApiKey = Boolean(import.meta.env.VITE_DATAGOVIN_KEY);
  const articles = getArticlesFor("market");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchMandiPrices(filterCommodity || undefined, filterState || undefined);
      setPrices(data);
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
    }
  }, [filterCommodity, filterState]);

  useEffect(() => {
    load();
  }, [load]);

  const topMover =
    prices.find((p) => p.trend === "up") ?? prices[0] ?? null;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-5 lg:pt-8 pb-32 lg:pb-12 space-y-5 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Mandi Prices</h1>
          <p className="text-xs text-ink/55 mt-0.5">
            {hasApiKey
              ? "Live arrivals · data.gov.in / Agmarknet"
              : "Demo mandi rates · Add data.gov.in key for live quotes"}
            {lastUpdated
              ? ` · ${lastUpdated.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`
              : ""}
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

      {/* Market Pulse hero banner */}
      <section
        className="rounded-2xl p-5 text-white shadow-[0_10px_28px_rgba(22,58,39,0.2)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        style={{
          background: "linear-gradient(135deg, #163a27 0%, #1f4d35 60%, #2f6b4b 100%)",
        }}
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-white/75">
            <MarketIcon size={14} />
            <span>Market Pulse</span>
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold">
            {topMover
              ? `${topMover.commodity} trading at ₹${topMover.modalPrice.toLocaleString("en-IN")}`
              : "Compare daily modal rates"}
          </p>
          <p className="text-xs text-white/70">
            {topMover
              ? `${topMover.market}, ${topMover.state} · ${topMover.unit}`
              : "Filter by crop or state to view local mandi spreads."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:w-56 shrink-0">
          <div className="rounded-xl bg-white/12 border border-white/15 px-3 py-2.5">
            <p className="text-[10px] uppercase tracking-wider text-white/70">Quotes</p>
            <p className="font-display text-lg font-bold tabular-nums mt-0.5">{prices.length}</p>
          </div>
          <div className="rounded-xl bg-white/12 border border-white/15 px-3 py-2.5">
            <p className="text-[10px] uppercase tracking-wider text-white/70">Trending Up</p>
            <p className="font-display text-lg font-bold tabular-nums mt-0.5">
              {prices.filter((p) => p.trend === "up").length}
            </p>
          </div>
        </div>
      </section>

      {/* Filters: thumb-friendly commodity chips + state dropdown */}
      <div className="space-y-2.5">
        <div
          className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
          style={{ scrollbarWidth: "none" }}
        >
          <button
            type="button"
            onClick={() => setFilterCommodity("")}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filterCommodity === ""
                ? "bg-leaf-600 border-leaf-600 text-white"
                : "bg-white border-sage-200 text-ink/70 hover:border-leaf-400"
            }`}
          >
            All crops
          </button>
          {COMMODITIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilterCommodity(filterCommodity === c ? "" : c)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                filterCommodity === c
                  ? "bg-leaf-600 border-leaf-600 text-white font-semibold"
                  : "bg-white border-sage-200 text-ink/70 hover:border-leaf-400"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by state"
            value={filterState}
            onChange={(e) => setFilterState(e.target.value)}
            className="input py-2 text-xs flex-1 sm:max-w-xs"
          >
            <option value="">All states</option>
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {(filterCommodity || filterState) && (
            <button
              type="button"
              onClick={() => {
                setFilterCommodity("");
                setFilterState("");
              }}
              className="btn-secondary py-2 px-3 text-xs shrink-0"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Price Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="skeleton h-36 w-full rounded-2xl" />
          <div className="skeleton h-36 w-full rounded-2xl" />
          <div className="skeleton h-36 w-full rounded-2xl" />
          <div className="skeleton h-36 w-full rounded-2xl" />
        </div>
      ) : prices.length === 0 ? (
        <div className="card text-center py-10 px-4">
          <p className="font-display text-sm font-semibold text-ink">No matching mandi prices</p>
          <p className="text-xs text-ink/55 mt-1">Try clearing your crop or state filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {prices.map((price) => (
            <PriceCard key={`${price.commodity}-${price.market}`} price={price} />
          ))}
        </div>
      )}

      {/* Market & Post-Harvest News Blog Section */}
      <NewsSection
        title="Mandi & Market Stories"
        subtitle="Arrivals, pricing trends, and post-harvest tips"
        articles={articles}
      />
    </div>
  );
}
