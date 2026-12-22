import { Card } from '../common/Card';
import { Skeleton } from '../ui/feedback';

export const WishlistCardWithOwnerSkeleton = () => (
  <Card className="flex h-22 items-center gap-4 p-3 md:p-3">
    <Skeleton className="size-16 shrink-0 rounded-full" />
    <div className="flex flex-1 flex-col gap-2">
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-4 w-2/5" />
    </div>
  </Card>
);
