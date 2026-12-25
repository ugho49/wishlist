import { Info } from 'lucide-react';

/** Short reminder of what each assignable role does; the role chip menu repeats it next to each option. */
export const AttendeeRolesHint = () => (
  <div className="flex items-start gap-2 text-muted-foreground text-sm">
    <Info aria-hidden className="mt-0.5 size-4.5 shrink-0 text-primary" />
    <p>
      <b className="font-semibold text-foreground">Admin</b> : gère l'évènement comme le créateur.{' '}
      <b className="font-semibold text-foreground">Participant</b> : consulte l'évènement et y ajoute sa liste.
    </p>
  </div>
);
