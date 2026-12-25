import type { ComponentProps } from 'react';

import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { cn } from '../../utils/cn';
import { isValidUrl } from '../../utils/router.utils';

/** The tags come from the Markdown text, so they are styled from here (sizes relative to the text around). */
const MARKDOWN_CLASSES = cn(
  '[&_p:last-child]:mb-0 [&_p]:mb-3',
  '[&_:is(h1,h2,h3,h4,h5,h6)]:my-2 [&_:is(h1,h2,h3,h4,h5,h6):first-child]:mt-0',
  '[&_h1]:text-[1.4em] [&_h2]:text-[1.3em] [&_h3]:text-[1.2em] [&_:is(h4,h5,h6)]:text-[1.1em]',
  '[&_:is(ul,ol)]:my-2 [&_:is(ul,ol)]:pl-6 [&_li]:mb-1 [&_ol]:list-decimal [&_ul]:list-disc',
  '[&_code]:rounded [&_code]:bg-primary/10 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.9em]',
  '[&_pre]:my-2 [&_pre]:overflow-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0',
  '[&_blockquote]:my-2 [&_blockquote]:border-primary/40 [&_blockquote]:border-l-4 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_blockquote]:italic',
  '[&_a]:text-primary [&_a]:underline-offset-4 [&_a:hover]:underline [&_hr]:my-4',
  '[&_table]:my-2 [&_table]:w-full [&_table]:border-collapse [&_table]:text-[0.9em]',
  '[&_:is(th,td)]:border [&_:is(th,td)]:px-2 [&_:is(th,td)]:py-1.5 [&_:is(th,td)]:text-left [&_th]:bg-muted [&_th]:font-semibold',
  '[&_img]:h-auto [&_img]:w-full [&_img]:max-w-50 [&_strong]:font-semibold',
);

const markdownComponents = {
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) =>
    href && isValidUrl(href) ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <p>{children}</p>
    ),
  img: ({ src, alt }: { src?: string; alt?: string }) => <img src={src && isValidUrl(src) ? src : ''} alt={alt} />,
};

type MarkdownContentProps = Omit<ComponentProps<'div'>, 'children'> & {
  text: string;
};

export const MarkdownContent = ({ text, className, ...props }: MarkdownContentProps) => (
  <div className={cn(MARKDOWN_CLASSES, className)} {...props}>
    <Markdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
      {text}
    </Markdown>
  </div>
);
