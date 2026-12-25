import { Check, Minus } from 'lucide-react';

/** Yes or no in a table cell. */
export const AdminBoolean = ({ value }: { value: boolean }) =>
  value ? (
    <Check role="img" aria-label="Oui" className="inline size-4 text-success" />
  ) : (
    <Minus role="img" aria-label="Non" className="inline size-4 text-muted-foreground" />
  );
