import { type FormEvent, useState } from "react";
import { AlertCircle, Loader2, Lock, ShieldCheck, User } from "lucide-react";
import { api, ApiError } from "../api/client";
import type { AdminLoginResponse } from "../types/portal";

interface AdminLoginProps {
  onLoginSuccess: (data: AdminLoginResponse) => void;
}

export function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError("Please enter both username and password.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const response = await api.adminLogin(username.trim(), password);
      onLoginSuccess(response);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to log in. Check server connection."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="card-shadow rounded-2xl border border-orange-100 bg-white p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="saffron-gradient mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-md shadow-orange-500/20">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B]">
            Admin Panel Login
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            आपले राहुल साहेब कार्यालयीन व्यवस्थापन कक्ष
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin_username"
              className="mb-1.5 block text-sm font-semibold text-[#1E293B]"
            >
              Username
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="admin_username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-3.5 pl-10 text-sm outline-none transition focus:border-[#FF6F00] focus:bg-white focus:ring-2 focus:ring-[#FF6F00]/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin_password"
              className="mb-1.5 block text-sm font-semibold text-[#1E293B]"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="admin_password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-3.5 pl-10 text-sm outline-none transition focus:border-[#FF6F00] focus:bg-white focus:ring-2 focus:ring-[#FF6F00]/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="saffron-gradient flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md shadow-orange-500/20 transition hover:brightness-105 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
