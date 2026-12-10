import { useLayoutEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Landing from "./pages/landing";
import Transactions from "./pages/Transactions";
import Savings from "./pages/Saving";
import Reports from "./pages/Report";
import Subscriptions from "./pages/Subscriptions";
import { CurrencyProvider } from "./lib/currency";
import { ThemeContext, type Theme } from "./lib/theme-context";

function getInitialTheme(): Theme {
  const savedTheme = window.localStorage.getItem("paytrack-theme");
  if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}
export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const location = useLocation();
  const onToggleTheme = () =>
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  const isDashboardPage = [
    "/dashboard",
    "/transactions",
    "/savings",
    "/subscriptions",
    "/reports",
  ].includes(location.pathname);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("paytrack-theme", theme);
  }, [theme]);
  return (
    <ThemeContext.Provider value={{ theme, onToggleTheme }}>
      <CurrencyProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/landing" replace />} />
          <Route path="/landing" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/dashboard"
            element={
              <Dashboard theme={theme} onToggleTheme={onToggleTheme} />
            }
          />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/savings" element={<Savings />} />
          <Route path="/subscriptions" element={<Subscriptions />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        {!isDashboardPage && (
          <button
            type="button"
            className={`theme-toggle ${
              location.pathname === "/landing" ? "landing-theme-toggle" : ""
            }`}
            aria-pressed={theme === "dark"}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            onClick={onToggleTheme}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        )}
      </CurrencyProvider>
    </ThemeContext.Provider>
  );
}