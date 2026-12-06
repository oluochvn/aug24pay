import { useState, type FormEvent } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  Plus,
} from "lucide-react";
import { invalidate, logout, useApi } from "../lib/useApi";
import { useCurrency } from "../lib/useCurrency";
import type {
  BillingCycle,
  Subscription,
  SubscriptionInput,
} from "../types";
import MobileNavigation from "../components/MobileNavigation";

type SubscriptionList =
  | Subscription[]
  | { subscriptions: Subscription[] };

interface SubscriptionForm {
  name: string;
  amount: string;
  billingCycle: BillingCycle;
  nextPaymentDate: string;
}

const API = "/api";
const SUBSCRIPTIONS = "/subscriptions";
const billingCycleLabels: Record<BillingCycle, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Every 3 months",
  yearly: "Yearly",
};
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
const inputClass =
  "w-full rounded border border-neutral-200 bg-[#FAFAFA] px-3 py-2.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-neutral-400 focus:bg-white";
const emptyForm = (): SubscriptionForm => ({
  name: "",
  amount: "",
  billingCycle: "monthly",
  nextPaymentDate: "",
});

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.assign("/login");
    throw new Error("Please log in to manage subscriptions.");
  }

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  const result = await response.json().catch(() => null);
  if (response.status === 401) {
    localStorage.removeItem("token");
    window.location.assign("/login");
    throw new Error("Session expired. Please log in again.");
  }
  if (!response.ok) {
    throw new Error(
      result?.message ||
        result?.error ||
        `Unable to save subscription (${response.status}).`
    );
  }
  return result as T;
}

function getSubscriptions(data: SubscriptionList | null): Subscription[] {
  if (Array.isArray(data)) return data;
  return data?.subscriptions ?? [];
}

function daysUntil(date: string): number {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  const target = Date.UTC(year, month - 1, day);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86_400_000);
}

