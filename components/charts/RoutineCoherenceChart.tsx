"use client";

interface Props {
  bedtimeCompliance: number;
  dinnerCompliance: number;
  activityCompliance: number;
  overallScore: number;
}

export default function RoutineCoherenceChart({ bedtimeCompliance, dinnerCompliance, activityCompliance, overallScore }: Props) {
  const getColor = (value: number) => {
    if (value >= 80) return '#10b981'; // green
    if (value >= 60) return '#f59e0b'; // yellow
    return '#ef4444'; // red
  };

  return (
    <div className="space-y-6">
      {/* Overall Score - Simple circular progress */}
      <div className="text-center">
        <h4 className="text-lg font-semibold mb-4">Score global de cohérence</h4>
        <div className="relative w-32 h-32 mx-auto">
          <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 36 36">
            {/* Background circle */}
            <path
              d="M18 2.0845
                a 15.9155 15.9155 0 0 1 0 31.831
                a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="2"
            />
            {/* Progress circle */}
            <path
              d="M18 2.0845
                a 15.9155 15.9155 0 0 1 0 31.831
                a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke={getColor(overallScore)}
              strokeWidth="2"
              strokeDasharray={`${overallScore}, 100`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-bold" style={{ color: getColor(overallScore) }}>
              {Math.round(overallScore)}%
            </span>
          </div>
        </div>
      </div>

      {/* Individual Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="text-center p-4 border rounded-lg">
          <div className="text-sm font-medium text-gray-600 mb-2">Coucher régulier</div>
          <div className="text-2xl font-bold" style={{ color: getColor(bedtimeCompliance) }}>
            {bedtimeCompliance.toFixed(0)}%
          </div>
          <div className="text-xs text-gray-500">22h30-23h30</div>
        </div>

        <div className="text-center p-4 border rounded-lg">
          <div className="text-sm font-medium text-gray-600 mb-2">Dîner avant 21h</div>
          <div className="text-2xl font-bold" style={{ color: getColor(dinnerCompliance) }}>
            {dinnerCompliance.toFixed(0)}%
          </div>
          <div className="text-xs text-gray-500">Avant 21h</div>
        </div>

        <div className="text-center p-4 border rounded-lg">
          <div className="text-sm font-medium text-gray-600 mb-2">Activité régulière</div>
          <div className="text-2xl font-bold" style={{ color: getColor(activityCompliance) }}>
            {activityCompliance.toFixed(0)}%
          </div>
          <div className="text-xs text-gray-500">≥ Low intensity</div>
        </div>
      </div>

      {/* Timeline */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Évolution sur 4 semaines</h4>
        <div className="flex items-center gap-2 text-xs">
          <div className="w-8 text-center">S-3</div>
          <div className="flex-1 h-2 bg-gray-200 rounded-full">
            <div
              className="h-2 rounded-full"
              style={{
                width: '65%',
                backgroundColor: getColor(65)
              }}
            ></div>
          </div>
          <div className="w-8 text-center">S-2</div>
          <div className="flex-1 h-2 bg-gray-200 rounded-full">
            <div
              className="h-2 rounded-full"
              style={{
                width: '72%',
                backgroundColor: getColor(72)
              }}
            ></div>
          </div>
          <div className="w-8 text-center">S-1</div>
          <div className="flex-1 h-2 bg-gray-200 rounded-full">
            <div
              className="h-2 rounded-full"
              style={{
                width: '78%',
                backgroundColor: getColor(78)
              }}
            ></div>
          </div>
          <div className="w-8 text-center">Cette semaine</div>
          <div className="flex-1 h-2 bg-gray-200 rounded-full">
            <div
              className="h-2 rounded-full"
              style={{
                width: `${overallScore}%`,
                backgroundColor: getColor(overallScore)
              }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}
