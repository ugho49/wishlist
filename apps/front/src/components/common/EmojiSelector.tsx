import type { EmojiPicker } from './EmojiPicker';

import { SmilePlus, X } from 'lucide-react';
import { useState } from 'react';

import { Spinner } from '../ui/feedback';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { QueryErrorAlert } from './QueryErrorAlert';

export type EmojiSelectorProps = {
  value?: string;
  onChange: (emoji: string | undefined) => void;
  disabled?: boolean;
};

export const EmojiSelector = ({ value, onChange, disabled }: EmojiSelectorProps) => {
  const [open, setOpen] = useState(false);
  const [Picker, setPicker] = useState<typeof EmojiPicker>();
  const [loadState, setLoadState] = useState<'idle' | 'loading' | 'error'>('idle');

  const loadPicker = async () => {
    setLoadState('loading');
    try {
      const module = await import('./EmojiPicker');
      setPicker(() => module.EmojiPicker);
      setLoadState('idle');
    } catch {
      setLoadState('error');
    }
  };

  const changeOpen = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen && !Picker && loadState !== 'loading') void loadPicker();
  };

  return (
    <div className="relative inline-block shrink-0">
      <Popover open={open} onOpenChange={changeOpen}>
        <PopoverTrigger
          type="button"
          disabled={disabled}
          aria-label="Sélectionner un emoji"
          className="flex size-11 items-center justify-center rounded-xl border border-input bg-card text-2xl text-muted-foreground transition-colors hover:border-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
        >
          {value || <SmilePlus className="size-5" />}
        </PopoverTrigger>
        <PopoverContent align="start" className="overflow-hidden p-0">
          {Picker ? (
            <Picker
              onSelect={emoji => {
                onChange(emoji);
                setOpen(false);
              }}
            />
          ) : (
            // The size of the picker, so that nothing moves when it comes
            <div className="grid h-[435px] w-[352px] max-w-[calc(100vw-1.5rem)] place-items-center p-4">
              {loadState === 'error' ? (
                <QueryErrorAlert query={{ isError: true, isFetching: false, refetch: loadPicker }} />
              ) : (
                <Spinner />
              )}
            </div>
          )}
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
