import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { api } from "../lib/api";

export function DiaryEntryFormPage() {
  const navigate = useNavigate();
  const [cropName, setCropName] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await api.post("/api/diary", { cropName, note });
      navigate("/diary");
    } catch (err) {
      setError(
        isAxiosError(err) ? err.response?.data?.error ?? "Could not save entry" : "Could not save entry"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="px-6 pt-10 pb-28 max-w-sm mx-auto">
      <h1 className="font-display text-2xl font-bold text-leaf-700 mb-6">New diary entry</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="block text-sm font-semibold text-ink/80 mb-1">Crop</span>
          <input
            required
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            className="input"
            placeholder="e.g. Tomato"
          />
        </label>

        <label className="block">
          <span className="block text-sm font-semibold text-ink/80 mb-1">What did you do today?</span>
          <textarea
            required
            rows={5}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="input resize-none"
            placeholder="Watered in the morning, noticed a few yellow leaves..."
          />
        </label>

        {error && <p className="text-rust-600 text-sm">{error}</p>}

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? "Saving..." : "Save entry"}
        </button>
      </form>
    </div>
  );
}
