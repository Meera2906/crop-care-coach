interface ConfidenceBadgeProps {
  confidence: number;
  lowConfidence: boolean;
}

export function ConfidenceBadge({ confidence, lowConfidence }: ConfidenceBadgeProps) {
  const pct = Math.round(confidence * 100);
  const tone = lowConfidence
    ? { bar: "bg-rust-500", text: "text-rust-600", label: "Low confidence" }
    : { bar: "bg-leaf-600", text: "text-leaf-700", label: "Confidence" };

  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2.5 rounded-full bg-sage-200 overflow-hidden">
        <div
          className={`h-full ${tone.bar} rounded-full transition-[width] duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`font-display text-sm font-semibold ${tone.text}`}>
        {tone.label} {pct}%
      </span>
    </div>
  );
}
