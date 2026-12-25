import { PageHero, PageHeroMedia, PageHeroMeta, PageHeroTitle } from '../common/PageHero';
import { Skeleton } from '../ui/feedback';

export const EventHeaderSkeleton = () => (
  <>
    <Skeleton className="mb-4 h-4 w-36" />
    <PageHero aria-busy>
      <PageHeroMedia>
        <Skeleton className="size-full rounded-2xl" />
      </PageHeroMedia>
      <PageHeroTitle>
        <Skeleton className="h-7 w-3/5" />
      </PageHeroTitle>
      <PageHeroMeta>
        <Skeleton className="h-7.5 w-36 rounded-full" />
        <Skeleton className="h-7.5 w-28 rounded-full" />
        <Skeleton className="h-7.5 w-32 rounded-full" />
      </PageHeroMeta>
    </PageHero>
  </>
);
