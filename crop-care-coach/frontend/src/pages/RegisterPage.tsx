import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { useAuth } from "../lib/auth";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "ta", label: "தமிழ் (Tamil)" },
];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("en");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await register({ name, phone, password, preferredLanguage });
      navigate("/");
    } catch (err) {
      setError(
        isAxiosError(err) ? err.response?.data?.error ?? "Registration failed" : "Registration failed"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center px-6 py-12 max-w-sm mx-auto">
      <h1 className="font-display text-2xl font-bold text-leaf-700 mb-1">Create your account</h1>
      <p className="text-ink/70 mb-8">Get expert help for your crops, in your language.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="block text-sm font-semibold text-ink/80 mb-1">Full name</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="input" />
        </label>

        <label className="block">
          <span className="block text-sm font-semibold text-ink/80 mb-1">Phone number</span>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="input"
            placeholder="9876543210"
          />
        </label>

        <label className="block">
          <span className="block text-sm font-semibold text-ink/80 mb-1">Password</span>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input"
          />
        </label>

        <div>
          <span className="block text-sm font-semibold text-ink/80 mb-2">Preferred language</span>
          <div className="grid grid-cols-3 gap-2">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setPreferredLanguage(lang.code)}
                className={`rounded-xl border-2 py-2 text-sm font-semibold transition-colors ${
                  preferredLanguage === lang.code
                    ? "border-leaf-600 bg-leaf-50 text-leaf-700"
                    : "border-sage-200 text-ink/60"
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-rust-600 text-sm">{error}</p>}

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink/70">
        Already have an account?{" "}
        <Link to="/login" className="text-leaf-600 font-semibold">
          Log in
        </Link>
      </p>
    </div>
  );
}
