import type { SecretSantaForm } from './secret-santa-draft';

import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { MessageSquareText } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';

import { useIsSignedIn } from '../../../hooks/useIsSignedIn';
import { Genie } from '../../common/Genie';
import { PublicPage } from '../../common/PublicPage';
import { RouterLink } from '../../common/RouterLink';
import { Button } from '../../ui/button';
import { ChoiceLabel, Switch } from '../../ui/choice';
import { Spinner } from '../../ui/feedback';
import { TextareaField, TextField } from '../../ui/field';
import { CreateSecretSantaFromEventDialog } from '../CreateSecretSantaFromEventDialog';
import { BudgetField } from './BudgetField';
import { ParticipantRows } from './ParticipantRows';
import { emptySecretSantaForm, secretSantaDrafts, secretSantaFormSchema, today } from './secret-santa-draft';
import { useCreateStandaloneSecretSanta } from './useCreateStandaloneSecretSanta';

const CARD_CLASSES = 'flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-6';

/**
 * Everything a Secret Santa needs on one screen, open to people without an account: they fill it first, sign up
 * next, and come back here with `resume`, which creates it right away.
 */
export const CreateStandaloneSecretSantaPage = () => {
  const { resume } = useSearch({ from: '/secret-santas/new' });
  const navigate = useNavigate();
  const isSignedIn = useIsSignedIn();
  const { create, isPending } = useCreateStandaloneSecretSanta();
  const [draft] = useState(() => secretSantaDrafts.read());
  const [resuming, setResuming] = useState(resume === true && isSignedIn && draft !== undefined);
  const resumedRef = useRef(false);
  const [noteShown, setNoteShown] = useState(Boolean(draft?.description));
  const [fromEventOpen, setFromEventOpen] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SecretSantaForm>({
    resolver: zodResolver(secretSantaFormSchema),
    defaultValues: draft ?? emptySecretSantaForm(),
  });
  const participants = useFieldArray({ control, name: 'participants' });

  useEffect(() => {
    if (!resuming || !draft || resumedRef.current) return;
    resumedRef.current = true;
    // On failure the form shows up again, still filled
    void create(draft).finally(() => setResuming(false));
  }, [resuming, draft, create]);

  const onSubmit = async (form: SecretSantaForm) => {
    if (isSignedIn) {
      await create(form);
      return;
    }
    secretSantaDrafts.save(form);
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

  return (
    <PublicPage>
      <div className="mb-6 flex items-center gap-4">
        <Genie variant="santa" size={88} eager />
        <div>
          <h1 className="text-2xl leading-tight sm:text-3xl">Créez votre Secret Santa</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Chacun tire une personne au sort et lui offre un cadeau. Prêt en une minute.
          </p>
        </div>
      </div>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <section className={CARD_CLASSES}>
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

        <section className={CARD_CLASSES}>
          <div>
            <h2 className="text-lg">Qui participe ?</h2>
            <p className="mt-1 text-muted-foreground text-sm">
              Ils recevront leur tirage par email, sans avoir à s'inscrire. Vous pouvez aussi passer cette étape&nbsp;:
              vous aurez un lien à partager à l'écran suivant.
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

        <Button type="submit" size="lg" fullWidth loading={isPending || isSubmitting}>
          {isSignedIn ? 'Créer le Secret Santa' : 'Continuer'}
        </Button>
        <p className="text-center text-muted-foreground text-sm">
          {isSignedIn ? (
            <Button variant="link" onClick={() => setFromEventOpen(true)}>
              L'organiser plutôt dans un évènement existant
            </Button>
          ) : (
            <>
              Votre compte gratuit se crée à l'étape suivante, rien n'est perdu.{' '}
              <RouterLink to="/login" search={{ redirectUrl: '/secret-santas/new' }}>
                Déjà inscrit ?
              </RouterLink>
            </>
          )}
        </p>
      </form>

      {isSignedIn ? (
        <CreateSecretSantaFromEventDialog open={fromEventOpen} onClose={() => setFromEventOpen(false)} />
      ) : null}
    </PublicPage>
  );
};
