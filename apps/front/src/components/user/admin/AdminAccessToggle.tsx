import type { UserId } from '@wishlist/common';

import { useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';

import { useAdminSetUserAdminMutation, useAdminUserDetailQuery, useAdminUsersStatsQuery } from '../../../gql';
import { useSettle } from '../../../hooks';
import { cn } from '../../../utils/cn';
import { IconBadge } from '../../common/IconBadge';
import { Switch } from '../../ui/choice';
import { ConfirmDialog } from '../../ui/confirm-dialog';

type AdminAccessToggleProps = {
  userId: UserId;
  isAdmin: boolean;
};

/** Gives or takes back the access to the administration. For super-admins. */
export const AdminAccessToggle = ({ userId, isAdmin }: AdminAccessToggleProps) => {
  const settle = useSettle();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const nextIsAdmin = !isAdmin;

  const { mutateAsync: setUserAdmin, isPending } = useAdminSetUserAdminMutation();

  const onConfirm = async () => {
    setConfirmOpen(false);
    const saved = await settle(setUserAdmin({ userId, isAdmin: nextIsAdmin }), {
      success: nextIsAdmin ? 'Utilisateur nommé admin' : 'Accès admin retiré',
    });
    if (!saved) return;

    void queryClient.invalidateQueries({ queryKey: useAdminUserDetailQuery.getKey({ userId }) });
    void queryClient.invalidateQueries({ queryKey: [useAdminUsersStatsQuery.rootKey] });
  };

  return (
    <>
      <div className="flex items-center gap-3 bg-muted/60 p-4 md:gap-4 md:px-6">
        <IconBadge className={cn(isAdmin ? 'bg-primary/10' : 'text-muted-foreground')}>
          <ShieldCheck />
        </IconBadge>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-sm">Accès administration</p>
          <p className="mt-0.5 text-muted-foreground text-xs">
            {isAdmin
              ? 'Peut gérer les utilisateurs, les évènements et les listes.'
              : "Donne accès à l'espace d'administration."}
          </p>
        </div>
        <Switch
          checked={isAdmin}
          disabled={isPending}
          aria-label="Accès administration"
          onCheckedChange={() => setConfirmOpen(true)}
        />
      </div>
      <ConfirmDialog
        open={confirmOpen}
        title={nextIsAdmin ? 'Nommer admin' : "Retirer l'accès admin"}
        text={
          nextIsAdmin
            ? "Cet utilisateur pourra accéder à l'espace d'administration."
            : "Cet utilisateur n'aura plus accès à l'espace d'administration. Ses sessions seront révoquées."
        }
        confirmLabel={nextIsAdmin ? 'Nommer admin' : 'Retirer'}
        destructive={!nextIsAdmin}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void onConfirm()}
      />
    </>
  );
};
