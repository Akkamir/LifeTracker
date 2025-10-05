"use client";
import { useMemo } from 'react';
import { FilteredData } from '../../lib/types';
import SatisfactionChart from '../charts/SatisfactionChart';

interface SatisfactionDashboardProps {
  data: FilteredData;
}

export default function SatisfactionDashboard({ data }: SatisfactionDashboardProps) {
  const satisfactionData = useMemo(() => {
    const satisfactionLevels = ['Bad', 'Low-Medium', 'Medium', 'Good', 'Excellent'] as const;

    return satisfactionLevels.map(level => {
      const daysWithLevel = data.days.filter(d => d.satisfaction === level);

      const avgEnergy = daysWithLevel.length > 0
        ? daysWithLevel.reduce((sum, d) => sum + (d.day_energy_composite || 0), 0) / daysWithLevel.length
        : null;

      const avgSleep = daysWithLevel.length > 0
        ? daysWithLevel.reduce((sum, d) => sum + (d.hours_slept || 0), 0) / daysWithLevel.length
        : null;

      return {
        satisfaction: level,
        count: daysWithLevel.length,
        avg_energy: avgEnergy,
        avg_sleep: avgSleep,
      };
    });
  }, [data.days]);

  const satisfyingDays = data.days.filter(d => d.satisfaction_score && d.satisfaction_score >= 4).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Satisfaction moyenne</div>
          <div className="text-2xl font-bold text-pink-600">
            {data.summary.avgSatisfaction ? `${data.summary.avgSatisfaction.toFixed(1)}/5` : '—'}
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Jours satisfaisants</div>
          <div className="text-2xl font-bold text-green-600">
            {satisfyingDays}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Répartition de la satisfaction</h3>
        <SatisfactionChart data={satisfactionData} />
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Satisfaction vs énergie et sommeil</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-700">Énergie par niveau de satisfaction</h4>
            {satisfactionData.map((item) => (
              <div key={item.satisfaction} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm">{item.satisfaction}</span>
                <span className="text-sm font-medium">
                  {item.avg_energy ? `${item.avg_energy.toFixed(1)}/10` : '—'}
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-700">Sommeil par niveau de satisfaction</h4>
            {satisfactionData.map((item) => (
              <div key={item.satisfaction} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm">{item.satisfaction}</span>
                <span className="text-sm font-medium">
                  {item.avg_sleep ? `${item.avg_sleep.toFixed(1)}h` : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
