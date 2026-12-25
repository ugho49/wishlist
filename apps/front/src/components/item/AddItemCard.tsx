import { Plus } from 'lucide-react';

export type AddItemCardProps = {
  label: string;
  onClick: () => void;
};

/** An empty spot among the wishes, to add one. */
export const AddItemCard = ({ label, onClick }: AddItemCardProps) => (
  <button
    type="button"
    onClick={onClick}
    className="group/add flex h-full min-h-52 w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-primary/30 border-dashed p-3 text-center font-heading font-medium text-primary transition-colors hover:border-primary/60 hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
  >
    <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform group-hover/add:scale-105">
      <Plus aria-hidden className="size-6" />
    </span>
    {label}
  </button>
);
