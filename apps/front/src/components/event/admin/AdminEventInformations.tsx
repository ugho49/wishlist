import type { EventForm, EventFormInput } from '../event-form';
import type { AdminEventDetail } from './admin.types';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { EventKind, useAdminEventGetEventQuery, useAdminUpdateEventMutation } from '../../../gql';
import { useSettle } from '../../../hooks';
import { AdminSection } from '../../admin/AdminSection';
import { Button } from '../../ui/button';
import { EventFields } from '../EventFields';
import { eventFormSchema, toEventForm, toEventInput } from '../event-form';

type AdminEventInformationsProps = {
  event: AdminEventDetail;
};

export const AdminEventInformations = ({ event }: AdminEventInformationsProps) => {
  const settle = useSettle();
  const queryClient = useQueryClient();

  const values = useMemo(() => toEventForm(event), [event]);
  const form = useForm<EventFormInput, unknown, EventForm>({
    resolver: zodResolver(eventFormSchema),
    values,
    // What is being typed stays when the event is read again.
    resetOptions: { keepDirtyValues: true },
  });

  const { mutateAsync: updateEvent, isPending: loading } = useAdminUpdateEventMutation();

  const onSubmit = async (data: EventForm) => {
    const updated = await settle(updateEvent({ id: event.id, input: toEventInput(data) }), {
      success: 'Évènement modifié avec succès',
    });
    if (!updated) return;

    form.reset(data);
    void queryClient.invalidateQueries({ queryKey: useAdminEventGetEventQuery.getKey({ id: event.id }) });
  };

  return (
    <AdminSection>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5 md:gap-6">
        <FormProvider {...form}>
          <EventFields disabled={loading} hasDescription={event.kind === EventKind.Event} />
        </FormProvider>

        <Button type="submit" loading={loading} className="md:self-start">
          <Save /> Mettre à jour
        </Button>
      </form>
    </AdminSection>
  );
};
