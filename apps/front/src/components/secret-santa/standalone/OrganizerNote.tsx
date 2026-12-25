import { BreaklineText } from '../../common/BreaklineText';

export const OrganizerNote = ({ note }: { note: string }) => (
  <figure className="rounded-2xl bg-gold-soft px-4 py-3 text-sm leading-relaxed">
    <figcaption className="mb-1 font-medium text-gold-foreground text-xs">Le mot de l'organisateur</figcaption>
    <blockquote>
      <BreaklineText text={note} />
    </blockquote>
  </figure>
);
