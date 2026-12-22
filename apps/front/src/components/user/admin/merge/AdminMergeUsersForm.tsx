import type { ComponentProps, ReactNode } from 'react';
import type { MergeCandidate, MergeEvent, MergeProfileField, MergeSelection, MergeWishlist } from './merge-selection';

import { Merge } from 'lucide-react';
import { DateTime } from 'luxon';
import { useMemo, useState } from 'react';
import { match, P } from 'ts-pattern';

import { AdminUserMergeSide } from '../../../../gql';
import { cn } from '../../../../utils/cn';
import { ConfirmButton } from '../../../common/ConfirmButton';
import { getAttendeeRoleLabel } from '../../../event/attendee-role';
import { EventIcon } from '../../../event/EventIcon';
import { Alert } from '../../../ui/alert';
import { Avatar } from '../../../ui/avatar';
import { Badge } from '../../../ui/badge';
import { Checkbox, ChoiceLabel, Radio, RadioGroup, Switch } from '../../../ui/choice';
import { UserAccountProviderChip } from '../UserAccountProviderChip';
import { getAccountProviderLabel } from '../user-account-provider';
import {
  getDefaultSelection,
  getEventLockReason,
  getProfileValue,
  getSecretSantaConflicts,
  getSharedEventIds,
  getSourceOnlyEvents,
  highestRole,
  isOwnedByTarget,
  MERGE_PROFILE_FIELDS,
  setAccountSelected,
  setEventSelected,
  setWishlistSelected,
} from './merge-selection';

const PROFILE_LABELS: Record<MergeProfileField, string> = {
  email: 'Email',
  firstName: 'Prénom',
  lastName: 'Nom',
  birthday: 'Date de naissance',
  picture: 'Photo',
};

const PROFILE_ROW = 'grid grid-cols-2 gap-x-3 px-4 sm:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1fr)]';

type BlockProps = { id: string; title: string; hint?: ReactNode; children: ReactNode };

const Block = ({ id, title, hint, children }: BlockProps) => (
  <section aria-labelledby={id} className="flex flex-col gap-2">
    <h3 id={id} className="text-base">
      {title}
    </h3>
    {hint ? <BlockHint>{hint}</BlockHint> : null}
    {children}
  </section>
);

const BlockHint = ({ children }: { children: ReactNode }) => (
  <p className="wrap-anywhere text-muted-foreground text-sm">{children}</p>
);

const RowList = ({ children }: { children: ReactNode }) => <ul className="divide-y rounded-2xl border">{children}</ul>;

type RowProps = {
  checkbox: Omit<ComponentProps<typeof Checkbox>, 'onCheckedChange'>;
  onChange?: (checked: boolean) => void;
  dropped?: boolean;
  title: ReactNode;
  meta: ReactNode;
  tone?: 'default' | 'warning' | 'error';
};

/** The whole row toggles the checkbox. */
const Row = ({ checkbox, onChange, dropped = false, title, meta, tone = 'default' }: RowProps) => (
  <li>
    <ChoiceLabel
      className={cn('px-4 py-3', dropped && 'opacity-75')}
      control={<Checkbox {...checkbox} onCheckedChange={checked => onChange?.(checked === true)} />}
    >
      <span className="wrap-anywhere flex flex-wrap items-center gap-1.5 font-medium">{title}</span>
      <span
        className={cn(
          'wrap-anywhere mt-0.5 block text-muted-foreground text-xs',
          tone === 'warning' && 'text-warning',
          tone === 'error' && 'text-destructive',
        )}
      >
        {meta}
      </span>
    </ChoiceLabel>
  </li>
);

const formatDate = (iso: string) => DateTime.fromISO(iso).toLocaleString(DateTime.DATE_MED);

const pluralize = (count: number, singular: string, plural = `${singular}s`) =>
  `${count} ${count > 1 ? plural : singular}`;

type AdminMergeUsersFormProps = {
  source: MergeCandidate;
  target: MergeCandidate;
  merging: boolean;
  onMerge: (selection: MergeSelection) => void;
};

