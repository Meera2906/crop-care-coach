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

/** Map backend advisory key / condition to richer analysis data */
function enrichDiagnosis(result: DiagnosisResult): DiseaseAnalysis {
  const condition = result.diagnosis.condition.toLowerCase();
  const conf = Math.round(result.diagnosis.confidence * 100);

  const TREATMENTS: Record<string, Omit<DiseaseAnalysis, "disease" | "crop" | "confidence" | "diagnosisId">> = {
    "bacterial spot": {
      severity: conf > 80 ? "High" : "Medium",
      stage: conf > 88 ? "Mid" : "Early",
      treatment: "Spray Copper-based bactericides (e.g., Copper hydroxide) combined with Mancozeb immediately. Repeat every 7-10 days if humid conditions persist.",
      prevention: "Avoid overhead irrigation to keep leaves dry. Use certified disease-free seeds and practice crop rotation.",
      followUp: "Monitor closely for 10 days. Remove and destroy heavily infected plants to prevent spread.",
    },
    "early blight": {
      severity: conf > 80 ? "High" : "Medium",
      stage: conf > 85 ? "Mid" : "Early",
      treatment: "Apply Chlorothalonil or Mancozeb 75% WP @ 2.5g/litre as soon as symptoms appear. Ensure thorough coverage of lower leaves.",
      prevention: "Use disease-resistant varieties. Stake or cage plants to improve airflow. Avoid working in the field when foliage is wet.",
      followUp: "Re-inspect after 7 days. Apply fungicide every 7-10 days during wet weather.",
    },
    "late blight": {
      severity: "High",
      stage: conf > 85 ? "Advanced" : "Mid",
      treatment: "Apply systemic fungicides like Metalaxyl + Mancozeb @ 2g/litre immediately. This disease spreads rapidly and can destroy the crop in days.",
      prevention: "Eliminate cull piles and volunteer plants. Plant resistant varieties and ensure excellent field drainage.",
      followUp: "Check daily. If the disease continues to spread rapidly, consult an expert and consider destroying the affected crop section.",
    },
    "leaf mold": {
      severity: "Medium",
      stage: "Early",
      treatment: "Improve ventilation and apply fungicides containing Chlorothalonil or Copper. Spray thoroughly covering both sides of leaves.",
      prevention: "Ensure excellent air circulation through proper spacing and pruning. Avoid high humidity environments (especially in greenhouses).",
      followUp: "Monitor for 10 days and reapply fungicide if humidity remains high.",
    },
    "septoria leaf spot": {
      severity: conf > 75 ? "Medium" : "Low",
      stage: conf > 85 ? "Mid" : "Early",
      treatment: "Apply copper-based fungicide or Chlorothalonil. Remove infected lower leaves immediately to slow the upward spread.",
      prevention: "Ensure proper spacing between plants (30cm minimum). Avoid overhead watering. Use mulch to prevent soil splashing onto leaves.",
      followUp: "Monitor for 7–10 days and reapply fungicide if symptoms persist.",
    },
    "spider mites": {
      severity: "Medium",
      stage: "Mid",
      treatment: "Apply miticides like Spiromesifen, Abamectin, or Neem oil (1%). Ensure thorough coverage of the undersides of leaves where mites live.",
      prevention: "Keep plants well-watered (mites thrive in hot, dry, dusty conditions). Encourage natural predators like ladybugs.",
      followUp: "Re-evaluate in 5 days. Mites reproduce quickly, so a second application is often necessary.",
    },
    "target spot": {
      severity: "Medium",
      stage: "Early",
      treatment: "Apply broad-spectrum fungicides such as Chlorothalonil or Mancozeb. Ensure adequate coverage of the entire plant canopy.",
      prevention: "Improve airflow through pruning and proper spacing. Avoid extended periods of leaf wetness.",
      followUp: "Reapply fungicide every 7-14 days depending on weather conditions.",
    },
    "yellowleaf curl virus": {
      severity: "High",
      stage: "Advanced",
      treatment: "There is NO chemical cure for viral infections. Immediately uproot and destroy (burn or bury) infected plants to prevent further spread.",
      prevention: "Control the whitefly vector using insecticides (e.g., Imidacloprid). Plant resistant varieties. Use reflective mulches.",
      followUp: "Monitor surrounding plants daily. Implement a strict whitefly management program immediately.",
    },
    "mosaic virus": {
      severity: "High",
      stage: "Advanced",
      treatment: "There is NO cure for mosaic virus. Infected plants must be immediately pulled up and destroyed. Do not compost them.",
      prevention: "Disinfect tools and hands regularly. Control aphid populations. Use certified virus-free seeds and resistant varieties.",
      followUp: "Inspect remaining plants continuously. Manage weed hosts around the field.",
    },
    "healthy": {
      severity: "Low",
      stage: "None",
      treatment: "No treatment needed. Your crop looks healthy! Continue regular field monitoring and maintain good agronomic practices.",
      prevention: "Follow recommended crop spacing, balanced fertilisation schedules, and integrated pest management.",
      followUp: "Routine monitoring every 7-10 days is recommended during the growing season.",
    },
    "generic": {
      severity: "Medium",
      stage: "Unknown",
      treatment: "Apply a broad-spectrum preventive fungicide/pesticide. Isolate the affected plant if possible and consult an agricultural expert for a precise chemical recommendation.",
      prevention: "Maintain field hygiene, ensure proper drainage, and avoid dense planting to improve air circulation.",
      followUp: "Monitor the plant daily. If the condition worsens rapidly, use the Emergency Support button.",
    }
  };

  const key = Object.keys(TREATMENTS).find((k) => condition.includes(k)) ?? "generic";
  const tData = TREATMENTS[key];

  return {
    disease: result.diagnosis.condition,
    crop: result.diagnosis.crop,
    confidence: conf,
    diagnosisId: result.diagnosis.id,
    ...tData,
  };
}

