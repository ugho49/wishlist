import type { EventDetail } from './event.types';
import type { EventForm, EventFormInput } from './event-form';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Save, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import {
  useDeleteEventMutation,
  useEventListPageGetEventsQuery,
  useEventPageGetEventQuery,
  useUpdateEventMutation,
} from '../../gql';
import { useSettle } from '../../hooks/useSettle';
import { Card } from '../common/Card';
import { ConfirmButton } from '../common/ConfirmButton';
import { Subtitle } from '../common/Subtitle';
import { Button } from '../ui/button';
import { EventFields } from './EventFields';
import { eventFormSchema, toEventForm, toEventInput } from './event-form';

export type EditEventInformationsProps = {
  event: EventDetail;
};

export const EditEventInformations = ({ event }: EditEventInformationsProps) => {
  const settle = useSettle();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const values = useMemo(() => toEventForm(event), [event]);
  const form = useForm<EventFormInput, unknown, EventForm>({
    resolver: zodResolver(eventFormSchema),
    values,
    // What is being typed stays when the event is read again.
    resetOptions: { keepDirtyValues: true },
  });

  const { mutateAsync: updateEventMutation, isPending: loading } = useUpdateEventMutation();
  const { mutateAsync: deleteEventMutation } = useDeleteEventMutation();

  const onSubmit = async (data: EventForm) => {
    const updated = await settle(updateEventMutation({ id: event.id, input: toEventInput(data) }), {
      success: 'Évènement mis à jour',
    });
    if (!updated) return;

    form.reset(data);
    void queryClient.invalidateQueries({ queryKey: useEventPageGetEventQuery.getKey({ eventId: event.id }) });
  };

  const deleteEvent = async () => {
    const deleted = await settle(deleteEventMutation({ id: event.id }), { success: "L'évènement a bien été supprimé" });
    if (!deleted) return;

    void queryClient.invalidateQueries({ queryKey: [useEventListPageGetEventsQuery.rootKey] });
    void navigate({ to: '/events' });
  };

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <Subtitle>Modifier les informations</Subtitle>

        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
          <FormProvider {...form}>
            <EventFields disabled={loading} />
          </FormProvider>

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
