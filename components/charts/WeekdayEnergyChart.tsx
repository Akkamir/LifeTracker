"use client";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
  data: { weekday: string; avg_energy: number | null; count: number }[];
}

export default function WeekdayEnergyChart({ data }: Props) {
  const weekdayNames = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  const chartData = weekdayNames.map((name, index) => {
    const dayData = data.find(d => d.weekday === name);
    return {
      day: name,
      energy: dayData?.avg_energy || 0,
      count: dayData?.count || 0,
    };
  });

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={chartData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="day" />
          <YAxis domain={[0, 10]} />
          <Tooltip
            formatter={(value: number, name: string) => [
              `${value?.toFixed(1)}/10`,
              name === 'energy' ? 'Énergie moyenne' : 'Jours'
            ]}
            labelFormatter={(day) => `Jour: ${day}`}
          />
          <Bar dataKey="energy" fill="#2563eb" />
        </BarChart>
      </ResponsiveContainer>
      <div className="text-center text-sm text-gray-600 mt-2">
        Énergie moyenne par jour de la semaine
      </div>
    </div>
  );
}
