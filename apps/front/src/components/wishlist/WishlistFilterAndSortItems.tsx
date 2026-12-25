import type React from 'react';
import type { WishlistItem } from './wishlist.types';

import {
  ArrowDownAZ,
  CalendarArrowDown,
  CalendarArrowUp,
  Heart,
  HeartOff,
  Lightbulb,
  Square,
  SquareCheck,
  UserRound,
} from 'lucide-react';

type SelectOption<T> = {
  value: T;
  label: string;
  icon?: React.ReactNode;
};

export enum FilterType {
  NONE = '',
  CHECKED = 'checked',
  UNCHECKED = 'unchecked',
  SUGGESTED = 'suggested',
  NOT_SUGGESTED = 'not_suggested',
}

export enum SortType {
  NAME_ASC = 'name_asc',
  NAME_DESC = 'name_desc',
  CREATED_AT_DESC = 'created_at_desc',
  CREATED_AT_ASC = 'created_at_asc',
  SCORE_DESC = 'score_desc',
  SCORE_ASC = 'score_asc',
}

export const filterOptions: SelectOption<FilterType>[] = [
  {
    value: FilterType.NONE,
    label: 'Aucun filtre',
  },
  {
    value: FilterType.CHECKED,
    label: 'Souhaits cochés',
    icon: <SquareCheck />,
  },
  {
    value: FilterType.UNCHECKED,
    label: 'Souhaits décochés',
    icon: <Square />,
  },
  {
    value: FilterType.SUGGESTED,
    label: 'Souhaits suggérés',
    icon: <Lightbulb />,
  },
  {
    value: FilterType.NOT_SUGGESTED,
    label: 'Souhaits non suggérés',
    icon: <UserRound />,
  },
];

export const filterLabel = (filter: FilterType) => filterOptions.find(({ value }) => value === filter)?.label ?? '';

export const sortOptions: SelectOption<SortType>[] = [
  {
    value: SortType.NAME_ASC,
    label: 'Ordre alphabétique',
    icon: <ArrowDownAZ />,
  },
  {
    value: SortType.CREATED_AT_DESC,
    label: 'Du plus récent au plus ancien',
    icon: <CalendarArrowDown />,
  },
  {
    value: SortType.CREATED_AT_ASC,
    label: 'Du plus ancien au plus récent',
    icon: <CalendarArrowUp />,
  },
  {
    value: SortType.SCORE_DESC,
    label: 'Le plus de cœurs',
    icon: <Heart />,
  },
  {
    value: SortType.SCORE_ASC,
    label: 'Le moins de cœurs',
    icon: <HeartOff />,
  },
];

export const applyFilter = (item: WishlistItem, filter: FilterType): boolean => {
  const checked = item.takers.length > 0;

  if (filter === FilterType.CHECKED && checked) {
    return true;
  }

  if (filter === FilterType.UNCHECKED && !checked) {
    return true;
  }

  if (filter === FilterType.SUGGESTED && item.isSuggested) {
    return true;
  }

  if (filter === FilterType.NOT_SUGGESTED && !item.isSuggested) {
    return true;
  }

  return filter === FilterType.NONE;
};

export const applySort = (a: WishlistItem, b: WishlistItem, sort: SortType): number => {
  const primary = compareItems(a, b, sort);
  // Items of a list often share the same createdAt. Without a tie-break the
  // grid follows the database row order, which moves the edited item on update.
  return primary === 0 ? a.id.localeCompare(b.id) : primary;
};

const compareItems = (a: WishlistItem, b: WishlistItem, sort: SortType): number => {
  if (sort === SortType.NAME_DESC) {
    return b.name.localeCompare(a.name);
  }

  if (sort === SortType.SCORE_ASC) {
    return (a.score || 0) - (b.score || 0);
  }

  if (sort === SortType.SCORE_DESC) {
    return (b.score || 0) - (a.score || 0);
  }

  if (sort === SortType.CREATED_AT_ASC) {
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  }

  if (sort === SortType.CREATED_AT_DESC) {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  }

  return a.name.localeCompare(b.name);
};
