import type { ReactNode } from 'react';

import { ArrowUpDown, ListFilter } from 'lucide-react';

import { cn } from '../../utils/cn';
import { SectionHeader, SectionTitle } from '../common/PageHero';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { filterOptions, sortOptions } from './WishlistFilterAndSortItems';
import { FilterType, SortType } from './wishlist-items-view';

type ToolbarMenuProps<T extends string> = {
  label: string;
  icon: ReactNode;
  /** The value is not the default one. */
  active: boolean;
  value: T;
  options: { value: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
};

const ToolbarMenu = <T extends string>({ label, icon, active, value, options, onChange }: ToolbarMenuProps<T>) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button
        variant="outline"
        className={cn(
          'h-10 px-3.5 max-[22.5rem]:gap-1 max-[22.5rem]:px-2.5',
          active ? 'border-primary bg-accent' : 'border-border text-muted-foreground hover:text-primary',
        )}
      >
        {icon} {label}
        {active ? (
          <>
            <span
              aria-hidden
              className="absolute -top-1 -right-1 size-3 rounded-full border-2 border-card bg-primary"
            />
            <span className="sr-only">: {options.find(option => option.value === value)?.label}</span>
          </>
        ) : null}
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent>
      <DropdownMenuRadioGroup value={value} onValueChange={next => onChange(next as T)}>
        {options.map(option => (
          <DropdownMenuRadioItem key={option.value} value={option.value}>
            {option.icon}
            {option.label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
);

export type WishlistItemsToolbarProps = {
  itemsCount: number;
  canFilter: boolean;
  sort: SortType;
  filter: FilterType;
  onSortChange: (sort: SortType) => void;
  onFilterChange: (filter: FilterType) => void;
};

export const WishlistItemsToolbar = ({
  itemsCount,
  canFilter,
  sort,
  filter,
  onSortChange,
  onFilterChange,
}: WishlistItemsToolbarProps) => (
  <SectionHeader>
    <SectionTitle count={itemsCount}>Souhaits</SectionTitle>

    {itemsCount > 0 && (
      <div className="flex gap-2">
        <ToolbarMenu
          label="Trier"
          icon={<ArrowUpDown />}
          active={sort !== SortType.CREATED_AT_DESC}
          value={sort}
          options={sortOptions}
          onChange={onSortChange}
        />
        {canFilter && (
          <ToolbarMenu
            label="Filtrer"
            icon={<ListFilter />}
            active={filter !== FilterType.NONE}
            value={filter}
            options={filterOptions}
            onChange={onFilterChange}
          />
        )}
      </div>
    )}
  </SectionHeader>
);
