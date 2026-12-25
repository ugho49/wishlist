import { createFileRoute } from '@tanstack/react-router';
import { SEO } from '@wishlist/front-components/SEO';
import z from 'zod';

import { VerifyEmailPage } from '../../components/auth/VerifyEmailPage';

export const Route = createFileRoute('/_authenticated/verify-email')({
  validateSearch: z.object({
    // Six digits in the address are read as a number
    code: z.coerce.string().optional().catch(undefined),
    redirectUrl: z.string().optional().catch(undefined),
    laterUrl: z.string().optional().catch(undefined),
  }),
  component: () => {
    const { code, redirectUrl, laterUrl } = Route.useSearch();
    return (
      <>
        <SEO title="Confirmation de votre adresse" canonical="/verify-email" />
        <VerifyEmailPage code={code} redirectUrl={redirectUrl} laterUrl={laterUrl} />
      </>
    );
  },
});
