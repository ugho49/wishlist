import { useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { DateTime } from 'luxon';
import { match } from 'ts-pattern';

import {
  rejectionMessage,
  rejectionPattern,
  type UserProfileCurrentUserQuery,
  useRevokeUserSessionMutation,
  useUserProfileCurrentUserQuery,
} from '../../gql';
import { useLogout } from '../../hooks/useLogout';
import { useToast } from '../../hooks/useToast';
import { Card } from '../common/Card';
import { ConfirmButton } from '../common/ConfirmButton';
import { Loader } from '../common/Loader';
import { Subtitle } from '../common/Subtitle';
import { Badge } from '../ui/badge';
import { IconBadge } from './IconBadge';
import { SessionDeviceIcon } from './SessionDeviceIcon';

type UserSessionItem = NonNullable<
  Extract<UserProfileCurrentUserQuery['currentUser'], { __typename: 'CurrentUser' }>['sessions']
>[number];

const formatDate = (value: string) => DateTime.fromISO(value).toLocaleString(DateTime.DATETIME_MED);

export const UserTabSessions = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const logout = useLogout();
  const { data, isLoading } = useUserProfileCurrentUserQuery();
  const { mutateAsync: revokeSession, isPending: revokingOne } = useRevokeUserSessionMutation();

  const sessions: UserSessionItem[] =
    data?.currentUser.__typename === 'CurrentUser' ? (data.currentUser.sessions ?? []) : [];

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['UserProfileCurrentUser'] });

  const disconnectSession = async (session: UserSessionItem) => {
    if (session.current) {
      await logout();
      return;
    }

    const res = await revokeSession({ input: { sessionId: session.id } });
    match(res.revokeSession)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Appareil déconnecté', variant: 'info' });
        void invalidate();
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  return (
    <Card>
      <Subtitle>Appareils connectés ({sessions.length})</Subtitle>

      <Loader loading={isLoading}>
        {sessions.length === 0 ? (
          <p className="text-muted-foreground text-sm">Aucune session active.</p>
        ) : (
          <ul className="divide-y">
            {sessions.map(session => {
              const browserLabel = [session.device.browser, session.device.browserVersion].filter(Boolean).join(' ');
              const osLabel = [session.device.os, session.device.osVersion].filter(Boolean).join(' ');
              return (
                <li
                  key={session.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
                >
                  <IconBadge>
                    <SessionDeviceIcon type={session.device.type} />
                  </IconBadge>
                  <div className="min-w-0 text-muted-foreground text-sm leading-snug">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-base text-foreground">
                      {browserLabel}
                      {session.current ? <Badge variant="success">Cet appareil</Badge> : null}
                    </p>
                    <p className="mt-0.5 break-words">
                      {[session.device.label, osLabel].filter(Boolean).join(' · ')}
                      {session.ip ? ` · ${session.ip}` : ''}
                    </p>
                    <p className="mt-0.5">
                      Connecté le {formatDate(session.createdAt)} · Dernière activité {formatDate(session.lastUsedAt)}
                    </p>
                  </div>
                  <ConfirmButton
                    confirmTitle={session.current ? 'Se déconnecter' : 'Déconnecter cet appareil'}
                    confirmText={
                      session.current
                        ? 'Vous allez être déconnecté de cet appareil.'
                        : 'Cet appareil devra se reconnecter.'
                    }
                    onClick={() => void disconnectSession(session)}
                    loading={revokingOne}
                    disabled={revokingOne}
                    destructive
                    size="sm"
                    variant="destructive-ghost"
                    className="col-start-2 -ml-3 h-10 justify-self-start sm:col-start-3 sm:ml-0"
                  >
                    <LogOut />
                    Déconnecter
                  </ConfirmButton>
                </li>
              );
            })}
          </ul>
        )}
      </Loader>
    </Card>
  );
};
