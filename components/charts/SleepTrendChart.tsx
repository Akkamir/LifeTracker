"use client";
import { Line, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
  data: { day_date: string; hours_slept: number | null; avg_7d?: number | null; avg_14d?: number | null; avg_28d?: number | null }[];
}

export default function SleepTrendChart({ data }: Props) {
  const chartData = data.map(d => ({
    date: d.day_date,
    sleep: d.hours_slept,
    avg_7d: d.avg_7d,
    avg_14d: d.avg_14d,
    avg_28d: d.avg_28d,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <LineChart data={chartData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" hide />
          <YAxis domain={[0, 12]} />
          <Tooltip
            labelFormatter={(date) => new Date(date).toLocaleDateString('fr-FR')}
            formatter={(value: number, name: string) => [
              `${value?.toFixed(1)}h`,
              name === 'sleep' ? 'Sommeil' : `Moyenne ${name.replace('avg_', '').replace('d', 'j')}`
            ]}
          />
          <Line type="monotone" dataKey="sleep" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
          <Line type="monotone" dataKey="avg_7d" stroke="#dc2626" strokeWidth={1} strokeDasharray="5 5" />
          <Line type="monotone" dataKey="avg_14d" stroke="#059669" strokeWidth={1} strokeDasharray="5 5" />
          <Line type="monotone" dataKey="avg_28d" stroke="#7c3aed" strokeWidth={1} strokeDasharray="5 5" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
