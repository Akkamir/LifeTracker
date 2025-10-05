"use client";
import { useMemo } from 'react';
import { FilteredData } from '../../lib/types';
import SportIntensityChart from '../charts/SportIntensityChart';

interface ActivityDashboardProps {
  data: FilteredData;
}

export default function ActivityDashboard({ data }: ActivityDashboardProps) {
  const sportIntensityData = useMemo(() => {
    const intensities = ['No', 'Low', 'Medium', 'High'] as const;

    return intensities.map(intensity => {
      const daysWithIntensity = data.days.filter(d => d.sport_intensity === intensity);

      const avgSleep = daysWithIntensity.length > 0
        ? daysWithIntensity.reduce((sum, d) => sum + (d.hours_slept || 0), 0) / daysWithIntensity.length
        : null;

      const avgEnergy = daysWithIntensity.length > 0
        ? daysWithIntensity.reduce((sum, d) => sum + (d.day_energy_composite || 0), 0) / daysWithIntensity.length
        : null;

      return {
        intensity,
        count: daysWithIntensity.length,
        avg_sleep: avgSleep,
        avg_energy: avgEnergy,
      };
    });
  }, [data.days]);

  const activeDays = data.days.filter(d => d.sport_intensity && d.sport_intensity !== 'No').length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Intensité moyenne</div>
          <div className="text-2xl font-bold text-purple-600">
            {data.summary.avgSport ? `${data.summary.avgSport.toFixed(1)}/3` : '—'}
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Jours actifs</div>
          <div className="text-2xl font-bold text-blue-600">
            {activeDays}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Répartition des intensités sportives</h3>
        <SportIntensityChart data={sportIntensityData} />
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Impact de l'activité sur le sommeil et l'énergie</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-700">Sommeil par intensité</h4>
            {sportIntensityData.map((item) => (
              <div key={item.intensity} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm">{item.intensity}</span>
                <span className="text-sm font-medium">
                  {item.avg_sleep ? `${item.avg_sleep.toFixed(1)}h` : '—'}
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-700">Énergie par intensité</h4>
            {sportIntensityData.map((item) => (
              <div key={item.intensity} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="text-sm">{item.intensity}</span>
                <span className="text-sm font-medium">
                  {item.avg_energy ? `${item.avg_energy.toFixed(1)}/10` : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
