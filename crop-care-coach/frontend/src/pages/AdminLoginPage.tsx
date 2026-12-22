import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { api, clearToken, setToken } from "../lib/api";
import { useAuth } from "../lib/auth";
import { BrandMark, ShieldAlertIcon } from "../components/Icons";
import type { AuthResponse } from "../types";

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { login, logout } = useAuth();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { data } = await api.post<AuthResponse>("/api/auth/login", { phone, password });
      if (data.user.role !== "ADMIN") {
        clearToken();
        logout();
        setError("This account does not have administrator access.");
        return;
      }
      setToken(data.token);
      // Hydrate AuthContext consistently with the same verified credentials.
      await login(phone, password);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(
        isAxiosError(err) ? (err.response?.data?.error ?? "Sign in failed") : "Sign in failed"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-6">
          <BrandMark size={28} />
          <div>
            <p className="font-display text-sm font-bold text-ink leading-none">Crop Care Coach</p>
            <p className="text-[11px] font-medium text-ink/50 mt-0.5">Operations &amp; Admin Console</p>
          </div>
        </div>

        <div className="card p-5 sm:p-6 space-y-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-leaf-50 border border-leaf-100 px-2 py-0.5 text-[11px] font-semibold text-leaf-700">
              <ShieldAlertIcon size={13} />
              <span>Restricted access</span>
            </div>
            <h1 className="font-display text-xl font-bold text-ink pt-1">Admin sign in</h1>
            <p className="text-xs text-ink/55 leading-relaxed">
              Review flagged leaf scans, manage expert call queues, and inspect platform usage.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="block text-xs font-semibold text-ink/75 mb-1.5">Admin phone</span>
              <input
                type="tel"
                required
                autoComplete="username"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Registered admin number"
                className="input"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-ink/75 mb-1.5">Password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="input"
              />
            </label>

            {error && (
              <div className="rounded-lg border border-rust-200 bg-rust-100 px-3 py-2 text-xs font-medium text-rust-700">
                {error}
              </div>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? "Verifying..." : "Sign in to console"}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-ink/55">
          Farmer account?{" "}
          <Link to="/login" className="font-semibold text-leaf-700 hover:underline">
            Go to farmer login
          </Link>
        </p>
      </div>
    </div>
  );
}
