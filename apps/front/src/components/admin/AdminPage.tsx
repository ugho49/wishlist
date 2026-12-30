import type { ReactNode } from 'react';

import { Link } from '@tanstack/react-router';
import { CalendarDays, ChevronRight, ExternalLink, History, Megaphone, UsersRound } from 'lucide-react';

import {
  isRejection,
  rejectionMessage,
  useAdminDashboardEventsStatsQuery,
  useAdminDashboardQueuesQuery,
  useAdminDashboardUsersStatsQuery,
} from '../../gql';
import { cn } from '../../utils/cn';
import { Card } from '../common/Card';
import { IconBadge } from '../common/IconBadge';
import { Alert } from '../ui/alert';
import { AdminDashboardSkeleton } from './AdminDashboardSkeleton';
import { AdminGrowthChart } from './AdminGrowthChart';
import { AdminPageHeader } from './AdminPageHeader';
import { AdminSection } from './AdminSection';
import { AdminStats } from './AdminStats';
import { RefusedMailsAlert } from './RefusedMailsAlert';

const destinationClasses =
  'flex min-h-16 w-full items-center gap-4 px-4 py-3 transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:-outline-offset-2 md:px-6 [&>svg]:size-5 [&>svg]:shrink-0';

type DestinationProps = { icon: ReactNode; title: string; description: string; trailing: ReactNode };

const DestinationContent = ({ icon, title, description, trailing }: DestinationProps) => (
  <>
    <IconBadge>{icon}</IconBadge>
    <span className="min-w-0 flex-1">
      <span className="block font-medium text-sm">{title}</span>
      <span className="block text-muted-foreground text-xs">{description}</span>
    </span>
    {trailing}
  </>
);

type DomainPanelProps = {
  isPending: boolean;
  errorMessage?: string;
  footer: ReactNode;
  children: ReactNode;
};

const DomainPanel = ({ isPending, errorMessage, footer, children }: DomainPanelProps) => {
  let body: ReactNode = children;
  if (isPending) body = <AdminDashboardSkeleton />;
  else if (errorMessage) body = <Alert severity="error">{errorMessage}</Alert>;

  return <AdminSection footer={footer}>{body}</AdminSection>;
};

export const AdminPage = () => {
  const { data: usersData, isPending: usersPending } = useAdminDashboardUsersStatsQuery(
    {},
    { select: d => d.adminUsersStats },
  );
  const { data: eventsData, isPending: eventsPending } = useAdminDashboardEventsStatsQuery(
    {},
    { select: d => d.adminEventsStats },
  );
  const { data: queuesData } = useAdminDashboardQueuesQuery({}, { select: d => d.adminQueues });
  const queues = queuesData?.__typename === 'AdminQueues' ? queuesData : undefined;
  const usersStats = usersData?.__typename === 'AdminUsersStats' ? usersData : undefined;
  const eventsStats = eventsData?.__typename === 'AdminEventsStats' ? eventsData : undefined;
  const usersRejection = usersData && isRejection(usersData) ? usersData : undefined;
  const eventsRejection = eventsData && isRejection(eventsData) ? eventsData : undefined;

  return (
    <>
      <AdminPageHeader title="Administration" />

      {queues ? <RefusedMailsAlert waitingCount={queues.waitingMailsCount} lostCount={queues.lostMailsCount} /> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <DomainPanel
          isPending={usersPending}
          errorMessage={usersRejection ? rejectionMessage(usersRejection) : undefined}
          footer={
            <Link to="/admin/users" className={destinationClasses}>
              <DestinationContent
                icon={<UsersRound />}
                title="Utilisateurs"
                description="Gérer les comptes, sessions et listes"
                trailing={<ChevronRight aria-hidden className="text-muted-foreground" />}
              />
            </Link>
          }
        >
          {usersStats ? (
            <div className="flex min-w-0 flex-col gap-5">
              <AdminStats
                items={[
                  { label: 'Utilisateurs', value: usersStats.totalCount },
                  { label: 'Actifs', value: usersStats.enabledCount },
                  { label: 'Admins', value: usersStats.adminCount },
                ]}
              />
              <AdminGrowthChart title="Nouveaux utilisateurs" data={usersStats.createdByMonth} />
            </div>
          ) : null}
        </DomainPanel>

        <DomainPanel
          isPending={eventsPending}
          errorMessage={eventsRejection ? rejectionMessage(eventsRejection) : undefined}
          footer={
            <Link to="/admin/events" className={destinationClasses}>
              <DestinationContent
                icon={<CalendarDays />}
                title="Évènements"
                description="Gérer les évènements, participants et secret santa"
                trailing={<ChevronRight aria-hidden className="text-muted-foreground" />}
              />
            </Link>
          }
        >
          {eventsStats ? (
            <div className="flex min-w-0 flex-col gap-5">
              <AdminStats
                items={[
                  { label: 'Évènements', value: eventsStats.totalCount },
                  { label: 'À venir', value: eventsStats.upcomingCount },
                  { label: 'Passés', value: eventsStats.pastCount },
                ]}
              />
              <AdminGrowthChart title="Nouveaux évènements" data={eventsStats.createdByMonth} />
            </div>
          ) : null}
        </DomainPanel>

        <Card asChild className={cn(destinationClasses, 'md:py-3 lg:col-span-2')}>
          <Link to="/admin/news">
            <DestinationContent
              icon={<Megaphone />}
              title="Nouveautés"
              description="Envoyer le mail qui annonce ce qui change"
              trailing={<ChevronRight aria-hidden className="text-muted-foreground" />}
            />
          </Link>
        </Card>

        {queues?.dashboardUrl ? (
          <Card asChild className={cn(destinationClasses, 'md:py-3 lg:col-span-2')}>
            <a href={queues.dashboardUrl} target="_blank" rel="noopener">
              <DestinationContent
                icon={<History />}
                title="Queues"
                description="Dashboard BullMQ"
                trailing={<ExternalLink aria-hidden className="text-muted-foreground" />}
              />
            </a>
          </Card>
        ) : null}
      </div>
    </>
  );
};
