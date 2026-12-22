import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { DiaryIcon, PlusIcon } from "../components/Icons";
import type { DiaryEntry } from "../types";

const NOTE_THUMBS = [
  "/news/leaf-care.jpg",
  "/news/monsoon-advisory.jpg",
  "/news/mandi-market.jpg",
];

export function DiaryListPage() {
  const [entries, setEntries] = useState<DiaryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<DiaryEntry[]>("/api/diary")
      .then((res) => setEntries(res.data))
      .catch(() => setError("Could not load your diary entries."));
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pt-5 lg:pt-8 pb-32 lg:pb-12 space-y-5 animate-fade-in-up">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Notes</h1>
        <p className="text-xs text-ink/55 mt-0.5">
          Field diary observations linked to your crop scans.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rust-200 bg-rust-100 px-4 py-3 text-sm text-rust-700">
          {error}
        </div>
      )}

      {!entries && !error && (
        <div className="space-y-3">
          <div className="skeleton h-20 w-full rounded-2xl" />
          <div className="skeleton h-20 w-full rounded-2xl" />
        </div>
      )}

      {entries?.length === 0 && (
        <div className="card text-center py-12 px-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-leaf-50 text-leaf-600 mb-3">
            <DiaryIcon size={22} />
          </div>
          <p className="font-display text-sm font-bold text-ink">No field notes yet</p>
          <p className="text-xs text-ink/55 mt-1 max-w-xs mx-auto">
            Log watering, spraying, or leaf symptoms to build a reliable crop history.
          </p>
        </div>
      )}

      {entries && entries.length > 0 && (
        <div className="card p-2 divide-y divide-sage-200/70">
          {entries.map((entry, idx) => (
            <Link
              key={entry.id}
              to={`/diary/${entry.id}`}
              className="flex items-start gap-3.5 p-2.5 rounded-xl hover:bg-sage-50 transition-colors"
            >
              <img
                src={entry.imageUrl || NOTE_THUMBS[idx % NOTE_THUMBS.length]}
                alt={entry.cropName}
                className="h-16 w-16 shrink-0 rounded-2xl object-cover bg-sage-50"
                loading="lazy"
              />
              <div className="min-w-0 flex-1 py-0.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-xs font-bold text-ink tabular-nums truncate">
                    {new Date(entry.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                    {" · "}
                    {entry.cropName}
                  </p>
                  {entry.diagnosis && (
                    <span
                      className={`shrink-0 ${
                        entry.diagnosis.lowConfidence
                          ? "badge-severity-high"
                          : entry.diagnosis.condition.toLowerCase() === "healthy"
                          ? "badge-severity-low"
                          : "badge-stage"
                      }`}
                    >
                      {entry.diagnosis.condition}
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink/65 line-clamp-2 mt-1 leading-relaxed">
                  {entry.note}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Full-width Emerald Pill CTA (matching reference!) */}
      <Link to="/diary/new" className="btn-primary w-full py-3.5">
        <PlusIcon size={16} />
        <span>Add New Note</span>
      </Link>
    </div>
  );
}
