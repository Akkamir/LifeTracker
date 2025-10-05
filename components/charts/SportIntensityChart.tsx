"use client";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
  data: {
    intensity: string;
    count: number;
    avg_sleep: number | null;
    avg_energy: number | null;
  }[];
}

export default function SportIntensityChart({ data }: Props) {
  const chartData = [
    { intensity: 'No', count: data.find(d => d.intensity === 'No')?.count || 0 },
    { intensity: 'Low', count: data.find(d => d.intensity === 'Low')?.count || 0 },
    { intensity: 'Medium', count: data.find(d => d.intensity === 'Medium')?.count || 0 },
    { intensity: 'High', count: data.find(d => d.intensity === 'High')?.count || 0 },
  ];

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={chartData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="intensity" />
          <YAxis />
          <Tooltip
            formatter={(value: number, name: string) => [
              `${value} jours`,
              'Nombre de jours'
            ]}
            labelFormatter={(intensity) => `Intensité: ${intensity}`}
          />
          <Bar dataKey="count" fill="#8b5cf6" />
        </BarChart>
      </ResponsiveContainer>
      <div className="text-center text-sm text-gray-600 mt-2">
        Répartition des intensités sportives
      </div>
    </div>
  );
}
