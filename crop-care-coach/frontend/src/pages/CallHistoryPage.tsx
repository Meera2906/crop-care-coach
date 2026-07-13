import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { CallLog } from "../types";

const STATUS_STYLES: Record<CallLog["status"], string> = {
  QUEUED: "bg-sage-200 text-ink/60",
  IN_PROGRESS: "bg-gold-300 text-gold-600",
  COMPLETED: "bg-leaf-50 text-leaf-700",
  FAILED: "bg-rust-100 text-rust-600",
};

export function CallHistoryPage() {
  const [calls, setCalls] = useState<CallLog[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<CallLog[]>("/api/calls")
      .then((res) => setCalls(res.data))
      .catch(() => setError("Could not load call history."));
  }, []);

  return (
    <div className="px-6 pt-10 pb-28 max-w-sm mx-auto">
      <h1 className="font-display text-2xl font-bold text-leaf-700 mb-6">Call history</h1>

      {error && <p className="text-rust-600 text-sm">{error}</p>}

      {calls?.length === 0 && (
        <p className="text-ink/60 text-center">No calls yet — they'll show up here after a diagnosis.</p>
      )}

      <div className="space-y-3">
        {calls?.map((call) => (
          <div key={call.id} className="card">
            <div className="flex items-center justify-between mb-2">
              <span className="font-display font-semibold text-sm">
                {call.type === "LIVE_EXPERT" ? "Live expert call" : "Automated advisory"}
              </span>
              <span className={`text-xs font-semibold px-2 py-1 rounded-full ${STATUS_STYLES[call.status]}`}>
                {call.status.replace("_", " ").toLowerCase()}
              </span>
            </div>
            {call.diagnosis && (
              <p className="text-sm text-ink/70">
                {call.diagnosis.crop} — {call.diagnosis.condition}
              </p>
            )}
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs text-ink/40">{new Date(call.createdAt).toLocaleString()}</p>
              {call.simulated && (
                <span className="text-xs text-gold-600 font-semibold">Simulated (dev mode)</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
