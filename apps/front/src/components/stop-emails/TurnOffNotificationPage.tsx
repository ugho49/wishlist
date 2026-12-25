import { Link } from '@tanstack/react-router';
import { useState } from 'react';

import { NotificationType, useTurnOffNotificationMutation } from '../../gql';
import { useSettle } from '../../hooks/useSettle';
import { Card } from '../common/Card';
import { Genie } from '../common/Genie';
import { IconBadge } from '../common/IconBadge';
import { PublicPage } from '../common/PublicPage';
import { NOTIFICATION_COPY } from '../notifications/notification-copy';
import { SEO } from '../SEO';
import { LinkNotFound } from '../secret-santa/standalone/LinkNotFound';
import { Button } from '../ui/button';
import { ProfileTab } from '../user/profile-tab';

/** The notifications whose emails can be stopped, by their name in the links of the emails. */
const OPTIONAL_NOTIFICATIONS: Record<string, NotificationType | undefined> = {
  new_items: NotificationType.NewItems,
  birthday_reminder: NotificationType.BirthdayReminder,
  news: NotificationType.News,
};

const SettingsLink = ({ children }: { children: string }) => (
  <Link to="/user/profile" search={{ tab: ProfileTab.notifications }} className="text-foreground underline">
    {children}
  </Link>
);

/** Turns a notification off without signing in, from the foot of its email. Asks first, like `GuestInvitationsPage`. */
export const TurnOffNotificationPage = ({ slug, token }: { slug: string; token: string }) => {
  const settle = useSettle();
  const [isOff, setIsOff] = useState(false);
  const { mutateAsync: turnOff, isPending } = useTurnOffNotificationMutation();
  const type = OPTIONAL_NOTIFICATIONS[slug];

  if (!type) {
    return (
      <PublicPage>
        <LinkNotFound text="Vos notifications se règlent aussi depuis votre profil." />
      </PublicPage>
    );
  }

  const confirm = async () => {
    const done = await settle(turnOff({ input: { type, token } }), {
      messages: { NotFoundRejection: "Ce lien n'est plus valable. Réglez vos notifications depuis votre profil." },
    });
    if (done) setIsOff(true);
  };

  if (isOff) {
    return (
      <PublicPage>
        <SEO title="Notification coupée" />
        <div className="flex animate-fade-in-up flex-col items-center gap-4 pt-6 text-center" role="status">
          <Genie variant="hello" size={150} eager />
          <h1 className="text-2xl">C'est noté, vous ne la recevrez plus</h1>
          <p className="max-w-sm text-muted-foreground">
            Vous changez d'avis ? Remettez-la depuis <SettingsLink>vos réglages</SettingsLink>.
          </p>
        </div>
      </PublicPage>
    );
  }

  const { icon, title, description } = NOTIFICATION_COPY[type];

  return (
    <PublicPage>
      <SEO title="Ne plus recevoir ce mail" />
      <h1 className="text-3xl leading-tight">Ne plus recevoir ce mail&nbsp;?</h1>
      <Card className="mt-4 flex items-center gap-3">
        <IconBadge>{icon}</IconBadge>
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          <p className="text-muted-foreground text-sm">{description}</p>
        </div>
      </Card>
      <p className="mt-4 text-muted-foreground">
        Vous ne la recevrez plus, ni par mail ni sur vos appareils. Pour choisir l'un ou l'autre, passez par{' '}
        <SettingsLink>vos réglages</SettingsLink>.
      </p>
      <Button size="lg" className="mt-6 w-full sm:w-auto" loading={isPending} onClick={() => void confirm()}>
        Ne plus la recevoir
      </Button>
    </PublicPage>
  );
};
