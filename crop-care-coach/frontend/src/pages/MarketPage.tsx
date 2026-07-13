import { useState, useEffect, useCallback } from "react";
import { fetchMandiPrices, COMMODITIES, STATES } from "../lib/market";
import type { MandiPrice } from "../types";

function TrendArrow({ trend }: { trend: MandiPrice["trend"] }) {
  if (trend === "up")
    return <span className="text-leaf-600 font-bold text-sm">↑</span>;
  if (trend === "down")
    return <span className="text-rust-500 font-bold text-sm">↓</span>;
  return <span className="text-ink/40 font-bold text-sm">→</span>;
}

function PriceCard({ price }: { price: MandiPrice }) {
  return (
    <div className="card animate-fade-in-up space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-display font-bold text-ink">{price.commodity}</p>
          <p className="text-xs text-ink/50">{price.variety} · {price.market}</p>
          <p className="text-xs text-ink/40">{price.state}</p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1 justify-end">
            <TrendArrow trend={price.trend} />
            <p className="font-display text-lg font-bold text-ink">
              ₹{price.modalPrice.toLocaleString("en-IN")}
            </p>
          </div>
          <p className="text-xs text-ink/40">{price.unit}</p>
        </div>
      </div>

      {/* Min/Max bar */}
      <div>
        <div className="flex justify-between text-xs text-ink/40 mb-1">
          <span>Min ₹{price.minPrice.toLocaleString("en-IN")}</span>
          <span>Max ₹{price.maxPrice.toLocaleString("en-IN")}</span>
        </div>
        <div className="relative h-1.5 w-full rounded-full bg-sage-200">
          {/* Modal price marker */}
          {price.maxPrice > price.minPrice && (
            <div
              className="absolute top-0 h-full w-1.5 -translate-x-1/2 rounded-full bg-gold-500"
              style={{
                left: `${((price.modalPrice - price.minPrice) / (price.maxPrice - price.minPrice)) * 100}%`,
              }}
            />
          )}
          <div
            className="h-full rounded-full bg-sage-400"
            style={{ width: "100%" }}
          />
        </div>
        <p className="text-xs text-ink/40 mt-1 text-center">Modal price shown (●)</p>
      </div>

      <p className="text-xs text-ink/30">Updated: {new Date(price.date).toLocaleDateString("en-IN")}</p>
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

  return (
    <div className="px-5 pt-8 pb-32 max-w-sm mx-auto">
      {/* Header */}
      <div className="mb-5">
        <h1 className="font-display text-2xl font-bold text-leaf-700">Mandi Prices</h1>
        <p className="text-sm text-ink/60 mt-0.5">
          {hasApiKey ? "Live data · data.gov.in / Agmarknet" : "Demo data · Add API key for live prices"}
        </p>
        {lastUpdated && (
          <p className="text-xs text-ink/35 mt-0.5">
            Updated {lastUpdated.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        <select
          id="commodity-filter"
          value={filterCommodity}
          onChange={(e) => setFilterCommodity(e.target.value)}
          className="input flex-1 text-sm py-2"
        >
          <option value="">All Crops</option>
          {COMMODITIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          id="state-filter"
          value={filterState}
          onChange={(e) => setFilterState(e.target.value)}
          className="input flex-1 text-sm py-2"
        >
          <option value="">All States</option>
          {STATES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Refresh button */}
      <button
        id="refresh-prices-btn"
        onClick={load}
        disabled={loading}
        className="mb-4 flex items-center gap-2 rounded-xl border border-sage-200 bg-white px-3.5 py-2 text-sm font-semibold text-ink/70 hover:bg-leaf-50 disabled:opacity-50 transition-colors"
      >
        <svg
          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          style={{ animation: loading ? "spin 1s linear infinite" : "none" }}
        >
          <polyline points="23 4 23 10 17 10" />
          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
        </svg>
        {loading ? "Loading..." : "Refresh"}
      </button>

      {/* Price cards */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton h-28" />
          ))}
        </div>
      ) : prices.length === 0 ? (
        <div className="text-center py-12 text-ink/50">
          <div className="text-4xl mb-3">🔍</div>
          <p>No prices found for selected filters</p>
        </div>
      ) : (
        <div className="space-y-3">
          {prices.map((p, i) => (
            <PriceCard key={`${p.commodity}-${p.market}-${i}`} price={p} />
          ))}
        </div>
      )}

      {/* Attribution */}
      <p className="text-xs text-ink/30 text-center mt-6">
        Source: data.gov.in / Agmarknet · Prices in ₹ per Quintal
      </p>
    </div>
  );
}