export const AdminMergeUsersForm = ({ source, target, merging, onMerge }: AdminMergeUsersFormProps) => {
  const [selection, setSelection] = useState(() => getDefaultSelection(source, target));

  const sharedEventIds = useMemo(() => getSharedEventIds(source, target), [source, target]);
  const sourceOnlyEvents = useMemo(() => getSourceOnlyEvents(source, target), [source, target]);
  const secretSantaConflicts = useMemo(() => getSecretSantaConflicts(source, target), [source, target]);
  const eventTitles = useMemo(
    () => new Map([...source.events, ...target.events].map(event => [event.id, event.title])),
    [source, target],
  );

  const sourceName = `${source.user.firstName} ${source.user.lastName}`;
  const keptEmail = selection.profile.email === AdminUserMergeSide.Source ? source.user.email : target.user.email;
  const droppedWishlists = source.wishlists.filter(
    wishlist => !isOwnedByTarget(wishlist, target) && !selection.wishlistIds.includes(wishlist.id),
  );
  const droppedEvents = sourceOnlyEvents.filter(event => !selection.eventIds.includes(event.id));

  return (
    <div className="flex flex-col gap-8">
      {secretSantaConflicts.length > 0 ? (
        <Alert severity="error">
          Les deux comptes participent au secret santa de{' '}
          {secretSantaConflicts.map(event => `« ${event.title} »`).join(', ')}. Retirez l'un des deux du secret santa
          avant de fusionner.
        </Alert>
      ) : null}

      <Block id="merge-profile" title="Profil" hint="Choisissez la valeur à garder pour chaque champ.">
        <div className="divide-y rounded-2xl border">
          <div className={cn(PROFILE_ROW, 'py-2.5 font-medium text-muted-foreground text-xs')}>
            <span className="sm:col-start-2">Compte conservé</span>
            <span>Compte fusionné</span>
          </div>
          {MERGE_PROFILE_FIELDS.map(field => {
            const identical = getProfileValue(source.user, field) === getProfileValue(target.user, field);
            return (
              <RadioGroup
                key={field}
                aria-label={PROFILE_LABELS[field]}
                className={cn(PROFILE_ROW, 'items-center py-1.5')}
                disabled={identical || merging}
                value={selection.profile[field]}
                onValueChange={side =>
                  setSelection(prev => ({
                    ...prev,
                    profile: { ...prev.profile, [field]: side as AdminUserMergeSide },
                  }))
                }
              >
                <span className="font-medium text-sm max-sm:col-span-2 max-sm:pt-1.5">{PROFILE_LABELS[field]}</span>
                {[AdminUserMergeSide.Target, AdminUserMergeSide.Source].map(side => (
                  <ChoiceLabel
                    key={side}
                    className="min-w-0"
                    control={
                      <Radio
                        value={side}
                        aria-label={`${PROFILE_LABELS[field]} du compte ${side === AdminUserMergeSide.Source ? 'fusionné' : 'conservé'}`}
                      />
                    }
                  >
                    <ProfileFieldValue field={field} candidate={side === AdminUserMergeSide.Source ? source : target} />
                  </ChoiceLabel>
                ))}
              </RadioGroup>
            );
          })}
        </div>
      </Block>

      <Block
        id="merge-accounts"
        title="Connexions"
        hint={
          <>
            Les connexions cochées passent sur le compte conservé. La connexion par mot de passe se fera avec l'email
            retenu ({keptEmail}).
          </>
        }
      >
        {source.user.accounts.length === 0 ? (
          <BlockHint>Le compte fusionné n'a aucune connexion.</BlockHint>
        ) : (
          <RowList>
            {source.user.accounts.map(account => {
              const selected = selection.accountIds.includes(account.id);
              const targetAccount = target.user.accounts.find(a => a.provider === account.provider);
              const providerLabel = getAccountProviderLabel(account.provider);
              const status = match({ selected, targetAccount })
                .with(
                  { selected: true, targetAccount: P.nonNullable },
                  ({ targetAccount: replaced }) =>
                    `Remplace la connexion ${providerLabel} du compte conservé (${replaced.email})`,
                )
                .with(
                  { targetAccount: P.nonNullable },
                  ({ targetAccount: kept }) => `Le compte conservé garde sa connexion ${providerLabel} (${kept.email})`,
                )
                .with({ selected: true }, () => 'Ajoutée au compte conservé')
                .otherwise(() => 'Supprimée avec le compte fusionné');
              return (
                <Row
                  key={account.id}
                  dropped={!selected}
                  checkbox={{
                    checked: selected,
                    disabled: merging,
                    'aria-label': `Garder la connexion ${providerLabel} ${account.email}`,
                  }}
                  onChange={checked => setSelection(prev => setAccountSelected(prev, account.id, checked))}
                  title={
                    <>
                      <UserAccountProviderChip provider={account.provider} />
                      {account.email}
                    </>
                  }
                  meta={status}
                  tone={selected && targetAccount ? 'warning' : 'default'}
                />
              );
            })}
          </RowList>
        )}
      </Block>

      <Block
        id="merge-events"
        title="Évènements"
        hint={
          <>
            Les évènements en commun sont toujours fusionnés (le rôle le plus élevé est gardé). Le compte conservé
            participe déjà à {pluralize(target.events.length, 'évènement')}.
          </>
        }
      >
        {source.events.length === 0 ? (
          <BlockHint>Le compte fusionné ne participe à aucun évènement.</BlockHint>
        ) : (
          <RowList>
            {source.events.map(event =>
              sharedEventIds.has(event.id) ? (
                <SharedEventRow key={event.id} event={event} targetEvent={target.events.find(e => e.id === event.id)} />
              ) : (
                <SourceEventRow
                  key={event.id}
                  event={event}
                  selected={selection.eventIds.includes(event.id)}
                  lockReason={getEventLockReason(event, selection, source)}
                  disabled={merging}
                  onChange={checked => setSelection(prev => setEventSelected(prev, event.id, checked))}
                />
              ),
            )}
          </RowList>
        )}
      </Block>

      <Block
        id="merge-wishlists"
        title="Listes"
        hint="Une liste non cochée est supprimée avec ses idées (ou perd sa co-gestion)."
      >
        {source.wishlists.length === 0 ? (
          <BlockHint>Le compte fusionné n'a aucune liste.</BlockHint>
        ) : (
          <RowList>
            {source.wishlists.map(wishlist => (
              <WishlistRow
                key={wishlist.id}
                wishlist={wishlist}
                eventTitles={eventTitles}
                ownedByTarget={isOwnedByTarget(wishlist, target)}
                selected={selection.wishlistIds.includes(wishlist.id)}
                disabled={merging}
                onChange={checked =>
                  setSelection(prev => setWishlistSelected(prev, wishlist, checked, sourceOnlyEvents))
                }
              />
            ))}
          </RowList>
        )}
      </Block>

      <Block id="merge-reservations" title="Réservations">
        <ChoiceLabel
          control={
            <Switch
              disabled={source.reservedItemCount === 0 || merging}
              checked={selection.transferReservations}
              onCheckedChange={checked => setSelection(prev => ({ ...prev, transferReservations: checked }))}
            />
          }
        >
          {source.reservedItemCount === 0
            ? "Le compte fusionné n'a réservé aucune idée"
            : `Transférer ${pluralize(source.reservedItemCount, 'idée réservée', 'idées réservées')}`}
        </ChoiceLabel>
        {source.reservedItemCount > 0 ? (
          <BlockHint>Une idée réservée par les deux comptes reste réservée une seule fois.</BlockHint>
        ) : null}
      </Block>

      <div className="flex flex-col gap-4 border-t pt-5 md:flex-row md:items-center md:justify-between">
        <p className="wrap-anywhere text-muted-foreground text-sm">
          {sourceName} ({source.user.email}) sera supprimé.
          {droppedEvents.length > 0 ? ` Retiré de ${pluralize(droppedEvents.length, 'évènement')}.` : ''}
          {droppedWishlists.length > 0 ? ` ${pluralize(droppedWishlists.length, 'liste')} non transférée(s).` : ''}
        </p>
        <ConfirmButton
          variant="destructive"
          destructive
          loading={merging}
          disabled={merging || secretSantaConflicts.length > 0}
          confirmTitle="Fusionner les comptes"
          confirmText={`${sourceName} (${source.user.email}) sera supprimé définitivement après avoir transmis la sélection au compte conservé. Tout ce qui n'est pas coché sera supprimé avec lui. Cette action est irréversible.`}
          confirmButton="Fusionner"
          onClick={() => onMerge(selection)}
        >
          <Merge /> Fusionner
        </ConfirmButton>
      </div>
    </div>
  );
};

