import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { SecretSantaForm } from './secret-santa-draft';

import { INPUT_LIMITS } from '@wishlist/common';
import { Plus, X } from 'lucide-react';

import { Button } from '../../ui/button';
import { TextField } from '../../ui/field';
import { emptyParticipant } from './secret-santa-draft';

type ParticipantsForm = Pick<SecretSantaForm, 'participants'>;

type ParticipantRowsProps = {
  rows: { id: string }[];
  // The rows only touch `participants`, whatever the form around them
  register: UseFormRegister<ParticipantsForm>;
  errors: FieldErrors<ParticipantsForm>;
  onAdd: (participant: ParticipantsForm['participants'][number]) => void;
  onRemove: (index: number) => void;
};

/** The people to invite: a first name and an email per row, one row at a time. */
export const ParticipantRows = ({ rows, register, errors, onAdd, onRemove }: ParticipantRowsProps) => (
  <div className="flex flex-col gap-3">
    <ul className="flex flex-col gap-3">
      {rows.map((row, index) => {
        const rowErrors = errors.participants?.[index];

        return (
          <li key={row.id} className="flex items-start gap-2">
            <TextField
              {...register(`participants.${index}.name`)}
              aria-label={`Prénom de la personne ${index + 1}`}
              placeholder="Prénom"
              autoComplete="off"
              className="w-[36%] shrink-0"
              error={!!rowErrors?.name}
              helperText={rowErrors?.name?.message}
            />
            <TextField
              {...register(`participants.${index}.email`)}
              aria-label={`Email de la personne ${index + 1}`}
              type="email"
              inputMode="email"
              placeholder="Email"
              autoComplete="off"
              autoCapitalize="none"
              error={!!rowErrors?.email}
              helperText={rowErrors?.email?.message}
            />
            <Button
              variant="ghost"
              size="icon"
              className="-mx-1.5 text-muted-foreground"
              aria-label={`Retirer la personne ${index + 1}`}
              onClick={() => onRemove(index)}
            >
              <X />
            </Button>
          </li>
        );
      })}
    </ul>
    {rows.length < INPUT_LIMITS.invitedAttendees ? (
      <Button variant="secondary" size="sm" className="self-start" onClick={() => onAdd(emptyParticipant())}>
        <Plus />
        Ajouter une personne
      </Button>
    ) : null}
  </div>
);
