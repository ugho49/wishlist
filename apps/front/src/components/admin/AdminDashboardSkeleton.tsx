import { Skeleton } from '../ui/feedback';

const STATS = ['a', 'b', 'c'];

export const AdminDashboardSkeleton = () => (
  <div className="flex min-w-0 flex-col gap-4">
    <div className="grid grid-cols-3 gap-4">
      {STATS.map(key => (
        <div key={key}>
          <Skeleton className="h-7 w-14" />
          <Skeleton className="mt-1.5 h-3.5 w-20 max-w-full" />
        </div>
      ))}
    </div>
    <Skeleton className="h-36 w-full" />
  </div>
);
