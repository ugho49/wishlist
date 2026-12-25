import type { ReactElement, ReactNode } from 'react';

import {
  Bell,
  BellOff,
  Cake,
  CalendarCheck,
  Gift,
  ListChecks,
  Mail,
  Sparkles,
  TreePine,
  UsersRound,
} from 'lucide-react';

import { NotificationChannel, NotificationType } from '../../gql';

type NotificationCopy = {
  icon: ReactNode;
  title: string;
  description: string;
};

export const NOTIFICATION_COPY: Record<NotificationType, NotificationCopy> = {
  [NotificationType.AddedToEvent]: {
    icon: <CalendarCheck />,
    title: 'Invitation à un événement',
    description: 'Quand on vous ajoute à un événement.',
  },
  [NotificationType.WishlistReminder]: {
    icon: <ListChecks />,
    title: 'Rappel pour votre liste',
    description: 'Quand un organisateur vous demande de compléter votre liste.',
  },
  [NotificationType.NewItems]: {
    icon: <Gift />,
    title: 'Nouveaux souhaits',
    description: 'Un récapitulatif quotidien des souhaits ajoutés par vos proches.',
  },
  [NotificationType.AddedAsCoOwner]: {
    icon: <UsersRound />,
    title: "Co-gestion d'une liste",
    description: "Quand on vous ajoute comme co-propriétaire d'une liste.",
  },
  [NotificationType.SecretSanta]: {
    icon: <TreePine />,
    title: 'Secret Santa',
    description: 'Le résultat du tirage, ou son annulation.',
  },
  [NotificationType.BirthdayReminder]: {
    icon: <Cake />,
    title: "Rappel d'anniversaire",
    description: '30 jours avant, pour créer votre événement et votre liste.',
  },
  [NotificationType.News]: {
    icon: <Sparkles />,
    title: 'Nouveautés de Wishlist',
    description: "De temps en temps, ce qui change dans l'application.",
  },
};

type ChannelCopy = {
  label: string;
  icon: ReactElement;
};

/** The channels in the order the settings show them. */
export const NOTIFICATION_CHANNELS: readonly NotificationChannel[] = [
  NotificationChannel.Email,
  NotificationChannel.EmailAndPush,
  NotificationChannel.Push,
  NotificationChannel.None,
];

export const CHANNEL_COPY: Record<NotificationChannel, ChannelCopy> = {
  [NotificationChannel.Email]: { label: 'E-mail', icon: <Mail /> },
  [NotificationChannel.EmailAndPush]: {
    label: 'E-mail + push',
    icon: (
      <span className="inline-flex [&_svg+svg]:-ml-0.5">
        <Mail />
        <Bell />
      </span>
    ),
  },
  [NotificationChannel.Push]: { label: 'Push', icon: <Bell /> },
  [NotificationChannel.None]: { label: 'Aucune', icon: <BellOff /> },
};

export const includesPush = (channel: NotificationChannel): boolean =>
  channel === NotificationChannel.Push || channel === NotificationChannel.EmailAndPush;
