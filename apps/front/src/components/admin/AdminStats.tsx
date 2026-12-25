export type AdminStatItem = {
  label: string;
  value: number;
};

type AdminStatsProps = {
  items: AdminStatItem[];
};

export const AdminStats = ({ items }: AdminStatsProps) => (
  <dl className="grid grid-cols-3 gap-4">
    {items.map(item => (
      <div key={item.label} className="flex min-w-0 flex-col-reverse justify-end">
        <dt className="truncate text-muted-foreground text-xs">{item.label}</dt>
        <dd className="font-heading font-semibold text-2xl tabular-nums">{item.value.toLocaleString('fr-FR')}</dd>
      </div>
    ))}
  </dl>
);
