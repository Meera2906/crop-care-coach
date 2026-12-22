import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { isAxiosError } from "axios";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(phone, password);
      navigate("/");
    } catch (err) {
      setError(
        isAxiosError(err) ? err.response?.data?.error ?? "Login failed" : "Login failed"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center px-6 py-12 max-w-sm mx-auto">
      <h1 className="font-display text-2xl font-bold text-leaf-700 mb-1">Crop Care Coach</h1>
      <p className="text-ink/70 mb-8">Log in to check on your crops.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Phone number">
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="input"
            placeholder="9876543210"
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
          />
        </Field>

        {error && <p className="text-rust-600 text-sm">{error}</p>}

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink/70">
        New here?{" "}
        <Link to="/register" className="text-leaf-600 font-semibold">
          Create an account
        </Link>
      </p>
      <p className="mt-4 text-center text-xs text-ink/45">
        Operations team?{" "}
        <Link to="/admin/login" className="font-semibold text-ink/65 hover:text-leaf-700 hover:underline">
          Admin console
        </Link>
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-ink/80 mb-1">{label}</span>
      {children}
    </label>
  );
}
