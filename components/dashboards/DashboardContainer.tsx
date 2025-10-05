"use client";
import { useState, useEffect } from 'react';
import { FilterState, FilteredData } from '../../lib/types';
import { applyFilters } from '../../lib/queries';
import { createClient } from '../../lib/supabase/client';
import Filters from '../controls/Filters';
import { SyncButton, RecomputeButton } from '../controls/Actions';
import SleepDashboard from './SleepDashboard';
import EnergyDashboard from './EnergyDashboard';
import NutritionDashboard from './NutritionDashboard';
import ActivityDashboard from './ActivityDashboard';
import SatisfactionDashboard from './SatisfactionDashboard';
import RoutineDashboard from './RoutineDashboard';
import ExperimentsDashboard from './ExperimentsDashboard';
import DataQualityDashboard from './DataQualityDashboard';

type DashboardType = 'sleep' | 'energy' | 'nutrition' | 'activity' | 'satisfaction' | 'routine' | 'experiments' | 'data-quality';

export default function DashboardContainer() {
  const [allDays, setAllDays] = useState<any[]>([]);
  const [allCycles, setAllCycles] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDashboard, setCurrentDashboard] = useState<DashboardType>('sleep');
  const [filters, setFilters] = useState<FilterState>({
    period: '28',
    cycles: [],
    weekdays: [],
    sportIntensity: [],
    tags: []
  });

  useEffect(() => {
    async function loadData() {
      try {
        const supabase = createClient();
        const userId = '936ab9a9-f6ce-4813-86b0-c83d3f76448d'; // Fallback temporaire

        const [daysData, cyclesData] = await Promise.all([
          supabase.from('v_day_numeric').select('*').eq('user_id', userId).order('day_date', { ascending: true }),
          supabase.from('v_cycle_summary').select('cycle_no').eq('user_id', userId).order('cycle_no', { ascending: true })
        ]);

        if (daysData.data) setAllDays(daysData.data);
        if (cyclesData.data) setAllCycles(cyclesData.data.map(c => c.cycle_no));
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const filteredData = applyFilters(allDays, filters);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement des données...</p>
        </div>
      </div>
    );
  }

  const renderDashboard = () => {
    switch (currentDashboard) {
      case 'sleep':
        return <SleepDashboard data={filteredData} />;
      case 'energy':
        return <EnergyDashboard data={filteredData} />;
      case 'nutrition':
        return <NutritionDashboard data={filteredData} />;
      case 'activity':
        return <ActivityDashboard data={filteredData} />;
      case 'satisfaction':
        return <SatisfactionDashboard data={filteredData} />;
      case 'routine':
        return <RoutineDashboard data={filteredData} />;
      case 'experiments':
        return <ExperimentsDashboard data={filteredData} />;
      case 'data-quality':
        return <DataQualityDashboard data={filteredData} />;
      default:
        return <SleepDashboard data={filteredData} />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            LifeTrack Dashboard
          </h1>
          <p className="mt-1 text-gray-600">
            {filteredData.summary.totalDays} jours • {filteredData.summary.avgSleep ? `${filteredData.summary.avgSleep.toFixed(1)}h sommeil moyen` : 'Données incomplètes'}
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-2 self-start sm:self-auto">
          <SyncButton />
          <RecomputeButton cycleNo={(allCycles[allCycles.length - 1] ?? 1)} />
        </div>

        {/* Dashboard Selector */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {[
            { id: 'sleep', label: 'Sommeil', color: 'bg-blue-100 text-blue-800' },
            { id: 'energy', label: 'Énergie', color: 'bg-green-100 text-green-800' },
            { id: 'nutrition', label: 'Nutrition', color: 'bg-orange-100 text-orange-800' },
            { id: 'activity', label: 'Activité', color: 'bg-purple-100 text-purple-800' },
            { id: 'satisfaction', label: 'Satisfaction', color: 'bg-pink-100 text-pink-800' },
            { id: 'routine', label: 'Routine', color: 'bg-indigo-100 text-indigo-800' },
            { id: 'experiments', label: 'Expériences', color: 'bg-yellow-100 text-yellow-800' },
            { id: 'data-quality', label: 'Qualité', color: 'bg-gray-100 text-gray-800' },
          ].map((dashboard) => (
            <button
              key={dashboard.id}
              onClick={() => setCurrentDashboard(dashboard.id as DashboardType)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                currentDashboard === dashboard.id
                  ? dashboard.color
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {dashboard.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <Filters
        filters={filters}
        onFiltersChange={setFilters}
        availableCycles={allCycles}
      />

      {/* Current Dashboard */}
      <div className="min-h-[600px]">
        {renderDashboard()}
      </div>
    </div>
  );
}
