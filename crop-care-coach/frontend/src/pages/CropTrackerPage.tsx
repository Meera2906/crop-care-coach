import { useState, useEffect } from "react";
import {
  getCrops,
  addCrop,
  deleteCrop,
  addActivity,
  resolveDisease,
  daysUntilHarvest,
  cropProgress,
  CROP_NAMES,
  CROP_HARVEST_DAYS,
  ACTIVITY_TYPES,
} from "../lib/cropStorage";
import type { CropRecord, CropActivity } from "../types";

type View = "list" | "detail" | "add";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const CROP_EMOJI: Record<string, string> = {
  Rice: "🌾", Wheat: "🌿", Cotton: "🌱", Tomato: "🍅", Onion: "🧅",
  Soybean: "🫘", Maize: "🌽", Potato: "🥔", Chilli: "🌶️", Groundnut: "🥜",
  Turmeric: "🟡", Sugarcane: "🎋", Bajra: "🌾", Jowar: "🌾",
};

function getCropEmoji(name: string) {
  return CROP_EMOJI[name] ?? "🌿";
}

// ─── Add Crop Form ────────────────────────────────────────────────────────────

function AddCropForm({ onSave, onCancel }: { onSave: () => void; onCancel: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const defaultHarvest = new Date(Date.now() + 120 * 86400000).toISOString().slice(0, 10);

  const [cropName, setCropName] = useState("");
  const [customName, setCustomName] = useState("");
  const [fieldSize, setFieldSize] = useState("");
  const [sowingDate, setSowingDate] = useState(today);
  const [expectedHarvest, setExpectedHarvest] = useState(defaultHarvest);

  // Auto-predict harvest date
  useEffect(() => {
    if (cropName && cropName !== "__custom" && sowingDate) {
      const days = CROP_HARVEST_DAYS[cropName] || 120;
      const d = new Date(sowingDate);
      d.setDate(d.getDate() + days);
      setExpectedHarvest(d.toISOString().slice(0, 10));
    }
  }, [cropName, sowingDate]);

  function handleSave() {
    const name = cropName === "__custom" ? customName.trim() : cropName;
    if (!name || !sowingDate || !expectedHarvest) return;
    addCrop({ cropName: name, fieldSize, sowingDate, expectedHarvest });
    onSave();
  }

  return (
    <div className="animate-fade-in-up space-y-4">
      <div>
        <label className="block text-xs font-semibold text-ink/60 mb-1.5">Crop Name *</label>
        <select
          id="crop-name-select"
          value={cropName}
          onChange={(e) => setCropName(e.target.value)}
          className="input"
        >
          <option value="">Select crop...</option>
          {CROP_NAMES.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
          <option value="__custom">Other (type below)</option>
        </select>
        {cropName === "__custom" && (
          <input
            id="crop-custom-name"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Enter crop name"
            className="input mt-2"
          />
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold text-ink/60 mb-1.5">Field Size (optional)</label>
        <input
          id="field-size-input"
          value={fieldSize}
          onChange={(e) => setFieldSize(e.target.value)}
          placeholder="e.g. 2 acres, 1 bigha"
          className="input"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-ink/60 mb-1.5">Sowing Date *</label>
          <input
            id="sowing-date-input"
            type="date"
            value={sowingDate}
            onChange={(e) => setSowingDate(e.target.value)}
            className="input text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-ink/60 mb-1.5">Expected Harvest *</label>
          <input
            id="harvest-date-input"
            type="date"
            value={expectedHarvest}
            onChange={(e) => setExpectedHarvest(e.target.value)}
            className="input text-sm"
          />
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <button id="save-crop-btn" onClick={handleSave} className="btn-primary flex-1">
          Save Crop
        </button>
        <button onClick={onCancel} className="btn-secondary flex-1">
          Cancel
        </button>
      </div>
    </div>
  );
}

// ─── Crop Detail View ─────────────────────────────────────────────────────────

function CropDetail({
  crop,
  onBack,
  onRefresh,
}: {
  crop: CropRecord;
  onBack: () => void;
  onRefresh: () => void;
}) {
  const [actType, setActType] = useState<CropActivity["type"]>("Watering");
  const [actNote, setActNote] = useState("");
  const [actDate, setActDate] = useState(new Date().toISOString().slice(0, 10));

  const progress = cropProgress(crop);
  const days = daysUntilHarvest(crop);

  function handleAddActivity() {
    if (!actNote.trim()) return;
    addActivity(crop.id, { type: actType, note: actNote, date: actDate });
    setActNote("");
    onRefresh();
  }

  return (
    <div className="animate-fade-in-up space-y-5">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-ink/60 hover:text-ink/80 transition-colors"
      >
        ← Back to crops
      </button>

      {/* Crop header */}
      <div className="card-gradient-green rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{getCropEmoji(crop.cropName)}</span>
          <div>
            <h2 className="font-display text-xl font-bold text-white">{crop.cropName}</h2>
            {crop.fieldSize && <p className="text-sm text-white/70">{crop.fieldSize}</p>}
          </div>
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex justify-between text-xs text-white/70 mb-1.5">
            <span>Sowing: {formatDate(crop.sowingDate)}</span>
            <span>Harvest: {formatDate(crop.expectedHarvest)}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-white/80 mt-1.5 text-center">
            {progress}% complete ·{" "}
            {days > 0 ? `${days} days to harvest` : days === 0 ? "Harvest today!" : `${Math.abs(days)} days past harvest`}
          </p>
        </div>
      </div>

      {/* Diseases */}
      <div>
        <h3 className="font-display font-semibold text-ink mb-2">Disease History</h3>
        {crop.diseases.length === 0 ? (
          <div className="rounded-xl bg-leaf-50 border border-leaf-100 p-3 text-sm text-leaf-700">
            ✅ No diseases recorded
          </div>
        ) : (
          <ul className="space-y-2">
            {crop.diseases.map((d) => (
              <li key={d.id} className="card flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{d.name}</p>
                  <p className="text-xs text-ink/50">{formatDate(d.date)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={
                      d.severity === "Low"
                        ? "badge-severity-low"
                        : d.severity === "Medium"
                        ? "badge-severity-medium"
                        : "badge-severity-high"
                    }
                  >
                    {d.severity}
                  </span>
                  {d.resolved ? (
                    <span className="text-xs text-leaf-600 font-semibold">✓ Resolved</span>
                  ) : (
                    <button
                      onClick={() => { resolveDisease(crop.id, d.id); onRefresh(); }}
                      className="text-xs text-ink/50 border border-sage-200 rounded-lg px-2 py-0.5 hover:bg-leaf-50 hover:text-leaf-700 transition-colors"
                    >
                      Mark resolved
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Log Activity */}
      <div className="card space-y-3">
        <h3 className="font-display font-semibold text-ink">Log Activity</h3>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={actType}
            onChange={(e) => setActType(e.target.value as CropActivity["type"])}
            className="input text-sm py-2"
          >
            {ACTIVITY_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            type="date"
            value={actDate}
            onChange={(e) => setActDate(e.target.value)}
            className="input text-sm py-2"
          />
        </div>
        <input
          value={actNote}
          onChange={(e) => setActNote(e.target.value)}
          placeholder="Add a note (e.g. 2L water per plant)"
          className="input text-sm"
        />
        <button
          id="log-activity-btn"
          onClick={handleAddActivity}
          className="btn-primary w-full text-sm py-2.5"
        >
          Log Activity
        </button>
      </div>

      {/* Activity log */}
      {crop.activities.length > 0 && (
        <div>
          <h3 className="font-display font-semibold text-ink mb-2">Activity Log</h3>
          <ul className="space-y-2">
            {[...crop.activities].reverse().map((a) => (
              <li key={a.id} className="flex gap-3 rounded-xl border border-sage-200 bg-white p-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-leaf-100 flex items-center justify-center text-xs font-bold text-leaf-700">
                  {a.type.slice(0, 2)}
                </div>
                <div>
                  <p className="text-sm font-semibold">{a.type}</p>
                  <p className="text-xs text-ink/50">{formatDate(a.date)}</p>
                  <p className="text-sm text-ink/70 mt-0.5">{a.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── Crop Card (list item) ────────────────────────────────────────────────────

function CropCard({ crop, onClick, onDelete }: { crop: CropRecord; onClick: () => void; onDelete: () => void }) {
  const progress = cropProgress(crop);
  const days = daysUntilHarvest(crop);
  const unresolvedDiseases = crop.diseases.filter((d) => !d.resolved).length;

  return (
    <div className="card space-y-3 animate-fade-in-up">
      <div className="flex items-start justify-between">
        <button
          onClick={onClick}
          className="flex items-center gap-3 text-left flex-1"
        >
          <span className="text-3xl">{getCropEmoji(crop.cropName)}</span>
          <div>
            <p className="font-display font-bold text-ink">{crop.cropName}</p>
            {crop.fieldSize && <p className="text-xs text-ink/50">{crop.fieldSize}</p>}
          </div>
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="text-ink/25 hover:text-rust-500 transition-colors p-1"
          title="Delete crop"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" />
          </svg>
        </button>
      </div>

      {/* Progress */}
      <div>
        <div className="flex justify-between text-xs text-ink/50 mb-1">
          <span>Progress</span>
          <span className="font-semibold">
            {days > 0 ? `${days}d to harvest` : days === 0 ? "Harvest today!" : "Harvested"}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-sage-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-leaf-600"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Status chips */}
      <div className="flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-leaf-50 border border-leaf-100 px-2.5 py-0.5 text-xs font-medium text-leaf-700">
          📅 Sown {formatDate(crop.sowingDate)}
        </span>
        {unresolvedDiseases > 0 && (
          <span className="badge-severity-high">
            ⚠️ {unresolvedDiseases} disease{unresolvedDiseases > 1 ? "s" : ""}
          </span>
        )}
        {crop.activities.length > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-sage-200 px-2.5 py-0.5 text-xs font-medium text-ink/70">
            {crop.activities.length} activities
          </span>
        )}
      </div>

      <button
        onClick={onClick}
        className="w-full rounded-xl border border-sage-200 py-2 text-xs font-semibold text-ink/60 hover:bg-leaf-50 hover:text-leaf-700 transition-colors"
      >
        View Details →
      </button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export function CropTrackerPage() {
  const [view, setView] = useState<View>("list");
  const [crops, setCrops] = useState<CropRecord[]>(getCrops());
  const [selectedId, setSelectedId] = useState<string | null>(null);

  function refresh() {
    setCrops(getCrops());
  }

  function handleDelete(id: string) {
    deleteCrop(id);
    refresh();
  }

  const selectedCrop = crops.find((c) => c.id === selectedId);

  return (
    <div className="px-5 pt-8 pb-32 max-w-sm mx-auto">
      {/* Header */}
      {view === "list" && (
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-leaf-700">Crop Tracker</h1>
            <p className="text-sm text-ink/60 mt-0.5">{crops.length} crop{crops.length !== 1 ? "s" : ""} being tracked</p>
          </div>
          <button
            id="add-crop-btn"
            onClick={() => setView("add")}
            className="flex items-center gap-1.5 rounded-xl bg-leaf-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-leaf-700 transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Crop
          </button>
        </div>
      )}

      {view === "add" && (
        <div>
          <h1 className="font-display text-2xl font-bold text-leaf-700 mb-5">Add New Crop</h1>
          <AddCropForm
            onSave={() => { refresh(); setView("list"); }}
            onCancel={() => setView("list")}
          />
        </div>
      )}

      {view === "detail" && selectedCrop && (
        <CropDetail
          crop={selectedCrop}
          onBack={() => { setView("list"); setSelectedId(null); }}
          onRefresh={() => { refresh(); setCrops(getCrops()); }}
        />
      )}

      {view === "list" && (
        <>
          {crops.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="text-6xl">🌱</div>
              <p className="font-display text-lg font-semibold text-ink/60">No crops yet</p>
              <p className="text-sm text-ink/40">Track your sowing dates, harvest schedules, and disease history.</p>
              <button
                onClick={() => setView("add")}
                className="btn-primary mx-auto px-6"
              >
                Add your first crop
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {crops.map((crop) => (
                <CropCard
                  key={crop.id}
                  crop={crop}
                  onClick={() => {
                    setSelectedId(crop.id);
                    setView("detail");
                  }}
                  onDelete={() => handleDelete(crop.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
