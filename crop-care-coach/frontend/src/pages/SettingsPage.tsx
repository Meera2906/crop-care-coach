import { useAuth } from "../lib/auth";
import { getCrops } from "../lib/cropStorage";

export function SettingsPage() {
  const { user, logout } = useAuth();

  function handleDownloadData() {
    const data = {
      profile: {
        id: user?.id,
        name: user?.name,
        phone: user?.phone,
        role: user?.role,
      },
      localCrops: getCrops(),
      exportDate: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crop_care_coach_data_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 pt-5 lg:pt-8 pb-32 lg:pb-12 space-y-5 animate-fade-in-up">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Account</h1>
        <p className="text-xs text-ink/55 mt-0.5">
          View your account details, export local data, or sign out.
        </p>
      </div>

      <div className="card space-y-4">
        <div className="flex items-center justify-between border-b border-sage-200 pb-3">
          <h2 className="font-display text-base font-bold text-ink">Profile Information</h2>
          <span className="badge-stage">{user?.role ?? "FARMER"}</span>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-sage-50 border border-sage-200/70 px-3.5 py-2.5">
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink/50">
              Full Name
            </dt>
            <dd className="font-medium text-ink mt-0.5">{user?.name ?? "—"}</dd>
          </div>
          <div className="rounded-xl bg-sage-50 border border-sage-200/70 px-3.5 py-2.5">
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink/50">
              Phone Number
            </dt>
            <dd className="font-medium text-ink tabular-nums mt-0.5">{user?.phone ?? "—"}</dd>
          </div>
        </dl>

        <div className="rounded-xl border border-gold-300 bg-amber-100/60 px-3.5 py-2.5 text-xs text-gold-600 leading-relaxed">
          Profile editing is not yet connected to a backend endpoint (<code>PATCH /api/auth/me</code>). Displayed values reflect your saved account record.
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="font-display text-base font-bold text-ink border-b border-sage-200 pb-2.5">
          Data &amp; Privacy
        </h2>
        <p className="text-xs text-ink/65 leading-relaxed">
          Download a JSON copy of your basic account profile (no passwords or tokens) and locally stored Crop Tracker records.
        </p>
        <button type="button" onClick={handleDownloadData} className="btn-secondary w-full py-2.5 text-xs">
          Download My Data (JSON)
        </button>
      </div>

      <div className="card space-y-3">
        <h2 className="font-display text-base font-bold text-rust-600 border-b border-rust-100 pb-2.5">
          Session
        </h2>
        <button
          type="button"
          onClick={logout}
          className="w-full rounded-full border border-rust-200 bg-rust-100/50 py-2.5 text-xs font-semibold text-rust-600 hover:bg-rust-100 transition-colors"
        >
          Log Out
        </button>
      </div>
    </div>
  );
}