const ProfileFieldValue = ({ field, candidate }: { field: MergeProfileField; candidate: MergeCandidate }) => {
  const value = getProfileValue(candidate.user, field);
  if (field === 'picture' && value) return <Avatar src={value} className="size-8" />;

  const text = match(field)
    .with('picture', () => <i>Aucune</i>)
    .with('birthday', () => (value ? formatDate(value) : <i>Non renseignée</i>))
    .otherwise(() => value);

  return (
    <span className="block truncate" title={value ?? undefined}>
      {text}
    </span>
  );
};

const EventTitle = ({ event, children }: { event: MergeEvent; children?: ReactNode }) => (
  <>
    <EventIcon icon={event.icon ?? undefined} size="small" />
    {event.title}
    <Badge variant="outline">{getAttendeeRoleLabel(event.role)}</Badge>
    {event.inSecretSanta ? <Badge variant="secondary">Secret santa</Badge> : null}
    {children}
  </>
);

const SharedEventRow = ({ event, targetEvent }: { event: MergeEvent; targetEvent?: MergeEvent }) => {
  const conflict = event.inSecretSanta && targetEvent?.inSecretSanta;
  const finalRole = targetEvent ? highestRole(event.role, targetEvent.role) : event.role;

  return (
    <Row
      checkbox={{ checked: true, disabled: true, 'aria-label': `Évènement en commun ${event.title}` }}
      title={
        <EventTitle event={event}>
          <Badge variant="info">En commun</Badge>
        </EventTitle>
      }
      meta={
        conflict
          ? 'Les deux comptes participent au secret santa : fusion impossible'
          : `${formatDate(event.eventDate)} · rôle final : ${getAttendeeRoleLabel(finalRole)}`
      }
      tone={conflict ? 'error' : 'default'}
    />
  );
};

