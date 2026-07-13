interface ScanFrameProps {
  imageUrl?: string;
  isProcessing?: boolean;
}

/**
 * The one deliberate visual flourish in this app: corner brackets around the
 * capture area, like a camera viewfinder locking onto a subject. It's the
 * single thing this screen should be remembered by, everything else stays quiet.
 */
export function ScanFrame({ imageUrl, isProcessing }: ScanFrameProps) {
  return (
    <div className="relative aspect-square w-full max-w-sm mx-auto rounded-2xl bg-leaf-700 overflow-hidden">
      {imageUrl ? (
        <img src={imageUrl} alt="Captured leaf" className="h-full w-full object-cover" />
      ) : (
        <div className="h-full w-full flex items-center justify-center text-leaf-100/60 font-display text-sm">
          No photo yet
        </div>
      )}

      {/* corner brackets */}
      {(["top-4 left-4", "top-4 right-4", "bottom-4 left-4", "bottom-4 right-4"] as const).map(
        (position) => (
          <div
            key={position}
            className={`absolute ${position} h-8 w-8 border-gold-500 ${cornerBorders(position)}`}
          />
        )
      )}

      {isProcessing && (
        <div className="absolute inset-0 bg-ink/50 flex items-center justify-center">
          <div className="h-10 w-10 rounded-full border-4 border-gold-500 border-t-transparent animate-spin" />
        </div>
      )}
    </div>
  );
}

function cornerBorders(position: string): string {
  if (position.includes("top") && position.includes("left")) return "border-t-4 border-l-4 rounded-tl-lg";
  if (position.includes("top") && position.includes("right")) return "border-t-4 border-r-4 rounded-tr-lg";
  if (position.includes("bottom") && position.includes("left")) return "border-b-4 border-l-4 rounded-bl-lg";
  return "border-b-4 border-r-4 rounded-br-lg";
}
