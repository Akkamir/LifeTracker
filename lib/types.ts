export type Satisfaction = 'Bad' | 'Low-Medium' | 'Medium' | 'Good' | 'Excellent';
export type SportIntensity = 'No' | 'Low' | 'Medium' | 'High';
export type Hydration = 'Low' | 'Medium' | 'Good';
export type Contemplation = 'None' | 'Mindfulness' | 'Writing' | 'Vibe catching' | 'Social' | 'Creative' | 'Spiritual' | 'Nature';

export interface DayRow {
  id: string;
  user_id: string;
  day_date: string;
  day_name: string | null;
  scan_body: number | null;
  scan_mind: number | null;
  waking_time: string | null;
  hours_slept: number | null;
  energy_sleep: number | null;
  sleep_justification: string | null;
  meal_text: string | null;
  energy_food: number | null;
  food_justification: string | null;
  sport_intensity: SportIntensity | null;
  sports: string | null;
  hydration: Hydration | null;
  work_toward_goals: boolean | null;
  work_done: string | null;
  contemplation: Contemplation | null;
  bedtime: string | null;
  satisfaction: Satisfaction | null;
  satisfaction_justification: string | null;
  week: 1 | 2 | 3 | null;
  cycle_no: number;
  notion_page_id: string | null;
  notion_last_edited: string | null;
  created_at: string | null;
  updated_at: string | null;
  // derived
  waking_hour_decimal?: number | null;
  bedtime_hour_decimal?: number | null;
  sleep_debt?: number | null;
  satisfaction_score?: number | null;
  sport_intensity_score?: number | null;
  hydration_score?: number | null;
  day_energy_composite?: number | null;
}

export interface CycleSummaryRow {
  user_id: string;
  cycle_no: number;
  days_count: number;
  avg_satisfaction: number | null;
  avg_energy: number | null;
  avg_sleep: number | null;
  avg_sport: number | null;
  avg_hydration: number | null;
  p50_bedtime: number | null;
  p50_waking: number | null;
}

export interface CycleMetrics {
  pearson?: Record<string, number>;
  lag?: Record<string, number>;
  outliers?: string[];
  notes?: string[];
}

export interface FilterState {
  period: '7' | '14' | '28' | '90' | 'custom';
  customStartDate?: string;
  customEndDate?: string;
  cycles: number[];
  weekdays: number[]; // 0 = Sunday, 1 = Monday, etc.
  sportIntensity: ('No' | 'Low' | 'Medium' | 'High')[];
  tags: string[];
}

export interface FilteredData {
  days: DayRow[];
  summary: {
    totalDays: number;
    avgSleep: number | null;
    avgEnergy: number | null;
    avgSatisfaction: number | null;
    avgSport: number | null;
    completionRate: number;
  };
}


