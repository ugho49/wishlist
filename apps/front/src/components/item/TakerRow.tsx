import { Avatar } from '../ui/avatar';
import { AnonymousReserverAvatar } from './AnonymousReserver';
import { ANONYMOUS_RESERVER_LABEL } from './anonymous-reserver-label';

export type TakerRowProps = {
  taker: { firstName?: string | null; lastName?: string | null; pictureUrl?: string | null };
  showAsAnonymous: boolean;
  /** What the person did and when. */
  detail: string;
};

/** One reserver in a list of reservers. */
export const TakerRow = ({ taker, showAsAnonymous, detail }: TakerRowProps) => {
  const fullName = [taker.firstName, taker.lastName].filter(Boolean).join(' ');

  return (
    <li className="flex items-center gap-3 py-2">
      {showAsAnonymous ? (
        <AnonymousReserverAvatar />
      ) : (
        <Avatar src={taker.pictureUrl}>{taker.firstName?.toUpperCase().charAt(0) ?? '?'}</Avatar>
      )}
      <div className="min-w-0">
        <p className="truncate font-medium text-sm">
          {showAsAnonymous ? ANONYMOUS_RESERVER_LABEL : fullName || 'Utilisateur'}
        </p>
        <p className="text-muted-foreground text-xs leading-relaxed">{detail}</p>
      </div>
    </li>
  );
};
