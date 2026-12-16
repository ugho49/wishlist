import type { ReactNode } from 'react';

import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import NotificationsOffOutlinedIcon from '@mui/icons-material/NotificationsOffOutlined';
import { alpha, styled, ToggleButton, ToggleButtonGroup, toggleButtonGroupClasses } from '@mui/material';

import { NotificationChannel } from '../../gql';

type ChannelOption = {
  value: NotificationChannel;
  label: string;
  icon: ReactNode;
};

const EmailAndPushIcon = styled('span')({
  display: 'inline-flex',
  '& svg + svg': {
    marginLeft: -3,
  },
});

const OPTIONS: ChannelOption[] = [
  { value: NotificationChannel.Email, label: 'E-mail', icon: <MailOutlineIcon /> },
  {
    value: NotificationChannel.EmailAndPush,
    label: 'E-mail + push',
    icon: (
      <EmailAndPushIcon>
        <MailOutlineIcon />
        <NotificationsNoneIcon />
      </EmailAndPushIcon>
    ),
  },
  { value: NotificationChannel.Push, label: 'Push', icon: <NotificationsNoneIcon /> },
  { value: NotificationChannel.None, label: 'Aucune', icon: <NotificationsOffOutlinedIcon /> },
];

/** Desktop widths of the E-mail, E-mail + push, Push and Aucune columns. */
const CHANNEL_COLUMN_WIDTHS = [96, 148, 88, 100];
const GAP = 2;
const PADDING = 3;

/** Width of the 4-option picker on desktop: the settings align the pickers on it. */
export const CHANNEL_PICKER_WIDTH =
  CHANNEL_COLUMN_WIDTHS.reduce((sum, width) => sum + width, 0) + GAP * (CHANNEL_COLUMN_WIDTHS.length - 1) + PADDING * 2;

const Group = styled(ToggleButtonGroup, { shouldForwardProp: prop => prop !== 'optionCount' })<{
  optionCount: number;
}>(({ theme, optionCount }) => ({
  display: 'grid',
  gridAutoColumns: '1fr',
  gridAutoFlow: 'column',
  gap: GAP,
  padding: PADDING,
  borderRadius: 14,
  backgroundColor: theme.palette.grey[100],
  [`& .${toggleButtonGroupClasses.grouped}`]: {
    margin: 0,
    border: 0,
    borderRadius: 11,
  },
  // Same column per channel on every row: a row without "Aucune" just ends earlier
  [theme.breakpoints.up('md')]: {
    justifySelf: 'start',
    gridTemplateColumns: CHANNEL_COLUMN_WIDTHS.slice(0, optionCount)
      .map(width => `${width}px`)
      .join(' '),
    gridAutoFlow: 'row',
  },
}));

const Option = styled(ToggleButton)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  padding: theme.spacing(0.75, 0.5),
  fontSize: '0.72rem',
  fontWeight: 600,
  lineHeight: 1.2,
  whiteSpace: 'nowrap',
  textTransform: 'none',
  color: theme.palette.text.secondary,
  '& svg': {
    fontSize: 18,
  },
  '&:hover': {
    backgroundColor: alpha(theme.palette.primary.main, 0.05),
  },
  '&.Mui-selected, &.Mui-selected:hover': {
    color: theme.palette.primary.main,
    backgroundColor: theme.palette.common.white,
    boxShadow: `0 1px 3px ${alpha(theme.palette.common.black, 0.12)}, 0 1px 2px ${alpha(theme.palette.common.black, 0.06)}`,
  },
  [theme.breakpoints.up('sm')]: {
    flexDirection: 'row',
    gap: 6,
    padding: theme.spacing(0.875, 1.25),
    fontSize: '0.8rem',
  },
}));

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
  const options = OPTIONS.filter(
    option =>
      (option.value !== NotificationChannel.None || canBeDisabled) &&
      (withPush || option.value === NotificationChannel.Email || option.value === NotificationChannel.None),
  );
  // Without push, the email goes out anyway: show it as such
  const selected = withPush || value === NotificationChannel.None ? value : NotificationChannel.Email;

  return (
    <Group
      optionCount={options.length}
      exclusive
      value={selected}
      disabled={disabled}
      aria-label={label}
      onChange={(_, next: NotificationChannel | null) => {
        if (next && next !== selected) onChange(next);
      }}
    >
      {options.map(option => (
        <Option key={option.value} value={option.value} aria-label={`${label} : ${option.label}`}>
          {option.icon}
          {option.label}
        </Option>
      ))}
    </Group>
  );
};
