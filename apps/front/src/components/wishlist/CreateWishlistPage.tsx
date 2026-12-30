import type { SelectableEvent } from '../event/SearchEventSelect';

import { useMutation } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { INPUT_LIMITS, MAX_EVENTS_BY_LIST } from '@wishlist/common';
import uniq from 'lodash/uniq';
import { ChevronLeft, ChevronRight, Save, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useInterval } from 'usehooks-ts';

import { createWishlistMultipart } from '../../api/upload';
import { OPTIONAL_QUERY } from '../../core/query-client';
import { trackUsage } from '../../core/usage/usage-tracking';
import { EventKind, isRejection, rejectionMessage, useEventSelectAvailableEventsQuery, WishlistMode } from '../../gql';
import { useObjectUrl, useToast } from '../../hooks';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { useStepFocus } from '../../hooks/useStepFocus';
import { errorMessage } from '../../utils/user-facing-error';
import { getRandomPlaceholderName } from '../../utils/wishlist.utils';
import { Card } from '../common/Card';
import { Loader } from '../common/Loader';
import { QueryErrorAlert } from '../common/QueryErrorAlert';
import { Subtitle } from '../common/Subtitle';
import { TextareaMarkdown } from '../common/TextareaMarkdown';
import { Title } from '../common/Title';
import { SearchEventSelect } from '../event/SearchEventSelect';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { CreateWishlistSteps } from './CreateWishlistSteps';
import { WishlistEventSummary } from './WishlistEventSummary';
import { WishlistModeNotice } from './WishlistModeNotice';
import { WishlistModePicker } from './WishlistModePicker';
import { WishlistPreview } from './WishlistPreview';

const steps = ['Type de liste', 'Informations', 'Evènements'];

