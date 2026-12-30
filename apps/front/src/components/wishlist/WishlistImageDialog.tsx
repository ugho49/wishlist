import type { WishlistItem } from './wishlist.types';

import { ExternalLink } from 'lucide-react';

import { ShopLink } from '../shop/ShopLink';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';

export type WishlistImageDialogProps = {
  /** Kept while the dialog closes, so the picture does not vanish during the animation. */
  item?: WishlistItem;
  open: boolean;
  onClose: () => void;
};

export const WishlistImageDialog = ({ item, open, onClose }: WishlistImageDialogProps) => (
  <Dialog
    open={open}
    onClose={onClose}
    title={item?.name}
    bodyClassName="flex justify-center"
    footer={
      item?.url ? (
        <Button asChild variant="outline">
          <ShopLink url={item.url}>
            <ExternalLink /> Voir le produit
          </ShopLink>
        </Button>
      ) : undefined
    }
  >
    <img
      src={item?.pictureUrl ?? undefined}
      alt=""
      referrerPolicy="no-referrer"
      className="max-h-[60dvh] max-w-full rounded-xl object-contain"
    />
  </Dialog>
);
