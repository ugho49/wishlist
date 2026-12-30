const STORAGE_KEY = 'wl_measurement';
const REFUSED = 'refused';

// Storage blocked: the choice only lasts for this visit
let refusedInMemory = false;

/** Whether this device asked not to be counted, by Google Analytics nor by PostHog. */
export const isMeasurementRefused = (): boolean => {
  try {
    return refusedInMemory || localStorage.getItem(STORAGE_KEY) === REFUSED;
  } catch {
    return refusedInMemory;
  }
};

export const storeMeasurementChoice = (accepted: boolean) => {
  refusedInMemory = !accepted;
  try {
    if (accepted) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, REFUSED);
  } catch {
    // Kept in memory
  }
};
