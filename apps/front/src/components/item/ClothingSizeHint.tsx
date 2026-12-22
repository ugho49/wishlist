import { Shirt } from 'lucide-react';

import { getClothingSizeHintKind } from '../../utils/clothing.utils';
import { Alert } from '../ui/alert';

const HINT_COPY = {
  shoe: {
    title: 'Pensez à indiquer la pointure',
    measurement: 'la pointure',
    example: 'Pointure 42',
  },
  garment: {
    title: 'Pensez à indiquer la taille',
    measurement: 'la taille',
    example: 'Taille M',
  },
} as const;

interface ClothingSizeHintProps {
  title: string;
  description: string;
}

export function ClothingSizeHint({ title, description }: ClothingSizeHintProps) {
  const kind = getClothingSizeHintKind(title, description);
  if (!kind) return null;

  const copy = HINT_COPY[kind];

  return (
    <Alert
      severity="warning"
      icon={<Shirt aria-hidden />}
      title={copy.title}
      className="fade-in-0 zoom-in-95 animate-in duration-200"
    >
      Ce souhait a très peu de chances d'être pris si {copy.measurement} n'est pas renseignée dans le champ{' '}
      <strong>Détails</strong>. Ajoutez par exemple « {copy.example} ».
    </Alert>
  );
}
