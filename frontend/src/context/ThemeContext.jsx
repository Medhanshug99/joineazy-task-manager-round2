import React, { createContext, useContext, useEffect, useState } from 'react';

/**
 * ThemeContext — manages light/dark theme for the entire app.
 *
 * Priority order:
 *   1. Previously stored preference in localStorage
 *   2. Default: 'light' (first-time visitors always start in light mode,
 *      regardless of OS/system preference)
 *
 * Theme is applied as data-theme="light"|"dark" on <html>, so all
 * CSS variable switching happens in one central place (index.css),
 * not scattered dark: utilities throughout components.
 */

const ThemeContext = createContext(null);

const STORAGE_KEY = 'joineazy-theme';

function getInitialTheme() {
  // 1. Check localStorage for a previously saved preference
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch (_) {}

  // 2. No saved preference → default to light
  return 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  // Apply to <html> data-theme attribute and persist to localStorage
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (_) {}
  }, [theme]);



  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}

export default ThemeContext;
