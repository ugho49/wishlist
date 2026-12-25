import type { PropsWithChildren } from 'react';
import type { ResolvedTheme, ThemePreference } from './theme-preference';

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { useMediaQuery } from 'usehooks-ts';

import { applyTheme, readThemePreference, resolveTheme, storeThemePreference } from './theme-preference';

type ThemeContextValue = {
  /** What the user picked; `system` until they choose. */
  preference: ThemePreference;
  /** The theme on screen. */
  theme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const AppThemeProvider = ({ children }: PropsWithChildren) => {
  const systemPrefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const [preference, setPreferenceState] = useState(readThemePreference);
  const theme = resolveTheme(preference, systemPrefersDark);

  useLayoutEffect(() => applyTheme(theme), [theme]);

  const setPreference = useCallback((next: ThemePreference) => {
    storeThemePreference(next);
    setPreferenceState(next);
  }, []);

  const value = useMemo(() => ({ preference, theme, setPreference }), [preference, theme, setPreference]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useAppTheme = (): ThemeContextValue => {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useAppTheme must be used inside AppThemeProvider');
  return value;
};
