import { useEffect, useMemo, useState } from "react";
import {
  ACTIVITY_TYPES,
  CROP_HARVEST_DAYS,
  CROP_NAMES,
  addActivity,
  addCrop,
  addDisease,
  cropProgress,
  daysUntilHarvest,
  deleteCrop,
  getCrops,
  resolveDisease,
} from "../lib/cropStorage";
import { CheckIcon, PlusIcon, SproutIcon } from "../components/Icons";
import type { CropActivity, CropDisease, CropRecord } from "../types";

type View = "list" | "detail" | "add";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getGrowthStage(progress: number): {
  label: string;
  color: string;
  badgeClass: string;
} {
  if (progress >= 90) return { label: "Harvest Ready", color: "#b8801e", badgeClass: "badge-severity-medium" };
  if (progress >= 60) return { label: "Flowering", color: "#1f4d35", badgeClass: "badge-severity-low" };
  if (progress >= 25) return { label: "Vegetative", color: "#3d6b4d", badgeClass: "badge-severity-low" };
  return { label: "Seedling", color: "#296b8c", badgeClass: "badge-stage" };
}

function daysElapsed(crop: CropRecord): number {
  const start = new Date(crop.sowingDate).getTime();
  return Math.max(0, Math.round((Date.now() - start) / 86400000));
}

// ─── SVG Data Visualization Components ───────────────────────────────────────

function ProgressRing({
  percent,
  size = 96,
  stroke = 9,
  color = "#1f4d35",
  label,
  sublabel,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
  sublabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#e2dfd5"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-lg font-bold text-ink tabular-nums leading-none">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && (
          <span className="text-[10px] font-medium text-ink/50 mt-0.5">{sublabel}</span>
        )}
      </div>
    </div>
  );
}

