import type { DateTime } from 'luxon';
import type { RootState } from '../../core/store';

import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { match } from 'ts-pattern';
import { z } from 'zod';

import { AttendeeRole, BusinessRuleCode, rejectionMessage, rejectionPattern, useCreateEventMutation } from '../../gql';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../utils/cn';
import { Card } from '../common/Card';
import { CharsRemaining } from '../common/CharsRemaining';
import { WishlistDatePicker } from '../common/DatePicker';
import { EmojiSelector } from '../common/EmojiSelector';
import { Subtitle } from '../common/Subtitle';
import { TextareaMarkdown } from '../common/TextareaMarkdown';
import { Title } from '../common/Title';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';
import { SearchUserSelect } from '../user/SearchUserSelect';
import { AttendeeRolesHint } from './AttendeeRolesHint';
import { INVITATIONS_RATE_LIMITED_MESSAGE } from './event.messages';
import { AttendeeListItem, ListItemAttendee } from './ListItemAttendee';

const steps = ['Informations', 'Participants'];

type SelectedUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  pictureUrl?: string | null;
};

type Attendee = {
  user: string | SelectedUser;
  role: AttendeeRole;
};

const schema = z.object({
  icon: z.string().optional(),
  title: z.string().min(1, 'Le titre est requis').max(100, '100 caractères maximum'),
  description: z.string().max(2000, '2000 caractères maximum').optional(),
  eventDate: z
    .custom<DateTime>()
    .nullable()
    .refine(date => date !== null, "La date de l'événement est requise"),
});

type FormInput = z.input<typeof schema>;
type FormFields = z.output<typeof schema>;

const mapState = (state: RootState) => state.auth.user?.email;

/** Same limit as the API (CreateEventInputSchema): every invitation sends an email. */
const MAX_INVITED_ATTENDEES = 100;

const userEmail = (user: Attendee['user']) => (typeof user === 'string' ? user : user.email);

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
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [attendees, setAttendees] = useState<Attendee[]>([]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormInput, unknown, FormFields>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      eventDate: null,
      icon: undefined,
    },
  });

  const formValues = watch();

  const attendeeEmails = useMemo(() => attendees.map(attendee => userEmail(attendee.user)), [attendees]);

  const { mutateAsync: createEventMutation, isPending: loading } = useCreateEventMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const createEvent = async () => {
    const isoDate = formValues.eventDate!.toISODate()!;
    const res = await createEventMutation({
      input: {
        title: formValues.title,
        description: formValues.description === '' ? undefined : formValues.description,
        icon: formValues.icon,
        eventDate: isoDate,
        attendees: attendees.map(attendee => ({
          email: userEmail(attendee.user),
          role: attendee.role,
        })),
      },
    });
    match(res.createEvent)
      .with({ __typename: 'Event' }, created => {
        addToast({ message: 'Evènement créé avec succès', variant: 'success' });
        void navigate({ to: '/events/$eventId', params: { eventId: created.id } });
      })
      .with({ __typename: 'BusinessRuleRejection', code: BusinessRuleCode.RateLimited }, () =>
        addToast({ message: INVITATIONS_RATE_LIMITED_MESSAGE, variant: 'error' }),
      )
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const maxAttendeesReached = attendees.length >= MAX_INVITED_ATTENDEES;

  return (
    <>
      <Title breadcrumbs={[{ label: 'Évènements', to: '/events' }, { label: 'Créer un évènement' }]}>
        Créer un évènement
      </Title>

      <StepProgress current={step} finished={loading} />

      <Card className="mx-auto max-w-2xl">
        {step === 1 && (
          <form noValidate onSubmit={handleSubmit(() => setStep(2))} className="flex flex-col gap-5">
            <Subtitle className="mb-0">Informations</Subtitle>

            <div className="flex items-start gap-3 [&>:first-child]:mt-6.5">
              <Controller
                control={control}
                name="icon"
                render={({ field }) => <EmojiSelector value={field.value} onChange={value => field.onChange(value)} />}
              />
              <TextField
                {...register('title')}
                label="Titre"
                autoComplete="off"
                placeholder="Le titre de votre évènement"
                error={!!errors.title}
                helperText={errors.title?.message || <CharsRemaining max={100} value={formValues.title || ''} />}
              />
            </div>

            <Controller
              control={control}
              name="eventDate"
              render={({ field }) => (
                <WishlistDatePicker
                  label="Date de l'évènement"
                  format="DDDD"
                  value={field.value}
                  inputRef={field.ref}
                  onChange={date => field.onChange(date)}
                  disablePast
                  error={!!errors.eventDate}
                  helperText={errors.eventDate?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <TextareaMarkdown
                  label="Description"
                  autoComplete="off"
                  maxLength={2000}
                  placeholder="Une petite description (supporte le markdown) ..."
                  error={!!errors.description}
                  helperText={errors.description?.message}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                  disabled={loading}
                />
              )}
            />

            <Button type="submit" size="lg" className="max-sm:w-full sm:self-end">
              Suivant
              <ArrowRight aria-hidden />
            </Button>
          </form>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-5">
            <Subtitle className="mb-0">Gérer les participants</Subtitle>

            <AttendeeRolesHint />

            {/*TODO: add a way to add all attendees from a specific event
            - Open a dialog, select previous events
            - Get all attendees (add possibility to delete attendees if we don't want them)
            */}
            <SearchUserSelect
              label="Rechercher un participant"
              disabled={loading || maxAttendeesReached}
              onChange={val => setAttendees(prev => [{ user: val, role: AttendeeRole.Participant }, ...prev])}
              excludedEmails={[...attendeeEmails, currentUserEmail || '']}
            />
            {maxAttendeesReached && (
              <p className="-mt-3 text-muted-foreground text-xs">
                {MAX_INVITED_ATTENDEES} participants maximum à la création, vous pourrez en ajouter d'autres ensuite.
              </p>
            )}

            {attendees.length > 0 && (
              <ul className="divide-y border-t">
                {attendees.map(({ user, role }) => {
                  const email = userEmail(user);
                  const isPending = typeof user === 'string';

                  return (
                    <AttendeeListItem
                      key={email}
                      className="animated fadeIn fast"
                      secondaryAction={
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Retirer ${email}`}
                          disabled={loading}
                          className="text-muted-foreground"
                          onClick={() => setAttendees(prev => prev.filter(value => userEmail(value.user) !== email))}
                        >
                          <X aria-hidden />
                        </Button>
                      }
                    >
                      <ListItemAttendee
                        role={role}
                        userName={isPending ? '' : `${user.firstName} ${user.lastName}`}
                        isPending={isPending}
                        email={email}
                        pictureUrl={isPending ? undefined : (user.pictureUrl ?? undefined)}
                        roleEditable
                        roleDisabled={loading}
                        onRoleChange={nextRole =>
                          setAttendees(prev =>
                            prev.map(value => (userEmail(value.user) === email ? { ...value, role: nextRole } : value)),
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
              <Button size="lg" loading={loading} onClick={() => createEvent()}>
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
