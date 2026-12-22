import type { DiseaseAnalysis } from "../types";

interface DiseaseResultCardProps {
  analysis: DiseaseAnalysis;
  onGetPlan?: () => void;
  onTalkToExpert?: () => void;
  expertCallState?: "idle" | "loading" | "sent" | "error";
}

export function DiseaseResultCard({
  analysis,
  onGetPlan,
  onTalkToExpert,
  expertCallState = "idle",
}: DiseaseResultCardProps) {
  const isAlert = analysis.routeToExpert || analysis.lowConfidence;

  const barColor = isAlert
    ? "#b5502d"
    : analysis.isHealthy
    ? "#2f5233"
    : "#4f7a45";

  const statusBadge = isAlert
    ? { className: "badge-severity-high", text: "Needs expert review" }
    : analysis.isHealthy
    ? { className: "badge-severity-low", text: "Looks healthy" }
    : { className: "badge-severity-medium", text: "Possible match" };

  return (
    <div className="card animate-fade-in-up space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink/40">
            {analysis.crop}
          </p>
          <h2 className="font-display text-xl font-bold text-ink mt-0.5">
            {analysis.isUnknown ? "Uncertain result" : analysis.disease}
          </h2>
        </div>
        <div className="flex flex-col items-end gap-1.5 pt-1">
          <span className={statusBadge.className}>{statusBadge.text}</span>
        </div>
      </div>

      {/* Model confidence bar (NOT disease severity) */}
      <div>
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-ink/60 font-medium">Model confidence</span>
          <span className="font-bold" style={{ color: barColor }}>
            {analysis.confidence}%
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-sage-200 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${analysis.confidence}%`,
              background: barColor,
            }}
          />
        </div>
      </div>

      {/* Low-confidence / routeToExpert warning */}
      {isAlert && (
        <div className="rounded-xl bg-rust-100 border border-rust-200 p-3.5 text-sm text-rust-700 leading-relaxed">
          We are not confident enough to confirm this result from the photo alone. Please
          speak with a qualified agriculture expert before taking action.
        </div>
      )}

      {/* General guidance (no unverified chemical dosages) */}
      <div
        className={`rounded-xl border p-3.5 space-y-2 ${
          analysis.isHealthy
            ? "bg-leaf-50 border-leaf-100"
            : "bg-sage-50 border-sage-200"
        }`}
      >
        <p className="text-xs font-bold uppercase tracking-wider text-leaf-700">
          {analysis.isHealthy ? "General care" : "Recommended next steps"}
        </p>
        <p className="text-sm text-ink/80 leading-relaxed">{analysis.guidance}</p>
      </div>

      {/* Prevention */}
      <div className="space-y-1.5">
        <p className="text-xs font-bold uppercase tracking-wider text-ink/50">
          General hygiene &amp; prevention
        </p>
        <p className="text-sm text-ink/70 leading-relaxed">{analysis.prevention}</p>
      </div>

      {/* Follow-up */}
      <div className="flex items-start gap-2.5 rounded-xl border border-gold-300 bg-amber-100/40 p-3">
        <span className="text-lg">📅</span>
        <div>
          <p className="text-xs font-bold text-gold-600">Follow-up</p>
          <p className="text-sm text-ink/70 mt-0.5">{analysis.followUp}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        {onTalkToExpert && (
          <button
            id="talk-to-expert-btn"
            onClick={onTalkToExpert}
            disabled={expertCallState === "loading" || expertCallState === "sent"}
            className={`${isAlert ? "btn-alert" : "btn-secondary"} w-full text-center`}
          >
            {expertCallState === "loading"
              ? "Requesting expert call..."
              : expertCallState === "sent"
              ? "Expert call requested"
              : expertCallState === "error"
              ? "Could not request call — tap to retry"
              : "Talk to an agriculture expert"}
          </button>
        )}

        {onGetPlan && !isAlert && !analysis.isHealthy && (
          <button
            id="get-treatment-plan-btn"
            onClick={onGetPlan}
            className="btn-primary w-full text-center"
          >
            View Printable Summary
          </button>
        )}
      </div>
    </div>
  );
}
