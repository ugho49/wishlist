import { PageHero, PageHeroMedia, PageHeroMeta, PageHeroTitle } from '../common/PageHero';
import { Skeleton } from '../ui/feedback';

export const WishlistHeaderSkeleton = () => (
  <>
    <Skeleton className="mb-4 h-3.5 w-36" />
    <PageHero aria-busy>
      <PageHeroMedia round>
        <Skeleton className="size-full rounded-full" />
      </PageHeroMedia>
      <PageHeroTitle>
        <Skeleton className="h-7 w-1/2" />
      </PageHeroTitle>
      <PageHeroMeta>
        <Skeleton className="h-8 w-36 rounded-full" />
        <Skeleton className="h-8 w-28 rounded-full" />
      </PageHeroMeta>
    </PageHero>
  </>
);
