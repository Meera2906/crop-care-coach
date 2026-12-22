import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { BrandMark, PhoneIcon, ScanIcon, ShieldAlertIcon } from "../components/Icons";

type Tab = "reviews" | "calls" | "users";

interface AdminOverview {
  users: number;
  farmers: number;
  diagnoses: number;
  lowConfidenceDiagnoses: number;
  diaryEntries: number;
  calls: number;
  liveExpertCalls: number;
  pendingCalls: number;
}

interface AdminUser {
  id: string;
  name: string;
  phone: string;
  preferredLanguage: string;
  role: "FARMER" | "EXPERT" | "ADMIN";
  createdAt: string;
  _count: { diagnoses: number; diaryEntries: number; callLogs: number };
}

interface AdminDiagnosis {
  id: string;
  crop: string;
  condition: string;
  confidence: number;
  lowConfidence: boolean;
  createdAt: string;
  user: { id: string; name: string; phone: string; preferredLanguage: string };
}

interface AdminCall {
  id: string;
  type: "AUTOMATED_ADVISORY" | "LIVE_EXPERT";
  status: "QUEUED" | "IN_PROGRESS" | "COMPLETED" | "FAILED";
  language: string;
  simulated: boolean;
  transcript?: string | null;
  createdAt: string;
  user: { id: string; name: string; phone: string; preferredLanguage: string };
  diagnosis?: {
    id: string;
    crop: string;
    condition: string;
    confidence: number;
    lowConfidence: boolean;
  } | null;
}

const CALL_STATUS_BADGE: Record<AdminCall["status"], string> = {
  QUEUED: "badge-stage",
  IN_PROGRESS: "badge-severity-medium",
  COMPLETED: "badge-severity-low",
  FAILED: "badge-severity-high",
};

