"use client";
import { useState, useEffect } from 'react';
import { FilterState } from '../../lib/types';

interface FiltersProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  availableCycles: number[];
  onDataRefresh?: () => void;
}

export default function Filters({ filters, onFiltersChange, availableCycles, onDataRefresh }: FiltersProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handlePeriodChange = (period: FilterState['period']) => {
    onFiltersChange({ ...filters, period });
  };

  const handleCycleToggle = (cycle: number) => {
    const newCycles = filters.cycles.includes(cycle)
      ? filters.cycles.filter(c => c !== cycle)
      : [...filters.cycles, cycle];
    onFiltersChange({ ...filters, cycles: newCycles });
  };

  const handleWeekdayToggle = (weekday: number) => {
    const newWeekdays = filters.weekdays.includes(weekday)
      ? filters.weekdays.filter(w => w !== weekday)
      : [...filters.weekdays, weekday];
    onFiltersChange({ ...filters, weekdays: newWeekdays });
  };

  const handleSportIntensityToggle = (intensity: 'No' | 'Low' | 'Medium' | 'High') => {
    const newIntensities = filters.sportIntensity.includes(intensity)
      ? filters.sportIntensity.filter(i => i !== intensity)
      : [...filters.sportIntensity, intensity];
    onFiltersChange({ ...filters, sportIntensity: newIntensities });
  };

  const clearAllFilters = () => {
    onFiltersChange({
      period: '28',
      cycles: [],
      weekdays: [],
      sportIntensity: [],
      tags: []
    });
  };

  const weekdayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

  return (
    <div className="bg-white border rounded-lg p-4 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Filtres</h3>
        <div className="flex gap-2">
          <button
            onClick={clearAllFilters}
            className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800 border rounded"
          >
            Effacer
          </button>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            {isOpen ? 'Masquer' : 'Afficher'}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="space-y-6">
          {/* Period Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Période
            </label>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
              {(['7', '14', '28', '90'] as const).map((period) => (
                <button
                  key={period}
                  onClick={() => handlePeriodChange(period)}
                  className={`px-3 py-2 text-sm rounded border ${
                    filters.period === period
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {period}j
                </button>
              ))}
            </div>
          </div>

          {/* Cycles Filter */}
          {availableCycles.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cycles
              </label>
              <div className="flex flex-wrap gap-2">
                {availableCycles.map((cycle) => (
                  <button
                    key={cycle}
                    onClick={() => handleCycleToggle(cycle)}
                    className={`px-3 py-2 text-sm rounded border ${
                      filters.cycles.includes(cycle)
                        ? 'bg-green-600 text-white'
                        : 'bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    Cycle {cycle}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Weekdays Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Jours de la semaine
            </label>
            <div className="flex flex-wrap gap-2">
              {weekdayNames.map((name, index) => (
                <button
                  key={index}
                  onClick={() => handleWeekdayToggle(index)}
                  className={`px-3 py-2 text-sm rounded border ${
                    filters.weekdays.includes(index)
                      ? 'bg-purple-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          {/* Sport Intensity Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Intensité sportive
            </label>
            <div className="flex flex-wrap gap-2">
              {(['No', 'Low', 'Medium', 'High'] as const).map((intensity) => (
                <button
                  key={intensity}
                  onClick={() => handleSportIntensityToggle(intensity)}
                  className={`px-3 py-2 text-sm rounded border ${
                    filters.sportIntensity.includes(intensity)
                      ? 'bg-orange-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {intensity}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
