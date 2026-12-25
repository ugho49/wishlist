import type { EventFormInput } from './event-form';

import { INPUT_LIMITS } from '@wishlist/common';
import { Controller, useFormContext, useWatch } from 'react-hook-form';

import { CharsRemaining } from '../common/CharsRemaining';
import { WishlistDatePicker } from '../common/DatePicker';
import { EmojiSelector } from '../common/EmojiSelector';
import { TextareaMarkdown } from '../common/TextareaMarkdown';
import { TextField } from '../ui/field';

type EventFieldsProps = {
  disabled?: boolean;
  /** The description of a Secret Santa made without an event is one of its own settings. */
  hasDescription?: boolean;
};

/** The fields of `eventFormSchema`, for a form given by a `FormProvider`. */
export const EventFields = ({ disabled = false, hasDescription = true }: EventFieldsProps) => {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<EventFormInput>();
  const title = useWatch({ control, name: 'title' });

  return (
    <>
      <div className="flex items-start gap-3 [&>:first-child]:mt-6.5">
        <Controller
          control={control}
          name="icon"
          render={({ field }) => <EmojiSelector value={field.value} onChange={field.onChange} />}
        />
        <TextField
          {...register('title')}
          label="Titre"
          autoComplete="off"
          disabled={disabled}
          placeholder="Le titre de votre évènement"
          error={!!errors.title}
          helperText={errors.title?.message || <CharsRemaining max={INPUT_LIMITS.title} value={title || ''} />}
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
            disabled={disabled}
            onChange={field.onChange}
            disablePast
            error={!!errors.eventDate}
            helperText={errors.eventDate?.message}
          />
        )}
      />

      {hasDescription && (
        <Controller
          control={control}
          name="description"
          render={({ field }) => (
            <TextareaMarkdown
              label="Description"
              autoComplete="off"
              disabled={disabled}
              maxLength={INPUT_LIMITS.description}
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
      )}
    </>
  );
};
