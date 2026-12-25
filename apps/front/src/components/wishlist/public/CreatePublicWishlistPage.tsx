import type { WishlistOccasion } from '../../../gql';
import type { PublicWishlistForm } from './public-wishlist-draft';

import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { MessageSquareText } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { useIsSignedIn } from '../../../hooks/useIsSignedIn';
import { Genie } from '../../common/Genie';
import { PublicPage } from '../../common/PublicPage';
import { RouterLink } from '../../common/RouterLink';
import { Button } from '../../ui/button';
import { ChoiceLabel, Switch } from '../../ui/choice';
import { Spinner } from '../../ui/feedback';
import { TextareaField, TextField } from '../../ui/field';
import { OccasionPicker } from './OccasionPicker';
import { emptyPublicWishlistForm, publicWishlistDrafts, publicWishlistFormSchema } from './public-wishlist-draft';
import { useCreatePublicWishlist } from './useCreatePublicWishlist';
import { OCCASIONS } from './wishlist-occasion';

const CARD_CLASSES = 'flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-6';

/**
 * A list for an occasion, without an event. Open to people without an account: they fill it first, sign up next,
 * and come back here with `resume`, which creates it right away.
 */
export const CreatePublicWishlistPage = () => {
  const { resume, occasion: askedOccasion } = useSearch({ from: '/lists/new' });
  const navigate = useNavigate();
  const isSignedIn = useIsSignedIn();
  const { create, isPending } = useCreatePublicWishlist();
  const [draft] = useState(() => publicWishlistDrafts.read());
  const [resuming, setResuming] = useState(resume === true && isSignedIn && draft !== undefined);
  const resumedRef = useRef(false);
  const [noteShown, setNoteShown] = useState(Boolean(draft?.description));

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<PublicWishlistForm>({
    resolver: zodResolver(publicWishlistFormSchema),
    defaultValues: draft ?? emptyPublicWishlistForm(askedOccasion),
  });
  const occasion = useWatch({ control, name: 'occasion' });
  const { titleExample, dateLabel } = OCCASIONS[occasion];

  useEffect(() => {
    if (!resuming || !draft || resumedRef.current) return;
    resumedRef.current = true;
    // On failure the form shows up again, still filled
    void create(draft).finally(() => setResuming(false));
  }, [resuming, draft, create]);

  const chooseOccasion = (next: WishlistOccasion) => {
    setValue('occasion', next);
    if (!dirtyFields.surprise) setValue('surprise', OCCASIONS[next].surprise);
  };

  const onSubmit = async (form: PublicWishlistForm) => {
    if (isSignedIn) {
      await create(form);
      return;
    }
    publicWishlistDrafts.save(form);
    await navigate({ to: '/register', search: { redirectUrl: '/lists/new?resume=true' } });
  };

  if (resuming) {
    return (
      <PublicPage className="flex flex-col items-center justify-center gap-4 text-center">
        <Genie variant="wishlist" size={150} floating eager />
        <p className="font-heading font-semibold text-xl">On prépare votre liste…</p>
        <Spinner />
      </PublicPage>
    );
  }

  return (
    <PublicPage>
      <div className="mb-6 flex items-center gap-4">
        <Genie variant="wishlist" size={88} eager />
        <div>
          <h1 className="text-2xl leading-tight sm:text-3xl">Créez votre liste de cadeaux</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Un seul lien à envoyer. Vos proches la voient sans s'inscrire, et personne n'offre deux fois la même chose.
          </p>
        </div>
      </div>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <section className={CARD_CLASSES}>
          <h2 className="text-lg">Pour quelle occasion ?</h2>
          <OccasionPicker value={occasion} onChange={chooseOccasion} aria-label="Occasion" />
          <TextField
            {...register('title')}
            label="Nom de la liste"
            placeholder={titleExample}
            error={!!errors.title}
            helperText={errors.title?.message}
            autoComplete="off"
          />
          <TextField {...register('occasionDate')} type="date" label={`${dateLabel} (facultatif)`} />
          {noteShown ? (
            <TextareaField
              {...register('description')}
              label="Un mot pour vos proches"
              placeholder="Votre présence est le plus beau des cadeaux. Pour ceux qui veulent nous gâter, voici quelques idées."
              error={!!errors.description}
              helperText={errors.description?.message}
            />
          ) : (
            <Button variant="link" className="self-start" onClick={() => setNoteShown(true)}>
              <MessageSquareText />
              Ajouter un mot pour vos proches
            </Button>
          )}
          <Controller
            control={control}
            name="surprise"
            render={({ field }) => (
              <div className="rounded-xl bg-muted px-3.5 py-2">
                <ChoiceLabel control={<Switch checked={field.value} onCheckedChange={field.onChange} />}>
                  Garder la surprise
                </ChoiceLabel>
                <p className="pb-1 text-muted-foreground text-sm">
                  {field.value
                    ? 'Vous ne verrez pas ce qui est déjà réservé, ni par qui.'
                    : 'Vous verrez qui offre quoi, pratique pour remercier.'}{' '}
                  Ce choix est définitif.
                </p>
              </div>
            )}
          />
        </section>

        <Button type="submit" size="lg" fullWidth loading={isPending || isSubmitting}>
          {isSignedIn ? 'Créer la liste' : 'Continuer'}
        </Button>
        {isSignedIn ? null : (
          <p className="text-center text-muted-foreground text-sm">
            Votre compte gratuit se crée à l'étape suivante, rien n'est perdu.{' '}
            <RouterLink to="/login" search={{ redirectUrl: '/lists/new' }}>
              Déjà inscrit ?
            </RouterLink>
          </p>
        )}
      </form>
    </PublicPage>
  );
};
