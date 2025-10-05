import { createClient } from './supabase/client';
import type { CycleMetrics, CycleSummaryRow, DayRow, FilterState, FilteredData } from './types';

export async function getCycleSummary(cycle: number) {
  const supabase = createClient();
  const userId = '936ab9a9-f6ce-4813-86b0-c83d3f76448d'; // Fallback temporaire
  return supabase.from('v_cycle_summary').select('*').eq('user_id', userId).eq('cycle_no', cycle).single<CycleSummaryRow>();
}

export async function getDaysForCycle(cycle: number) {
  const supabase = createClient();
  const userId = '936ab9a9-f6ce-4813-86b0-c83d3f76448d'; // Fallback temporaire
  return supabase
    .from('v_day_numeric')
    .select('*')
    .eq('user_id', userId)
    .eq('cycle_no', cycle)
    .order('day_date', { ascending: true })
    .returns<DayRow[]>();
}

export async function getCycleMetrics(cycle: number) {
  const supabase = createClient();
  const userId = '936ab9a9-f6ce-4813-86b0-c83d3f76448d'; // Fallback temporaire
  const { data } = await supabase
    .from('cycle_metrics')
    .select('metrics')
    .eq('user_id', userId)
    .eq('cycle_no', cycle)
    .maybeSingle<{ metrics: CycleMetrics }>();
  return data?.metrics ?? null;
}

export async function getCurrentCycle() {
  const supabase = createClient();
  const userId = '936ab9a9-f6ce-4813-86b0-c83d3f76448d'; // Fallback temporaire
  const { data, error } = await supabase
    .from('v_cycle_summary')
    .select('cycle_no')
    .eq('user_id', userId)
    .order('cycle_no', { ascending: false })
    .limit(1);
  if (error || !data || data.length === 0) return null;
  const row = data[0] as { cycle_no?: number | null };
  return typeof row.cycle_no === 'number' ? row.cycle_no : null;
}

export async function getAllDays(userId?: string) {
  const supabase = createClient();
  const actualUserId = userId || '936ab9a9-f6ce-4813-86b0-c83d3f76448d'; // Fallback temporaire
  return supabase
    .from('v_day_numeric')
    .select('*')
    .eq('user_id', actualUserId)
    .order('day_date', { ascending: true })
    .returns<DayRow[]>();
}

export async function getAllCycles(userId?: string) {
  const supabase = createClient();
  const actualUserId = userId || '936ab9a9-f6ce-4813-86b0-c83d3f76448d'; // Fallback temporaire
  return supabase
    .from('v_cycle_summary')
    .select('cycle_no')
    .eq('user_id', actualUserId)
    .order('cycle_no', { ascending: true })
    .returns<{ cycle_no: number }[]>();
}

export function applyFilters(days: DayRow[], filters: FilterState): FilteredData {
  let filteredDays = [...days];

  // Apply period filter
  if (filters.period !== 'custom') {
    const daysBack = parseInt(filters.period);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysBack);
    filteredDays = filteredDays.filter(day => new Date(day.day_date) >= cutoffDate);
  } else if (filters.customStartDate && filters.customEndDate) {
    const startDate = new Date(filters.customStartDate);
    const endDate = new Date(filters.customEndDate);
    filteredDays = filteredDays.filter(day =>
      new Date(day.day_date) >= startDate && new Date(day.day_date) <= endDate
    );
  }

  // Apply cycle filter
  if (filters.cycles.length > 0) {
    filteredDays = filteredDays.filter(day => filters.cycles.includes(day.cycle_no));
  }

  // Apply weekday filter
  if (filters.weekdays.length > 0) {
    filteredDays = filteredDays.filter(day => {
      const dayOfWeek = new Date(day.day_date).getDay();
      return filters.weekdays.includes(dayOfWeek);
    });
  }

  // Apply sport intensity filter
  if (filters.sportIntensity.length > 0) {
    filteredDays = filteredDays.filter(day =>
      day.sport_intensity && filters.sportIntensity.includes(day.sport_intensity)
    );
  }

  // Calculate summary statistics (exclude nulls from sums and denominators)
  const totalDays = filteredDays.length;
  const sleepValues = filteredDays.filter(d => d.hours_slept !== null).map(d => d.hours_slept as number);
  const energyValues = filteredDays.filter(d => d.day_energy_composite !== null).map(d => d.day_energy_composite as number);
  const satisfactionValues = filteredDays.filter(d => d.satisfaction_score !== null).map(d => d.satisfaction_score as number);
  const sportValues = filteredDays.filter(d => d.sport_intensity_score !== null).map(d => d.sport_intensity_score as number);

  const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);

  const summary = {
    totalDays,
    avgSleep: sleepValues.length > 0 ? sum(sleepValues) / sleepValues.length : null,
    avgEnergy: energyValues.length > 0 ? sum(energyValues) / energyValues.length : null,
    avgSatisfaction: satisfactionValues.length > 0 ? sum(satisfactionValues) / satisfactionValues.length : null,
    avgSport: sportValues.length > 0 ? sum(sportValues) / sportValues.length : null,
    completionRate: totalDays > 0 ? (sleepValues.length + energyValues.length + satisfactionValues.length + sportValues.length) / (totalDays * 4) * 100 : 0
  };

  return { days: filteredDays, summary };
}


