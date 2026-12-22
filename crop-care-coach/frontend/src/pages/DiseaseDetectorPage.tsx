import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { isAxiosError } from "axios";
import { api } from "../lib/api";
import { compressImage } from "../lib/imageCompression";
import { ScanFrame } from "../components/ScanFrame";
import { DiseaseResultCard } from "../components/DiseaseResultCard";
import { PhotographyTips } from "../components/PhotographyTips";
import type { DiagnosisResult, DiseaseAnalysis } from "../types";

type Stage = "idle" | "compressing" | "uploading" | "done" | "error";

const KNOWN_CONDITIONS = new Set([
  "bacterial spot",
  "early blight",
  "late blight",
  "leaf mold",
  "septoria leaf spot",
  "two-spotted spider mite",
  "target spot",
  "yellow leaf curl virus",
  "mosaic virus",
  "healthy",
]);

/**
 * Maps a backend DiagnosisResult into safe, non-prescriptive display guidance.
 *
 * Intentionally does NOT include specific pesticide names or chemical dosages,
 * and does NOT infer biological disease severity/stage from model confidence.
 * Always mirrors backend safety routing (`routeToExpert` / `lowConfidence`).
 */
export function buildSafeAnalysis(result: DiagnosisResult): DiseaseAnalysis {
  const { diagnosis, routeToExpert } = result;
  const normalizedCondition = diagnosis.condition.trim().toLowerCase();
  const isHealthy = normalizedCondition === "healthy";
  const isUnknown = !KNOWN_CONDITIONS.has(normalizedCondition);
  const needsExpert = routeToExpert || diagnosis.lowConfidence || isUnknown;
  const conf = Math.round(diagnosis.confidence * 100);

  if (needsExpert) {
    return {
      disease: diagnosis.condition,
      crop: diagnosis.crop,
      confidence: conf,
      lowConfidence: diagnosis.lowConfidence,
      routeToExpert: true,
      isHealthy: false,
      isUnknown,
      guidance:
        "This result is uncertain and should not be treated as a confirmed diagnosis. " +
        "Avoid applying chemicals based on this scan. Please consult a qualified agriculture expert for confirmation.",
      prevention:
        "Keep the affected area isolated from healthy plants where practical, and avoid overhead watering while awaiting advice.",
      followUp:
        "Take clear photos of both the upper and lower sides of affected leaves to share with an expert.",
      diagnosisId: diagnosis.id,
    };
  }

  if (isHealthy) {
    return {
      disease: diagnosis.condition,
      crop: diagnosis.crop,
      confidence: conf,
      lowConfidence: false,
      routeToExpert: false,
      isHealthy: true,
      isUnknown: false,
      guidance:
        "No disease treatment is recommended. This leaf looks healthy based on the photo submitted. Continue your regular crop care routine.",
      prevention:
        "Maintain standard field hygiene, proper plant spacing, and balanced watering.",
      followUp: "Continue periodic visual checks during the growing season.",
      diagnosisId: diagnosis.id,
    };
  }

  return {
    disease: diagnosis.condition,
    crop: diagnosis.crop,
    confidence: conf,
    lowConfidence: false,
    routeToExpert: false,
    isHealthy: false,
    isUnknown: false,
    guidance:
      `The photo shows signs consistent with ${diagnosis.condition} on ${diagnosis.crop}. ` +
      "This is automated screening information only — it does not replace an agronomist's diagnosis. " +
      "Speak with a qualified agriculture expert before applying any chemical treatments or dosages.",
    prevention:
      "Remove fallen debris where practical, keep tools clean, ensure airflow between plants, and avoid overhead watering.",
    followUp:
      "Monitor surrounding plants over the next several days and request an expert call if symptoms spread.",
    diagnosisId: diagnosis.id,
  };
}

function ReportView({ analysis, onClose }: { analysis: DiseaseAnalysis; onClose: () => void }) {
  return (
    <div className="min-h-screen bg-white print:bg-white print:p-0">
      <div className="max-w-2xl mx-auto p-6 space-y-6 print:max-w-none print:p-8">
        <div className="flex justify-between items-center print:hidden">
          <h2 className="font-display font-bold text-lg text-ink">Printable Screening Summary</h2>
          <button onClick={onClose} className="text-ink/60 text-sm font-semibold hover:text-ink transition-colors">✕ Close</button>
        </div>

        <div className="border-b border-sage-200 pb-4">
          <h1 className="font-display text-3xl font-bold text-leaf-700">Crop Care Coach Summary</h1>
          <p className="text-sm text-ink/60 mt-1">Generated on {new Date().toLocaleDateString("en-IN")}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 bg-paper rounded-xl print:bg-transparent print:p-0 print:gap-2">
          <div>
            <p className="text-xs font-bold text-ink/50 uppercase">Crop</p>
            <p className="font-semibold text-ink">{analysis.crop}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-ink/50 uppercase">Possible condition</p>
            <p className="font-semibold text-ink">{analysis.disease}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-ink/50 uppercase">Model confidence</p>
            <p className="font-semibold text-ink">{analysis.confidence}%</p>
          </div>
        </div>

        <div className="rounded-xl bg-amber-100/50 border border-gold-300 p-4">
          <h3 className="font-display font-bold text-ink mb-2">Important Disclaimer</h3>
          <p className="text-sm text-ink/80 leading-relaxed">{analysis.guidance}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2 print:break-inside-avoid">
          <div>
            <h3 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2 mb-3">General Hygiene &amp; Prevention</h3>
            <p className="text-sm text-ink/80 leading-relaxed">{analysis.prevention}</p>
          </div>
          <div>
            <h3 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2 mb-3">Follow-up</h3>
            <p className="text-sm text-ink/80 leading-relaxed">{analysis.followUp}</p>
          </div>
        </div>

        <div className="rounded-xl bg-ink text-paper p-5 mt-8 print:border print:border-ink print:text-ink print:bg-transparent">
          <h3 className="font-display font-bold text-lg mb-2">Expert Verification</h3>
          <p className="text-sm leading-relaxed opacity-90 print:opacity-100">
            For specific treatment plans, pesticide selection, or dosages, use the Emergency Support / Expert Call button in the app to speak with a qualified agriculture expert.
          </p>
        </div>

        <div className="pt-8 pb-12 flex gap-3 print:hidden">
          <button onClick={() => window.print()} className="btn-primary flex-1 py-3 text-base">
            🖨 Print / Save as PDF
          </button>
          <button onClick={onClose} className="btn-secondary flex-1 py-3 text-base">
            Close Summary
          </button>
        </div>
      </div>
    </div>
  );
}

