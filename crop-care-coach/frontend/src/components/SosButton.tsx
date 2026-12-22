import { useState } from "react";
import { api } from "../lib/api";
import { CheckIcon, PhoneIcon } from "./Icons";

interface SosButtonProps {
  diagnosisId?: string;
}

export function SosButton({ diagnosisId }: SosButtonProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");

  async function handleSos() {
    if (status === "loading" || status === "sent") return;
    setStatus("loading");
    try {
      await api.post("/api/calls/trigger", {
        ...(diagnosisId ? { diagnosisId } : {}),
        callType: "LIVE_EXPERT",
      });
      setStatus("sent");
    } catch {
      setStatus("error");
      window.setTimeout(() => setStatus("idle"), 3500);
    }
  }

  const label =
    status === "loading"
      ? "Connecting..."
      : status === "sent"
      ? "Expert requested"
      : status === "error"
      ? "Retry call"
      : "Call expert";

  const tone =
    status === "sent"
      ? "bg-leaf-600 text-white hover:bg-leaf-700"
      : status === "error"
      ? "bg-rust-700 text-white hover:bg-rust-600"
      : "bg-rust-500 text-white hover:bg-rust-600";

  return (
    <button
      id="sos-btn"
      onClick={handleSos}
      disabled={status === "loading"}
      title="Request an immediate call with an agriculture expert"
      aria-label={label}
      className={`print:hidden fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-display text-xs font-semibold shadow-lg transition-colors active:scale-[0.98] disabled:opacity-80 ${tone}`}
    >
      {status === "sent" ? <CheckIcon size={15} /> : <PhoneIcon size={15} />}
      <span>{label}</span>
    </button>
  );
}
