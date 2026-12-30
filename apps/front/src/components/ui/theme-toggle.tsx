import type { LucideIcon } from 'lucide-react';
import type { ThemePreference } from '../../theme/theme-preference';

import { Monitor, Moon, Sun } from 'lucide-react';

import { useAppTheme } from '../../theme/ThemeProvider';
import { isThemePreference } from '../../theme/theme-preference';
import { cn } from '../../utils/cn';
import { Button } from './button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from './dropdown-menu';
import { SegmentedControl } from './toggle-group';

const THEME_COPY: Record<ThemePreference, { label: string; icon: LucideIcon }> = {
  light: { label: 'Clair', icon: Sun },
  dark: { label: 'Sombre', icon: Moon },
  system: { label: 'Automatique', icon: Monitor },
};

const THEME_ORDER: ThemePreference[] = ['light', 'dark', 'system'];

/** Icon button with a menu, for navigation bars. */
export const ThemeToggle = ({ className }: { className?: string }) => {
  const { preference, setPreference } = useAppTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Changer de thème" className={cn('text-current', className)}>
          <Sun className="dark:hidden" />
          <Moon className="hidden dark:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-44">
        <DropdownMenuRadioGroup
          value={preference}
          onValueChange={value => isThemePreference(value) && setPreference(value)}
        >
          {THEME_ORDER.map(value => {
            const { label, icon: Icon } = THEME_COPY[value];
            return (
              <DropdownMenuRadioItem key={value} value={value}>
                <Icon />
                {label}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

/** The three choices side by side. `compact` shows only the icons, for the navigation. */
export const ThemePicker = ({ className, compact = false }: { className?: string; compact?: boolean }) => {
  const { preference, setPreference } = useAppTheme();

  return (
    <SegmentedControl
      aria-label="Thème"
      fullWidth
      className={className}
      value={preference}
      onChange={setPreference}
      options={THEME_ORDER.map(value => {
        const { label, icon: Icon } = THEME_COPY[value];
        return {
          value,
          ariaLabel: label,
          label: (
            <>
              <Icon />
              {!compact && (value === 'system' ? 'Auto' : label)}
            </>
          ),
        };
      })}
    />
  );
};
