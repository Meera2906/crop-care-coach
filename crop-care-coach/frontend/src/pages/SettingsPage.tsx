import { useState } from "react";
import { useAuth } from "../lib/auth";
import { getCrops } from "../lib/cropStorage";

export function SettingsPage() {
  const { user, logout } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [language, setLanguage] = useState("English");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    
    // Simulate API call to update profile
    // Note: The backend endpoint `PUT /api/auth/me` should be implemented to persist this.
    await new Promise((resolve) => setTimeout(resolve, 800));
    
    // In a real implementation, we would update the `user` context here
    // with the returned data from the API.
    
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  function handleDownloadData() {
    const data = {
      profile: { name, phone, language, id: user?.id },
      crops: getCrops(),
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
    <div className="px-5 pt-8 pb-32 max-w-sm mx-auto animate-fade-in-up">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-leaf-700">Settings</h1>
        <p className="text-sm text-ink/60 mt-0.5">Manage your profile and farm data</p>
      </div>

      <div className="card space-y-4 mb-6">
        <h2 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2">Profile Information</h2>
        
        <div>
          <label className="block text-xs font-semibold text-ink/60 mb-1.5">Full Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink/60 mb-1.5">Phone Number</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="input text-sm"
            type="tel"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink/60 mb-1.5">Preferred Language</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="input text-sm py-2.5"
          >
            <option value="English">English</option>
            <option value="Hindi">Hindi (हिंदी)</option>
            <option value="Telugu">Telugu (తెలుగు)</option>
            <option value="Marathi">Marathi (मराठी)</option>
          </select>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary w-full text-sm mt-2"
        >
          {saving ? "Saving..." : "Save Profile"}
        </button>
        {saved && <p className="text-leaf-600 text-xs text-center font-semibold mt-2">✅ Profile saved successfully!</p>}
      </div>

      <div className="card space-y-3 mb-6">
        <h2 className="font-display font-bold text-lg text-ink border-b border-sage-200 pb-2">Data & Privacy</h2>
        <p className="text-sm text-ink/70 leading-relaxed mb-2">
          You can download a copy of all your farming data, including your crop tracker history, activities, and disease logs.
        </p>
        <button
          onClick={handleDownloadData}
          className="btn-secondary w-full text-sm"
        >
          📥 Download My Data
        </button>
      </div>

      <div className="card space-y-3">
        <h2 className="font-display font-bold text-lg text-rust-600 border-b border-rust-100 pb-2">Account</h2>
        <button
          onClick={logout}
          className="w-full rounded-xl border border-rust-200 py-3 text-sm font-semibold text-rust-600 hover:bg-rust-50 transition-colors"
        >
          Log Out
        </button>
      </div>
    </div>
  );
}
