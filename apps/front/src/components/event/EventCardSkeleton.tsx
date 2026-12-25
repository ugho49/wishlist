import { Card } from '../common/Card';
import { Skeleton } from '../ui/feedback';

export const EventCardSkeleton = () => (
  <Card className="flex flex-col gap-4 p-4 md:p-5">
    <div className="flex items-center gap-3">
      <Skeleton className="size-12 rounded-xl" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-4 w-1/3" />
      </div>
    </div>
    <div className="flex items-center justify-between">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-6 w-24 rounded-full" />
    </div>
  </Card>
);
