import { createFileRoute, redirect } from '@tanstack/react-router';
import z from 'zod';

import { AnonymousContainerOutlet } from '../components/common/router/outlet/AnonymousContainerOutlet';
import { AuthService } from '../core/services/auth.service';
import { safeRedirectUrl } from '../utils/auth-redirect';

export const Route = createFileRoute('/_anonymous-with-layout')({
  validateSearch: z.object({ redirectUrl: z.string().optional().catch(undefined) }),
  // Only for people already signed in as they arrive: the pages choose where to go after a login or a sign-up
  beforeLoad: ({ search }) => {
    if (new AuthService().isAuthenticated()) {
      throw redirect({ href: safeRedirectUrl(search.redirectUrl), replace: true });
    }
  },
  component: AnonymousContainerOutlet,
});
