import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Euro, MessageSquareText, Pencil } from 'lucide-react';

import { wholeEurosFormatter } from '../../utils/currency.utils';
import { Card } from '../common/Card';
import { Description } from '../common/Description';
import { Button } from '../ui/button';
import { ManageCardHeader, ManageCardSubtitle, ManageCardTitle } from './manage-parts';

const EMPTY_VALUE = 'text-muted-foreground';

const Setting = ({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) => (
  <div className="flex min-w-0 gap-3 rounded-xl bg-muted p-3.5">
    <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
    <div className="min-w-0 flex-1">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  </div>
);

type SecretSantaSettingsCardProps = {
  budget?: number | null;
  description?: string | null;
  editable: boolean;
  loading: boolean;
  onEdit: () => void;
};

export const SecretSantaSettingsCard = ({
  budget,
  description,
  editable,
  loading,
  onEdit,
}: SecretSantaSettingsCardProps) => (
  <Card asChild className="flex flex-col gap-4">
    <section aria-labelledby="secret-santa-settings-title">
      <ManageCardHeader>
        <div>
          <ManageCardTitle id="secret-santa-settings-title">Réglages</ManageCardTitle>
          <ManageCardSubtitle>
            Visibles par tous les participants, sur la page de l'évènement.
            {editable ? null : ' Annulez le tirage pour modifier les réglages.'}
          </ManageCardSubtitle>
        </div>
        {editable && (
          <Button variant="secondary" className="h-10 px-4" disabled={loading} onClick={onEdit}>
            <Pencil />
            Modifier
          </Button>
        )}
      </ManageCardHeader>

      <dl className="grid gap-3 sm:grid-cols-[minmax(180px,220px)_minmax(0,1fr)]">
        <Setting icon={Euro} label="Budget max par cadeau">
          {budget ? (
            <span className="font-semibold">{wholeEurosFormatter.format(budget)}</span>
          ) : (
            <span className={EMPTY_VALUE}>Libre</span>
          )}
        </Setting>
        <Setting icon={MessageSquareText} label="Le mot de l'organisateur">
          {description ? (
            <Description text={description} variant="plain" collapsedHeight={72} />
          ) : (
            <span className={EMPTY_VALUE}>Aucun message pour l'instant</span>
          )}
        </Setting>
      </dl>
    </section>
  </Card>
);
