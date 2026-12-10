import { createContext, useContext } from "react";

export type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  onToggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeContext.Provider.");
  }
  return context;
}
