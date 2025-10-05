"use client";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
  data: {
    satisfaction: string;
    count: number;
    avg_energy: number | null;
    avg_sleep: number | null;
  }[];
}

const SATISFACTION_ORDER = ['Bad', 'Low-Medium', 'Medium', 'Good', 'Excellent'];

export default function SatisfactionChart({ data }: Props) {
  const chartData = SATISFACTION_ORDER.map(satisfaction => {
    const dayData = data.find(d => d.satisfaction === satisfaction);
    return {
      satisfaction,
      count: dayData?.count || 0,
      avg_energy: dayData?.avg_energy || 0,
      avg_sleep: dayData?.avg_sleep || 0,
    };
  });

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={chartData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="satisfaction" />
          <YAxis />
          <Tooltip
            formatter={(value: number, name: string, props: any) => [
              name === 'count' ? `${value} jours` : `${value?.toFixed(1)}${name === 'avg_energy' ? '/10' : 'h'}`,
              name === 'count' ? 'Nombre de jours' :
              name === 'avg_energy' ? 'Énergie moyenne' : 'Sommeil moyen'
            ]}
            labelFormatter={(satisfaction) => `Satisfaction: ${satisfaction}`}
          />
          <Bar dataKey="count" fill="#ec4899" />
        </BarChart>
      </ResponsiveContainer>
      <div className="text-center text-sm text-gray-600 mt-2">
        Répartition de la satisfaction par niveau
      </div>
    </div>
  );
}
