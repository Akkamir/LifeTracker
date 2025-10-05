"use client";
import { Line, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
  data: {
    day_date: string;
    day_energy_composite?: number | null;
    energy_sleep?: number | null;
    energy_food?: number | null;
    avg_7d?: number | null;
    avg_14d?: number | null;
    avg_28d?: number | null;
  }[];
}

export default function EnergyTrendChart({ data }: Props) {
  const chartData = data.map(d => ({
    date: d.day_date,
    energy: d.day_energy_composite,
    sleep: d.energy_sleep,
    food: d.energy_food,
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
          <YAxis domain={[0, 10]} />
          <Tooltip
            labelFormatter={(date) => new Date(date).toLocaleDateString('fr-FR')}
            formatter={(value: number, name: string) => [
              `${value?.toFixed(1)}/10`,
              name === 'energy' ? 'Énergie globale' :
              name === 'sleep' ? 'Énergie sommeil' :
              name === 'food' ? 'Énergie nourriture' :
              `Moyenne ${name.replace('avg_', '').replace('d', 'j')}`
            ]}
          />
          <Line type="monotone" dataKey="energy" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
          <Line type="monotone" dataKey="sleep" stroke="#059669" strokeWidth={1} strokeDasharray="5 5" />
          <Line type="monotone" dataKey="food" stroke="#dc2626" strokeWidth={1} strokeDasharray="5 5" />
          <Line type="monotone" dataKey="avg_7d" stroke="#7c3aed" strokeWidth={1} strokeDasharray="2 2" />
          <Line type="monotone" dataKey="avg_14d" stroke="#f59e0b" strokeWidth={1} strokeDasharray="2 2" />
          <Line type="monotone" dataKey="avg_28d" stroke="#6b7280" strokeWidth={1} strokeDasharray="2 2" />
        </LineChart>
      </ResponsiveContainer>
      <div className="flex gap-4 mt-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-0.5 bg-blue-600"></div>
          <span>Énergie globale</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-0.5 bg-green-600" style={{borderTop: '1px dashed'}}></div>
          <span>Énergie sommeil</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-0.5 bg-red-600" style={{borderTop: '1px dashed'}}></div>
          <span>Énergie nourriture</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-0.5 bg-purple-600" style={{borderTop: '1px dashed'}}></div>
          <span>Moyennes</span>
        </div>
      </div>
    </div>
  );
}


