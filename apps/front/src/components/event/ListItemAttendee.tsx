import type { ComponentProps, ReactNode } from 'react';
import type { AttendeeRole } from '../../gql';

import { cn } from '../../utils/cn';
import { Avatar } from '../ui/avatar';
import { AttendeeRoleChip } from './AttendeeRoleChip';

type ListItemAttendeeProps = {
  userName: string;
  role: AttendeeRole;
  email: string;
  pictureUrl?: string;
  isPending: boolean;
  roleEditable?: boolean;
  roleDisabled?: boolean;
  onRoleChange?: (role: AttendeeRole) => void;
};

export type AttendeeListItemProps = ComponentProps<'li'> & {
  /** Button at the end of the row. */
  secondaryAction?: ReactNode;
};

export const AttendeeListItem = ({ secondaryAction, className, children, ...props }: AttendeeListItemProps) => (
  <li className={cn('flex items-center gap-3 py-3', className)} {...props}>
    {children}
    {secondaryAction}
  </li>
);

/** Text and role chip side by side; on phones an editable chip drops under the email to leave room for the row action. */
export const ListItemAttendee = ({
  userName,
  email,
  isPending,
  pictureUrl,
  role,
  roleEditable,
  roleDisabled,
  onRoleChange,
}: ListItemAttendeeProps) => (
  <>
    <Avatar src={pictureUrl} className={cn(isPending && 'bg-warning-soft text-warning')} />
    <div
      className={cn(
        'flex min-w-0 flex-1 items-center gap-3',
        roleEditable !== undefined && 'max-sm:flex-col max-sm:items-start max-sm:gap-1.5',
      )}
    >
      <div className={cn('min-w-0 flex-1', roleEditable !== undefined && 'max-sm:w-full max-sm:flex-none')}>
        <p className="truncate font-medium text-sm">{isPending ? email : userName}</p>
        <p className={cn('text-muted-foreground text-xs', !isPending && 'truncate')}>
          {isPending ? 'Invitation en attente de validation' : email}
        </p>
      </div>
      <AttendeeRoleChip role={role} editable={roleEditable} disabled={roleDisabled} onRoleChange={onRoleChange} />
    </div>
  </>
);
