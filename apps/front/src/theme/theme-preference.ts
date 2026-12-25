export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type ResolvedTheme = 'light' | 'dark';

/** Also read by the inline script of `index.html`, which sets the theme before the first paint. */
export const THEME_STORAGE_KEY = 'wl_theme';

/** Browser chrome (address bar, status bar), matching the navigation header of each theme. */
const THEME_COLORS: Record<ResolvedTheme, string> = { light: '#255376', dark: '#10293c' };

export const isThemePreference = (value: unknown): value is ThemePreference =>
  THEME_PREFERENCES.some(preference => preference === value);

export const readThemePreference = (): ThemePreference => {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
};

export const storeThemePreference = (preference: ThemePreference) => {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage blocked: the choice only lasts for this visit
  }
};

export const resolveTheme = (preference: ThemePreference, systemPrefersDark: boolean): ResolvedTheme => {
  if (preference !== 'system') return preference;
  return systemPrefersDark ? 'dark' : 'light';
};

export const applyTheme = (theme: ResolvedTheme) => {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
};