export const CreateWishlistPage = () => {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const { fromEvent } = useSearch({ from: '/_authenticated/_with-layout/wishlists/new' });
  const { firstName: userFirstName, pictureUrl: userPictureUrl } = useCurrentUser({ required: true }) ?? {};
  const [step, setStep] = useState(1);
  const stepTitleRef = useStepFocus<HTMLHeadingElement>(step);
  const [mode, setMode] = useState<WishlistMode | undefined>();
  const [ownerName, setOwnerName] = useState('');
  const [description, setDescription] = useState('');
  const [events, setEvents] = useState<SelectableEvent[]>([]);
  const [namePlaceholder, setNamePlaceholder] = useState<string>(getRandomPlaceholderName());
  const [logo, setLogo] = useState<File | undefined>();
  const logoUrl = useObjectUrl(logo);

  useInterval(() => {
    setNamePlaceholder(getRandomPlaceholderName());
  }, 2000);

  const availableEventsQuery = useEventSelectAvailableEventsQuery(
    { filters: { limit: 100, onlyFuture: true, kind: EventKind.Event } },
    { ...OPTIONAL_QUERY, select: d => d.events, enabled: !fromEvent },
  );
  const { data: availableEventsData, isLoading: availableEventsLoading } = availableEventsQuery;
  const availableEvents = useMemo(
    () => (availableEventsData?.__typename === 'GetEventsPagedResponse' ? availableEventsData.data : []),
    [availableEventsData],
  );
  const availableEventsRejection =
    availableEventsData && isRejection(availableEventsData) ? availableEventsData : undefined;

  const nextStepEnabled = ownerName?.trim() !== '';
  const eventIds = fromEvent ? [fromEvent] : uniq(events.map(event => event.id));

  // Coming back to step 1 and picking the same mode keeps what was already typed
  const chooseMode = (newMode: WishlistMode) => {
    if (newMode !== mode) {
      setMode(newMode);
      setOwnerName(newMode === WishlistMode.Surprise ? (userFirstName ?? '') : '');
      setLogo(undefined);
    }
    setStep(2);
  };

  const { mutateAsync: createWishlist, isPending: loading } = useMutation({
    mutationFn: () =>
      createWishlistMultipart(
        {
          title: `Liste de ${ownerName.trim()}`,
          description: description === '' ? undefined : description,
          mode,
          event_ids: eventIds,
        },
        logo,
      ),
    onError: error => addToast({ message: errorMessage(error), variant: 'error' }),
    onSuccess: wishlist => {
      trackUsage('wishlist_created', { is_public: false, mode, events_count: eventIds.length });
      addToast({ message: 'Liste créé avec succès', variant: 'success' });
      void navigate({
        to: '/wishlists/$wishlistId',
        params: { wishlistId: wishlist.id },
        search: fromEvent ? { fromEvent } : {},
      });
    },
  });

  return (
    <>
      <Title breadcrumbs={[{ label: 'Mes listes', to: '/wishlists' }, { label: 'Créer une liste' }]}>
        Créer une liste
      </Title>
      <CreateWishlistSteps labels={fromEvent ? steps.slice(0, -1) : steps} current={step} />
      <Loader loading={userFirstName === undefined}>
        <Card className="mx-auto mt-5 max-w-xl md:mt-8">
          {step === 1 && (
            <>
              <Subtitle ref={stepTitleRef} tabIndex={-1}>
                Qui va recevoir les cadeaux ?
              </Subtitle>
              <WishlistModePicker
                value={mode}
                onChange={chooseMode}
                onPublicList={fromEvent ? undefined : () => void navigate({ to: '/lists/new' })}
              />
            </>
          )}

          {step === 2 && mode && (
            <form
              noValidate
              className="flex flex-col gap-5"
              onSubmit={e => {
                // Enter would submit the form and reload the page
                e.preventDefault();
                if (nextStepEnabled && !fromEvent) setStep(3);
              }}
            >
              <Subtitle ref={stepTitleRef} tabIndex={-1} className="mb-0">
                Ajouter les informations
              </Subtitle>

              <WishlistPreview
                title={`Liste de ${ownerName.trim() || '…'}`}
                logoUrl={logoUrl}
                mode={mode}
                ownerPictureUrl={userPictureUrl}
                loading={loading}
                onLogoChange={file => setLogo(file)}
                onLogoRemove={() => setLogo(undefined)}
              />

              {/* In surprise mode the list takes the user's first name, shown in the preview (editable later) */}
              {mode === WishlistMode.Shared && (
                <TextField
                  label="Prénom de la personne"
                  required
                  autoComplete="off"
                  disabled={loading}
                  value={ownerName}
                  maxLength={90}
                  placeholder={namePlaceholder}
                  onChange={e => setOwnerName(e.target.value)}
                />
              )}

              <TextareaMarkdown
                label="Description"
                autoComplete="off"
                disabled={loading}
                value={description}
                maxLength={INPUT_LIMITS.description}
                placeholder="Une petite description (supporte le markdown) ..."
                onChange={e => setDescription(e.target.value)}
              />

              <WishlistModeNotice mode={mode} />
            </form>
          )}

          {step === 3 && (
            <>
              <Subtitle ref={stepTitleRef} tabIndex={-1}>
                Gérer les évènements
              </Subtitle>

              <QueryErrorAlert query={availableEventsQuery} className="mb-4" />
              {availableEventsRejection && (
                <Alert severity="error" className="mb-4">
                  {rejectionMessage(availableEventsRejection)}
                </Alert>
              )}

              <SearchEventSelect
                label="Ajouter un évènement"
                loading={availableEventsLoading}
                disabled={loading || events.length === MAX_EVENTS_BY_LIST}
                options={availableEvents}
                excludedEventIds={events.map(e => e.id)}
                onChange={val => setEvents(prevState => [...prevState, val])}
              />

              {events.length > 0 && (
                <ul className="mt-5 divide-y border-t">
                  {events.map(event => (
                    <li key={event.id} className="fade-in-0 flex animate-in items-center gap-3 py-2.5">
                      <WishlistEventSummary
                        event={event}
                        action={
                          <Button
                            variant="destructive-ghost"
                            size="icon"
                            aria-label={`Retirer ${event.title}`}
                            onClick={() => setEvents(prev => prev.filter(value => value.id !== event.id))}
                          >
                            <Trash2 />
                          </Button>
                        }
                      />
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {step > 1 && (
            <div className="mt-6 flex items-center justify-between gap-2">
              <Button variant="ghost" className="px-3" onClick={() => setStep(prev => prev - 1)}>
                <ChevronLeft /> Précédent
              </Button>
              {step < 3 && !fromEvent && (
                <Button className="max-sm:flex-1" onClick={() => setStep(prev => prev + 1)} disabled={!nextStepEnabled}>
                  Suivant <ChevronRight />
                </Button>
              )}
              {(step === 3 || (fromEvent && step === 2)) && (
                <Button
                  className="max-sm:flex-1"
                  loading={loading}
                  disabled={eventIds.length === 0 || !nextStepEnabled || loading}
                  onClick={() => createWishlist()}
                >
                  <Save /> Créer
                </Button>
              )}
            </div>
          )}
        </Card>
      </Loader>
    </>
  );
};
