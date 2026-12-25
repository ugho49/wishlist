import type { SecretSantaForm } from './secret-santa-draft';

import { useNavigate, useSearch } from '@tanstack/react-router';
import { ArrowLeft, MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import { Controller, useFieldArray } from 'react-hook-form';

import { useDraftedForm } from '../../../hooks/useDraftedForm';
import { useIsSignedIn } from '../../../hooks/useIsSignedIn';
import { useStepFocus } from '../../../hooks/useStepFocus';
import { Card } from '../../common/Card';
import { Genie } from '../../common/Genie';
import { PublicPage } from '../../common/PublicPage';
import { RouterLink } from '../../common/RouterLink';
import { Button } from '../../ui/button';
import { ChoiceLabel, Switch } from '../../ui/choice';
import { Spinner } from '../../ui/feedback';
import { TextareaField, TextField } from '../../ui/field';
import { BudgetField } from '../BudgetField';
import { AttachToEventStep } from './AttachToEventStep';
import { ParticipantRows } from './ParticipantRows';
import { emptySecretSantaForm, secretSantaDrafts, secretSantaFormSchema, today } from './secret-santa-draft';
import { useCreateStandaloneSecretSanta } from './useCreateStandaloneSecretSanta';

/**
 * Everything a Secret Santa needs on one screen, open to people without an account: they fill it first, sign up
 * next, and come back here with `resume`, which creates it right away. People signed in are first asked whether it goes
 * in one of their events; `standalone` says that it does not.
 */
export const CreateStandaloneSecretSantaPage = () => {
  const { resume, standalone } = useSearch({ from: '/secret-santas/new' });
  const navigate = useNavigate();
  const isSignedIn = useIsSignedIn();
  const { create, isPending } = useCreateStandaloneSecretSanta();
  const { form, draft, resuming } = useDraftedForm({
    drafts: secretSantaDrafts,
    schema: secretSantaFormSchema,
    emptyForm: emptySecretSantaForm,
    resume: resume === true,
    create,
  });
  const [noteShown, setNoteShown] = useState(Boolean(draft?.description));
  // Without an account there is no event to offer
  const asksForEvent = isSignedIn && !standalone && !resume;
  const stepTitleRef = useStepFocus<HTMLHeadingElement>(asksForEvent ? 'event' : 'form');

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;
  const participants = useFieldArray({ control, name: 'participants' });

  // The form keeps what was typed from one step to the other
  const goToStep = (search: { standalone?: true }) => {
    void navigate({ to: '/secret-santas/new', search, replace: true });
    window.scrollTo({ top: 0 });
  };

  const onSubmit = async (values: SecretSantaForm) => {
    if (isSignedIn) {
      await create(values);
      return;
    }
    secretSantaDrafts.save(values);
    await navigate({ to: '/register', search: { redirectUrl: '/secret-santas/new?resume=true' } });
  };

  if (resuming) {
    return (
      <PublicPage className="flex flex-col items-center justify-center gap-4 text-center">
        <Genie variant="santa" size={150} floating eager />
        <p className="font-heading font-semibold text-xl">On prépare votre Secret Santa…</p>
        <Spinner />
      </PublicPage>
    );
  }

  if (asksForEvent) {
    return (
      <PublicPage>
        <AttachToEventStep titleRef={stepTitleRef} onStandalone={() => goToStep({ standalone: true })} />
      </PublicPage>
    );
  }

  return (
    <PublicPage>
      {isSignedIn ? (
        <Button variant="link" className="mb-3" onClick={() => goToStep({})}>
          <ArrowLeft />
          Retour
        </Button>
      ) : null}
      <div className="mb-6 flex items-center gap-4">
        <Genie variant="santa" size={88} eager />
        <div>
          <h1 ref={stepTitleRef} tabIndex={-1} className="text-2xl leading-tight outline-none sm:text-3xl">
            Créez votre Secret Santa
          </h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Chacun tire une personne au sort et lui offre un cadeau. Prêt en une minute.
          </p>
        </div>
      </div>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Card asChild className="flex flex-col gap-4">
          <section>
            <TextField
              {...register('title')}
              label="Nom"
              error={!!errors.title}
              helperText={errors.title?.message}
              autoComplete="off"
            />
            <TextField
              {...register('eventDate')}
              type="date"
              min={today()}
              label="Jour de l'échange des cadeaux"
              error={!!errors.eventDate}
              helperText={errors.eventDate?.message}
            />
            <Controller
              control={control}
              name="budget"
              render={({ field }) => (
                <BudgetField value={field.value} onChange={field.onChange} error={errors.budget?.message} />
              )}
            />
            {noteShown ? (
              <TextareaField
                {...register('description')}
                label="Un mot pour les participants"
                placeholder="Rendez-vous chez Mamie à 19 h, cadeaux faits main bienvenus !"
                error={!!errors.description}
                helperText={errors.description?.message}
              />
            ) : (
              <Button variant="link" className="self-start" onClick={() => setNoteShown(true)}>
                <MessageSquareText />
                Ajouter un mot pour les participants
              </Button>
            )}
          </section>
        </Card>

        <Card asChild className="flex flex-col gap-4">
          <section>
            <div>
              <h2 className="text-lg">Qui participe ?</h2>
              <p className="mt-1 text-muted-foreground text-sm">
                Ils recevront leur tirage par email, sans avoir à s'inscrire. Vous pouvez aussi passer cette
                étape&nbsp;: vous aurez un lien à partager à l'écran suivant.
              </p>
            </div>
            <Controller
              control={control}
              name="organizerParticipates"
              render={({ field }) => (
                <ChoiceLabel
                  control={<Switch checked={field.value} onCheckedChange={field.onChange} />}
                  className="rounded-xl bg-muted px-3.5 py-2"
                >
                  Je participe au tirage
                </ChoiceLabel>
              )}
            />
            <ParticipantRows
              rows={participants.fields}
              register={register as never}
              errors={errors}
              onAdd={participants.append}
              onRemove={participants.remove}
            />
          </section>
        </Card>

        <Button type="submit" size="lg" fullWidth loading={isPending || isSubmitting}>
          {isSignedIn ? 'Créer le Secret Santa' : 'Continuer'}
        </Button>
        {isSignedIn ? null : (
          <p className="text-center text-muted-foreground text-sm">
            Votre compte gratuit se crée à l'étape suivante, rien n'est perdu.{' '}
            <RouterLink to="/login" search={{ redirectUrl: '/secret-santas/new?standalone=true' }}>
              Déjà inscrit ?
            </RouterLink>
          </p>
        )}
      </form>
    </PublicPage>
  );
};
