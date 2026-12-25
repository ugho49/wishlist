import { ChevronDown } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';

import { cn } from '../../utils/cn';
import { Button } from '../ui/button';
import { MarkdownContent } from './MarkdownContent';

const DEFAULT_COLLAPSED_HEIGHT = 96;
// Avoid collapsing text that would only hide a line or two.
const COLLAPSE_TOLERANCE = 1.3;

export type DescriptionProps = {
  text: string;
  variant?: 'card' | 'plain';
  collapsedHeight?: number;
  className?: string;
};

export const Description = ({
  text,
  variant = 'card',
  collapsedHeight = DEFAULT_COLLAPSED_HEIGHT,
  className,
}: DescriptionProps) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [collapsable, setCollapsable] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node) return;
    const measure = () => setCollapsable(node.scrollHeight > collapsedHeight * COLLAPSE_TOLERANCE);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [collapsedHeight]);

  const collapsed = collapsable && !expanded;

  return (
    <section
      className={cn('min-w-0', variant === 'card' && 'rounded-2xl border bg-card p-4 md:px-6 md:py-5', className)}
    >
      <div
        className={cn('overflow-hidden', collapsed && 'mask-[linear-gradient(to_bottom,#000_45%,transparent)]')}
        style={{ maxHeight: collapsed ? collapsedHeight : undefined }}
      >
        <MarkdownContent
          ref={contentRef}
          text={text}
          className="max-w-[75ch] text-[0.95rem] leading-relaxed [overflow-wrap:anywhere]"
        />
      </div>
      {collapsable && (
        <Button
          size="sm"
          variant="secondary"
          className="mx-auto mt-2 flex rounded-full"
          aria-expanded={expanded}
          onClick={() => setExpanded(prev => !prev)}
        >
          {expanded ? 'Voir moins' : 'Voir plus'}
          <ChevronDown className={cn('transition-transform', expanded && 'rotate-180')} />
        </Button>
      )}
    </section>
  );
};
