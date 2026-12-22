import { useState } from "react";
import { api } from "../lib/api";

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
      window.setTimeout(() => setStatus("idle"), 3000);
    }
  }

  const background =
    status === "sent" ? "#4f7a45" : status === "error" ? "#7f1d1d" : "#b5502d";

  return (
    <button
      id="sos-btn"
      onClick={handleSos}
      disabled={status === "loading"}
      title={status === "error" ? "Call failed — tap to retry" : "Emergency Support Call"}
      aria-label={status === "error" ? "Call failed, tap to retry" : "Emergency support call"}
      className="print:hidden"
      style={{
        position: "fixed",
        bottom: "84px", // above bottom nav
        right: "16px",
        zIndex: 50,
        width: "56px",
        height: "56px",
        borderRadius: "50%",
        background,
        color: "white",
        border: "none",
        cursor: status === "loading" ? "wait" : "pointer",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "9px",
        fontWeight: 700,
        fontFamily: "var(--font-display)",
        boxShadow: "0 4px 16px rgba(0,0,0,0.25)",
        transition: "background 0.3s, transform 0.15s",
        animation: status === "sent" ? "none" : "pulse-ring 2s infinite",
      }}
    >
      {status === "sent" ? (
        <>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span style={{ marginTop: "1px" }}>OK</span>
        </>
      ) : status === "error" ? (
        <>
          <span style={{ fontSize: "14px", lineHeight: 1 }}>!</span>
          <span style={{ marginTop: "1px" }}>RETRY</span>
        </>
      ) : (
        <>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z" />
          </svg>
          <span style={{ marginTop: "1px" }}>SOS</span>
        </>
      )}
    </button>
  );
}
