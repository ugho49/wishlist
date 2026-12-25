import type { ClassValue } from 'clsx';
import type { ReactNode } from 'react';

import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Joins class names; when two Tailwind classes conflict, the last one wins. */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/** True when React would render something for this node. */
export const hasContent = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== '';
