"use client";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

interface Props {
  data: {
    tag: string;
    count: number;
    avg_energy: number | null;
    color: string;
  }[];
}

const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];

export default function MealAnalysisChart({ data }: Props) {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500">
        Pas assez de données pour l'analyse nutritionnelle
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ tag, count, percent }) => `${tag} (${count})`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="count"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number, name: string, props: any) => [
              `${value} repas`,
              `Énergie moyenne: ${props.payload.avg_energy?.toFixed(1) || 'N/A'}/10`
            ]}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="text-center text-sm text-gray-600 mt-2">
        Répartition des tags nutritionnels
      </div>
    </div>
  );
}
