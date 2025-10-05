"use client";
import { FilteredData } from '../../lib/types';

interface DataQualityDashboardProps {
  data: FilteredData;
}

export default function DataQualityDashboard({ data }: DataQualityDashboardProps) {
  const completionStats = {
    sleep: data.days.filter(d => d.hours_slept !== null).length / data.days.length * 100,
    energy: data.days.filter(d => d.day_energy_composite !== null).length / data.days.length * 100,
    satisfaction: data.days.filter(d => d.satisfaction_score !== null).length / data.days.length * 100,
    sport: data.days.filter(d => d.sport_intensity_score !== null).length / data.days.length * 100,
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Taux de complétude global</div>
          <div className="text-2xl font-bold text-green-600">
            {data.summary.completionRate.toFixed(0)}%
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Jours avec données</div>
          <div className="text-2xl font-bold text-blue-600">
            {data.days.length}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Complétude par catégorie</h3>
        <div className="space-y-4">
          {Object.entries(completionStats).map(([key, value]) => (
            <div key={key}>
              <div className="flex justify-between text-sm mb-1">
                <span className="capitalize">{key === 'sleep' ? 'Sommeil' : key === 'energy' ? 'Énergie' : key === 'satisfaction' ? 'Satisfaction' : 'Sport'}</span>
                <span>{value.toFixed(0)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{ width: `${value}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Recommandations</h3>
        <div className="space-y-3">
          {completionStats.sleep < 80 && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                💡 Notez vos heures de sommeil pour améliorer l'analyse de vos cycles.
              </p>
            </div>
          )}
          {completionStats.energy < 80 && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                💡 Évaluez votre énergie quotidienne pour mieux comprendre vos rythmes.
              </p>
            </div>
          )}
          {data.days.length < 7 && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                📊 Plus de données permettront des insights plus précis.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
