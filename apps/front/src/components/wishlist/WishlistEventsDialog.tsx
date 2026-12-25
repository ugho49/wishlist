import type { WishlistId } from '@wishlist/common';
import type { WishlistEvent } from './wishlist.types';

import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';

import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { EditWishlistTab } from './edit-wishlist-tab';
import { WishlistEventSummary } from './WishlistEventSummary';

export interface EventDialogProps {
  open: boolean;
  handleClose: () => void;
  events: WishlistEvent[];
  wishlistId: WishlistId;
  currentUserCanEdit: boolean;
}

export const WishlistEventsDialog = ({
  open,
  events,
  handleClose,
  wishlistId,
  currentUserCanEdit,
}: EventDialogProps) => (
  <Dialog
    open={open}
    onClose={handleClose}
    title="Sélectionner un évènement"
    size="sm"
    footer={
      currentUserCanEdit ? (
        <Button asChild variant="ghost">
          <Link to="/wishlists/$wishlistId/edit" params={{ wishlistId }} search={{ tab: EditWishlistTab.events }}>
            Gérer les évènements
          </Link>
        </Button>
      ) : undefined
    }
  >
    <ul className="-mx-3">
      {events.map(event => (
        <li key={event.id}>
          <Link
            to="/events/$eventId"
            params={{ eventId: event.id }}
            className="flex min-h-15 items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
          >
            <WishlistEventSummary
              event={event}
              action={<ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />}
            />
          </Link>
        </li>
      ))}
    </ul>
  </Dialog>
);
