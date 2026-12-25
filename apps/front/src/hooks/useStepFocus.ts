import { useEffect, useRef } from 'react';

/**
 * For the title of the current step (with `tabIndex={-1}`) of a form in several steps: the button that was pressed is
 * gone, and nothing says that something else is on screen.
 */
export const useStepFocus = <T extends HTMLElement>(step: number | string) => {
  const titleRef = useRef<T>(null);
  const previousStep = useRef(step);

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    // Unless the step starts in a field
    if (!document.activeElement?.matches('input, textarea')) titleRef.current?.focus();
  }, [step]);

  return titleRef;
};
