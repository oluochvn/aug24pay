import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle } from "lucide-react";

const inputClass =
  "w-full border border-[#292a2d] bg-[#1c1c1d] px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-[#6b6f76] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-900/10";

const labelClass = "mb-1.5 block text-xs font-medium text-[#e2e3e5]";
export default function Register() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match. Please check and try again");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: name,
          email,
          password,
        }),
      });
      let data: any = null;
      try {
        data = await res.json();
      } catch {
      }
      if (!res.ok) {
        const message =
          data?.message || data?.error || "Registration failed. Please try again.";
        setError(message);
        return;
      }
      navigate("/login");
    } catch (err) {
      setError("Could not reach the server. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div
      className="auth-register min-h-screen w-full bg-[#09090A] text-white"
    >
      <header className="flex items-center gap-2 px-6 py-5 sm:px-10">
        <div className="flex h-9 w-9 items-center justify-center bg-[#1c1c1d]">
          <img src="/pay.svg" alt="" className="h-5 w-5 object-contain invert" />
        </div>
        <span className="text-sm font-semibold">paytrack</span>
      </header>
      <main className="flex justify-center px-4 pb-10 pt-2 sm:pt-6">
        <div className="w-full max-w-md border border-[#212224] bg-[#121213] p-6 sm:p-8">
          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-[#97979a]">
              Sign up to get started with paytrack
            </p>
          </div>
          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 border border-neutral-200 bg-neutral-100 px-3.5 py-3 text-sm text-gray-400"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="name" className={labelClass}>
                Username
              </label>
              <input
                required
                id="name"
                type="text"
                autoComplete="username"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter Username"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="email" className={labelClass}>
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
              <label htmlFor="password" className={labelClass}>
                Password
              </label>
              <div className="relative">
                <input
                  required
                  minLength={6}
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-[#6b6f76]">
                At least 6 characters
              </p>
            </div>
            <div>
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm password
              </label>
              <div className="relative">
                <input
                  required
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-white"
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#111827] py-3 text-sm font-medium text-[#f5f5f5] transition-colors hover:bg-[#292a2d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Sign up"}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-[#97979a]">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="font-medium text-gray-500 hover:text-white hover:underline"
            >
              Log in
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}