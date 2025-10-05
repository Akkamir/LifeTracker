"use client";
import { useMemo } from 'react';
import { FilteredData } from '../../lib/types';
import RoutineCoherenceChart from '../charts/RoutineCoherenceChart';

interface RoutineDashboardProps {
  data: FilteredData;
}

export default function RoutineDashboard({ data }: RoutineDashboardProps) {
  const routineStats = useMemo(() => {
    if (data.days.length < 7) {
      return {
        bedtimeCompliance: 0,
        dinnerCompliance: 0,
        activityCompliance: 0,
        overallScore: 0,
      };
    }

    // Bedtime compliance (22:30-23:30 window)
    const bedtimeWindow = { start: 22.5, end: 23.5 }; // 22:30 to 23:30
    const bedtimesInWindow = data.days.filter(d =>
      d.bedtime_hour_decimal != null &&
      d.bedtime_hour_decimal >= bedtimeWindow.start &&
      d.bedtime_hour_decimal <= bedtimeWindow.end
    );
    const bedtimeCompliance = (bedtimesInWindow.length / data.days.length) * 100;

    // Dinner compliance (before 21:00) - look for "late" tags in meal_text
    const earlyDinners = data.days.filter(d => {
      if (!d.meal_text) return false;
      const lowerText = d.meal_text.toLowerCase();
      return !lowerText.includes('22:') && !lowerText.includes('23:') && !lowerText.includes('tard') && !lowerText.includes('late');
    });
    const dinnerCompliance = (earlyDinners.length / data.days.length) * 100;

    // Activity compliance (at least Low intensity)
    const activeDays = data.days.filter(d => d.sport_intensity && d.sport_intensity !== 'No');
    const activityCompliance = (activeDays.length / data.days.length) * 100;

    // Overall score (average of the three)
    const overallScore = (bedtimeCompliance + dinnerCompliance + activityCompliance) / 3;

    return {
      bedtimeCompliance,
      dinnerCompliance,
      activityCompliance,
      overallScore,
    };
  }, [data.days]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Couchers réguliers</div>
          <div className="text-2xl font-bold text-indigo-600">
            {routineStats.bedtimeCompliance.toFixed(0)}%
          </div>
          <div className="text-xs text-gray-500">22h30-23h30</div>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Dîners avant 21h</div>
          <div className="text-2xl font-bold text-green-600">
            {routineStats.dinnerCompliance.toFixed(0)}%
          </div>
          <div className="text-xs text-gray-500">Pas de dîner tardif</div>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Activité régulière</div>
          <div className="text-2xl font-bold text-blue-600">
            {routineStats.activityCompliance.toFixed(0)}%
          </div>
          <div className="text-xs text-gray-500">≥ Low intensity</div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Analyse des routines</h3>
        <RoutineCoherenceChart
          bedtimeCompliance={routineStats.bedtimeCompliance}
          dinnerCompliance={routineStats.dinnerCompliance}
          activityCompliance={routineStats.activityCompliance}
          overallScore={routineStats.overallScore}
        />
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Recommandations</h3>
        <div className="space-y-3">
          {routineStats.bedtimeCompliance < 70 && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                💡 Essayez de vous coucher entre 22h30 et 23h30 pour améliorer votre cohérence.
              </p>
            </div>
          )}
          {routineStats.dinnerCompliance < 70 && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                💡 Évitez les dîners après 21h pour une meilleure digestion et récupération.
              </p>
            </div>
          )}
          {routineStats.activityCompliance < 70 && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                💡 Intégrez une activité physique régulière, même légère, pour votre bien-être.
              </p>
            </div>
          )}
          {routineStats.overallScore >= 80 && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800">
                🎉 Excellente cohérence de routine ! Continuez comme ça.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
