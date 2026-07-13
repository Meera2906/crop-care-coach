import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { isAxiosError } from "axios";
import { api } from "../lib/api";
import { compressImage } from "../lib/imageCompression";
import { ScanFrame } from "../components/ScanFrame";
import { ConfidenceBadge } from "../components/ConfidenceBadge";
import type { DiagnosisResult } from "../types";

type Stage = "idle" | "compressing" | "uploading" | "done" | "error";

export function HomePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>();
  const [stage, setStage] = useState<Stage>("idle");
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [compressionInfo, setCompressionInfo] = useState<string | null>(null);
  const [callTriggered, setCallTriggered] = useState(false);

  async function handleFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setResult(null);
    setError(null);
    setCallTriggered(false);
    setStage("compressing");

    try {
      const originalKb = Math.round(file.size / 1024);
      const compressed = await compressImage(file);
      const compressedKb = Math.round(compressed.bytes / 1024);
      setCompressionInfo(`${originalKb}KB -> ${compressedKb}KB before upload`);

      const objectUrl = URL.createObjectURL(compressed.blob);
      setPreviewUrl(objectUrl);

      setStage("uploading");
      const formData = new FormData();
      formData.append("image", compressed.blob, "leaf.webp");

      const { data } = await api.post<DiagnosisResult>("/api/diagnosis", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setResult(data);
      setStage("done");
    } catch (err) {
      setStage("error");
      setError(
        isAxiosError(err)
          ? err.response?.data?.error ?? "Could not diagnose the photo"
          : "Could not diagnose the photo"
      );
    }
  }

  async function handleTalkToExpert() {
    if (!result) return;
    setCallTriggered(true);
    try {
      await api.post("/api/calls/trigger", {
        diagnosisId: result.diagnosis.id,
        callType: "LIVE_EXPERT",
      });
    } catch {
      setCallTriggered(false);
      setError("Could not start the call. Please try again.");
    }
  }

  function reset() {
    setPreviewUrl(undefined);
    setResult(null);
    setError(null);
    setCompressionInfo(null);
    setCallTriggered(false);
    setStage("idle");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="px-6 pt-10 pb-28 max-w-sm mx-auto">
      <h1 className="font-display text-2xl font-bold text-leaf-700 mb-1">Scan a leaf</h1>
      <p className="text-ink/70 mb-6">
        Take a clear photo of the affected leaf. We compress it on your phone before sending, so it
        works even on a slow connection.
      </p>

      <ScanFrame imageUrl={previewUrl} isProcessing={stage === "compressing" || stage === "uploading"} />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelected}
        className="hidden"
        id="photo-input"
      />

      {stage === "idle" || stage === "error" ? (
        <label htmlFor="photo-input" className="btn-primary w-full mt-6 block text-center cursor-pointer">
          {stage === "error" ? "Try another photo" : "Take a photo"}
        </label>
      ) : null}

      {compressionInfo && (stage === "uploading" || stage === "done") && (
        <p className="text-center text-xs text-ink/50 mt-3">{compressionInfo}</p>
      )}

      {stage === "compressing" && (
        <p className="text-center text-sm text-ink/70 mt-4">Preparing your photo...</p>
      )}
      {stage === "uploading" && <p className="text-center text-sm text-ink/70 mt-4">Checking your leaf...</p>}

      {error && <p className="text-center text-rust-600 text-sm mt-4">{error}</p>}

      {result && (
        <div className="card mt-6 space-y-4">
          <div>
            <p className="text-xs font-semibold text-ink/50 uppercase tracking-wide">
              {result.diagnosis.crop}
            </p>
            <h2 className="font-display text-xl font-bold">{result.diagnosis.condition}</h2>
          </div>

          <ConfidenceBadge
            confidence={result.diagnosis.confidence}
            lowConfidence={result.diagnosis.lowConfidence}
          />

          {result.routeToExpert ? (
            <div className="rounded-xl bg-rust-100 p-3 text-sm text-rust-600">
              We're not fully confident about this one — best to check with a live expert.
            </div>
          ) : (
            <div className="rounded-xl bg-leaf-50 p-3 text-sm text-leaf-700">
              You'll get a call shortly with general guidance, in your preferred language.
            </div>
          )}

          <div className="flex flex-col gap-2">
            <button
              onClick={handleTalkToExpert}
              disabled={callTriggered}
              className={result.routeToExpert ? "btn-alert" : "btn-secondary"}
            >
              {callTriggered ? "Connecting you to an expert..." : "Talk to an expert now"}
            </button>
            <button onClick={reset} className="text-sm text-ink/60 py-2">
              Scan another leaf
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
