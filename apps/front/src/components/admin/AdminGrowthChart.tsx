import { DateTime } from 'luxon';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export type AdminGrowthPoint = {
  month: string;
  count: number;
};

type AdminGrowthChartProps = {
  title: string;
  data: AdminGrowthPoint[];
};

const AXIS_TICK = { fill: 'var(--muted-foreground)', fontSize: 11 };

const formatMonth = (month: string, format: string) =>
  DateTime.fromFormat(month, 'yyyy-MM', { zone: 'utc' }).setLocale('fr').toFormat(format);

export const AdminGrowthChart = ({ title, data }: AdminGrowthChartProps) => (
  <figure>
    <figcaption className="mb-2 font-medium text-muted-foreground text-xs">{title}</figcaption>
    <ResponsiveContainer width="100%" height={132}>
      <BarChart data={data} margin={{ left: 0, right: 0, top: 4, bottom: 0 }} title={title}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="month"
          tickFormatter={(month: string) => formatMonth(month, 'LLL')}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          height={20}
          interval="equidistantPreserveStart"
        />
        <YAxis
          tickFormatter={(count: number) => count.toLocaleString('fr-FR')}
          allowDecimals={false}
          tickCount={3}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={40}
        />
        <Tooltip
          cursor={{ fill: 'var(--accent)', opacity: 0.6 }}
          labelFormatter={month => formatMonth(String(month), 'LLLL yyyy')}
          formatter={value => [Number(value ?? 0).toLocaleString('fr-FR'), title]}
          contentStyle={{
            backgroundColor: 'var(--popover)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            boxShadow: 'var(--shadow-lifted)',
            fontSize: 12,
          }}
          labelStyle={{ color: 'var(--muted-foreground)' }}
          itemStyle={{ color: 'var(--popover-foreground)' }}
        />
        <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={24} />
      </BarChart>
    </ResponsiveContainer>
  </figure>
);
