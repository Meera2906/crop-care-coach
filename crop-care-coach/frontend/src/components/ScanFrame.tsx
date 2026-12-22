interface ScanFrameProps {
  imageUrl?: string;
  isProcessing?: boolean;
}

/**
 * Signature botanical scanner viewfinder with subtle hexagonal mesh overlay
 * and glass frame corners. Keeps the uploaded leaf photo front and center.
 */
export function ScanFrame({ imageUrl, isProcessing = false }: ScanFrameProps) {
  return (
    <div className="relative mx-auto w-full aspect-[4/3] max-h-[340px] rounded-[24px] overflow-hidden border border-white/20 bg-gradient-to-b from-[#173b27] via-[#102b1c] to-[#0b1f14] shadow-[0_14px_34px_rgba(8,31,19,0.28)]">
      {imageUrl ? (
        <img
          src={imageUrl}
          alt="Uploaded leaf preview"
          className={`h-full w-full object-cover transition-opacity duration-300 ${
            isProcessing ? "opacity-75" : "opacity-100"
          }`}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-emerald-100 mb-3">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </div>
          <p className="font-display text-sm font-semibold text-white">
            Position a leaf in the frame
          </p>
          <p className="text-xs text-white/65 mt-1 max-w-[240px] leading-relaxed">
            Natural daylight, single leaf close-up. Compressed below 150 KB before upload.
          </p>
        </div>
      )}

      {/* Subtle hexagonal botanical mesh overlay */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        viewBox="0 0 320 240"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id="ccc-hex" width="44" height="38" patternUnits="userSpaceOnUse">
            <path
              d="M22 1 L42 12 L42 26 L22 37 L2 26 L2 12 Z"
              fill="none"
              stroke="#d7f3df"
              strokeWidth="0.9"
            />
          </pattern>
        </defs>
        <rect width="320" height="240" fill="url(#ccc-hex)" />
      </svg>

      {/* Dark vignette for legibility */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#091c12]/65 via-transparent to-[#091c12]/25" />

      {/* Crisp corner brackets */}
      <span className="pointer-events-none absolute top-4 left-4 h-6 w-6 rounded-tl-lg border-t-2 border-l-2 border-white/70" />
      <span className="pointer-events-none absolute top-4 right-4 h-6 w-6 rounded-tr-lg border-t-2 border-r-2 border-white/70" />
      <span className="pointer-events-none absolute bottom-4 left-4 h-6 w-6 rounded-bl-lg border-b-2 border-l-2 border-white/70" />
      <span className="pointer-events-none absolute bottom-4 right-4 h-6 w-6 rounded-br-lg border-b-2 border-r-2 border-white/70" />

      {/* Scanning bar animation */}
      {isProcessing && (
        <div
          className="pointer-events-none absolute inset-x-4 h-0.5 bg-gradient-to-r from-transparent via-[#9be8b5] to-transparent shadow-[0_0_12px_#9be8b5]"
          style={{
            top: "50%",
            animation: "pulse-scan 1.4s ease-in-out infinite alternate",
          }}
        />
      )}

      <style>{`
        @keyframes pulse-scan {
          from { transform: translateY(-70px); opacity: 0.55; }
          to   { transform: translateY(70px); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
