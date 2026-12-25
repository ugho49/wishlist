import { NotificationChannel } from '../../gql';
import { cn } from '../../utils/cn';
import { Badge } from '../ui/badge';
import { SegmentedControl } from '../ui/toggle-group';
import { CHANNEL_COPY, NOTIFICATION_CHANNELS } from './notification-copy';

// Same column per channel on every row: a row without "Aucune" just ends earlier
const WIDE_COLUMNS: Record<number, string> = {
  2: '@3xl:grid-cols-[6rem_9.25rem]',
  3: '@3xl:grid-cols-[6rem_9.25rem_5.5rem]',
  4: '@3xl:grid-cols-[6rem_9.25rem_5.5rem_6.25rem]',
};

type ChannelPickerProps = {
  label: string;
  value: NotificationChannel;
  /** With push configured on the server; otherwise email is the only way, apart from turning off. */
  withPush: boolean;
  canBeDisabled: boolean;
  disabled?: boolean;
  onChange: (channel: NotificationChannel) => void;
};

/** Segmented control: how one notification reaches the user. */
export const ChannelPicker = ({ label, value, withPush, canBeDisabled, disabled, onChange }: ChannelPickerProps) => {
  const options = NOTIFICATION_CHANNELS.filter(
    channel =>
      (channel !== NotificationChannel.None || canBeDisabled) &&
      (withPush || channel === NotificationChannel.Email || channel === NotificationChannel.None),
  );
  // Without push, the email goes out anyway: show it as such
  const selected = withPush || value === NotificationChannel.None ? value : NotificationChannel.Email;

  const [onlyChannel] = options;
  if (onlyChannel && options.length === 1) {
    return (
      <Badge size="md" variant="secondary" className="ml-13.5 @3xl:ml-1">
        {CHANNEL_COPY[onlyChannel].icon}
        {CHANNEL_COPY[onlyChannel].label}
      </Badge>
    );
  }

  return (
    <SegmentedControl
      aria-label={label}
      value={selected}
      disabled={disabled}
      onChange={onChange}
      fullWidth
      // Icon above the label on phones: the four channels fit side by side
      className={cn(
        'grid @3xl:w-fit auto-cols-fr @3xl:auto-cols-auto grid-flow-col [&>button]:h-10 [&>button]:px-1 max-sm:[&>button]:h-13 max-sm:[&>button]:flex-col max-sm:[&>button]:gap-0.5 max-sm:[&>button]:text-[0.7rem]',
        WIDE_COLUMNS[options.length],
      )}
      options={options.map(channel => ({
        value: channel,
        ariaLabel: `${label} : ${CHANNEL_COPY[channel].label}`,
        label: (
          <>
            {CHANNEL_COPY[channel].icon}
            {CHANNEL_COPY[channel].label}
          </>
        ),
      }))}
    />
  );
};
