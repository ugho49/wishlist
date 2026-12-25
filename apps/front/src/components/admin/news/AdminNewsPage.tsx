import type { AdminNewsProgressFragment } from '../../../gql';
import type { BadgeProps } from '../../ui/badge';
import type { NewsSendingStatus } from './news-sending';

import { useQueryClient } from '@tanstack/react-query';
import { CirclePause, MailCheck, Send } from 'lucide-react';

import {
  isRejection,
  rejectionMessage,
  useAdminNewsQuery,
  useAdminSendTestNewsMutation,
  useAdminSetNewsSendingMutation,
} from '../../../gql';
import { useSettle } from '../../../hooks';
import { ConfirmButton } from '../../common/ConfirmButton';
import { Loader } from '../../common/Loader';
import { Alert } from '../../ui/alert';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { AdminPageHeader } from '../AdminPageHeader';
import { AdminSection } from '../AdminSection';
import { AdminStats } from '../AdminStats';
import { newsSendingStatusOf, nextBatchLabel } from './news-sending';

const STATUS_BADGES: Record<NewsSendingStatus, { label: string; variant: BadgeProps['variant'] }> = {
  ready: { label: 'Pas encore envoyé', variant: 'neutral' },
  sending: { label: 'Envoi en cours', variant: 'info' },
  paused: { label: 'Envoi arrêté', variant: 'warning' },
  done: { label: 'Envoi terminé', variant: 'success' },
};

const statusText = (status: NewsSendingStatus, news: AdminNewsProgressFragment): string => {
  const nextBatch = nextBatchLabel(news.nextBatchAt);
  const days = Math.ceil(news.remainingCount / news.dailyLimit);

  return {
    ready: `Commencez par vous envoyer le mail, pour le relire dans votre boîte. Une fois l'envoi lancé, ${news.dailyLimit} comptes le reçoivent chaque jour, jusqu'au dernier.`,
    sending: `Le prochain lot part ${nextBatch}. ${days > 1 ? `Tout le monde l'aura reçu dans ${days} jours.` : "C'est le dernier."}`,
    paused: "Les comptes restants ne recevront rien tant que l'envoi est arrêté. Personne ne le reçoit deux fois.",
    done: 'Tous les comptes concernés ont reçu ce mail.',
  }[status];
};

export const AdminNewsPage = () => {
  const { data, isLoading } = useAdminNewsQuery({}, { select: d => d.adminNews });

  return (
    <Loader loading={isLoading}>
      {data && isRejection(data) && <Alert severity="error">{rejectionMessage(data)}</Alert>}
      {data?.__typename === 'AdminNews' && <AdminNews news={data} />}
    </Loader>
  );
};

const AdminNews = ({ news }: { news: AdminNewsProgressFragment }) => {
  const settle = useSettle();
  const queryClient = useQueryClient();
  const { mutateAsync: sendTest, isPending: sendingTest } = useAdminSendTestNewsMutation();
  const { mutateAsync: setSending, isPending: savingSending } = useAdminSetNewsSendingMutation({
    onSuccess: ({ adminSetNewsSending }) => {
      if (adminSetNewsSending.__typename !== 'AdminNews') return;
      queryClient.setQueryData(useAdminNewsQuery.getKey({}), { adminNews: adminSetNewsSending });
    },
  });

  const status = newsSendingStatusOf(news);
  const badge = STATUS_BADGES[status];
  const nextBatch = nextBatchLabel(news.nextBatchAt);
  const startLabel = status === 'paused' ? "Reprendre l'envoi" : "Lancer l'envoi";

  return (
    <>
      <AdminPageHeader
        title="Nouveautés"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Nouveautés' }]}
        chips={<Badge variant={badge.variant}>{badge.label}</Badge>}
        meta="Le mail qui annonce ce qui change dans Wishlist, aux comptes créés avant ces changements."
      />

      <AdminSection className="max-w-3xl">
        <h2 className="text-lg">« {news.subject} »</h2>
        <p className="mt-1 text-muted-foreground text-sm leading-relaxed">{statusText(status, news)}</p>

        <div className="mt-6">
          <AdminStats
            items={[
              { label: 'Envoyés', value: news.receivedCount },
              { label: 'Restants', value: news.remainingCount },
              { label: 'Par jour', value: news.dailyLimit },
            ]}
          />
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          {status === 'sending' ? (
            <Button
              variant="destructive-outline"
              loading={savingSending}
              onClick={() => void settle(setSending({ active: false }), { success: 'Envoi arrêté' })}
            >
              <CirclePause /> Arrêter l'envoi
            </Button>
          ) : null}
          {status === 'ready' || status === 'paused' ? (
            <ConfirmButton
              loading={savingSending}
              confirmTitle={`Envoyer ce mail à ${news.remainingCount.toLocaleString('fr-FR')} comptes ?`}
              confirmText={`${news.dailyLimit} comptes le recevront chaque jour. Le premier lot part ${nextBatch} : vous pouvez tout arrêter d'ici là, mais un mail parti ne se rattrape pas.`}
              confirmButton={startLabel}
              onClick={() =>
                void settle(setSending({ active: true }), { success: `C'est lancé, le premier lot part ${nextBatch}` })
              }
            >
              <Send /> {startLabel}
            </ConfirmButton>
          ) : null}
          <Button
            variant="outline"
            loading={sendingTest}
            onClick={() => void settle(sendTest({}), { success: 'Test envoyé, à vous seul' })}
          >
            <MailCheck /> M'envoyer un test
          </Button>
        </div>
      </AdminSection>
    </>
  );
};
