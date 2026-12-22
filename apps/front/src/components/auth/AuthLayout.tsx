import type { PropsWithChildren, ReactNode } from 'react';

type AuthTitleProps = {
  children: ReactNode;
  description?: ReactNode;
};

export const AuthTitle = ({ children, description }: AuthTitleProps) => (
  <div className="text-center">
    <h1 className="text-[1.7rem] leading-tight">{children}</h1>
    {description ? (
      <p className="mt-2 break-words text-muted-foreground text-sm leading-relaxed">{description}</p>
    ) : null}
  </div>
);

export const AuthDivider = () => (
  <div className="flex items-center gap-3 text-muted-foreground text-sm before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
    ou
  </div>
);

/** The links under a form: each one is tall enough for a thumb. */
export const AuthLinks = ({ children }: PropsWithChildren) => (
  <div className="-mb-2 flex flex-col items-center text-sm [&_a]:inline-flex [&_a]:min-h-10 [&_a]:items-center [&_a]:font-medium">
    {children}
  </div>
);

/** A question and its link on one line. */
export const AuthLinkRow = ({ children }: PropsWithChildren) => (
  <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-muted-foreground">{children}</p>
);
