import type { DiseaseAnalysis } from "../types";

interface DiseaseResultCardProps {
  analysis: DiseaseAnalysis;
  onGetPlan?: () => void;
}

export function DiseaseResultCard({ analysis, onGetPlan }: DiseaseResultCardProps) {
  const severityClass =
    analysis.severity === "Low"
      ? "badge-severity-low"
      : analysis.severity === "Medium"
      ? "badge-severity-medium"
      : "badge-severity-high";

  const severityColor =
    analysis.severity === "Low"
      ? "#2f5233"
      : analysis.severity === "Medium"
      ? "#f59e0b"
      : "#b5502d";

  return (
    <div className="card animate-fade-in-up space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink/40">
            Disease Detected
          </p>
          <h2 className="font-display text-xl font-bold text-ink mt-0.5">
            {analysis.disease}
          </h2>
        </div>
        <div className="flex flex-col items-end gap-1.5 pt-1">
          <span className={severityClass}>
            Severity: {analysis.severity}
          </span>
          <span className="badge-stage">
            Stage: {analysis.stage}
          </span>
        </div>
      </div>

      {/* Confidence bar */}
      <div>
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-ink/60 font-medium">Confidence</span>
          <span className="font-bold" style={{ color: severityColor }}>
            {analysis.confidence}%
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-sage-200 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${analysis.confidence}%`,
              background: severityColor,
            }}
          />
        </div>
      </div>

      {/* Treatment */}
      <div className="rounded-xl bg-leaf-50 border border-leaf-100 p-3.5 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-leaf-700">
          Recommended Treatment
        </p>
        <p className="text-sm text-ink/80 leading-relaxed">{analysis.treatment}</p>
      </div>

      {/* Prevention */}
      <div className="space-y-1.5">
        <p className="text-xs font-bold uppercase tracking-wider text-ink/50">Prevention</p>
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

      {/* CTA */}
      {onGetPlan && (
        <button
          id="get-treatment-plan-btn"
          onClick={onGetPlan}
          className="btn-primary w-full text-center"
        >
          Get Detailed Treatment Plan
        </button>
      )}
    </div>
  );
}
