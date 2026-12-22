import { PhoneIcon, ShieldAlertIcon } from "./Icons";
import type { DiseaseAnalysis } from "../types";

interface DiseaseResultCardProps {
  analysis: DiseaseAnalysis;
  onGetPlan?: () => void;
  onTalkToExpert?: () => void;
  expertCallState?: "idle" | "loading" | "sent" | "error";
}

/**
 * Frosted-glass botanical scan result panel inspired by precision-ag scanners.
 * Preserves all safety guarantees:
 * - No unverified pesticide names or dosages
 * - Labels softmax output strictly as "Model confidence" (not severity/stage)
 * - Enforces routeToExpert / lowConfidence / unknown routing
 */
export function DiseaseResultCard({
  analysis,
  onGetPlan,
  onTalkToExpert,
  expertCallState = "idle",
}: DiseaseResultCardProps) {
  const isAlert = analysis.routeToExpert || analysis.lowConfidence || analysis.isUnknown;

  const statusText = isAlert
    ? "NEEDS REVIEW"
    : analysis.isHealthy
    ? "LOOKS HEALTHY"
    : "POSSIBLE MATCH";

  const statusTone = isAlert
    ? "bg-rust-500/25 border-rust-200/40 text-[#ffd6cc]"
    : analysis.isHealthy
    ? "bg-emerald-400/20 border-emerald-200/35 text-[#ccf5da]"
    : "bg-amber-300/20 border-amber-200/35 text-[#f9e7b2]";

  const barColor = isAlert ? "#ef957d" : analysis.isHealthy ? "#8ce0ab" : "#e9c46a";

  return (
    <div className="rounded-[26px] border border-white/15 bg-white/10 backdrop-blur-xl p-4 sm:p-5 text-white shadow-[0_18px_40px_rgba(4,20,11,0.35)] space-y-3.5 animate-fade-in-up">
      {/* Side-by-side glass diagnostic cards (inspired by reference Scan Result) */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 space-y-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-emerald-100">
            <ShieldAlertIcon size={15} />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
              {analysis.crop}
            </p>
            <p className="font-display text-sm sm:text-base font-bold leading-snug text-white mt-0.5">
              {analysis.isUnknown ? "Uncertain result" : analysis.disease}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 flex flex-col justify-between gap-2">
          <span
            className={`self-start rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wide ${statusTone}`}
          >
            {statusText}
          </span>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-white/60">
              Model confidence
            </p>
            <p className="font-display text-2xl font-bold text-white tabular-nums leading-tight">
              {analysis.confidence}%
            </p>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${analysis.confidence}%`, background: barColor }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Low-confidence warning */}
      {isAlert && (
        <div className="rounded-2xl border border-rust-200/35 bg-rust-500/20 px-3.5 py-3 text-xs text-[#ffe2db] leading-relaxed">
          Not confident enough to confirm from this photo alone. Avoid applying chemicals based on this scan and speak with an agriculture expert.
        </div>
      )}

      {/* General non-dosage guidance */}
      <div className="rounded-2xl border border-white/15 bg-black/15 p-3.5 space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#b7ebd0]">
          {analysis.isHealthy ? "General care" : "Recommended next steps"}
        </p>
        <p className="text-xs sm:text-sm text-white/85 leading-relaxed">{analysis.guidance}</p>
        <p className="text-[11px] text-white/65 leading-relaxed pt-1 border-t border-white/10">
          {analysis.prevention}
        </p>
      </div>

      {/* Actions */}
      <div className="space-y-2 pt-0.5">
        {onTalkToExpert && (
          <button
            id="talk-to-expert-btn"
            onClick={onTalkToExpert}
            disabled={expertCallState === "loading" || expertCallState === "sent"}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 font-display text-sm font-semibold transition-all active:scale-[0.98] ${
              isAlert
                ? "bg-rust-500 text-white hover:bg-rust-600 shadow-lg"
                : "bg-white text-leaf-700 hover:bg-leaf-50"
            } disabled:opacity-75`}
          >
            <PhoneIcon size={16} />
            <span>
              {expertCallState === "loading"
                ? "Requesting expert call..."
                : expertCallState === "sent"
                ? "Expert call requested"
                : expertCallState === "error"
                ? "Call failed — tap to retry"
                : "Talk to an agriculture expert"}
            </span>
          </button>
        )}

        {onGetPlan && (
          <button
            id="get-treatment-plan-btn"
            onClick={onGetPlan}
            className="w-full rounded-full border border-white/25 bg-white/10 px-4 py-2.5 font-display text-xs font-semibold text-white hover:bg-white/20 transition-colors"
          >
            View &amp; print screening summary
          </button>
        )}
      </div>
    </div>
  );
}
