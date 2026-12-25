import { createPortal } from 'react-dom';
import { Toaster } from 'react-hot-toast';

/**
 * The messages of `useToast`. Next to the app rather than in it, in an `aria-live` region: an open dialog hides the
 * whole app to screen readers, except such a region.
 */
export const Notifications = () =>
  createPortal(
    <div aria-live="polite">
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4_000,
          className: 'rounded-xl! border bg-popover! text-popover-foreground! shadow-lifted!',
          // Longer, there is something to understand
          error: { duration: 8_000, ariaProps: { role: 'alert', 'aria-live': 'assertive' } },
        }}
      />
    </div>,
    document.body,
  );
