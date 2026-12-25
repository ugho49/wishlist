import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { Combobox } from './combobox';

const renderCombobox = (options: string[]) =>
  render(
    <Combobox
      label="Ajouter un participant"
      helperText="Nom ou email"
      options={options}
      getOptionKey={option => option}
      renderOption={option => option}
      onSelect={vi.fn()}
      inputValue=""
      onInputChange={vi.fn()}
    />,
  );

describe('Combobox', () => {
  beforeAll(() => {
    // Not in jsdom, called by cmdk
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
      },
    );
  });
  afterEach(cleanup);

  it('is named by its label and described by its help', () => {
    renderCombobox([]);
    const field = screen.getByRole('combobox', { name: 'Ajouter un participant' });

    expect(document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Nom ou email');
  });

  it.each([
    [[], 'Aucun résultat'],
    [['Ana'], '1 résultat'],
    [['Ana', 'Jo'], '2 résultats'],
  ])('announces %j', (options, message) => {
    renderCombobox(options);
    expect(screen.getByRole('status').textContent).toBe('');

    fireEvent.click(screen.getByRole('combobox'));

    expect(screen.getByRole('status').textContent).toBe(message);
  });
});
