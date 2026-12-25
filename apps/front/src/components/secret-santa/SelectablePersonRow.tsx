import type { ReactNode } from 'react';

import { Avatar } from '../ui/avatar';
import { Checkbox } from '../ui/choice';

export type SelectablePersonRowProps = {
  name: string;
  /** Second line: an email or a status. */
  detail?: ReactNode;
  pictureUrl?: string | null;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
};

/** A person to tick in a list; the whole row can be tapped. */
export const SelectablePersonRow = ({
  name,
  detail,
  pictureUrl,
  checked,
  disabled,
  onToggle,
}: SelectablePersonRowProps) => (
  <li>
    {/* biome-ignore lint/a11y/noLabelWithoutControl: the checkbox is inside */}
    <label className="-mx-2 flex min-h-14 cursor-pointer items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-accent has-disabled:cursor-default has-disabled:opacity-60">
      <Avatar src={pictureUrl} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-sm">{name}</span>
        {detail ? <span className="block truncate text-muted-foreground text-xs">{detail}</span> : null}
      </span>
      <Checkbox aria-label={name} checked={checked} disabled={disabled} onCheckedChange={onToggle} />
    </label>
  </li>
);
