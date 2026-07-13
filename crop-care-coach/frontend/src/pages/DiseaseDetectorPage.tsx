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
      immediateActions: "Stop all overhead watering immediately to prevent bacteria splashing. Isolate or carefully remove severely spotted plants without touching healthy ones.",
      chemicalDetails: "Spray Copper-based bactericides (e.g., Copper hydroxide 77% WP @ 2.5g/litre) combined with Mancozeb. Repeat every 7-10 days if humid conditions persist. Note: Copper resistance is common; mixing with Mancozeb improves efficacy.",
      organicAlternatives: "Apply Neem oil (1% solution) mixed with insecticidal soap. Use Bacillus subtilis-based biofungicides as a preventative foliar spray.",
      environmentalFactors: "Thrives in warm (24-30°C), highly humid, and rainy conditions. Wind-driven rain is the primary spreader.",
      treatment: "Apply targeted bactericides and manage field moisture. Prune lower canopy to increase airflow and dry out foliage.",
      prevention: "Avoid overhead irrigation to keep leaves dry. Use certified disease-free seeds and practice a 2-3 year crop rotation with non-host crops.",
      followUp: "Monitor closely for 10 days. Remove and destroy heavily infected plants to prevent spread.",
    },
    "early blight": {
      severity: conf > 80 ? "High" : "Medium",
      stage: conf > 85 ? "Mid" : "Early",
      immediateActions: "Prune off and destroy the lower affected leaves immediately to reduce the spore load.",
      chemicalDetails: "Apply Chlorothalonil 75% WP @ 2g/litre or Mancozeb 75% WP @ 2.5g/litre. For systemic action, use Azoxystrobin @ 1ml/litre. Ensure thorough coverage of lower leaves.",
      organicAlternatives: "Copper fungicides (approved for organic) or Potassium bicarbonate sprays. Compost tea can help suppress spore germination.",
      environmentalFactors: "Triggered by alternating dry and wet weather, heavy dew, and temperatures between 24-29°C. Spores survive in crop debris.",
      treatment: "Initiate a strict fungicide schedule and clear any debris around the base of the plant.",
      prevention: "Use disease-resistant varieties. Stake or cage plants to improve airflow. Avoid working in the field when foliage is wet. Apply organic mulch to prevent soil splashing.",
      followUp: "Re-inspect after 7 days. Apply fungicide every 7-10 days during wet weather.",
    },
    "late blight": {
      severity: "High",
      stage: conf > 85 ? "Advanced" : "Mid",
      immediateActions: "🚨 HIGH ALERT. This disease can wipe out a field in days. Immediately destroy severely infected plants. Do not compost them.",
      chemicalDetails: "Apply translaminar/systemic fungicides like Metalaxyl + Mancozeb @ 2g/litre or Cymoxanil + Mancozeb. Alternate chemistries to prevent resistance.",
      organicAlternatives: "Copper sprays are the only viable organic option, but they are purely preventative. Once infected, organic control is nearly impossible.",
      environmentalFactors: "Explodes in cool, wet weather (15-20°C) with high humidity (>90%). Foggy mornings and heavy dews are prime triggers.",
      treatment: "Aggressive systemic chemical control is required immediately. Affected foliage cannot be saved.",
      prevention: "Eliminate cull piles and volunteer plants. Plant resistant varieties. Ensure excellent field drainage and wide plant spacing.",
      followUp: "Check daily. If the disease continues to spread rapidly, consult an expert and consider destroying the affected crop section to save the rest.",
    },
    "leaf mold": {
      severity: "Medium",
      stage: "Early",
      immediateActions: "Dramatically increase ventilation if growing in a greenhouse. Prune dense foliage.",
      chemicalDetails: "Apply fungicides containing Chlorothalonil or Difenoconazole @ 1ml/litre. Spray thoroughly covering the undersides of leaves where the mold grows.",
      organicAlternatives: "Spray with a weak baking soda solution or Potassium bicarbonate. Neem oil can provide a physical barrier to spores.",
      environmentalFactors: "Severely worsened by high relative humidity (>85%) and poor airflow. Most common in greenhouse or high-tunnel setups.",
      treatment: "Improve ventilation and apply targeted fungicides.",
      prevention: "Ensure excellent air circulation through proper spacing and pruning. Heat greenhouses slightly at night to reduce condensation.",
      followUp: "Monitor for 10 days and reapply fungicide if humidity remains high.",
    },
    "septoria leaf spot": {
      severity: conf > 75 ? "Medium" : "Low",
      stage: conf > 85 ? "Mid" : "Early",
      immediateActions: "Pinch off the affected lower leaves and burn or bin them. Do not let them drop to the soil.",
      chemicalDetails: "Apply Chlorothalonil 75% WP @ 2g/litre or a broad-spectrum copper fungicide. Repeat every 7-10 days.",
      organicAlternatives: "Copper spray, Neem oil, or a Bacillus amyloliquefaciens biofungicide.",
      environmentalFactors: "Spreads rapidly during extended periods of rainfall or high humidity at moderate temperatures (20-25°C).",
      treatment: "Remove infected lower leaves immediately to slow the upward spread, followed by a protective spray.",
      prevention: "Ensure proper spacing between plants (30cm minimum). Avoid overhead watering. Use a thick layer of mulch to prevent soil splashing onto leaves.",
      followUp: "Monitor for 7–10 days and reapply fungicide if symptoms persist.",
    },
    "spider mites": {
      severity: "Medium",
      stage: "Mid",
      immediateActions: "Spray the undersides of leaves with a strong blast of water to dislodge the webbing and mites.",
      chemicalDetails: "Apply specific miticides (acaricides) like Spiromesifen 22.9% SC @ 1ml/litre or Abamectin 1.9% EC @ 1ml/litre. Avoid broad-spectrum insecticides as they kill natural mite predators.",
      organicAlternatives: "Neem oil (1% solution), Horticultural oils, or release predatory mites (Phytoseiulus persimilis).",
      environmentalFactors: "Thrive in hot, dry, and dusty conditions. Drought-stressed plants are highly susceptible.",
      treatment: "Apply miticides and increase ambient humidity. Ensure thorough coverage of the undersides of leaves where mites live.",
      prevention: "Keep plants well-watered and reduce dust around the field. Encourage natural predators like ladybugs.",
      followUp: "Re-evaluate in 5 days. Mites reproduce quickly (from egg to adult in 5 days), so a second application is often necessary.",
    },
    "target spot": {
      severity: "Medium",
      stage: "Early",
      immediateActions: "Remove heavily infected leaves to increase light penetration and airflow in the lower canopy.",
      chemicalDetails: "Apply broad-spectrum fungicides such as Chlorothalonil or Azoxystrobin. Ensure adequate coverage of the entire plant canopy.",
      organicAlternatives: "Copper-based organic sprays or biological controls containing Trichoderma.",
      environmentalFactors: "Driven by high humidity, frequent rainfall, and warm temperatures (20-30°C).",
      treatment: "Apply fungicides and improve canopy aeration.",
      prevention: "Improve airflow through aggressive pruning and proper spacing. Avoid extended periods of leaf wetness.",
      followUp: "Reapply fungicide every 7-14 days depending on weather conditions.",
    },
    "yellowleaf curl virus": {
      severity: "High",
      stage: "Advanced",
      immediateActions: "🚨 UPROOT AND DESTROY. There is no cure. Bag the plant carefully to avoid scattering the whiteflies on it, and burn or bury it.",
      chemicalDetails: "You cannot chemically treat the virus, but you must treat the vector (Whiteflies). Apply Imidacloprid 17.8% SL @ 0.5ml/litre or Thiamethoxam 25% WG @ 0.5g/litre to remaining healthy plants.",
      organicAlternatives: "Spray Neem oil or insecticidal soaps to control whiteflies. Use yellow sticky traps to monitor and trap vectors.",
      environmentalFactors: "Driven entirely by the presence and population density of the Silverleaf Whitefly.",
      treatment: "There is NO chemical cure for viral infections. Vector control is the only treatment.",
      prevention: "Control the whitefly vector using insecticides. Plant highly resistant varieties (TYLCV-resistant). Use UV-reflective mulches to disorient whiteflies.",
      followUp: "Monitor surrounding plants daily. Implement a strict whitefly management program immediately.",
    },
    "mosaic virus": {
      severity: "High",
      stage: "Advanced",
      immediateActions: "🚨 UPROOT AND DESTROY. Pull the plant and its roots immediately. Do not touch other plants without washing hands thoroughly with soap.",
      chemicalDetails: "No chemical control exists for viruses. If aphids are the vector, apply systemic insecticides like Dimethoate 30% EC to surrounding healthy plants.",
      organicAlternatives: "Control aphid vectors with Neem oil, ladybugs, or insecticidal soaps. Use milk sprays (10% milk) as a mild preventative barrier on healthy plants.",
      environmentalFactors: "Spread mechanically (tools, hands) or by insect vectors (aphids, thrips).",
      treatment: "There is NO cure for mosaic virus. Infected plants must be immediately pulled up and destroyed. Do not compost them.",
      prevention: "Disinfect tools and hands regularly. Control aphid populations. Use certified virus-free seeds and resistant varieties. Prohibit smoking near the field (Tobacco Mosaic Virus spreads this way).",
      followUp: "Inspect remaining plants continuously. Manage weed hosts around the field which may harbor the virus.",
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
      immediateActions: "Isolate the affected plant if possible. Take clear photos of the leaves, stem, and base for an expert.",
      chemicalDetails: "Consult an expert before applying chemicals. A broad-spectrum copper fungicide or Neem oil spray can be used safely as a stop-gap measure.",
      treatment: "Apply a broad-spectrum preventive fungicide/pesticide. Consult an agricultural expert for a precise chemical recommendation.",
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
    <div className="min-h-screen bg-white print:bg-white print:p-0">
      <div className="max-w-2xl mx-auto p-6 space-y-6 print:max-w-none print:p-8">
        <div className="flex justify-between items-center print:hidden">
          <h2 className="font-display font-bold text-lg text-ink">Detailed Treatment Report</h2>
          <button onClick={onClose} className="text-ink/60 text-sm font-semibold hover:text-ink transition-colors">✕ Close</button>
        </div>

        <div className="border-b border-sage-200 pb-4">
          <h1 className="font-display text-3xl font-bold text-leaf-700">Crop Care Coach Report</h1>
          <p className="text-sm text-ink/60 mt-1">Generated on {new Date().toLocaleDateString("en-IN")}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-paper rounded-xl print:bg-transparent print:p-0 print:gap-2">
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
            <p className="font-semibold text-ink">
              <span className={analysis.severity === "High" ? "text-rust-600" : ""}>{analysis.severity}</span> · {analysis.stage}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-ink/50 uppercase">Confidence</p>
            <p className="font-semibold text-ink">{analysis.confidence}%</p>
          </div>
        </div>

        {analysis.immediateActions && (
          <div className="rounded-xl bg-rust-50 border border-rust-100 p-4">
            <h3 className="font-display font-bold text-rust-700 mb-2 flex items-center gap-2">
              <span className="text-lg">⚠️</span> Immediate Actions Required
            </h3>
            <p className="text-sm text-rust-800 leading-relaxed whitespace-pre-wrap">{analysis.immediateActions}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2">
          {analysis.chemicalDetails && (
            <div className="bg-leaf-50/50 p-4 rounded-xl border border-leaf-100 print:break-inside-avoid">
              <h3 className="font-display font-bold text-lg text-ink border-b border-leaf-200 pb-2 mb-3">🧪 Chemical Control</h3>
              <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-wrap">{analysis.chemicalDetails}</p>
            </div>
          )}

          {analysis.organicAlternatives && (
            <div className="bg-sage-50/50 p-4 rounded-xl border border-sage-200 print:break-inside-avoid">
              <h3 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2 mb-3">🌱 Organic Alternatives</h3>
              <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-wrap">{analysis.organicAlternatives}</p>
            </div>
          )}
        </div>

        <div className="print:break-inside-avoid">
          <h3 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2 mb-3">General Treatment Plan</h3>
          <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-wrap">{analysis.treatment}</p>
        </div>

        {analysis.environmentalFactors && (
          <div className="print:break-inside-avoid">
            <h3 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2 mb-3">🌤 Environmental Factors</h3>
            <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-wrap">{analysis.environmentalFactors}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2 print:break-inside-avoid">
          <div>
            <h3 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2 mb-3">Prevention Measures</h3>
            <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-wrap">{analysis.prevention}</p>
          </div>
          <div>
            <h3 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2 mb-3">Follow-up</h3>
            <p className="text-sm text-ink/80 leading-relaxed whitespace-pre-wrap">{analysis.followUp}</p>
          </div>
        </div>

        <div className="rounded-xl bg-ink text-paper p-5 mt-8 print:border print:border-ink print:text-ink print:bg-transparent">
          <h3 className="font-display font-bold text-lg mb-2">Expert Consultation</h3>
          <p className="text-sm leading-relaxed mb-3 opacity-90 print:opacity-100">
            If symptoms persist after 2 treatment cycles or if you need personalized guidance, please consult our agricultural experts. We can review your case history.
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 mt-4">
            <p className="text-lg font-bold">📞 Support: +91 99999 88888</p>
            <span className="hidden sm:inline opacity-50">|</span>
            <p className="text-sm opacity-80 print:hidden">Use the Emergency Support button in the app</p>
          </div>
        </div>

        <div className="pt-8 pb-12 flex gap-3 print:hidden">
          <button onClick={() => window.print()} className="btn-primary flex-1 py-3 text-base">
            🖨 Print / Save as PDF
          </button>
          <button onClick={onClose} className="btn-secondary flex-1 py-3 text-base">
            Close Report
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

  if (showReport && analysis) {
    return <ReportView analysis={analysis} onClose={() => setShowReport(false)} />;
  }

  return (
    <>
      {showTips && <PhotographyTips onClose={() => setShowTips(false)} />}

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
