import { Link } from '@tanstack/react-router';
import { Eye } from 'lucide-react';

import { Card } from '../../common/Card';
import { ShareLink } from '../../common/ShareLink';
import { Button } from '../../ui/button';
import { publicWishlistShareText, publicWishlistUrl } from './public-wishlist-link';

export type PublicLinkCardProps = {
  title: string;
  publicToken: string;
  isEmpty: boolean;
};

/** For the managers, above the items of a public list. */
export const PublicLinkCard = ({ title, publicToken, isEmpty }: PublicLinkCardProps) => (
  <Card asChild className="mb-5 flex flex-col gap-3 md:p-4">
    <section>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-base">Votre lien à partager</h2>
          <p className="text-muted-foreground text-sm">
            {isEmpty
              ? 'Ajoutez quelques idées, puis envoyez-le à vos proches.'
              : 'Vos proches voient la liste sans compte.'}
          </p>
        </div>
        <Button asChild variant="ghost" size="sm" className="shrink-0">
          <Link to="/lists/$token" params={{ token: publicToken }}>
            <Eye />
            Aperçu
          </Link>
        </Button>
      </div>
      <ShareLink url={publicWishlistUrl(publicToken)} text={publicWishlistShareText(title)} />
    </section>
  </Card>
);
