import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '../ui/button';

export type PaginationProps = {
  totalPage?: number;
  currentPage?: number;
  disabled?: boolean;
  hide?: boolean;
  onChange: (newPage: number) => void;
};

/** First, last, and the pages around the current one: seven buttons at most fit a phone. */
const visiblePages = (current: number, total: number) =>
  Array.from({ length: total }, (_, index) => index + 1).filter(
    page => page === 1 || page === total || Math.abs(page - current) <= 1,
  );

export const Pagination = ({ totalPage, currentPage, disabled, hide, onChange }: PaginationProps) => {
  const total = totalPage || 1;
  const current = currentPage || 1;

  if (hide) return null;

  const pages = visiblePages(current, total);

  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Page précédente"
        disabled={disabled || current <= 1}
        onClick={() => onChange(current - 1)}
      >
        <ChevronLeft />
      </Button>
      {pages.map((page, index) => (
        <span key={page} className="flex items-center gap-1">
          {index > 0 && page - (pages[index - 1] ?? 0) > 1 ? (
            <span className="px-0.5 text-muted-foreground">…</span>
          ) : null}
          <Button
            variant={page === current ? 'primary' : 'ghost'}
            size="icon-sm"
            className="text-sm"
            aria-label={`Page ${page}`}
            aria-current={page === current ? 'page' : undefined}
            disabled={disabled}
            onClick={() => onChange(page)}
          >
            {page}
          </Button>
        </span>
      ))}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Page suivante"
        disabled={disabled || current >= total}
        onClick={() => onChange(current + 1)}
      >
        <ChevronRight />
      </Button>
    </nav>
  );
};