const SourceEventRow = ({
  event,
  selected,
  lockReason,
  disabled,
  onChange,
}: {
  event: MergeEvent;
  selected: boolean;
  lockReason?: string;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) => (
  <Row
    dropped={!selected}
    checkbox={{
      checked: selected,
      disabled: disabled || (selected && lockReason !== undefined),
      'aria-label': `Transférer l'évènement ${event.title}`,
    }}
    onChange={onChange}
    title={<EventTitle event={event} />}
    meta={
      <>
        {formatDate(event.eventDate)}
        {selected && lockReason ? ` · obligatoire : ${lockReason.toLowerCase()}` : ''}
        {selected ? '' : ' · le compte fusionné en sera retiré'}
      </>
    }
  />
);

const WishlistRow = ({
  wishlist,
  eventTitles,
  ownedByTarget,
  selected,
  disabled,
  onChange,
}: {
  wishlist: MergeWishlist;
  eventTitles: Map<string, string>;
  ownedByTarget: boolean;
  selected: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) => {
  const events = wishlist.eventIds.map(id => eventTitles.get(id)).filter(Boolean);
  const status = match({ ownedByTarget, selected, isCoOwner: wishlist.isCoOwner })
    .with({ ownedByTarget: true }, () => 'Appartient déjà au compte conservé')
    .with({ selected: true, isCoOwner: true }, () => 'Le compte conservé devient co-gestionnaire')
    .with({ selected: true }, () => 'Transférée au compte conservé')
    .with({ isCoOwner: true }, () => 'La co-gestion sera retirée')
    .otherwise(() => `Supprimée avec ses ${pluralize(wishlist.itemCount, 'idée')}`);

  return (
    <Row
      dropped={!selected && !ownedByTarget}
      checkbox={{
        checked: selected || ownedByTarget,
        disabled: disabled || ownedByTarget,
        'aria-label': `Transférer la liste ${wishlist.title}`,
      }}
      onChange={onChange}
      title={
        <>
          {wishlist.title}
          <Badge variant="outline">{pluralize(wishlist.itemCount, 'idée')}</Badge>
          {wishlist.isCoOwner ? <Badge variant="outline">Co-gestion</Badge> : null}
        </>
      }
      meta={events.length > 0 ? `${status} · ${events.join(', ')}` : status}
      tone={!selected && !ownedByTarget && !wishlist.isCoOwner ? 'warning' : 'default'}
    />
  );
};
