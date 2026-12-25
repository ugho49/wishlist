import type { Key, KeyboardEvent, ReactNode } from 'react';

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

import { cn } from '../../utils/cn';
import { Button } from './button';
import { Skeleton } from './feedback';

type SortValue = string | number | Date | null | undefined;

export type DataTableColumn<R> = {
  id: string;
  header: ReactNode;
  cell: (row: R) => ReactNode;
  align?: 'left' | 'center' | 'right';
  /** Makes the header sort the rows, when they are all on one page. */
  sortValue?: (row: R) => SortValue;
  /** Width or visibility classes, on the header and the cells: `w-32`, `max-md:hidden`. */
  className?: string;
};

export type DataTablePagination = {
  /** Starts at 1. */
  page: number;
  pageSize: number;
  totalElements: number;
  onPageChange: (page: number) => void;
};

export type DataTableProps<R> = {
  columns: DataTableColumn<R>[];
  rows: R[];
  getRowKey: (row: R) => Key;
  onRowClick?: (row: R) => void;
  loading?: boolean;
  emptyText?: ReactNode;
  pagination?: DataTablePagination;
  /** Takes the height of its flex parent and scrolls inside. */
  fill?: boolean;
  className?: string;
};

const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' } as const;
const SKELETON_ROWS = ['a', 'b', 'c', 'd', 'e'];

const compare = (a: SortValue, b: SortValue) => {
  if (a == null || b == null) return Number(a == null) - Number(b == null);
  if (typeof a === 'string' && typeof b === 'string') return a.localeCompare(b, 'fr', { sensitivity: 'base' });
  return Number(a) - Number(b);
};

const ariaSort = (sorted: { descending: boolean } | undefined) => {
  if (!sorted) return;
  return sorted.descending ? 'descending' : 'ascending';
};

export const DataTable = <R,>({
  columns,
  rows,
  getRowKey,
  onRowClick,
  loading = false,
  emptyText = 'Aucun résultat',
  pagination,
  fill = false,
  className,
}: DataTableProps<R>) => {
  const [sort, setSort] = useState<{ id: string; descending: boolean }>();
  // Sorting one page out of several would look like sorting the whole list
  const canSort = !pagination || pagination.totalElements <= pagination.pageSize;

  const sortedRows = useMemo(() => {
    const sortValue = columns.find(column => column.id === sort?.id)?.sortValue;
    if (!canSort || !sort || !sortValue) return rows;
    const direction = sort.descending ? -1 : 1;
    return [...rows].sort((a, b) => direction * compare(sortValue(a), sortValue(b)));
  }, [rows, columns, sort, canSort]);

  // Ascending, descending, then back to the order of the API
  const toggleSort = (id: string) =>
    setSort(current => {
      if (current?.id !== id) return { id, descending: false };
      return current.descending ? undefined : { id, descending: true };
    });

  const handleRowKeyDown = (event: KeyboardEvent, row: R) => {
    if (event.key === 'Enter' && event.target === event.currentTarget) onRowClick?.(row);
  };

  const pageCount = pagination ? Math.max(1, Math.ceil(pagination.totalElements / pagination.pageSize)) : 1;

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-2xl border bg-card',
        fill && 'flex min-h-0 flex-1 flex-col',
        className,
      )}
    >
      <div className={cn('overflow-x-auto', fill && 'min-h-0 flex-1 overflow-y-auto')}>
        <table className="w-full border-collapse text-sm [&_td_a:not(:hover)]:no-underline">
          <thead className="sticky top-0 z-10 bg-muted">
            <tr>
              {columns.map(column => {
                const sorted = sort?.id === column.id ? sort : undefined;
                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={ariaSort(sorted)}
                    className={cn(
                      'h-11 whitespace-nowrap px-4 font-medium text-muted-foreground text-xs',
                      ALIGN[column.align ?? 'left'],
                      column.className,
                    )}
                  >
                    {column.sortValue && canSort ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column.id)}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        {column.header}
                        {sorted?.descending === true && <ArrowDown className="size-3.5" />}
                        {sorted?.descending === false && <ArrowUp className="size-3.5" />}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0
              ? SKELETON_ROWS.map(key => (
                  <tr key={key} className="border-t">
                    <td colSpan={columns.length} className="h-13 px-4">
                      <Skeleton className="h-4 w-full" />
                    </td>
                  </tr>
                ))
              : null}
            {!loading && rows.length === 0 ? (
              <tr className="border-t">
                <td colSpan={columns.length} className="h-24 px-4 text-center text-muted-foreground">
                  {emptyText}
                </td>
              </tr>
            ) : null}
            {sortedRows.map(row => (
              <tr
                key={getRowKey(row)}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={onRowClick ? event => handleRowKeyDown(event, row) : undefined}
                className={cn('border-t', onRowClick && 'cursor-pointer transition-colors hover:bg-accent/60')}
              >
                {columns.map(column => (
                  <td key={column.id} className={cn('h-13 px-4', ALIGN[column.align ?? 'left'], column.className)}>
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pagination && pagination.totalElements > pagination.pageSize ? (
        <div className="flex shrink-0 items-center justify-end gap-2 border-t px-3 py-1.5 text-muted-foreground text-sm">
          <span>
            {(pagination.page - 1) * pagination.pageSize + 1}–
            {Math.min(pagination.page * pagination.pageSize, pagination.totalElements)} sur {pagination.totalElements}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Page précédente"
            disabled={pagination.page <= 1}
            onClick={() => pagination.onPageChange(pagination.page - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Page suivante"
            disabled={pagination.page >= pageCount}
            onClick={() => pagination.onPageChange(pagination.page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      ) : null}
    </div>
  );
};