export function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("reviews");
  const [lowConfOnly, setLowConfOnly] = useState(false);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [diagnoses, setDiagnoses] = useState<AdminDiagnosis[]>([]);
  const [calls, setCalls] = useState<AdminCall[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingCallId, setUpdatingCallId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ovRes, diagRes, callRes, userRes] = await Promise.all([
        api.get<AdminOverview>("/api/admin/overview"),
        api.get<AdminDiagnosis[]>(`/api/admin/diagnoses${lowConfOnly ? "?lowConfidence=true" : ""}`),
        api.get<AdminCall[]>("/api/admin/calls"),
        api.get<AdminUser[]>("/api/admin/users"),
      ]);
      setOverview(ovRes.data);
      setDiagnoses(diagRes.data);
      setCalls(callRes.data);
      setUsers(userRes.data);
    } catch {
      setError("Could not load admin data. Verify your admin session.");
    } finally {
      setLoading(false);
    }
  }, [lowConfOnly]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleStatusChange(callId: string, status: AdminCall["status"]) {
    setUpdatingCallId(callId);
    try {
      const { data } = await api.patch<AdminCall>(`/api/admin/calls/${callId}/status`, { status });
      setCalls((prev) => prev.map((c) => (c.id === callId ? data : c)));
    } catch {
      setError("Could not update call status.");
    } finally {
      setUpdatingCallId(null);
    }
  }

  function handleLogout() {
    logout();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-paper">
      {/* Compact top bar — mobile-first, stretches cleanly on laptop */}
      <header className="sticky top-0 z-20 bg-white border-b border-sage-200">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark size={24} />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-ink truncate leading-none">
                Crop Care Coach
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-leaf-700 mt-0.5">
                Admin Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center rounded-lg border border-sage-200 px-3 py-1.5 text-xs font-medium text-ink/75 hover:bg-sage-50"
            >
              Farmer app
            </Link>
            <button
              onClick={loadAll}
              disabled={loading}
              className="rounded-lg border border-sage-200 px-3 py-1.5 text-xs font-medium text-ink/75 hover:bg-sage-50 disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-rust-200 bg-rust-100/60 px-3 py-1.5 text-xs font-semibold text-rust-600 hover:bg-rust-100"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-5 sm:py-7 space-y-5 animate-fade-in-up">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-ink">
              Operations Overview
            </h1>
            <p className="text-xs text-ink/55 mt-0.5">
              Signed in as {user?.name} ({user?.phone})
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rust-200 bg-rust-100 px-4 py-3 text-xs font-medium text-rust-700">
            {error}
          </div>
        )}

        {/* Mobile-first 2x2 KPI grid -> 4 columns on laptop */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard label="Farmers" value={overview?.farmers} sub={`${overview?.users ?? 0} total accounts`} />
          <KpiCard label="Leaf Scans" value={overview?.diagnoses} sub={`${overview?.diaryEntries ?? 0} diary notes`} />
          <KpiCard
            label="Needs Review"
            value={overview?.lowConfidenceDiagnoses}
            sub="Low-confidence (<55%)"
            highlight={(overview?.lowConfidenceDiagnoses ?? 0) > 0}
          />
          <KpiCard label="Expert Calls" value={overview?.liveExpertCalls} sub={`${overview?.calls ?? 0} total calls`} />
        </div>

        {/* Tab strip */}
        <div className="flex items-center justify-between gap-3 flex-wrap border-b border-sage-200">
          <div className="flex gap-1" role="tablist" aria-label="Admin sections">
            {(
              [
                { id: "reviews", label: "Leaf Scans", count: diagnoses.length },
                { id: "calls", label: "Calls", count: calls.length },
                { id: "users", label: "Users", count: users.length },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2.5 text-xs sm:text-sm font-display font-semibold border-b-2 transition-colors ${
                  tab === t.id
                    ? "border-leaf-600 text-leaf-700"
                    : "border-transparent text-ink/50 hover:text-ink"
                }`}
              >
                {t.label}
                <span className="ml-1.5 text-[11px] font-medium text-ink/40 tabular-nums">
                  {t.count}
                </span>
              </button>
            ))}
          </div>

          {tab === "reviews" && (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink/70 pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={lowConfOnly}
                onChange={(e) => setLowConfOnly(e.target.checked)}
                className="accent-leaf-600"
              />
              Low-confidence only
            </label>
          )}
        </div>

        {/* TAB 1: Leaf Scans / Review Queue */}
        {tab === "reviews" && (
          <section className="space-y-3">
            {loading ? (
              <div className="space-y-2.5">
                <div className="skeleton h-16 w-full" />
                <div className="skeleton h-16 w-full" />
              </div>
            ) : diagnoses.length === 0 ? (
              <EmptyState icon={<ScanIcon size={20} />} text="No diagnoses match this filter." />
            ) : (
              <>
                {/* Mobile stacked cards */}
                <div className="space-y-2.5 md:hidden">
                  {diagnoses.map((d) => (
                    <div key={d.id} className="card space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-ink">
                            {d.crop} — {d.condition}
                          </p>
                          <p className="text-xs text-ink/55">
                            {d.user.name} · {d.user.phone}
                          </p>
                        </div>
                        <span className={d.lowConfidence ? "badge-severity-high" : "badge-severity-low"}>
                          {Math.round(d.confidence * 100)}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-ink/45">
                        <span>{d.lowConfidence ? "Needs expert review" : "Above threshold"}</span>
                        <span className="tabular-nums">
                          {new Date(d.createdAt).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Laptop table */}
                <div className="hidden md:block card p-0 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-sage-50 border-b border-sage-200 text-[11px] uppercase tracking-wider text-ink/55">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Farmer</th>
                        <th className="px-4 py-3 font-semibold">Crop / Condition</th>
                        <th className="px-4 py-3 font-semibold">Confidence</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sage-200">
                      {diagnoses.map((d) => (
                        <tr key={d.id} className="hover:bg-sage-50/50">
                          <td className="px-4 py-3">
                            <p className="font-medium text-ink">{d.user.name}</p>
                            <p className="text-xs text-ink/50 tabular-nums">{d.user.phone}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-medium text-ink">{d.crop}</span>
                            <span className="text-ink/55"> — {d.condition}</span>
                          </td>
                          <td className="px-4 py-3 font-semibold tabular-nums">
                            {Math.round(d.confidence * 100)}%
                          </td>
                          <td className="px-4 py-3">
                            <span className={d.lowConfidence ? "badge-severity-high" : "badge-severity-low"}>
                              {d.lowConfidence ? "Review" : "Normal"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-ink/55 tabular-nums">
                            {new Date(d.createdAt).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB 2: Calls */}
        {tab === "calls" && (
          <section className="space-y-3">
            {loading ? (
              <div className="space-y-2.5">
                <div className="skeleton h-20 w-full" />
                <div className="skeleton h-20 w-full" />
              </div>
            ) : calls.length === 0 ? (
              <EmptyState icon={<PhoneIcon size={20} />} text="No call logs recorded yet." />
            ) : (
              <div className="space-y-3">
                {calls.map((c) => (
                  <div key={c.id} className="card space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-display text-sm font-semibold text-ink">
                            {c.type === "LIVE_EXPERT" ? "Live expert call" : "Automated advisory"}
                          </p>
                          <span className={CALL_STATUS_BADGE[c.status]}>{c.status}</span>
                          {c.simulated && <span className="badge-severity-medium">Simulated</span>}
                        </div>
                        <p className="text-xs text-ink/55 mt-0.5">
                          {c.user.name} · {c.user.phone}
                          {c.diagnosis ? ` · ${c.diagnosis.crop} (${c.diagnosis.condition})` : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label className="sr-only" htmlFor={`status-${c.id}`}>
                          Update call status
                        </label>
                        <select
                          id={`status-${c.id}`}
                          value={c.status}
                          disabled={updatingCallId === c.id}
                          onChange={(e) =>
                            handleStatusChange(c.id, e.target.value as AdminCall["status"])
                          }
                          className="input py-1.5 text-xs w-auto"
                        >
                          <option value="QUEUED">QUEUED</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="FAILED">FAILED</option>
                        </select>
                      </div>
                    </div>

                    {c.transcript && (
                      <p className="rounded-lg bg-sage-50 border border-sage-200 px-3 py-2 text-xs text-ink/75">
                        {c.transcript}
                      </p>
                    )}

                    <p className="text-[11px] text-ink/45 tabular-nums">
                      {new Date(c.createdAt).toLocaleString("en-IN")} · Lang: {c.language.toUpperCase()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: Users */}
        {tab === "users" && (
          <section className="space-y-3">
            {loading ? (
              <div className="skeleton h-20 w-full" />
            ) : users.length === 0 ? (
              <EmptyState icon={<ShieldAlertIcon size={20} />} text="No users found." />
            ) : (
              <>
                <div className="space-y-2.5 md:hidden">
                  {users.map((u) => (
                    <div key={u.id} className="card space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-ink">{u.name}</p>
                        <span className={u.role === "ADMIN" ? "badge-severity-medium" : "badge-stage"}>
                          {u.role}
                        </span>
                      </div>
                      <p className="text-xs text-ink/55 tabular-nums">
                        {u.phone} · {u.preferredLanguage.toUpperCase()}
                      </p>
                      <p className="text-[11px] text-ink/45 tabular-nums">
                        {u._count.diagnoses} scans · {u._count.diaryEntries} notes · {u._count.callLogs} calls
                      </p>
                    </div>
                  ))}
                </div>

                <div className="hidden md:block card p-0 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-sage-50 border-b border-sage-200 text-[11px] uppercase tracking-wider text-ink/55">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Name</th>
                        <th className="px-4 py-3 font-semibold">Phone</th>
                        <th className="px-4 py-3 font-semibold">Role</th>
                        <th className="px-4 py-3 font-semibold">Lang</th>
                        <th className="px-4 py-3 font-semibold">Activity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sage-200">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-sage-50/50">
                          <td className="px-4 py-3 font-medium text-ink">{u.name}</td>
                          <td className="px-4 py-3 text-ink/70 tabular-nums">{u.phone}</td>
                          <td className="px-4 py-3">
                            <span className={u.role === "ADMIN" ? "badge-severity-medium" : "badge-stage"}>
                              {u.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs uppercase text-ink/60">
                            {u.preferredLanguage}
                          </td>
                          <td className="px-4 py-3 text-xs text-ink/60 tabular-nums">
                            {u._count.diagnoses} scans · {u._count.diaryEntries} notes · {u._count.callLogs} calls
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  highlight = false,
}: {
  label: string;
  value?: number;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div className={`card ${highlight ? "border-rust-200 bg-rust-100/30" : ""}`}>
      <p className="section-label">{label}</p>
      {value === undefined ? (
        <div className="skeleton h-7 w-12 mt-2" />
      ) : (
        <p
          className={`font-display text-2xl font-bold tabular-nums mt-1 ${
            highlight ? "text-rust-600" : "text-ink"
          }`}
        >
          {value}
        </p>
      )}
      <p className="text-[11px] text-ink/50 mt-0.5">{sub}</p>
    </div>
  );
}

function EmptyState({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="card text-center py-10 px-4">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-sage-50 text-ink/50 mb-2">
        {icon}
      </div>
      <p className="text-sm text-ink/60">{text}</p>
    </div>
  );
}