function StageDistributionChart({ crops }: { crops: CropRecord[] }) {
  const buckets = useMemo(() => {
    const map = [
      { label: "Seedling", color: "#296b8c", count: 0 },
      { label: "Vegetative", color: "#3d6b4d", count: 0 },
      { label: "Flowering", color: "#1f4d35", count: 0 },
      { label: "Harvest Ready", color: "#b8801e", count: 0 },
    ];
    for (const c of crops) {
      const stage = getGrowthStage(cropProgress(c)).label;
      const b = map.find((x) => x.label === stage);
      if (b) b.count += 1;
    }
    return map;
  }, [crops]);

  const total = Math.max(1, crops.length);
  const size = 104;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  let running = 0;

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-sm font-bold text-ink">Growth Stage Mix</h2>
          <p className="text-[11px] text-ink/50">Distribution across crop cycle</p>
        </div>
        <span className="section-label tabular-nums">{crops.length} total</span>
      </div>

      <div className="flex items-center gap-5">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eceae2" strokeWidth={stroke} />
            {buckets.map((b) => {
              if (b.count === 0) return null;
              const seg = (b.count / total) * circ;
              const dashOffset = -running;
              running += seg;
              return (
                <circle
                  key={b.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={b.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${seg} ${circ - seg}`}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-base font-bold text-ink tabular-nums leading-none">
              {crops.length}
            </span>
            <span className="text-[9px] font-medium uppercase tracking-wider text-ink/45 mt-0.5">
              plots
            </span>
          </div>
        </div>

        <ul className="flex-1 space-y-2">
          {buckets.map((b) => {
            const pct = crops.length ? Math.round((b.count / crops.length) * 100) : 0;
            return (
              <li key={b.label} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: b.color }} />
                  <span className="text-ink/80 truncate">{b.label}</span>
                </div>
                <span className="font-display font-semibold text-ink tabular-nums shrink-0">
                  {b.count} <span className="text-[10px] font-normal text-ink/45">({pct}%)</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function ActivityBreakdownChart({ activities }: { activities: CropActivity[] }) {
  const rows = useMemo(() => {
    const counts = new Map<CropActivity["type"], number>();
    for (const t of ACTIVITY_TYPES) counts.set(t, 0);
    for (const a of activities) counts.set(a.type, (counts.get(a.type) ?? 0) + 1);
    return ACTIVITY_TYPES.map((type) => ({ type, count: counts.get(type) ?? 0 }));
  }, [activities]);

  const max = Math.max(1, ...rows.map((r) => r.count));

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-sm font-bold text-ink">Activity Breakdown</h2>
          <p className="text-[11px] text-ink/50">Logged field operations by type</p>
        </div>
        <span className="section-label tabular-nums">{activities.length} logs</span>
      </div>

      <div className="space-y-2.5">
        {rows.map((r) => {
          const widthPct = r.count === 0 ? 0 : Math.max(8, Math.round((r.count / max) * 100));
          return (
            <div key={r.type} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink/75 font-medium">{r.type}</span>
                <span className="font-display font-semibold text-ink tabular-nums">{r.count}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-sage-50 border border-sage-200/70 overflow-hidden">
                <div
                  className="h-full rounded-full bg-leaf-600 transition-all duration-500"
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Add Crop Form ───────────────────────────────────────────────────────────

function AddCropForm({ onSave, onCancel }: { onSave: () => void; onCancel: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const defaultHarvest = new Date(Date.now() + 120 * 86400000).toISOString().slice(0, 10);

  const [cropName, setCropName] = useState("");
  const [customName, setCustomName] = useState("");
  const [fieldSize, setFieldSize] = useState("");
  const [sowingDate, setSowingDate] = useState(today);
  const [expectedHarvest, setExpectedHarvest] = useState(defaultHarvest);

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
    addCrop({ cropName: name, fieldSize: fieldSize.trim(), sowingDate, expectedHarvest });
    onSave();
  }

  return (
    <div className="card p-5 space-y-4 animate-fade-in-up">
      <div className="border-b border-sage-200 pb-3">
        <h2 className="font-display text-base font-bold text-ink">Add crop plot</h2>
        <p className="text-xs text-ink/55 mt-0.5">
          Harvest estimate auto-fills from standard crop cycle duration.
        </p>
      </div>

      <div>
        <label className="block text-xs font-semibold text-ink/70 mb-1.5" htmlFor="crop-name-select">
          Crop name *
        </label>
        <select
          id="crop-name-select"
          value={cropName}
          onChange={(e) => setCropName(e.target.value)}
          className="input"
        >
          <option value="">Select crop...</option>
          {CROP_NAMES.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
          <option value="__custom">Other (enter name)</option>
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
        <label className="block text-xs font-semibold text-ink/70 mb-1.5" htmlFor="field-size-input">
          Plot area (optional)
        </label>
        <input
          id="field-size-input"
          value={fieldSize}
          onChange={(e) => setFieldSize(e.target.value)}
          placeholder="e.g. 2 acres"
          className="input"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-ink/70 mb-1.5" htmlFor="sowing-date">
            Sowing date *
          </label>
          <input
            id="sowing-date"
            type="date"
            value={sowingDate}
            onChange={(e) => setSowingDate(e.target.value)}
            className="input tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-ink/70 mb-1.5" htmlFor="harvest-date">
            Expected harvest *
          </label>
          <input
            id="harvest-date"
            type="date"
            value={expectedHarvest}
            onChange={(e) => setExpectedHarvest(e.target.value)}
            className="input tabular-nums"
          />
        </div>
      </div>

      <div className="flex gap-2.5 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary flex-1">
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!cropName || (cropName === "__custom" && !customName.trim())}
          className="btn-primary flex-1"
        >
          Save plot
        </button>
      </div>
    </div>
  );
}

// ─── Detail Analytics View ───────────────────────────────────────────────────

function CropDetailView({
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
  const [showActForm, setShowActForm] = useState(false);

  const [disName, setDisName] = useState("");
  const [disSeverity, setDisSeverity] = useState<CropDisease["severity"]>("Medium");
  const [showDisForm, setShowDisForm] = useState(false);

  const progress = cropProgress(crop);
  const daysLeft = daysUntilHarvest(crop);
  const elapsed = daysElapsed(crop);
  const stage = getGrowthStage(progress);
  const openIssues = crop.diseases.filter((d) => !d.resolved).length;

  function handleAddActivity() {
    if (!actNote.trim()) return;
    addActivity(crop.id, {
      date: new Date().toISOString().slice(0, 10),
      type: actType,
      note: actNote.trim(),
    });
    setActNote("");
    setShowActForm(false);
    onRefresh();
  }

  function handleAddDisease() {
    if (!disName.trim()) return;
    addDisease(crop.id, {
      date: new Date().toISOString().slice(0, 10),
      name: disName.trim(),
      severity: disSeverity,
      resolved: false,
    });
    setDisName("");
    setShowDisForm(false);
    onRefresh();
  }

  function handleDelete() {
    deleteCrop(crop.id);
    onBack();
  }

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/70 hover:text-leaf-700"
        >
          ← All crops
        </button>
        <button
          type="button"
          onClick={handleDelete}
          className="rounded-lg border border-rust-200 bg-rust-100/60 px-3 py-1.5 text-xs font-semibold text-rust-600 hover:bg-rust-100"
        >
          Delete plot
        </button>
      </div>

      {/* Growth cycle hero */}
      <div className="card p-5 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="flex items-center gap-4">
          <ProgressRing
            percent={progress}
            size={92}
            stroke={9}
            color={stage.color}
            sublabel="cycle"
          />
          <div>
            <span className={stage.badgeClass}>{stage.label}</span>
            <h2 className="font-display text-2xl font-bold text-ink mt-1">{crop.cropName}</h2>
            <p className="text-xs text-ink/55 mt-0.5">
              {crop.fieldSize ? `${crop.fieldSize} · ` : ""}Sown {formatDate(crop.sowingDate)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:ml-auto sm:w-72">
          <div className="rounded-xl bg-sage-50 border border-sage-200 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-ink/50">Elapsed</p>
            <p className="font-display text-base font-bold text-ink tabular-nums mt-0.5">{elapsed}d</p>
          </div>
          <div className="rounded-xl bg-sage-50 border border-sage-200 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-ink/50">Harvest</p>
            <p className="font-display text-base font-bold text-ink tabular-nums mt-0.5">
              {daysLeft >= 0 ? `${daysLeft}d` : "Due"}
            </p>
          </div>
          <div
            className={`rounded-xl border px-3 py-2 ${
              openIssues > 0
                ? "bg-rust-100/60 border-rust-200"
                : "bg-leaf-50 border-leaf-100"
            }`}
          >
            <p className="text-[10px] uppercase tracking-wider text-ink/50">Issues</p>
            <p
              className={`font-display text-base font-bold tabular-nums mt-0.5 ${
                openIssues > 0 ? "text-rust-600" : "text-leaf-700"
              }`}
            >
              {openIssues}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ActivityBreakdownChart activities={crop.activities} />

        {/* Disease Log */}
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-ink">Issue &amp; Disease Log</h3>
              <p className="text-[11px] text-ink/50">Track symptoms until resolved</p>
            </div>
            <button
              type="button"
              onClick={() => setShowDisForm((v) => !v)}
              className="btn-secondary py-1.5 px-2.5 text-[11px]"
            >
              <PlusIcon size={13} />
              <span>Log issue</span>
            </button>
          </div>

          {showDisForm && (
            <div className="rounded-xl bg-sage-50 border border-sage-200 p-3 space-y-2.5">
              <input
                value={disName}
                onChange={(e) => setDisName(e.target.value)}
                placeholder="Symptom or disease name"
                className="input py-2 text-xs"
              />
              <div className="flex gap-2">
                <select
                  value={disSeverity}
                  onChange={(e) => setDisSeverity(e.target.value as CropDisease["severity"])}
                  className="input py-2 text-xs flex-1"
                >
                  <option value="Low">Low severity</option>
                  <option value="Medium">Medium severity</option>
                  <option value="High">High severity</option>
                </select>
                <button type="button" onClick={handleAddDisease} className="btn-primary py-2 px-4 text-xs">
                  Add
                </button>
              </div>
            </div>
          )}

          {crop.diseases.length === 0 ? (
            <p className="text-xs text-ink/50 py-4 text-center">No issues recorded for this plot.</p>
          ) : (
            <ul className="space-y-2">
              {crop.diseases.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-sage-200 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className={`text-xs font-semibold truncate ${d.resolved ? "line-through text-ink/45" : "text-ink"}`}>
                      {d.name}
                    </p>
                    <p className="text-[11px] text-ink/45 tabular-nums">{formatDate(d.date)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={
                        d.severity === "High"
                          ? "badge-severity-high"
                          : d.severity === "Medium"
                          ? "badge-severity-medium"
                          : "badge-severity-low"
                      }
                    >
                      {d.severity}
                    </span>
                    {!d.resolved && (
                      <button
                        type="button"
                        onClick={() => {
                          resolveDisease(crop.id, d.id);
                          onRefresh();
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-leaf-200 bg-leaf-50 px-2 py-1 text-[10px] font-semibold text-leaf-700 hover:bg-leaf-100"
                      >
                        <CheckIcon size={11} />
                        Resolve
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Activity timeline */}
      <div className="card space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-bold text-ink">Activity Timeline</h3>
            <p className="text-[11px] text-ink/50">Chronological log for this crop</p>
          </div>
          <button
            type="button"
            onClick={() => setShowActForm((v) => !v)}
            className="btn-primary py-1.5 px-3 text-xs"
          >
            <PlusIcon size={13} />
            <span>Log activity</span>
          </button>
        </div>

        {showActForm && (
          <div className="rounded-xl bg-sage-50 border border-sage-200 p-3 space-y-2.5">
            <select
              value={actType}
              onChange={(e) => setActType(e.target.value as CropActivity["type"])}
              className="input py-2 text-xs"
            >
              {ACTIVITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              value={actNote}
              onChange={(e) => setActNote(e.target.value)}
              placeholder="Short note (e.g. Drip irrigation 45 min)"
              className="input py-2 text-xs"
            />
            <button type="button" onClick={handleAddActivity} className="btn-primary w-full py-2 text-xs">
              Save activity
            </button>
          </div>
        )}

        {crop.activities.length === 0 ? (
          <p className="text-xs text-ink/50 py-6 text-center">No activities logged yet.</p>
        ) : (
          <ol className="relative border-l border-sage-200 ml-2 space-y-4 pl-4">
            {[...crop.activities].reverse().map((a) => (
              <li key={a.id} className="relative">
                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-leaf-600 ring-4 ring-white" />
                <div className="flex items-center justify-between gap-2">
                  <span className="badge-stage">{a.type}</span>
                  <span className="text-[11px] text-ink/45 tabular-nums">{formatDate(a.date)}</span>
                </div>
                <p className="text-xs text-ink/80 mt-1 leading-relaxed">{a.note}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

// ─── Main Analytics Page ─────────────────────────────────────────────────────

export function CropTrackerPage() {
  const [crops, setCrops] = useState<CropRecord[]>([]);
  const [view, setView] = useState<View>("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  function reload() {
    setCrops(getCrops());
  }

  useEffect(() => {
    reload();
  }, []);

  const selectedCrop = crops.find((c) => c.id === selectedId) ?? null;

  const analytics = useMemo(() => {
    const avgProgress = crops.length
      ? Math.round(crops.reduce((sum, c) => sum + cropProgress(c), 0) / crops.length)
      : 0;
    const allActivities = crops.flatMap((c) => c.activities);
    const openIssues = crops.reduce(
      (sum, c) => sum + c.diseases.filter((d) => !d.resolved).length,
      0
    );
    const nextHarvest = crops
      .map((c) => ({ name: c.cropName, days: daysUntilHarvest(c) }))
      .filter((c) => c.days >= 0)
      .sort((a, b) => a.days - b.days)[0];

    return { avgProgress, allActivities, openIssues, nextHarvest };
  }, [crops]);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-5 lg:pt-8 pb-32 lg:pb-12 space-y-5 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Crop Analytics</h1>
          <p className="text-xs text-ink/55 mt-0.5">
            Growth progress, field operations, and issue tracking · Stored locally
          </p>
        </div>
        {view === "list" && (
          <button
            id="add-crop-btn"
            type="button"
            onClick={() => setView("add")}
            className="btn-primary py-2.5 px-3.5 text-xs shrink-0"
          >
            <PlusIcon size={15} />
            <span>Add plot</span>
          </button>
        )}
      </div>

      {view === "add" && (
        <AddCropForm
          onSave={() => {
            reload();
            setView("list");
          }}
          onCancel={() => setView("list")}
        />
      )}

      {view === "detail" && selectedCrop && (
        <CropDetailView
          crop={selectedCrop}
          onBack={() => {
            reload();
            setView("list");
          }}
          onRefresh={reload}
        />
      )}

      {view === "list" && (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="card">
              <p className="section-label">Active Plots</p>
              <p className="font-display text-2xl font-bold text-ink tabular-nums mt-1">
                {crops.length}
              </p>
              <p className="text-[11px] text-ink/50 mt-0.5">Tracked seasons</p>
            </div>
            <div className="card">
              <p className="section-label">Avg. Cycle</p>
              <p className="font-display text-2xl font-bold text-leaf-700 tabular-nums mt-1">
                {analytics.avgProgress}%
              </p>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-sage-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-leaf-600"
                  style={{ width: `${analytics.avgProgress}%` }}
                />
              </div>
            </div>
            <div className="card">
              <p className="section-label">Next Harvest</p>
              <p className="font-display text-2xl font-bold text-ink tabular-nums mt-1">
                {analytics.nextHarvest ? `${analytics.nextHarvest.days}d` : "—"}
              </p>
              <p className="text-[11px] text-ink/50 truncate mt-0.5">
                {analytics.nextHarvest ? analytics.nextHarvest.name : "No upcoming dates"}
              </p>
            </div>
            <div
              className={`card ${
                analytics.openIssues > 0 ? "border-rust-200 bg-rust-100/35" : ""
              }`}
            >
              <p className="section-label">Open Issues</p>
              <p
                className={`font-display text-2xl font-bold tabular-nums mt-1 ${
                  analytics.openIssues > 0 ? "text-rust-600" : "text-ink"
                }`}
              >
                {analytics.openIssues}
              </p>
              <p className="text-[11px] text-ink/50 mt-0.5">Unresolved alerts</p>
            </div>
          </div>

          {crops.length === 0 ? (
            <div className="card text-center py-12 px-6">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-leaf-50 text-leaf-700 mb-3">
                <SproutIcon size={22} />
              </div>
              <p className="font-display text-base font-bold text-ink">No crop plots yet</p>
              <p className="text-xs text-ink/55 mt-1 max-w-xs mx-auto leading-relaxed">
                Add your first plot to unlock growth-stage analytics, harvest countdowns, and field activity charts.
              </p>
              <button
                type="button"
                onClick={() => setView("add")}
                className="btn-primary mt-5 py-2.5 text-xs"
              >
                <PlusIcon size={15} />
                <span>Add your first plot</span>
              </button>
            </div>
          ) : (
            <>
              {/* Analytics Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <StageDistributionChart crops={crops} />
                <ActivityBreakdownChart activities={analytics.allActivities} />
              </div>

              {/* Plot Portfolio List */}
              <section className="space-y-3">
                <h2 className="section-label px-0.5">Crop Portfolio</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {crops.map((crop) => {
                    const pct = cropProgress(crop);
                    const daysLeft = daysUntilHarvest(crop);
                    const stage = getGrowthStage(pct);
                    const unresolved = crop.diseases.filter((d) => !d.resolved).length;
                    return (
                      <button
                        key={crop.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(crop.id);
                          setView("detail");
                        }}
                        className="card text-left hover:border-leaf-400 transition-all space-y-3 active:scale-[0.99]"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-display text-base font-bold text-ink truncate">
                                {crop.cropName}
                              </h3>
                              <span className={stage.badgeClass}>{stage.label}</span>
                            </div>
                            <p className="text-xs text-ink/55 mt-0.5">
                              {crop.fieldSize ? `${crop.fieldSize} · ` : ""}
                              {daysLeft >= 0 ? `${daysLeft}d to harvest` : "Harvest due"}
                            </p>
                          </div>
                          <span className="font-display text-lg font-bold text-leaf-700 tabular-nums shrink-0">
                            {pct}%
                          </span>
                        </div>

                        <div className="h-2 w-full rounded-full bg-sage-50 border border-sage-200/70 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, background: stage.color }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-ink/50 tabular-nums">
                          <span>
                            {formatDate(crop.sowingDate)} → {formatDate(crop.expectedHarvest)}
                          </span>
                          <div className="flex items-center gap-2">
                            <span>{crop.activities.length} logs</span>
                            {unresolved > 0 && (
                              <span className="badge-severity-high">{unresolved} open</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
