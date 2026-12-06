
import { useState, useEffect, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { clearCache } from "../lib/useApi";

const API = "/api";

const inputClass =
  "w-full rounded border border-neutral-200 bg-[#FAFAFA] px-3.5 py-3 text-sm text-[#111827] outline-none transition placeholder:text-gray-400 focus:border-neutral-500 focus:bg-white focus:ring-4 focus:ring-neutral-900/10";

export default function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get("token");
    if (token) {
      localStorage.setItem("token", token);
      clearCache();
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
      navigate("/dashboard", { replace: true });
    }
    const query = new URLSearchParams(window.location.search);
    if (query.get("error") === "google_auth_failed") {
      setError("Google login failed. Please try again.");
    }
  }, [navigate]);
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          data?.message ||
            data?.error ||
            "Invalid email or password. Please check and try again."
        );
        return;
      }
      if (!data?.token) {
        setError("Login succeeded but no authentication token was returned.");
        return;
      }
      localStorage.setItem("token", data.token);
      clearCache();
      navigate("/dashboard", { replace: true });
    } catch (err: unknown) {
      localStorage.removeItem("token");
      clearCache();
      setError(
        err instanceof Error && err.name !== "TypeError"
          ? err.message
          : "Could not reach the server. Please check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  };
  return (
    <div
      className="auth-login relative min-h-screen w-full overflow-hidden bg-[#F2F2F2] text-[#111827]"
    >
      <header className="relative flex items-center gap-2 px-6 py-5 sm:px-10">
        <div className="flex h-9 w-9 items-center justify-center rounded bg-black/70">
          <img src="/pay.svg" alt="" className="h-5 w-5 object-contain invert" />
        </div>
        <span className="text-sm font-semibold">paytrack</span>
      </header>
      <main className="relative  flex justify-center px-4 pb-10 pt-6 sm:pt-12">
        <div className="w-full max-w-md rounded border border-neutral-200 bg-white p-6  sm:p-8">
          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              Welcome back
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Log in to your paytrack account
            </p>
          </div>
          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded border border-neutral-200 bg-neutral-100 px-3.5 py-3 text-sm text-gray-400"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-gray-600">
                Email
              </label>
              <input
                required
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className={inputClass}
              />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-medium text-gray-600">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="text-xs text-[#111827] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  required
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-[#111827]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded bg-[#111827] py-3 text-sm font-medium text-white transition-colors hover:bg-[#292a2d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Logging in..." : "Log in"}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-gray-500">
            Don't have an account?{" "}
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="font-medium text-[#111827] hover:underline"
            >
              Sign up
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