function ReportView({ analysis, onClose }: { analysis: DiseaseAnalysis; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-white overflow-y-auto print:bg-white print:p-0">
      <div className="max-w-md mx-auto p-6 space-y-6 print:max-w-none print:p-8">
        <div className="flex justify-between items-center print:hidden">
          <h2 className="font-display font-bold text-lg text-ink">Treatment Report</h2>
          <button onClick={onClose} className="text-ink/60 text-sm font-semibold">✕ Close</button>
        </div>

        <div className="border-b border-sage-200 pb-4">
          <h1 className="font-display text-2xl font-bold text-leaf-700">Crop Care Coach Report</h1>
          <p className="text-sm text-ink/60 mt-1">Generated on {new Date().toLocaleDateString("en-IN")}</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-bold text-ink/50 uppercase">Crop</p>
            <p className="font-semibold text-ink">{analysis.crop}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-ink/50 uppercase">Disease</p>
            <p className="font-semibold text-ink">{analysis.disease}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-ink/50 uppercase">Severity / Stage</p>
            <p className="font-semibold text-ink">{analysis.severity} · {analysis.stage}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-ink/50 uppercase">Confidence</p>
            <p className="font-semibold text-ink">{analysis.confidence}%</p>
          </div>
        </div>

        <div>
          <h3 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2 mb-3">Treatment Plan</h3>
          <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-wrap">{analysis.treatment}</p>
        </div>

        <div>
          <h3 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2 mb-3">Prevention Measures</h3>
          <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-wrap">{analysis.prevention}</p>
        </div>

        <div>
          <h3 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2 mb-3">Follow-up</h3>
          <p className="text-sm text-ink/80 leading-relaxed">{analysis.followUp}</p>
        </div>

        <div className="rounded-xl bg-leaf-50 border border-leaf-100 p-4 mt-6">
          <h3 className="font-display font-bold text-leaf-700 mb-2">Expert Consultation</h3>
          <p className="text-sm text-ink/80 leading-relaxed mb-3">
            If symptoms persist after treatment or you need personalized guidance, consult our agricultural experts.
          </p>
          <p className="text-sm font-semibold text-leaf-700">Call Support Helpline: +91 99999 88888</p>
          <p className="text-xs text-ink/60 mt-1">Or use the Emergency Support button in the app dashboard.</p>
        </div>

        <div className="pt-8 flex gap-3 print:hidden">
          <button onClick={() => window.print()} className="btn-primary flex-1">
            🖨 Print / Save PDF
          </button>
          <button onClick={onClose} className="btn-secondary flex-1">
            Back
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

  async function handleFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalysis(null);
    setError(null);
    setShowReport(false);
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

      setAnalysis(enrichDiagnosis(data));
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

  function handleGetPlan() {
    setShowReport(true);
  }

  function reset() {
    setPreviewUrl(undefined);
    setAnalysis(null);
    setError(null);
    setCompressionInfo(null);
    setShowReport(false);
    setStage("idle");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <>
      {showTips && <PhotographyTips onClose={() => setShowTips(false)} />}
      {showReport && analysis && <ReportView analysis={analysis} onClose={() => setShowReport(false)} />}

      <div className="px-5 pt-8 pb-32 max-w-sm mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between mb-1">
          <div>
            <h1 className="font-display text-2xl font-bold text-leaf-700">Disease Detector</h1>
            <p className="text-sm text-ink/60 mt-1">
              Upload a leaf photo for instant AI diagnosis
            </p>
          </div>
          <button
            id="photo-tips-btn"
            onClick={() => setShowTips(true)}
            className="flex items-center gap-1.5 rounded-xl border border-sage-200 bg-white px-3 py-2 text-xs font-semibold text-ink/70 hover:bg-leaf-50 transition-colors mt-1"
          >
            📸 Tips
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
            className="btn-primary w-full mt-4 flex items-center justify-center gap-2 cursor-pointer"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            {stage === "error" ? "Try another photo" : "Take / Upload Photo"}
          </label>
        )}

        {compressionInfo && (stage === "uploading" || stage === "done") && (
          <p className="text-center text-xs text-ink/40 mt-2">{compressionInfo} compressed before upload</p>
        )}

        {stage === "compressing" && (
          <div className="mt-4 text-center space-y-2">
            <div className="inline-flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="inline-block w-2 h-2 rounded-full bg-leaf-400"
                  style={{ animation: `fade-in-up 0.6s ${i * 0.15}s infinite alternate` }}
                />
              ))}
            </div>
            <p className="text-sm text-ink/60">Compressing photo...</p>
          </div>
        )}
        {stage === "uploading" && (
          <p className="text-center text-sm text-ink/60 mt-4">🔍 Analysing your leaf...</p>
        )}

        {error && (
          <div className="mt-4 rounded-xl bg-rust-100 p-3 text-sm text-rust-600">{error}</div>
        )}

        {analysis && (
          <div className="mt-5 space-y-3">
            <DiseaseResultCard
              analysis={analysis}
              onGetPlan={handleGetPlan}
            />

            <button
              id="scan-another-btn"
              onClick={reset}
              className="w-full py-2 text-sm text-ink/50 hover:text-ink/70 transition-colors"
            >
              ↩ Scan another leaf
            </button>
          </div>
        )}
      </div>
    </>
  );
}
