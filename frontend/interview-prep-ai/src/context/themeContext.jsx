import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

// ---------------------------------------------------------------------------
// Theme: "light" | "dark" | "system"
//
// The choice is stored per browser (localStorage) so it applies before the user
// is signed in and survives logout. It is also mirrored to the account by the
// profile page, so a signed-in user keeps their theme across devices.
//
// The class is applied to <html> because the CSS dark variant is class-based
// (see @custom-variant in index.css).
// ---------------------------------------------------------------------------

export const THEME_STORAGE_KEY = "intervyo-theme";

const ThemeContext = createContext(null);

const prefersDark = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-color-scheme: dark)").matches;

export const resolveTheme = (theme) =>
  theme === "system" ? (prefersDark() ? "dark" : "light") : theme;

export const readStoredTheme = () => {
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return raw === "light" || raw === "dark" || raw === "system" ? raw : "system";
  } catch {
    return "system";
  }
};

// Applies the resolved theme to <html>. Called from the provider effect and
// from an inline script in index.html so there is no flash of the wrong theme.
// Matches --app-bg for each palette (see index.css) so the mobile browser
// chrome and the page never disagree.
const THEME_COLOR = { light: "#f8fafc", dark: "#080c12" };

export const applyTheme = (theme) => {
  if (typeof document === "undefined") return;
  const resolved = resolveTheme(theme);
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", THEME_COLOR[resolved] || THEME_COLOR.light);
};

export const ThemeProvider = ({ children, initialTheme }) => {
  const [theme, setThemeState] = useState(() => initialTheme || readStoredTheme());

  // The *resolved* theme is state, not a value computed during render: while
  // "system" is selected the OS can change under us, and every consumer
  // (isDark) has to re-render — not just the class on <html>.
  const [resolvedTheme, setResolvedTheme] = useState(() => resolveTheme(theme));

  // Keep <html> and resolvedTheme in sync with the choice.
  useEffect(() => {
    const resolved = resolveTheme(theme);
    applyTheme(theme);
    setResolvedTheme(resolved);
  }, [theme]);

  // Follow the OS live while "system" is selected.
  useEffect(() => {
    if (theme !== "system" || typeof window === "undefined") return undefined;
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return undefined;
    const onChange = () => {
      applyTheme("system");
      setResolvedTheme(resolveTheme("system"));
    };
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, [theme]);

  const setTheme = useCallback((next) => {
    const value = next === "light" || next === "dark" ? next : "system";
    setThemeState(value);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, value);
    } catch {
      /* storage can be blocked — the theme still applies for this session */
    }
    return value;
  }, []);

  const toggleTheme = useCallback(() => {
    const next = resolveTheme(theme) === "dark" ? "light" : "dark";
    return setTheme(next);
  }, [theme, setTheme]);

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      isDark: resolvedTheme === "dark",
      setTheme,
      toggleTheme,
    }),
    [theme, resolvedTheme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  // Fail soft: a component rendered outside the provider still works (e.g. in a
  // test) instead of throwing.
  if (!ctx) {
    return {
      theme: "light",
      resolvedTheme: "light",
      isDark: false,
      setTheme: () => {},
      toggleTheme: () => {},
    };
  }
  return ctx;
};

export default ThemeProvider;
