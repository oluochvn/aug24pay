import { NavLink } from "react-router-dom";
import {
  LogOut,
  LayoutDashboard,
  ArrowLeftRight,
  PiggyBank,
  BarChart3,
  CalendarDays,
  Moon,
  Sun,
} from "lucide-react";
import { logout, useApi } from "../lib/useApi";
import { useCurrency } from "../lib/useCurrency";
import MobileNavigation from "../components/MobileNavigation";
import BrandLogo from "../components/BrandLogo";
interface Transaction {
  _id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  note?: string;
  date: string;
}
interface Goal {
  _id: string;
  name: string;
  savedAmount: number;
  targetAmount: number;
}
interface Summary {
  user?: { username?: string };
  balance: number;
  income: number;
  expenses: number;
  recentTransactions: Transaction[];
  goals: Goal[];
}
const day = (d: string) =>
  new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "short" });

const menu = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
  { label: "Transactions", to: "/transactions", icon: ArrowLeftRight },
  { label: "Savings", to: "/savings", icon: PiggyBank },
  { label: "Subscriptions", to: "/subscriptions", icon: CalendarDays },
  { label: "Reports", to: "/reports", icon: BarChart3 },
];
const sideLink = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors ${
    isActive
      ? "bg-[#111827] font-medium text-white"
      : "text-gray-500 hover:bg-neutral-100"
  }`;
const card = "rounded-md border border-neutral-200 bg-white p-4";
function Dashboard({
  theme,
  onToggleTheme,
}: {
  theme: "light" | "dark";
  onToggleTheme: () => void;
}) {
  const { data, loading, error } = useApi<Summary>("/summary");
  const {
    currency,
    setCurrency,
    kesPerUsd,
    kesPerBtc,
    rateUpdatedAt,
    btcRateUpdatedAt,
    rateLoading,
    rateError,
    btcRateLoading,
    btcRateError,
    formatMoney,
  } = useCurrency();
  const username = data?.user?.username || "";
  return (
    <div className="dashboard min-h-screen bg-white text-[#111827] lg:flex">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-neutral-200 px-5 py-8 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <NavLink to="/dashboard" className="flex items-center gap-2 px-1">
          <BrandLogo className="h-7 w-7" />
          <span className="text-sm font-semibold">paytrack</span>
        </NavLink>
        <nav className="mt-10 space-y-1">
          {menu.map(({ label, to, icon: Icon }) => (
            <NavLink key={to} to={to} className={sideLink}>
              <Icon size={18} />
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
          <BrandLogo className="h-7 w-7" />
          <span className="text-sm font-semibold">paytrack</span>
        </div>
        <MobileNavigation items={menu} />
        {error && !data && (
          <div className={`mx-3 mt-6 text-sm text-gray-500 sm:mx-4 md:mx-8 md:mt-8 ${card}`}>
            {error}
          </div>
        )}

        {(!error || data) && (
          <>
            <div className="mx-3 mt-5 flex flex-wrap items-center justify-between gap-3 sm:mx-4 md:mx-8">
              <div>
                <h1 className="text-xl font-semibold">Dashboard</h1>
                {username && (
                  <p className="mt-0.5 text-xs text-gray-500">{username}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  id="summary-currency"
                  aria-label="Currency"
                  title={
                    currency === "KSH"
                      ? "KSH"
                      : currency === "USD"
                        ? rateError
                          ? `Exchange rate unavailable: ${rateError}`
                          : rateLoading
                            ? "Loading exchange rate"
                            : `1 USD = ${kesPerUsd?.toLocaleString("en-KE")} KSH${
                                rateUpdatedAt ? ` · Updated ${rateUpdatedAt}` : ""
                              }`
                        : btcRateError
                          ? `Bitcoin price unavailable: ${btcRateError}`
                          : btcRateLoading
                            ? "Loading Bitcoin price"
                            : `1 BTC = ${kesPerBtc?.toLocaleString("en-KE")} KSH${
                                btcRateUpdatedAt
                                  ? ` · Updated ${btcRateUpdatedAt}`
                                  : ""
                              }`
                  }
                  value={currency}
                  onChange={(event) => {
                    const selected = event.target.value;
                    setCurrency(
                      selected === "USD"
                        ? "USD"
                        : selected === "BTC"
                          ? "BTC"
                          : "KSH"
                    );
                  }}
                  className="rounded border border-neutral-200 bg-white px-3 py-1.5 text-sm"
                >
                  <option value="KSH">KSH</option>
                  <option value="USD" disabled={kesPerUsd === null}>
                    USD
                  </option>
                  <option value="BTC" disabled={kesPerBtc === null}>
                    BTC
                  </option>
                </select>
                <button
                  type="button"
                  className="theme-toggle-inline"
                  aria-pressed={theme === "dark"}
                  aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                  title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                  onClick={onToggleTheme}
                >
                  {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                </button>
              </div>
            </div>
            <div className="m-3 mt-4 grid grid-cols-1 gap-2 sm:m-4 sm:grid-cols-3 sm:gap-3 md:m-8 md:mt-5">
              <div className={card}>
                <p className="text-xs text-gray-500">Total balance</p>
                <p className="mt-2 break-words text-lg font-semibold sm:text-xl">
                  {loading ? "..." : formatMoney(data?.balance)}
                </p>
              </div>
              <div className={card}>
                <p className="text-xs text-gray-500">Income</p>
                <p className="mt-2 break-words text-lg font-semibold sm:text-xl">
                  {loading ? "..." : formatMoney(data?.income)}
                </p>
              </div>
              <div className={card}>
                <p className="text-xs text-gray-500">Expenses</p>
                <p className="mt-2 break-words text-lg font-semibold sm:text-xl">
                  {loading ? "..." : formatMoney(data?.expenses)}
                </p>
              </div>
            </div>
            <div className="mx-3 grid gap-3 sm:mx-4 md:mx-8 md:grid-cols-12">
              <section className={`${card} md:col-span-7`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">Recent transactions</h2>
                    <p className="mt-1 text-xs text-gray-500">
                      Your latest account activity
                    </p>
                  </div>
                  <NavLink
                    to="/transactions"
                    className="text-sm font-medium text-gray-500 hover:text-gray-200 hover:underline"
                  >
                    View all
                  </NavLink>
                </div>
                {!loading && data?.recentTransactions.length === 0 ? (
                  <div className="mt-4 border-t border-neutral-100 pt-4">
                    <p className="text-sm text-gray-500">
                      No transactions yet.
                    </p>
                    <NavLink
                      to="/transactions"
                      className="mt-2 inline-block text-sm font-medium text-gray-500 hover:text-gray-200 hover:underline"
                    >
                      Add your first transaction
                    </NavLink>
                  </div>
                ) : (
                  <ul className="mt-3 divide-y divide-neutral-100">
                    {data?.recentTransactions.map((t) => (
                      <li
                        key={t._id}
                        className="flex items-center justify-between gap-4 py-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {t.category}
                          </p>
                          <p className="mt-1 truncate text-xs text-gray-500">
                            {t.note ? `${t.note} · ` : ""}
                            {day(t.date)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p
                            className={`text-sm font-semibold ${
                              t.type === "income"
                                ? "text-[#111827]"
                                : "text-gray-400"
                            }`}
                          >
                            {t.type === "income" ? "+" : "-"}
                            {formatMoney(t.amount)}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {t.type === "income" ? "Income" : "Expense"}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section className={`${card} md:col-span-5`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">Savings goals</h2>
                    <p className="mt-1 text-xs text-gray-500">
                      Progress toward your savings goals
                    </p>
                  </div>
                  <NavLink
                    to="/savings"
                    className="text-sm font-medium text-gray-500 hover:text-gray-200 hover:underline"
                  >
                    View goals
                  </NavLink>
                </div>
                {!loading && data?.goals.length === 0 ? (
                  <div className="mt-4 border-t border-neutral-100 pt-4">
                    <p className="text-sm text-gray-500">
                      No savings goals yet.
                    </p>
                    <NavLink
                      to="/savings"
                      className="mt-2 inline-block text-sm font-medium text-gray-500 hover:text-gray-200 hover:underline"
                    >
                      Create a goal
                    </NavLink>
                  </div>
                ) : (
                  <ul className="mt-3 divide-y divide-neutral-100">
                    {data?.goals.map((g) => {
                      const pct =
                        g.targetAmount > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (g.savedAmount / g.targetAmount) * 100
                              )
                            )
                          : 0;
                      return (
                        <li key={g._id} className="py-4 first:pt-2 last:pb-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                            <span className="truncate text-sm font-medium">
                              {g.name}
                            </span>
                            <span className="text-xs font-medium text-gray-500">
                              {pct}% complete
                            </span>
                          </div>
                          <div className="mt-2 h-1 w-full bg-neutral-200">
                            <div
                              className="h-1 bg-[#111827]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="mt-2 text-xs text-gray-500">
                            {formatMoney(g.savedAmount)} saved of{" "}
                            {formatMoney(g.targetAmount)}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
export default Dashboard;