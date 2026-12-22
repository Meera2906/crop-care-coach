import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { PhoneIcon, ScanIcon } from "../components/Icons";
import type { CallLog } from "../types";

const STATUS_BADGE: Record<CallLog["status"], { className: string; label: string }> = {
  QUEUED: { className: "badge-stage", label: "Queued" },
  IN_PROGRESS: { className: "badge-severity-medium", label: "In progress" },
  COMPLETED: { className: "badge-severity-low", label: "Completed" },
  FAILED: { className: "badge-severity-high", label: "Failed" },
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
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 pb-28 lg:pb-12 animate-fade-in-up">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-ink">Call History</h1>
        <p className="text-sm text-ink/55 mt-0.5">
          Automated voice advisories and live agriculture expert requests.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rust-200 bg-rust-100 px-4 py-3 text-sm text-rust-700 mb-4">
          {error}
        </div>
      )}

      {!calls && !error && (
        <div className="space-y-3">
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-24 w-full" />
        </div>
      )}

      {calls?.length === 0 && (
        <div className="card text-center py-12 px-6">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-leaf-50 text-leaf-700 mb-3">
            <PhoneIcon size={20} />
          </div>
          <p className="font-display text-sm font-semibold text-ink">No calls recorded yet</p>
          <p className="text-xs text-ink/55 mt-1 max-w-xs mx-auto">
            Advisory calls and expert requests appear here after you scan a leaf or tap Call expert.
          </p>
          <Link to="/scan" className="btn-secondary mt-5 py-2.5 text-xs inline-flex">
            <ScanIcon size={15} />
            <span>Scan a leaf</span>
          </Link>
        </div>
      )}

      {calls && calls.length > 0 && (
        <div className="space-y-3">
          {calls.map((call) => {
            const status = STATUS_BADGE[call.status];
            return (
              <div key={call.id} className="card space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        call.type === "LIVE_EXPERT"
                          ? "bg-rust-100 text-rust-600"
                          : "bg-leaf-50 text-leaf-700"
                      }`}
                    >
                      <PhoneIcon size={16} />
                    </div>
                    <div>
                      <p className="font-display text-sm font-semibold text-ink">
                        {call.type === "LIVE_EXPERT"
                          ? "Live expert call"
                          : "Automated advisory"}
                      </p>
                      {call.diagnosis ? (
                        <p className="text-xs text-ink/55">
                          {call.diagnosis.crop} — {call.diagnosis.condition}
                        </p>
                      ) : (
                        <p className="text-xs text-ink/55">General emergency request</p>
                      )}
                    </div>
                  </div>
                  <span className={status.className}>{status.label}</span>
                </div>

                {call.transcript && (
                  <p className="rounded-lg bg-sage-50 border border-sage-200 px-3 py-2 text-xs text-ink/75 leading-relaxed">
                    {call.transcript}
                  </p>
                )}

                <div className="flex items-center justify-between text-[11px] text-ink/45 pt-0.5">
                  <span className="tabular-nums">
                    {new Date(call.createdAt).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="uppercase">{call.language}</span>
                    {call.simulated && (
                      <span className="badge-severity-medium">Simulated</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
