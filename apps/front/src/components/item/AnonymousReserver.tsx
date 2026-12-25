import type { AvatarProps } from '../ui/avatar';

import genieSanta from '../../assets/mascot/genie-santa.webp';
import { cn } from '../../utils/cn';
import { Avatar } from '../ui/avatar';
import { ANONYMOUS_RESERVER_LABEL } from './anonymous-reserver-label';

/** Avatar of an anonymous reserver: the genie in a Santa hat, zoomed on its hat and face. */
export const AnonymousReserverAvatar = ({ className, ...props }: Omit<AvatarProps, 'src' | 'children'>) => (
  <Avatar
    src={genieSanta}
    alt={ANONYMOUS_RESERVER_LABEL}
    className={cn('bg-destructive-soft [&_img]:translate-y-[8%] [&_img]:scale-135 [&_img]:object-[50%_8%]', className)}
    {...props}
  />
);

/** Why some reservers are anonymous, under a list of reservers. */
export const AnonymousReservationsHint = () => (
  <p className="mt-3 flex items-start gap-2.5 rounded-xl bg-muted px-3 py-2.5 text-muted-foreground text-xs leading-relaxed">
    <AnonymousReserverAvatar className="size-7" />
    <span>
      Le Secret Santa est lancé : pour ne pas dévoiler qui a tiré qui, les participants du tirage qui réservent sur
      cette liste restent anonymes.
    </span>
  </p>
);
