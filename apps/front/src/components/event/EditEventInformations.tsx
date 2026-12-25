import type { EventDetail } from './event.types';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Save, Trash2 } from 'lucide-react';
import { DateTime } from 'luxon';
import { Controller, useForm } from 'react-hook-form';
import { match } from 'ts-pattern';
import { z } from 'zod';

import { rejectionMessage, rejectionPattern, useDeleteEventMutation, useUpdateEventMutation } from '../../gql';
import { useToast } from '../../hooks/useToast';
import { Card } from '../common/Card';
import { CharsRemaining } from '../common/CharsRemaining';
import { ConfirmButton } from '../common/ConfirmButton';
import { WishlistDatePicker } from '../common/DatePicker';
import { EmojiSelector } from '../common/EmojiSelector';
import { Subtitle } from '../common/Subtitle';
import { TextareaMarkdown } from '../common/TextareaMarkdown';
import { Button } from '../ui/button';
import { TextField } from '../ui/field';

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

export type EditEventInformationsProps = {
  event: EventDetail;
};

export const EditEventInformations = ({ event }: EditEventInformationsProps) => {
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<FormInput, unknown, FormFields>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: event.title,
      description: event.description || '',
      eventDate: DateTime.fromISO(event.eventDate),
      icon: event.icon ?? undefined,
    },
  });

  const formValues = watch();

  const { mutateAsync: updateEventMutation, isPending: loading } = useUpdateEventMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });
  const { mutateAsync: deleteEventMutation } = useDeleteEventMutation({
    onError: () => addToast({ message: "Une erreur s'est produite", variant: 'error' }),
  });

  const onSubmit = async (data: FormFields) => {
    const isoDate = data.eventDate!.toISODate()!;
    const res = await updateEventMutation({
      id: event.id,
      input: {
        title: data.title,
        description: data.description === '' ? undefined : data.description,
        icon: data.icon,
        eventDate: isoDate,
      },
    });
    match(res.updateEvent)
      .with({ __typename: 'VoidOutput' }, () => {
        addToast({ message: 'Évènement mis à jour', variant: 'info' });
        void queryClient.invalidateQueries({ queryKey: ['EventPageGetEvent', { eventId: event.id }] });
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  const deleteEvent = async () => {
    const res = await deleteEventMutation({ id: event.id });
    match(res.deleteEvent)
      .with({ __typename: 'VoidOutput' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['EventListPageGetEvents'] });
        addToast({ message: "L'évènement a bien été supprimé", variant: 'success' });
        void navigate({ to: '/events' });
      })
      .with(rejectionPattern, rejection => addToast({ message: rejectionMessage(rejection), variant: 'error' }))
      .exhaustive();
  };

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <Subtitle>Modifier les informations</Subtitle>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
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
              disabled={loading}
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
                disabled={loading}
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
                disabled={loading}
                maxLength={2000}
                placeholder="Une petite description (supporte le markdown) ..."
                error={!!errors.description}
                helperText={errors.description?.message}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />

          <Button type="submit" size="lg" loading={loading} className="max-sm:w-full sm:self-end">
            <Save aria-hidden />
            Mettre à jour
          </Button>
        </form>
      </Card>

      <ConfirmButton
        confirmTitle="Supprimer l'évènement"
        confirmText={
          <span>
            Êtes-vous sûr de vouloir supprimer l'évènement <b>{event.title}</b> ? S'il contient encore des listes,
            retirez-les d'abord.
          </span>
        }
        variant="destructive-ghost"
        destructive
        className="self-center"
        onClick={() => deleteEvent()}
      >
        <Trash2 aria-hidden />
        Supprimer l'évènement
      </ConfirmButton>
    </div>
  );
};
