import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import type { DiaryEntry } from "../types";
import { ConfidenceBadge } from "../components/ConfidenceBadge";

export function DiaryEntryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [entry, setEntry] = useState<DiaryEntry | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<DiaryEntry>(`/api/diary/${id}`)
      .then((res) => setEntry(res.data))
      .catch(() => setError("Could not load this entry."));
  }, [id]);

  async function handleDelete() {
    if (!confirm("Delete this diary entry?")) return;
    await api.delete(`/api/diary/${id}`);
    navigate("/diary");
  }

  if (error) return <p className="px-6 pt-10 text-rust-600 text-sm">{error}</p>;
  if (!entry) return null;

  return (
    <div className="px-6 pt-10 pb-28 max-w-sm mx-auto">
      <p className="text-xs font-semibold text-ink/50 uppercase tracking-wide">{entry.cropName}</p>
      <p className="text-xs text-ink/40 mb-4">{new Date(entry.createdAt).toLocaleDateString()}</p>

      <p className="text-ink/90 whitespace-pre-wrap mb-6">{entry.note}</p>

      {entry.diagnosis && (
        <div className="card mb-6 space-y-3">
          <h2 className="font-display font-bold">{entry.diagnosis.condition}</h2>
          <ConfidenceBadge
            confidence={entry.diagnosis.confidence}
            lowConfidence={entry.diagnosis.lowConfidence}
          />
        </div>
      )}

      <button onClick={handleDelete} className="text-sm text-rust-600 font-semibold">
        Delete entry
      </button>
    </div>
  );
}
