import type { RootState } from '../../core/store';
import type { EventForm, EventFormInput } from './event-form';

import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { INPUT_LIMITS } from '@wishlist/common';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { AttendeeRole, BusinessRuleCode, useCreateEventMutation } from '../../gql';
import { useMustConfirmEmail } from '../../hooks/useMustConfirmEmail';
import { useSettle } from '../../hooks/useSettle';
import { useStepFocus } from '../../hooks/useStepFocus';
import { cn } from '../../utils/cn';
import { Card } from '../common/Card';
import { Subtitle } from '../common/Subtitle';
import { Title } from '../common/Title';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { type OptionType, SearchUserSelect, toInvitee } from '../user/SearchUserSelect';
import { AttendeeRolesHint } from './AttendeeRolesHint';
import { EventFields } from './EventFields';
import { INVITATIONS_RATE_LIMITED_MESSAGE } from './event.messages';
import { emptyEventForm, eventFormSchema, toEventInput } from './event-form';
import { AttendeeListItem, ListItemAttendee } from './ListItemAttendee';

const steps = ['Informations', 'Participants'];

type Attendee = {
  picked: OptionType;
  role: AttendeeRole;
};

const mapState = (state: RootState) => state.auth.user?.email;

const pickedKey = (picked: OptionType) => (typeof picked === 'string' ? picked : picked.id);
const pickedName = (picked: OptionType) =>
  typeof picked === 'string' ? picked : `${picked.firstName} ${picked.lastName}`;

type StepProgressProps = {
  current: number;
  /** The last step is being saved. */
  finished: boolean;
};

const StepProgress = ({ current, finished }: StepProgressProps) => (
  <ol className="mx-auto mb-6 flex max-w-2xl gap-2">
    {steps.map((label, index) => {
      const stepNumber = index + 1;
      const done = current > stepNumber || finished;
      const reached = current >= stepNumber;

      return (
        <li key={label} aria-current={current === stepNumber ? 'step' : undefined} className="flex-1">
          <span
            className={cn(
              'block h-1.5 rounded-full transition-colors duration-300',
              reached ? 'bg-primary' : 'bg-secondary',
            )}
          />
          <span
            className={cn(
              'mt-2 flex items-center gap-1.5 text-sm',
              reached ? 'font-medium text-primary' : 'text-muted-foreground',
            )}
          >
            {done ? <Check aria-hidden className="size-4" /> : `${stepNumber}.`} {label}
          </span>
        </li>
      );
    })}
  </ol>
);

export const CreateEventPage = () => {
  const currentUserEmail = useSelector(mapState);
  const mustConfirmEmail = useMustConfirmEmail();
  const settle = useSettle();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const stepTitleRef = useStepFocus<HTMLHeadingElement>(step);
  const [attendees, setAttendees] = useState<Attendee[]>([]);

  const form = useForm<EventFormInput, unknown, EventForm>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: emptyEventForm(),
  });

  const excluded = useMemo(
    () => ({
      userIds: attendees.flatMap(({ picked }) => (typeof picked === 'string' ? [] : [picked.id])),
      emails: [
        ...attendees.map(({ picked }) => (typeof picked === 'string' ? picked : picked.email)),
        currentUserEmail,
      ],
    }),
    [attendees, currentUserEmail],
  );

  const { mutateAsync: createEventMutation, isPending: loading } = useCreateEventMutation();

  const createEvent = async (values: EventForm) => {
    const created = await settle(
      createEventMutation({
        input: {
          ...toEventInput(values),
          attendees: attendees.map(({ picked, role }) => ({ ...toInvitee(picked), role })),
        },
      }),
      {
        success: 'Evènement créé avec succès',
        messages: { [BusinessRuleCode.RateLimited]: INVITATIONS_RATE_LIMITED_MESSAGE },
      },
    );
    if (!created) return;

    void navigate({ to: '/events/$eventId', params: { eventId: created.id } });
  };

  const maxAttendeesReached = attendees.length >= INPUT_LIMITS.invitedAttendees;

  return (
    <>
      <Title breadcrumbs={[{ label: 'Évènements', to: '/events' }, { label: 'Créer un évènement' }]}>
        Créer un évènement
      </Title>

      <StepProgress current={step} finished={loading} />

      <Card className="mx-auto max-w-2xl">
        {step === 1 && (
          <form noValidate onSubmit={form.handleSubmit(() => setStep(2))} className="flex flex-col gap-5">
            <Subtitle ref={stepTitleRef} tabIndex={-1} className="mb-0">
              Informations
            </Subtitle>

            <FormProvider {...form}>
              <EventFields />
            </FormProvider>

            <Button type="submit" size="lg" className="max-sm:w-full sm:self-end">
              Suivant
              <ArrowRight aria-hidden />
            </Button>
          </form>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-5">
            <Subtitle ref={stepTitleRef} tabIndex={-1} className="mb-0">
              Gérer les participants
            </Subtitle>

            {!mustConfirmEmail && <AttendeeRolesHint />}

            {/*TODO: add a way to add all attendees from a specific event
            - Open a dialog, select previous events
            - Get all attendees (add possibility to delete attendees if we don't want them)
            */}
            {mustConfirmEmail ? (
              // No link to the code: leaving this page would lose the event
              <Alert role="note">
                Créez votre évènement dès maintenant. Vous pourrez inviter des participants une fois votre adresse email
                confirmée.
              </Alert>
            ) : (
              <SearchUserSelect
                label="Rechercher un participant"
                disabled={loading || maxAttendeesReached}
                onChange={picked => setAttendees(prev => [{ picked, role: AttendeeRole.Participant }, ...prev])}
                excluded={excluded}
              />
            )}
            {maxAttendeesReached && (
              <p className="-mt-3 text-muted-foreground text-xs">
                {INPUT_LIMITS.invitedAttendees} participants maximum à la création, vous pourrez en ajouter d'autres
                ensuite.
              </p>
            )}

            {attendees.length > 0 && (
              <ul className="divide-y border-t">
                {attendees.map(({ picked, role }) => {
                  const key = pickedKey(picked);
                  const user = typeof picked === 'string' ? undefined : picked;

                  return (
                    <AttendeeListItem
                      key={key}
                      className="animated fadeIn fast"
                      secondaryAction={
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Retirer ${pickedName(picked)}`}
                          disabled={loading}
                          className="text-muted-foreground"
                          onClick={() => setAttendees(prev => prev.filter(value => pickedKey(value.picked) !== key))}
                        >
                          <X aria-hidden />
                        </Button>
                      }
                    >
                      <ListItemAttendee
                        role={role}
                        userName={pickedName(picked)}
                        isPending={!user}
                        email={user?.email}
                        pictureUrl={user?.pictureUrl ?? undefined}
                        roleEditable
                        roleDisabled={loading}
                        onRoleChange={nextRole =>
                          setAttendees(prev =>
                            prev.map(value => (pickedKey(value.picked) === key ? { ...value, role: nextRole } : value)),
                          )
                        }
                      />
                    </AttendeeListItem>
                  );
                })}
              </ul>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
              <Button variant="ghost" size="lg" disabled={loading} onClick={() => setStep(1)}>
                <ArrowLeft aria-hidden />
                Précédent
              </Button>
              <Button size="lg" loading={loading} onClick={form.handleSubmit(createEvent)}>
                <Check aria-hidden />
                Créer
              </Button>
            </div>
          </div>
        )}
      </Card>
    </>
  );
};