export function DiseaseDetectorPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>();
  const [stage, setStage] = useState<Stage>("idle");
  const [analysis, setAnalysis] = useState<DiseaseAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [compressionInfo, setCompressionInfo] = useState<string | null>(null);
  const [showTips, setShowTips] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [expertCallState, setExpertCallState] = useState<"idle" | "loading" | "sent" | "error">("idle");

  async function handleFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalysis(null);
    setError(null);
    setShowReport(false);
    setExpertCallState("idle");
    setStage("compressing");

    try {
      const originalKb = Math.round(file.size / 1024);
      const compressed = await compressImage(file);
      const compressedKb = Math.round(compressed.bytes / 1024);
      setCompressionInfo(`${originalKb}KB → ${compressedKb}KB`);
      setPreviewUrl(URL.createObjectURL(compressed.blob));
      setStage("uploading");

      const formData = new FormData();
      formData.append("image", compressed.blob, "leaf.webp");
      const { data } = await api.post<DiagnosisResult>("/api/diagnosis", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setAnalysis(buildSafeAnalysis(data));
      setStage("done");
    } catch (err) {
      setStage("error");
      setError(
        isAxiosError(err)
          ? (err.response?.data?.error ?? "Could not diagnose the photo")
          : "Could not diagnose the photo"
      );
    }
  }

  async function handleTalkToExpert() {
    if (!analysis?.diagnosisId || expertCallState === "loading" || expertCallState === "sent") return;
    setExpertCallState("loading");
    try {
      await api.post("/api/calls/trigger", {
        diagnosisId: analysis.diagnosisId,
        callType: "LIVE_EXPERT",
      });
      setExpertCallState("sent");
    } catch {
      setExpertCallState("error");
    }
  }

  function handleGetPlan() {
    setShowReport(true);
  }

  function reset() {
    setPreviewUrl(undefined);
    setAnalysis(null);
    setError(null);
    setCompressionInfo(null);
    setShowReport(false);
    setExpertCallState("idle");
    setStage("idle");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  if (showReport && analysis) {
    return <ReportView analysis={analysis} onClose={() => setShowReport(false)} />;
  }

  return (
    <>
      {showTips && <PhotographyTips onClose={() => setShowTips(false)} />}

      <div
        className="min-h-[calc(100vh-3.5rem)] lg:min-h-screen px-4 sm:px-6 pt-5 lg:pt-8 pb-32 lg:pb-12 text-white"
        style={{
          background:
            "radial-gradient(circle at 18% 12%, #295a3c 0%, #163725 46%, #0c2216 100%)",
        }}
      >
        <div className="mx-auto max-w-md lg:max-w-xl space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9de0b7]">
                AI Leaf Scanner
              </p>
              <h1 className="font-display text-2xl font-bold text-white mt-0.5">
                Scan Result
              </h1>
            </div>
            <button
              id="photo-tips-btn"
              onClick={() => setShowTips(true)}
              className="rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors mt-1"
            >
              Photo tips
            </button>
          </div>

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

          {(stage === "idle" || stage === "error") && (
            <label
              htmlFor="photo-input"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3.5 font-display text-sm font-semibold text-leaf-700 shadow-[0_10px_24px_rgba(0,0,0,0.28)] hover:bg-leaf-50 cursor-pointer transition-all active:scale-[0.99]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
              {stage === "error" ? "Try another photo" : "Take / Upload Photo"}
            </label>
          )}

          {compressionInfo && (stage === "uploading" || stage === "done") && (
            <p className="text-center text-[11px] text-white/60 tabular-nums">
              {compressionInfo} compressed client-side before upload
            </p>
          )}

          {stage === "compressing" && (
            <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md py-3 px-4 text-center text-xs text-white/85">
              Compressing photo for low-bandwidth upload...
            </div>
          )}
          {stage === "uploading" && (
            <div className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md py-3 px-4 text-center text-xs text-white/85">
              Analyzing leaf with quantized TFLite model...
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-rust-200/40 bg-rust-500/25 px-4 py-3 text-xs font-medium text-[#ffe2db]">
              {error}
            </div>
          )}

          {analysis && (
            <div className="space-y-3">
              <button
                id="scan-another-btn"
                onClick={reset}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 backdrop-blur-md py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                Rescan your plant
              </button>

              <DiseaseResultCard
                analysis={analysis}
                onGetPlan={handleGetPlan}
                onTalkToExpert={handleTalkToExpert}
                expertCallState={expertCallState}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
