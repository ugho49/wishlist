import { Gift } from 'lucide-react';
import { useState } from 'react';

import { cn } from '../../utils/cn';

export type ItemPictureProps = {
  src?: string | null;
  alt?: string;
  /** Box around the picture: give it its size. */
  className?: string;
  imageClassName?: string;
};

/** Picture of a wish, or a gift when there is none or when the shop no longer serves it. */
export const ItemPicture = ({ src, alt = '', className, imageClassName }: ItemPictureProps) => {
  const [failedSrc, setFailedSrc] = useState<string>();

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden bg-linear-to-br from-secondary to-muted text-primary/45',
        className,
      )}
    >
      {src && src !== failedSrc ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className={cn('size-full object-cover', imageClassName)}
        />
      ) : (
        <Gift aria-hidden strokeWidth={1.5} className="size-[34%] max-h-16 max-w-16" />
      )}
    </span>
  );
};
