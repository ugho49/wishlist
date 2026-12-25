import { Skeleton } from '../ui/feedback';
import { ItemCardStyled, ItemContent, ItemImageContainer } from './item-card-parts';

export const ItemCardSkeleton = () => (
  <ItemCardStyled>
    <ItemImageContainer>
      <Skeleton className="size-full rounded-none" />
    </ItemImageContainer>
    <ItemContent className="gap-2.5">
      <Skeleton className="h-5 w-3/5" />
      <Skeleton className="h-3.5 w-11/12" />
      <Skeleton className="h-3.5 w-1/3" />
    </ItemContent>
  </ItemCardStyled>
);
