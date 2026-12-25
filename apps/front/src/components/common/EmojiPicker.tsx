import data from '@emoji-mart/data';
import frenchTexts from '@emoji-mart/data/i18n/fr.json';
import Picker from '@emoji-mart/react';

import { useAppTheme } from '../../theme/ThemeProvider';

/** Heavy: only loaded by `EmojiSelector`, when it opens. */
export const EmojiPicker = ({ onSelect }: { onSelect: (emoji: string) => void }) => {
  const { theme } = useAppTheme();

  return (
    <Picker
      data={data}
      onEmojiSelect={(emoji: { native: string }) => onSelect(emoji.native)}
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
  );
};
