import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { EmojiSelector } from './EmojiSelector';

vi.mock('./EmojiPicker', () => ({
  EmojiPicker: ({ onSelect }: { onSelect: (emoji: string) => void }) => (
    <button type="button" onClick={() => onSelect('🎁')}>
      Cadeau
    </button>
  ),
}));

describe('EmojiSelector', () => {
  afterEach(cleanup);

  it('should load the picker when it opens, then give the emoji and close', async () => {
    const onChange = vi.fn();
    render(<EmojiSelector onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Sélectionner un emoji' }));
    expect(screen.getByRole('status', { name: 'Chargement' })).toBeDefined();

    fireEvent.click(await screen.findByRole('button', { name: 'Cadeau' }));
    expect(onChange).toHaveBeenCalledWith('🎁');
    expect(screen.queryByRole('button', { name: 'Cadeau' })).toBeNull();
  });
});