function formatDate(date: string): string {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function monthlyEquivalent(subscription: Subscription): number {
  switch (subscription.billingCycle) {
    case "weekly":
      return (subscription.amount * 52) / 12;
    case "quarterly":
      return subscription.amount / 3;
    case "yearly":
      return subscription.amount / 12;
    default:
      return subscription.amount;
  }
}

function countdown(days: number): string {
  if (days < 0) {
    const overdueDays = Math.abs(days);
    return `Overdue by ${overdueDays} ${overdueDays === 1 ? "day" : "days"}`;
  }
  if (days === 0) return "Due today";
  return `${days} ${days === 1 ? "day" : "days"} left`;
}

export default function Subscriptions() {
  const navigate = useNavigate();
  const { currency, kesPerUsd, kesPerBtc, formatMoney, toKsh } = useCurrency();
  const {
    data,
    loading,
    error: loadError,
    update,
  } = useApi<SubscriptionList>(SUBSCRIPTIONS);
  const { data: summary } = useApi<{ user?: { username?: string } }>("/summary");
  const subscriptions = getSubscriptions(data);
  const [form, setForm] = useState<SubscriptionForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const username = summary?.user?.username || "";
  const upcoming = [...subscriptions].sort(
    (a, b) => daysUntil(a.nextPaymentDate) - daysUntil(b.nextPaymentDate)
  );
  const monthlySpend = subscriptions.reduce(
    (total, subscription) => total + monthlyEquivalent(subscription),
    0
  );
  const dueSoon = subscriptions.filter((subscription) => {
    const remaining = daysUntil(subscription.nextPaymentDate);
    return remaining >= 0 && remaining <= 7;
  }).length;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setMessage("");
    const enteredAmount = Number(form.amount);
    if (!form.name.trim()) {
      setFormError("Enter a subscription name.");
      return;
    }
    if (!Number.isFinite(enteredAmount) || enteredAmount <= 0) {
      setFormError("Enter a valid subscription cost.");
      return;
    }
    const amount = toKsh(enteredAmount);
    if (amount === null || amount <= 0) {
      setFormError("The exchange rate is unavailable. Please try again later.");
      return;
    }

    setSaving(true);
    try {
      const payload: SubscriptionInput = {
        name: form.name.trim(),
        amount,
        billingCycle: form.billingCycle,
        nextPaymentDate: form.nextPaymentDate,
      };
      const created = await request<
        Subscription | { subscription: Subscription }
      >(SUBSCRIPTIONS, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const newSubscription =
        "subscription" in created ? created.subscription : created;
      if (!newSubscription?._id) {
        throw new Error("The server did not return the saved subscription.");
      }
      update([...subscriptions, newSubscription]);
      invalidate("/summary");
      setForm(emptyForm());
      setMessage("Subscription added.");
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "Session expired. Please log in again."
      ) {
        navigate("/login", { replace: true });
        return;
      }
      setFormError(
        error instanceof Error ? error.message : "Unable to save subscription."
      );
    } finally {
      setSaving(false);
    }
  };

  const updateForm = <K extends keyof SubscriptionForm>(
    key: K,
    value: SubscriptionForm[K]
  ) => setForm((current) => ({ ...current, [key]: value }));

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
          <button type="button" onClick={logout} className={sideLink({ isActive: false })}>
            <LogOut size={18} />
            Log out
          </button>
          <div className="mt-3 flex items-center gap-3 rounded border border-neutral-200 bg-white p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#1c1c1d] text-xs font-medium text-white">
              {username ? username.charAt(0).toUpperCase() : "U"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{username || "Your account"}</p>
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
          <h1 className="text-2xl font-semibold">Subscriptions</h1>
          <p className="text-sm text-gray-500">
            Keep an eye on recurring payments and upcoming renewal dates.
          </p>
        </div>

        <div className="m-3 mt-5 grid grid-cols-1 gap-3 sm:m-4 sm:grid-cols-3 md:m-8 md:mt-6 md:gap-6">
          <div className={card}>
            <p className="text-sm text-gray-500">Tracked subscriptions</p>
            <p className="mt-1 text-2xl font-semibold">
              {loading ? "..." : subscriptions.length}
            </p>
          </div>
          <div className={card}>
            <p className="text-sm text-gray-500">Estimated monthly spend</p>
            <p className="mt-1 break-words text-xl font-semibold sm:text-2xl">
              {loading ? "..." : formatMoney(monthlySpend)}
            </p>
          </div>
          <div className={card}>
            <p className="text-sm text-gray-500">Due in the next 7 days</p>
            <p className="mt-1 text-2xl font-semibold">
              {loading ? "..." : dueSoon}
            </p>
          </div>
        </div>

        <div className="mx-3 space-y-4 sm:mx-4 md:mx-8 md:space-y-6">
          <section className={card}>
            <div className="flex items-center gap-2">
              <Plus size={18} />
              <h2 className="text-sm font-semibold">Add a subscription</h2>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Add its recurring cost and the next date you expect to be charged.
            </p>
            <form onSubmit={submit} className="mt-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="subscriptionName"
                    className="mb-1.5 block text-xs font-medium text-gray-600"
                  >
                    Subscription name
                  </label>
                  <input
                    id="subscriptionName"
                    type="text"
                    required
                    maxLength={100}
                    value={form.name}
                    onChange={(event) => updateForm("name", event.target.value)}
                    placeholder="e.g. Music streaming"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="subscriptionAmount"
                    className="mb-1.5 block text-xs font-medium text-gray-600"
                  >
                    Cost ({currency})
                  </label>
                  <input
                    id="subscriptionAmount"
                    type="number"
                    required
                    min={currency === "BTC" ? "0.00000001" : "0.01"}
                    step="any"
                    value={form.amount}
                    onChange={(event) => updateForm("amount", event.target.value)}
                    placeholder="e.g. 9.99"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label
                    htmlFor="billingCycle"
                    className="mb-1.5 block text-xs font-medium text-gray-600"
                  >
                    Billing cycle
                  </label>
                  <select
                    id="billingCycle"
                    value={form.billingCycle}
                    onChange={(event) =>
                      updateForm("billingCycle", event.target.value as BillingCycle)
                    }
                    className={inputClass}
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Every 3 months</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="nextPaymentDate"
                    className="mb-1.5 block text-xs font-medium text-gray-600"
                  >
                    Next payment date
                  </label>
                  <input
                    id="nextPaymentDate"
                    type="date"
                    required
                    value={form.nextPaymentDate}
                    onChange={(event) =>
                      updateForm("nextPaymentDate", event.target.value)
                    }
                    className={inputClass}
                  />
                </div>
              </div>
              {formError && (
                <p role="alert" className="mt-3 text-sm text-gray-700">
                  {formError}
                </p>
              )}
              {message && (
                <p role="status" className="mt-3 text-sm text-gray-700">
                  {message}
                </p>
              )}
              <button
                type="submit"
                disabled={
                  saving ||
                  (currency === "USD" && kesPerUsd === null) ||
                  (currency === "BTC" && kesPerBtc === null)
                }
                className="mt-4 rounded bg-[#111827] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#292a2d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Add subscription"}
              </button>
            </form>
          </section>

          <section className={card}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Your subscriptions</h2>
                <p className="mt-1 text-xs text-gray-500">
                  {subscriptions.length}{" "}
                  {subscriptions.length === 1 ? "subscription" : "subscriptions"}
                </p>
              </div>
              <CalendarDays size={18} className="text-gray-500" />
            </div>
            {loading ? (
              <p className="mt-4 text-sm text-gray-500">Loading subscriptions...</p>
            ) : loadError ? (
              <p role="alert" className="mt-4 text-sm text-gray-700">
                Unable to load subscriptions: {loadError}
              </p>
            ) : subscriptions.length === 0 ? (
              <p className="mt-4 text-sm text-gray-500">
                No subscriptions yet. Add one above to start tracking renewal dates.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-neutral-100">
                {upcoming.map((subscription) => {
                  const remaining = daysUntil(subscription.nextPaymentDate);
                  return (
                    <li
                      key={subscription._id}
                      className="flex flex-col gap-3 py-4 first:pt-1 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{subscription.name}</p>
                        <p className="mt-1 text-xs text-gray-500">
                          {billingCycleLabels[subscription.billingCycle]}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <div className="text-left sm:text-right">
                          <p className="text-sm font-medium">{formatDate(subscription.nextPaymentDate)}</p>
                          <p
                            className={`mt-1 text-xs ${
                              remaining <= 7
                                ? "font-medium text-gray-700"
                                : "text-gray-500"
                            }`}
                          >
                            {countdown(remaining)}
                          </p>
                        </div>
                        <p className="min-w-20 text-right text-sm font-semibold">
                          {formatMoney(subscription.amount)}
                        </p>
                      </div>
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
