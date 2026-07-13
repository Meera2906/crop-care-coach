interface PhotographyTipsProps {
  onClose: () => void;
}

const TIPS = [
  {
    emoji: "☀️",
    title: "Natural daylight only",
    desc: "Take photos outdoors or near a bright window. Avoid flash — it washes out disease spots.",
  },
  {
    emoji: "📐",
    title: "Lay the leaf flat",
    desc: "Place the leaf on a plain surface (white paper works great). Flat leaves show patterns clearly.",
  },
  {
    emoji: "🔍",
    title: "Get close — fill the frame",
    desc: "The leaf should fill at least 70% of the frame. Too much background confuses the detector.",
  },
  {
    emoji: "🚫",
    title: "Avoid harsh shadows",
    desc: "Shadows hide disease spots. Photograph under diffused light (cloudy sky is ideal).",
  },
  {
    emoji: "🍃",
    title: "Use an affected leaf",
    desc: "Pick a leaf that clearly shows symptoms. Capture both sides if spots appear on the underside.",
  },
  {
    emoji: "📸",
    title: "Hold steady",
    desc: "Tap your phone screen to focus on the leaf centre, then hold still for a crisp shot.",
  },
];

export function PhotographyTips({ onClose }: PhotographyTipsProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end"
      style={{ background: "rgba(30,42,26,0.55)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-h-[85vh] overflow-y-auto rounded-t-3xl bg-paper pb-8 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="h-1 w-10 rounded-full bg-sage-400" />
        </div>

        <div className="px-5 pb-4">
          <h2 className="font-display text-xl font-bold text-ink">📸 Photography Tips</h2>
          <p className="text-sm text-ink/60 mt-1">
            Better photos = more accurate diagnosis. Here's how to get the best shot.
          </p>
        </div>

        <ul className="px-5 space-y-3">
          {TIPS.map((tip) => (
            <li
              key={tip.title}
              className="flex gap-4 rounded-2xl border border-sage-200 bg-white p-4"
            >
              <span className="text-2xl mt-0.5">{tip.emoji}</span>
              <div>
                <p className="font-display font-semibold text-ink">{tip.title}</p>
                <p className="text-sm text-ink/65 mt-0.5 leading-relaxed">{tip.desc}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="px-5 pt-5">
          <button
            id="tips-close-btn"
            onClick={onClose}
            className="btn-primary w-full text-center"
          >
            Got it — ready to scan!
          </button>
        </div>
      </div>
    </div>
  );
}
