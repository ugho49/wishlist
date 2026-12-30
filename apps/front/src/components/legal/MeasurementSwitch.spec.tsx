import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { isMeasurementRefused, storeMeasurementChoice } from '../../core/usage/measurement-choice';
import { MeasurementSwitch } from './MeasurementSwitch';

const GA_DISABLED = 'ga-disable-G-F80Q6QS9RW';

describe('MeasurementSwitch', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    storeMeasurementChoice(true);
    Object.assign(window, { [GA_DISABLED]: undefined });
  });

  it('should refuse the measurement on this device, at once and for the next visits', () => {
    render(<MeasurementSwitch />);
    fireEvent.click(screen.getByRole('switch', { name: "Mesure d'audience acceptée sur cet appareil" }));

    expect(isMeasurementRefused()).toBe(true);
    expect(window).toHaveProperty(GA_DISABLED, true);

    cleanup();
    render(<MeasurementSwitch />);
    const control = screen.getByRole('switch', { name: "Mesure d'audience refusée sur cet appareil" });
    expect(control.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(control);
    expect(isMeasurementRefused()).toBe(false);
  });

  it('should keep the choice for the visit when the storage is blocked', () => {
    const blocked = () => {
      throw new Error('SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);

    render(<MeasurementSwitch />);
    fireEvent.click(screen.getByRole('switch'));

    expect(isMeasurementRefused()).toBe(true);
  });
});
