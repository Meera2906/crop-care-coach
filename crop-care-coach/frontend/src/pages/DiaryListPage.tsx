import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import type { DiaryEntry } from "../types";

export function DiaryListPage() {
  const [entries, setEntries] = useState<DiaryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<DiaryEntry[]>("/api/diary")
      .then((res) => setEntries(res.data))
      .catch(() => setError("Could not load your diary."));
  }, []);

  return (
    <div className="px-6 pt-10 pb-28 max-w-sm mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-bold text-leaf-700">Your diary</h1>
        <Link to="/diary/new" className="text-sm font-semibold text-leaf-600">
          + New entry
        </Link>
      </div>

      {error && <p className="text-rust-600 text-sm">{error}</p>}

      {entries?.length === 0 && (
        <div className="card text-center text-ink/60">
          <p className="mb-3">No entries yet.</p>
          <Link to="/diary/new" className="btn-primary inline-block">
            Log your first entry
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {entries?.map((entry) => (
          <Link key={entry.id} to={`/diary/${entry.id}`} className="card block">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-ink/50 uppercase tracking-wide">
                  {entry.cropName}
                </p>
                <p className="text-sm text-ink/80 line-clamp-2 mt-0.5">{entry.note}</p>
              </div>
              {entry.diagnosis && (
                <span
                  className={`shrink-0 text-xs font-semibold px-2 py-1 rounded-full ${
                    entry.diagnosis.lowConfidence
                      ? "bg-rust-100 text-rust-600"
                      : "bg-leaf-50 text-leaf-700"
                  }`}
                >
                  {entry.diagnosis.condition}
                </span>
              )}
            </div>
            <p className="text-xs text-ink/40 mt-2">
              {new Date(entry.createdAt).toLocaleDateString()}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
