import { EmailLayout } from '../components/layout';
import { Panel, PanelRow, Paragraph, TextLink, Title } from '../components/ui';

export interface NewItemsReminderEmailProps {
  readonly updates: ReadonlyArray<{
    readonly ownerName: string;
    readonly wishlistTitle: string;
    readonly wishlistUrl: string;
    readonly nbItems: number;
    readonly eventTitles: readonly string[];
  }>;
}

function itemsLabel(nbItems: number): string {
  return nbItems === 1 ? '1 nouveau souhait' : `${nbItems} nouveaux souhaits`;
}

function digestTitle(updates: NewItemsReminderEmailProps['updates']): string {
  const [first] = updates;
  const isSameOwner = updates.every(update => update.ownerName === first?.ownerName);

  return first && isSameOwner ? `${first.ownerName} a de nouvelles envies` : 'De nouvelles envies autour de vous';
}

export default function NewItemsReminderEmail({ updates }: NewItemsReminderEmailProps) {
  const nbItems = updates.reduce((total, update) => total + update.nbItems, 0);

  return (
    <EmailLayout genie="wishlist" preview={`${itemsLabel(nbItems)} depuis hier.`}>
      <Title>{digestTitle(updates)}</Title>
      <Paragraph>Voici ce qui a été ajouté depuis hier. Une idée vous plaît ? Réservez-la avant les autres.</Paragraph>
      <Panel>
        {updates.map((update, index) => (
          <PanelRow
            key={update.wishlistUrl}
            badge={`+${update.nbItems}`}
            divided={index > 0}
            text={
              <>
                {[update.ownerName, ...update.eventTitles].join(' · ')}
                <br />
                <TextLink href={update.wishlistUrl}>Voir {itemsLabel(update.nbItems)}</TextLink>
              </>
            }
            title={update.wishlistTitle}
          />
        ))}
      </Panel>
    </EmailLayout>
  );
}

NewItemsReminderEmail.PreviewProps = {
  updates: [
    {
      ownerName: 'Marie',
      wishlistTitle: 'Ma liste de Noël',
      wishlistUrl: 'https://wishlistapp.fr/wishlists/marie',
      nbItems: 2,
      eventTitles: ['Noël en famille', 'Anniversaire de Paul'],
    },
    {
      ownerName: 'Paul',
      wishlistTitle: 'Mes envies',
      wishlistUrl: 'https://wishlistapp.fr/wishlists/paul',
      nbItems: 1,
      eventTitles: ['Noël en famille'],
    },
  ],
} satisfies NewItemsReminderEmailProps;
