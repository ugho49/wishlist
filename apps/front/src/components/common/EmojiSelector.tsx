import data from '@emoji-mart/data';
import frenchTexts from '@emoji-mart/data/i18n/fr.json';
import Picker from '@emoji-mart/react';
import { SmilePlus, X } from 'lucide-react';
import { useState } from 'react';

import { useAppTheme } from '../../theme/ThemeProvider';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

export type EmojiSelectorProps = {
  value?: string;
  onChange: (emoji: string | undefined) => void;
  disabled?: boolean;
};

export const EmojiSelector = ({ value, onChange, disabled }: EmojiSelectorProps) => {
  const { theme } = useAppTheme();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block shrink-0">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          type="button"
          disabled={disabled}
          aria-label="Sélectionner un emoji"
          className="flex size-11 items-center justify-center rounded-xl border border-input bg-card text-2xl text-muted-foreground transition-colors hover:border-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
        >
          {value || <SmilePlus className="size-5" />}
        </PopoverTrigger>
        <PopoverContent align="start" className="overflow-hidden p-0">
          <Picker
            data={data}
            onEmojiSelect={(emoji: { native: string }) => {
              onChange(emoji.native);
              setOpen(false);
            }}
            theme={theme}
            set="native"
            skinTonePosition="none"
            previewPosition="none"
            maxFrequentRows={0}
            searchPosition="sticky"
            locale="fr"
            // Without it, the picker downloads them from a CDN
            i18n={frenchTexts}
          />
        </PopoverContent>
      </Popover>
      {value && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          disabled={disabled}
          aria-label="Supprimer l'emoji"
          className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full border bg-card text-muted-foreground after:absolute after:-inset-1.5 hover:bg-destructive-soft hover:text-destructive"
        >
          <X className="size-3" />
        </button>
      )}
    </div>
  );
};
