"use client";
import { useMemo } from 'react';
import { FilteredData } from '../../lib/types';
import EnergyTrendChart from '../charts/EnergyTrendChart';
import WeekdayEnergyChart from '../charts/WeekdayEnergyChart';

interface EnergyDashboardProps {
  data: FilteredData;
}

export default function EnergyDashboard({ data }: EnergyDashboardProps) {
  const energyData = useMemo(() => {
    return data.days.map((day, index) => {
      // Calculate moving averages
      const avg7d = index >= 6 ? data.days.slice(index - 6, index + 1).reduce((sum, d) => sum + (d.day_energy_composite || 0), 0) / 7 : null;
      const avg14d = index >= 13 ? data.days.slice(index - 13, index + 1).reduce((sum, d) => sum + (d.day_energy_composite || 0), 0) / 14 : null;
      const avg28d = index >= 27 ? data.days.slice(index - 27, index + 1).reduce((sum, d) => sum + (d.day_energy_composite || 0), 0) / 28 : null;

      return {
        day_date: day.day_date,
        day_energy_composite: day.day_energy_composite || null,
        energy_sleep: day.energy_sleep || null,
        energy_food: day.energy_food || null,
        avg_7d: avg7d,
        avg_14d: avg14d,
        avg_28d: avg28d,
      };
    });
  }, [data.days]);

  const weekdayData = useMemo(() => {
    const weekdayMap = [0, 1, 2, 3, 4, 5, 6]; // Sunday to Saturday
    const weekdayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

    return weekdayNames.map((name, index) => {
      const dayData = data.days.filter(day => {
        const dayOfWeek = new Date(day.day_date).getDay();
        return dayOfWeek === index;
      });

      const avgEnergy = dayData.length > 0
        ? dayData.reduce((sum, d) => sum + (d.day_energy_composite || 0), 0) / dayData.length
        : null;

      return {
        weekday: name,
        avg_energy: avgEnergy,
        count: dayData.length,
      };
    });
  }, [data.days]);

  const energeticDays = data.days.filter(d => d.day_energy_composite && d.day_energy_composite >= 8).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Énergie moyenne</div>
          <div className="text-2xl font-bold text-green-600">
            {data.summary.avgEnergy ? `${data.summary.avgEnergy.toFixed(1)}/10` : '—'}
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Jours énergiques</div>
          <div className="text-2xl font-bold text-blue-600">
            {energeticDays}
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Corrélation sommeil-énergie</div>
          <div className="text-2xl font-bold text-purple-600">
            {data.days.length >= 5 ? 'Calcul en cours...' : '—'}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Évolution de l'énergie quotidienne</h3>
        <EnergyTrendChart data={energyData} />
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Énergie par jour de la semaine</h3>
        <WeekdayEnergyChart data={weekdayData} />
      </div>
    </div>
  );
}
