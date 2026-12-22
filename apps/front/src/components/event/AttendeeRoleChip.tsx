import type { BadgeProps } from '../ui/badge';

import { ChevronDown } from 'lucide-react';

import { AttendeeRole } from '../../gql';
import { cn } from '../../utils/cn';
import { Badge } from '../ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {
  ASSIGNABLE_ATTENDEE_ROLES,
  getAttendeeRoleDescription,
  getAttendeeRoleIcon,
  getAttendeeRoleLabel,
} from './attendee-role';

export type AttendeeRoleChipProps = {
  role: AttendeeRole;
  editable?: boolean;
  disabled?: boolean;
  onRoleChange?: (role: AttendeeRole) => void;
};

const ROLE_VARIANTS: Record<AttendeeRole, BadgeProps['variant']> = {
  [AttendeeRole.Creator]: 'gold',
  [AttendeeRole.Admin]: 'info',
  [AttendeeRole.Participant]: 'outline',
};

export const AttendeeRoleChip = ({ role, editable = false, disabled = false, onRoleChange }: AttendeeRoleChipProps) => {
  const canOpenMenu = editable && !disabled && !!onRoleChange;
  const variant = ROLE_VARIANTS[role];
  const label = getAttendeeRoleLabel(role);

  if (!canOpenMenu) {
    return (
      <Badge variant={variant} className={cn(disabled && 'opacity-50')}>
        {label}
      </Badge>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Rôle : ${label}`}
        onClick={event => event.stopPropagation()}
        // The pill stays small, its tap area does not
        className="relative rounded-full before:absolute before:-inset-x-1 before:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Badge variant={variant} className="pr-1.5">
          {label}
          <ChevronDown aria-hidden />
        </Badge>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-w-80" onClick={event => event.stopPropagation()}>
        <DropdownMenuRadioGroup
          value={role}
          onValueChange={value => {
            const nextRole = ASSIGNABLE_ATTENDEE_ROLES.find(assignableRole => assignableRole === value);
            if (nextRole && nextRole !== role) onRoleChange(nextRole);
          }}
        >
          {ASSIGNABLE_ATTENDEE_ROLES.map(assignableRole => {
            const OptionIcon = getAttendeeRoleIcon(assignableRole);
            return (
              <DropdownMenuRadioItem key={assignableRole} value={assignableRole} className="items-start">
                <OptionIcon aria-hidden className="mt-0.5" />
                <span>
                  {getAttendeeRoleLabel(assignableRole)}
                  <span className="mt-0.5 block font-normal text-muted-foreground text-xs">
                    {getAttendeeRoleDescription(assignableRole)}
                  </span>
                </span>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
