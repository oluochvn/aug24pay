import { useState, type FormEvent } from "react";
import { NavLink } from "react-router-dom";
import {
  LogOut,
  LayoutDashboard,
  ArrowLeftRight,
  PiggyBank,
  BarChart3,
  CalendarDays,
} from "lucide-react";
import { useApi, invalidate, logout } from "../lib/useApi";
import { useCurrency } from "../lib/useCurrency";
import MobileNavigation from "../components/MobileNavigation";

interface Goal {
  _id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
}
interface Summary {
  user?: { username?: string };
}
const API_URL = "/api";
const menu = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, logo: "/dashboard.svg" },
  { label: "Transactions", to: "/transactions", icon: ArrowLeftRight, logo: "/transaction.svg" },
  { label: "Savings", to: "/savings", icon: PiggyBank, logo: "/save1.svg" },
  { label: "Subscriptions", to: "/subscriptions", icon: CalendarDays },
  { label: "Reports", to: "/reports", icon: BarChart3, logo: "/report.svg" },
];
const sideLink = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded px-3 py-2.5 text-sm transition-colors ${
    isActive
      ? "bg-white font-medium text-[#111827] shadow-sm"
      : "text-gray-500 hover:bg-white/60"
  }`;
const card = "rounded border border-neutral-200 bg-white p-4";
async function apiRequest<T>(
  endpoint: string,
  method = "GET",
  body?: unknown
): Promise<T> {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (response.status === 401) {
    localStorage.removeItem("token");
    window.location.href = "/login";
    throw new Error("Session expired. Please log in again.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      result?.message ||
        result?.error ||
        "Something went wrong. Please try again."
    );
  }
  return result as T;
}
export default function Savings() {
  const {
    currency,
    kesPerUsd,
    kesPerBtc,
    formatMoney,
    toKsh,
    fromKsh,
  } = useCurrency();
  const { data, loading, error, update } = useApi<Goal[]>("/goals");
  const { data: summary } = useApi<Summary>("/summary");
  const username = summary?.user?.username || "";
  const goals = data ?? [];
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [depositId, setDepositId] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const totalSaved = goals.reduce(
    (total, goal) => total + Number(goal.savedAmount || 0),
    0
  );
  const totalTarget = goals.reduce(
    (total, goal) => total + Number(goal.targetAmount || 0),
    0
  );
  const remaining = Math.max(totalTarget - totalSaved, 0);
  const overallProgress =
    totalTarget > 0
      ? Math.min((totalSaved / totalTarget) * 100, 100)
      : 0;
  const resetForm = () => {
    setName("");
    setTargetAmount("");
    setEditingId(null);
    setFormError("");
  };
  const refreshSummary = async () => {
    await invalidate("/summary");
  };
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");
    setMessage("");
    const enteredAmount = Number(targetAmount);
    if (!name.trim()) {
      setFormError("Enter a savings goal name.");
      return;
    }
    if (!Number.isFinite(enteredAmount) || enteredAmount <= 0) {
      setFormError("Enter a valid target amount.");
      return;
    }
    const amount = toKsh(enteredAmount);
    if (amount === null) {
      setFormError("The exchange rate is unavailable. Please try again later.");
      return;
    }
    if (amount < 1) {
      setFormError("The target amount must be at least KSH 1.");
      return;
    }
    setBusy(true);
    try {
      if (editingId) {
        const updatedGoal = await apiRequest<Goal>(
          `/goals/${editingId}`,
          "PUT",
          {
            name: name.trim(),
            targetAmount: amount,
          }
        );
        update(
          goals.map((goal) =>
            goal._id === editingId ? { ...goal, ...updatedGoal } : goal
          )
        );
        setMessage("Goal updated.");
      } else {
        const newGoal = await apiRequest<Goal>("/goals", "POST", {
          name: name.trim(),
          targetAmount: amount,
        });
        update([...goals, newGoal]);
        setMessage("Savings goal created.");
      }
      resetForm();
      await refreshSummary();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to save goal."
      );
    } finally {
      setBusy(false);
    }
  };
  const handleEdit = (goal: Goal) => {
    setEditingId(goal._id);
    setName(goal.name);
    const displayAmount = fromKsh(goal.targetAmount);
    setTargetAmount(
      currency === "KSH"
        ? String(goal.targetAmount)
        : displayAmount?.toFixed(currency === "BTC" ? 8 : 2) ?? ""
    );
    setFormError("");
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const handleDeposit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!depositId) return;
    const enteredAmount = Number(depositAmount);
    if (!Number.isFinite(enteredAmount) || enteredAmount <= 0) {
      setFormError("Enter a valid deposit amount.");
      return;
    }
    const amount = toKsh(enteredAmount);
    if (amount === null || amount <= 0) {
      setFormError("The exchange rate is unavailable or the amount is too small.");
      return;
    }
    const selectedGoal = goals.find((goal) => goal._id === depositId);
    if (!selectedGoal) return;
    setBusy(true);
    setFormError("");
    setMessage("");
    try {
      const updatedGoal = await apiRequest<Goal>(
        `/goals/${depositId}/deposit`,
        "PATCH",
        { amount }
      );
      update(
        goals.map((goal) =>
          goal._id === depositId ? { ...goal, ...updatedGoal } : goal
        )
      );
      setDepositId(null);
      setDepositAmount("");
      setMessage("Deposit added.");
      await refreshSummary();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to add deposit."
      );
    } finally {
      setBusy(false);
    }
  };
  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this savings goal?"
    );
    if (!confirmed) return;
    setBusy(true);
    setFormError("");
    setMessage("");
    try {
      await apiRequest(`/goals/${id}`, "DELETE");
      update(goals.filter((goal) => goal._id !== id));
      if (editingId === id) resetForm();
      if (depositId === id) {
        setDepositId(null);
        setDepositAmount("");
      }
      setMessage("Savings goal deleted.");
      await refreshSummary();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to delete goal."
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="dashboard min-h-screen bg-white text-[#111827] lg:flex">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-neutral-200 p-4 pt-10 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <NavLink to="/dashboard" className="flex items-center gap-2 px-1">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-black">
            <img src="/pay.svg" alt="" className="h-5 w-5 object-contain invert" />
          </div>
          <span className="text-sm font-semibold">paytrack</span>
        </NavLink>
        <nav className="mt-8 space-y-1 border-b-2 border-white/10">
          {menu.map(({ label, to, icon: Icon, logo }) => (
            <NavLink key={to} to={to} className={sideLink}>
              {logo ? (
                <img src={logo} alt="" className="h-[18px] w-[18px] object-contain" />
              ) : (
                <Icon size={18} />
              )}
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-1">
          <button
            type="button"
            onClick={logout}
            className={sideLink({ isActive: false })}
          >
            <LogOut size={18} />
            Log out
          </button>
          <div className="mt-3 flex items-center gap-3 rounded border border-neutral-200 bg-white p-3">
            <div
              title={username}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#1c1c1d] text-xs font-medium text-white"
            >
              {username ? username.charAt(0).toUpperCase() : "U"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {username || "Your account"}
              </p>
              <p className="text-xs text-gray-500">Personal account</p>
            </div>
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1 p-2 pb-6 sm:p-4">
        <div className="mx-3 mt-3 flex items-center gap-2 sm:mx-4 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-[#1c1c1d]">
            <img src="/pay.svg" alt="" className="h-5 w-5 object-contain invert" />
          </div>
          <span className="text-sm font-semibold">paytrack</span>
        </div>
        <MobileNavigation items={menu} />
        <div className="mx-3 mt-6 sm:mx-4 md:mx-8">
          <h1 className="text-2xl font-semibold">Savings</h1>
          <p className="text-sm text-gray-500">
            Keep track of what you're putting aside
          </p>
        </div>
        <div className="m-3 mt-5 grid grid-cols-2 gap-3 sm:m-4 sm:mt-6 md:m-8 md:mt-6 md:grid-cols-3 md:gap-6">
          <div className={`col-span-2 md:col-span-1 ${card}`}>
            <p className="text-sm text-gray-500">Total saved</p>
            <p className="mt-1 break-words text-xl font-semibold sm:text-2xl">
              {loading ? "..." : formatMoney(totalSaved)}
            </p>
          </div>
          <div className={card}>
            <p className="text-sm text-gray-500">Target amount</p>
            <p className="mt-1 break-words text-lg font-semibold sm:text-2xl">
              {loading ? "..." : formatMoney(totalTarget)}
            </p>
          </div>
          <div className={card}>
            <p className="text-sm text-gray-500">Still to save</p>
            <p className="mt-1 break-words text-lg font-semibold sm:text-2xl">
              {loading ? "..." : formatMoney(remaining)}
            </p>
          </div>
        </div>
        <div className="mx-3 space-y-4 sm:mx-4 md:mx-8 md:space-y-6">
          <section className={card}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Overall progress</p>
                <p className="text-xs text-gray-500">
                  Your progress across all savings goals
                </p>
              </div>
              <span className="text-sm font-semibold tabular-nums">
                {overallProgress.toFixed(0)}%
              </span>
            </div>
            <div className="mt-3 h-2 w-full rounded bg-neutral-200">
              <div
                className="h-2 rounded bg-[#111827] transition-all"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-xs text-gray-500">
              <span>{formatMoney(totalSaved)} saved</span>
              <span>{formatMoney(totalTarget)} target</span>
            </div>
          </section>
          <section className={card}>
            <p className="text-sm font-semibold">
              {editingId ? "Edit savings goal" : "Create a savings goal"}
            </p>
            <p className="text-xs text-gray-500">
              {editingId
                ? "Update the details of your goal."
                : "Give your savings a clear target."}
            </p>
            <form onSubmit={handleSubmit} className="mt-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="goalName"
                    className="mb-1.5 block text-xs font-medium text-gray-600"
                  >
                    Goal name
                  </label>
                  <input
                    id="goalName"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. New laptop"
                    className="w-full rounded border border-neutral-200 bg-[#FAFAFA] px-3 py-2.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-neutral-400 focus:bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="targetAmount"
                    className="mb-1.5 block text-xs font-medium text-gray-600"
                  >
                    Target amount ({currency})
                  </label>
                  <input
                    id="targetAmount"
                    type="number"
                    min={currency === "BTC" ? "0.00000001" : "0.01"}
                    step={currency === "BTC" ? "0.00000001" : "0.01"}
                    disabled={
                      (currency === "USD" && kesPerUsd === null) ||
                      (currency === "BTC" && kesPerBtc === null)
                    }
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    placeholder="e.g. 50000"
                    className="w-full rounded border border-neutral-200 bg-[#FAFAFA] px-3 py-2.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-neutral-400 focus:bg-white"
                  />
                </div>
              </div>
              {formError && depositId === null && (
                <p className="mt-3 text-xs text-gray-400">{formError}</p>
              )}
              {message && (
                <p className="mt-3 text-xs text-gray-700">{message}</p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded bg-[#111827] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#292a2d] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy
                    ? "Please wait..."
                    : editingId
                      ? "Save changes"
                      : "Create goal"}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded border border-neutral-200 bg-white px-5 py-2.5 text-sm text-gray-600 transition hover:bg-neutral-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>
          <section className={card}>
            <p className="text-sm font-semibold">Your savings goals</p>
            <p className="text-xs text-gray-500">
              {goals.length} {goals.length === 1 ? "goal" : "goals"}
            </p>
            {loading ? (
              <p className="mt-3 text-sm text-gray-500">
                Loading your savings...
              </p>
            ) : error ? (
              <p className="mt-3 text-sm text-gray-500">
                Unable to load your savings goals. Please refresh and try
                again.
              </p>
            ) : goals.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">
                No goals yet. Create your first one above to start tracking
                your savings.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-neutral-100">
                {goals.map((goal) => {
                  const saved = Number(goal.savedAmount || 0);
                  const target = Number(goal.targetAmount || 0);
                  const progress =
                    target > 0 ? Math.min((saved / target) * 100, 100) : 0;
                  const goalRemaining = Math.max(target - saved, 0);
                  const completed = progress >= 100;
                  return (
                    <li key={goal._id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-medium">
                              {goal.name}
                            </span>
                            {completed && (
                              <span className="rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-[#111827]">
                                Completed
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                            {formatMoney(saved)} of {formatMoney(target)}
                          </p>
                          <div className="mt-2 h-2 w-full rounded bg-neutral-200">
                            <div
                              className="h-2 rounded bg-[#111827] transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-gray-500">
                            <span>{progress.toFixed(0)}% complete</span>
                            <span>
                              {completed
                                ? "Target reached"
                                : `${formatMoney(goalRemaining)} to go`}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setDepositId(goal._id);
                              setDepositAmount("");
                              setFormError("");
                              setMessage("");
                            }}
                            className="rounded bg-[#111827] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#292a2d]"
                          >
                            Add money
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEdit(goal)}
                            className="rounded border border-neutral-200 px-3 py-2 text-xs text-gray-600 transition hover:bg-neutral-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(goal._id)}
                            disabled={busy}
                            className="rounded border border-neutral-200 px-3 py-2 text-xs text-gray-500 transition hover:bg-neutral-50 hover:text-gray-200 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      {depositId === goal._id && (
                        <form
                          onSubmit={handleDeposit}
                          className="mt-4 border-t border-neutral-100 pt-4"
                        >
                          <label
                            htmlFor={`deposit-${goal._id}`}
                            className="mb-1.5 block text-xs font-medium text-gray-600"
                          >
                            Deposit amount ({currency})
                          </label>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              id={`deposit-${goal._id}`}
                              type="number"
                              min={currency === "BTC" ? "0.00000001" : "0.01"}
                              step={currency === "BTC" ? "0.00000001" : "0.01"}
                              disabled={
                                (currency === "USD" && kesPerUsd === null) ||
                                (currency === "BTC" && kesPerBtc === null)
                              }
                              value={depositAmount}
                              onChange={(e) =>
                                setDepositAmount(e.target.value)
                              }
                              placeholder="Enter amount"
                              className="w-full rounded border border-neutral-200 bg-[#FAFAFA] px-3 py-2.5 text-sm outline-none focus:border-neutral-500 focus:bg-white sm:max-w-xs"
                            />
                            <button
                              type="submit"
                              disabled={busy}
                              className="rounded bg-[#111827] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#292a2d] disabled:opacity-50"
                            >
                              {busy ? "Adding..." : "Confirm deposit"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDepositId(null);
                                setDepositAmount("");
                                setFormError("");
                              }}
                              className="rounded border border-neutral-200 px-4 py-2.5 text-sm text-gray-600 hover:bg-neutral-50"
                            >
                              Cancel
                            </button>
                          </div>
                          {formError && (
                            <p className="mt-2 text-xs text-gray-400">
                              {formError}
                            </p>
                          )}
                        </form>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}