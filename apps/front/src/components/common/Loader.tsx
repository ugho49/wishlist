import type { PropsWithChildren } from 'react';

import { Loading } from './Loading';

type LoaderProps = {
  loading: boolean;
  className?: string;
};

export const Loader = ({ children, loading, className }: PropsWithChildren<LoaderProps>) => {
  if (loading) {
    return <Loading className={className} />;
  }

  return <>{children}</>;
};
