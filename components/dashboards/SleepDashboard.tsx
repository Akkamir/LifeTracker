"use client";
import { useMemo } from 'react';
import { ScatterChart, Scatter, ResponsiveContainer, CartesianGrid, XAxis, YAxis, Tooltip } from 'recharts';
import { FilteredData, DayRow } from '../../lib/types';
import SleepTrendChart from '../charts/SleepTrendChart';

interface SleepDashboardProps {
  data: FilteredData;
}

export default function SleepDashboard({ data }: SleepDashboardProps) {
  const sleepData = useMemo(() => {
    return data.days.map((day, index) => {
      // Calculate moving averages
      const avg7d = index >= 6 ? data.days.slice(index - 6, index + 1).reduce((sum, d) => sum + (d.hours_slept || 0), 0) / 7 : null;
      const avg14d = index >= 13 ? data.days.slice(index - 13, index + 1).reduce((sum, d) => sum + (d.hours_slept || 0), 0) / 14 : null;
      const avg28d = index >= 27 ? data.days.slice(index - 27, index + 1).reduce((sum, d) => sum + (d.hours_slept || 0), 0) / 28 : null;

      return {
        day_date: day.day_date,
        hours_slept: day.hours_slept,
        avg_7d: avg7d,
        avg_14d: avg14d,
        avg_28d: avg28d,
      };
    });
  }, [data.days]);

  const bedtimeStability = useMemo(() => {
    const bedtimes = data.days
      .filter(d => d.bedtime_hour_decimal !== null)
      .map(d => d.bedtime_hour_decimal!);

    if (bedtimes.length < 2) return null;

    const mean = bedtimes.reduce((sum, t) => sum + t, 0) / bedtimes.length;
    const variance = bedtimes.reduce((sum, t) => sum + Math.pow(t - mean, 2), 0) / bedtimes.length;
    const stdDev = Math.sqrt(variance);

    return {
      mean: mean.toFixed(1),
      stdDev: stdDev.toFixed(2),
      stability: stdDev < 1 ? 'Bonne' : stdDev < 2 ? 'Moyenne' : 'Faible'
    };
  }, [data.days]);

  const insights = useMemo(() => {
    const insights = [];

    if (data.summary.avgSleep && data.summary.avgSleep < 7) {
      insights.push({
        type: 'warning',
        message: `Sommeil moyen de ${data.summary.avgSleep.toFixed(1)}h sur ${data.summary.totalDays} jours. Essayez de vous coucher 15 minutes plus tôt.`,
        actionable: true
      });
    }

    if (bedtimeStability && parseFloat(bedtimeStability.stdDev) > 2) {
      insights.push({
        type: 'info',
        message: `Horaire de coucher instable (écart-type: ${bedtimeStability.stdDev}h). Essayez de maintenir des horaires réguliers.`,
        actionable: true
      });
    }

    if (data.days.length >= 7) {
      const recentAvg = data.days.slice(-7).reduce((sum, d) => sum + (d.hours_slept || 0), 0) / 7;
      const olderAvg = data.days.slice(0, Math.max(0, data.days.length - 7)).reduce((sum, d) => sum + (d.hours_slept || 0), 0) / Math.max(1, data.days.length - 7);

      if (recentAvg > olderAvg + 0.5) {
        insights.push({
          type: 'success',
          message: `Amélioration du sommeil : ${recentAvg.toFixed(1)}h vs ${olderAvg.toFixed(1)}h la semaine précédente.`,
          actionable: false
        });
      }
    }

    return insights;
  }, [data]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Sommeil moyen</div>
          <div className="text-2xl font-bold text-blue-600">
            {data.summary.avgSleep ? `${data.summary.avgSleep.toFixed(1)}h` : '—'}
          </div>
          <div className="text-sm text-gray-500">sur {data.summary.totalDays} jours</div>
        </div>

        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Stabilité horaire</div>
          <div className="text-2xl font-bold text-green-600">
            {bedtimeStability ? bedtimeStability.stability : '—'}
          </div>
          <div className="text-sm text-gray-500">
            {bedtimeStability ? `±${bedtimeStability.stdDev}h` : ''}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Jours avec données</div>
          <div className="text-2xl font-bold text-purple-600">
            {data.days.filter(d => d.hours_slept !== null).length}
          </div>
          <div className="text-sm text-gray-500">
            {data.summary.completionRate.toFixed(0)}% complétude
          </div>
        </div>
      </div>

      {/* Main Chart */}
      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Évolution du sommeil (28 derniers jours)</h3>
        <SleepTrendChart data={sleepData} />
        <div className="flex gap-4 mt-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-blue-600"></div>
            <span>Sommeil quotidien</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-red-600" style={{borderTop: '1px dashed'}}></div>
            <span>Moyenne 7j</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-green-600" style={{borderTop: '1px dashed'}}></div>
            <span>Moyenne 14j</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-purple-600" style={{borderTop: '1px dashed'}}></div>
            <span>Moyenne 28j</span>
          </div>
        </div>
      </div>

      {/* Bedtime vs Sleep Scatter */}
      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Heure de coucher vs durée de sommeil</h3>
        <BedtimeSleepScatter data={data.days} />
      </div>

      {/* Insights */}
      {insights.length > 0 && (
        <div className="bg-white p-6 rounded-lg border">
          <h3 className="text-lg font-semibold mb-4">Insights</h3>
          <div className="space-y-3">
            {insights.map((insight, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border-l-4 ${
                  insight.type === 'warning' ? 'border-l-red-500 bg-red-50' :
                  insight.type === 'success' ? 'border-l-green-500 bg-green-50' :
                  'border-l-blue-500 bg-blue-50'
                }`}
              >
                <p className="text-sm">{insight.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Composant pour le scatter bedtime vs sleep
function BedtimeSleepScatter({ data }: { data: DayRow[] }) {
  const scatterData = data
    .filter(d => d.bedtime_hour_decimal !== null && d.hours_slept !== null)
    .map(d => ({
      bedtime: d.bedtime_hour_decimal!,
      sleep: d.hours_slept!,
      date: d.day_date,
      justification: d.sleep_justification
    }));

  if (scatterData.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500">
        Pas assez de données pour afficher le graphique
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <ScatterChart data={scatterData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="bedtime"
            domain={[20, 28]}
            tickFormatter={(value) => `${Math.floor(value)}:${((value % 1) * 60).toFixed(0).padStart(2, '0')}`}
          />
          <YAxis domain={[0, 12]} />
          <Tooltip
            labelFormatter={(bedtime) => `Coucher: ${Math.floor(bedtime)}:${((bedtime % 1) * 60).toFixed(0).padStart(2, '0')}`}
            formatter={(sleep: number) => [`${sleep}h`, 'Sommeil']}
          />
          <Scatter dataKey="sleep" fill="#2563eb" />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
