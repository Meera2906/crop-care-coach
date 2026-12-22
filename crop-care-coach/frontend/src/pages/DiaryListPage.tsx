import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { DiaryIcon, PlusIcon } from "../components/Icons";
import type { DiaryEntry } from "../types";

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
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 pb-28 lg:pb-12 animate-fade-in-up">
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Field Diary</h1>
          <p className="text-sm text-ink/55 mt-0.5">
            Track observations, field actions, and linked leaf scans.
          </p>
        </div>
        <Link to="/diary/new" className="btn-primary py-2.5 px-3.5 text-xs shrink-0">
          <PlusIcon size={15} />
          <span>New entry</span>
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-rust-200 bg-rust-100 px-4 py-3 text-sm text-rust-700 mb-4">
          {error}
        </div>
      )}

      {!entries && !error && (
        <div className="space-y-3">
          <div className="skeleton h-20 w-full" />
          <div className="skeleton h-20 w-full" />
        </div>
      )}

      {entries?.length === 0 && (
        <div className="card text-center py-12 px-6">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-leaf-50 text-leaf-700 mb-3">
            <DiaryIcon size={20} />
          </div>
          <p className="font-display text-sm font-semibold text-ink">No field notes yet</p>
          <p className="text-xs text-ink/55 mt-1 max-w-xs mx-auto">
            Log watering, spraying, or leaf symptoms so you can share accurate history with an expert.
          </p>
          <Link to="/diary/new" className="btn-primary mt-5 py-2.5 text-xs inline-flex">
            Log your first entry
          </Link>
        </div>
      )}

      {entries && entries.length > 0 && (
        <div className="space-y-3">
          {entries.map((entry) => (
            <Link
              key={entry.id}
              to={`/diary/${entry.id}`}
              className="card block hover:border-leaf-400 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="section-label">{entry.cropName}</p>
                  <p className="text-sm text-ink/85 line-clamp-2 mt-1 leading-relaxed">
                    {entry.note}
                  </p>
                </div>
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
              <p className="text-xs text-ink/45 tabular-nums mt-3">
                {new Date(entry.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
