import { Card } from '../common/Card';
import { Skeleton } from '../ui/feedback';

export const WishlistCardWithEventsSkeleton = () => (
  <Card className="flex h-full min-h-24 items-center gap-4 p-4 md:p-4">
    <Skeleton className="size-12 shrink-0 rounded-full" />
    <div className="flex flex-1 flex-col gap-2.5">
      <Skeleton className="h-5 w-3/5" />
      <Skeleton className="h-4 w-2/5" />
    </div>
  </Card>
);
