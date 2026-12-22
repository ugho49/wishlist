import type { SecretSantaUserId } from '@wishlist/common';
import type { ReactNode } from 'react';
import type { DataTableColumn } from '../../ui/data-table';
import type { SecretSantaFormInput } from '../EditSecretSantaFormDialog';
import type { SecretSantaItem } from '../secret-santa.types';

import { ArrowRight, CircleX, SlidersHorizontal, Trash2 } from 'lucide-react';
import { DateTime } from 'luxon';
import { useState } from 'react';
import { match } from 'ts-pattern';

import { SecretSantaStatus } from '../../../gql';
import { eurosFormatter } from '../../../utils/currency.utils';
import { ADMIN_MAIN_COLUMN, AdminMainCell } from '../../admin/AdminMainCell';
import { AdminSection } from '../../admin/AdminSection';
import { BreaklineText } from '../../common/BreaklineText';
import { ConfirmButton } from '../../common/ConfirmButton';
import { ConfirmIconButton } from '../../common/ConfirmIconButton';
import { Avatar } from '../../ui/avatar';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { DataTable } from '../../ui/data-table';
import { EditSecretSantaFormDialog } from '../EditSecretSantaFormDialog';

type AdminSecretSantaProps = {
  secretSanta: SecretSantaItem;
  loading?: boolean;
  deleteSecretSanta: () => void;
  startSecretSanta: () => void;
  cancelSecretSanta: () => void;
  updateSecretSanta: (input: SecretSantaFormInput) => void;
  removeSecretSantaUser: (secretSantaUserId: SecretSantaUserId) => void;
};

const secretSantaStatusLabel = (status: SecretSantaStatus) =>
  match(status)
    .with(SecretSantaStatus.Created, () => 'Brouillon')
    .with(SecretSantaStatus.Started, () => 'Tirage effectué')
    .exhaustive();

type SecretSantaUser = SecretSantaItem['users'][number];

const userEmail = ({ attendee }: SecretSantaUser) => attendee.user?.email ?? attendee.pendingEmail;

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-muted-foreground text-xs">{label}</dt>
    <dd className="wrap-anywhere mt-1 font-medium text-sm">{children}</dd>
  </div>
);

export const AdminSecretSanta = ({
  secretSanta,
  loading = false,
  deleteSecretSanta,
  startSecretSanta,
  cancelSecretSanta,
  updateSecretSanta,
  removeSecretSantaUser,
}: AdminSecretSantaProps) => {
  const [openEditModal, setOpenEditModal] = useState(false);
  const started = secretSanta.status === SecretSantaStatus.Started;

  const columns: DataTableColumn<SecretSantaUser>[] = [
    {
      id: 'pictureUrl',
      header: '',
      className: 'w-12 pr-0',
      cell: ({ attendee }) => <Avatar src={attendee.user?.pictureUrl} className="size-8 align-middle" />,
    },
    {
      id: 'firstname',
      header: 'Prénom',
      className: ADMIN_MAIN_COLUMN,
      sortValue: ({ attendee }) => attendee.user?.firstName,
      cell: user => (
        <AdminMainCell details={userEmail(user)}>
          {user.attendee.user?.firstName ?? '-'}
          <span className="md:hidden"> {user.attendee.user?.lastName}</span>
        </AdminMainCell>
      ),
    },
    {
      id: 'lastname',
      header: 'Nom',
      className: 'max-md:hidden',
      sortValue: ({ attendee }) => attendee.user?.lastName,
      cell: ({ attendee }) => attendee.user?.lastName ?? '-',
    },
    { id: 'email', header: 'Email', className: 'max-md:hidden', sortValue: userEmail, cell: userEmail },
    {
      id: 'id',
      header: 'Actions',
      align: 'center',
      className: 'w-20',
      cell: user => (
        <ConfirmIconButton
          confirmTitle="Supprimer le participant"
          confirmText="Êtes-vous sûr de vouloir supprimer ce participant ?"
          onClick={() => removeSecretSantaUser(user.id)}
          disabled={started || loading}
          size="icon-sm"
          variant="destructive-ghost"
          destructive
        >
          <Trash2 />
        </ConfirmIconButton>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <EditSecretSantaFormDialog
        title="Modifier le secret santa"
        open={openEditModal}
        saveButtonText="Modifier"
        handleSubmit={input => {
          setOpenEditModal(false);
          void updateSecretSanta(input);
        }}
        handleClose={() => setOpenEditModal(false)}
        input={{ budget: secretSanta.budget, description: secretSanta.description }}
      />
      <AdminSection>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
          <Detail label="Statut">
            <Badge variant={started ? 'success' : 'neutral'}>{secretSantaStatusLabel(secretSanta.status)}</Badge>
          </Detail>
          <Detail label="Nombre de participants">{secretSanta.users.length}</Detail>
          <Detail label="Créé le">
            {DateTime.fromISO(secretSanta.createdAt || '').toLocaleString(DateTime.DATETIME_MED_WITH_SECONDS)}
          </Detail>
          <Detail label="Budget Max">
            {secretSanta.budget ? eurosFormatter.format(secretSanta.budget) : 'Non défini'}
          </Detail>
        </dl>

        {secretSanta.description ? (
          <dl className="mt-5">
            <Detail label="Description">
              <BreaklineText text={secretSanta.description} />
            </Detail>
          </dl>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2 md:flex-row md:justify-end">
          {started ? (
            <ConfirmButton
              confirmTitle="Confirmer l'annulation du tirage"
              confirmText="Êtes-vous sûr de vouloir annuler le tirage ? Cette action est irréversible."
              variant="destructive-outline"
              destructive
              loading={loading}
              disabled={loading}
              onClick={() => cancelSecretSanta()}
            >
              <CircleX /> Annuler le tirage
            </ConfirmButton>
          ) : (
            <>
              <ConfirmButton
                confirmTitle="Confirmer la suppression du secret santa"
                confirmText="Êtes-vous sûr de vouloir supprimer le secret santa ? Cette action est irréversible."
                variant="destructive-ghost"
                destructive
                loading={loading}
                disabled={loading}
                onClick={() => deleteSecretSanta()}
              >
                <Trash2 /> Supprimer
              </ConfirmButton>
              <Button variant="outline" loading={loading} onClick={() => setOpenEditModal(true)}>
                <SlidersHorizontal /> Modifier
              </Button>
              <ConfirmButton
                confirmTitle="Confirmer le lancement du tirage"
                confirmText="Êtes-vous sûr de vouloir lancer le tirage ?"
                loading={loading}
                disabled={loading}
                onClick={() => startSecretSanta()}
              >
                Lancer le tirage <ArrowRight />
              </ConfirmButton>
            </>
          )}
        </div>
      </AdminSection>

      <DataTable columns={columns} rows={secretSanta.users} getRowKey={user => user.id} emptyText="Aucun participant" />
    </div>
  );
};
