"use client";
import { useMemo } from 'react';
import { FilteredData } from '../../lib/types';
import MealAnalysisChart from '../charts/MealAnalysisChart';

interface NutritionDashboardProps {
  data: FilteredData;
}

export default function NutritionDashboard({ data }: NutritionDashboardProps) {
  const mealData = useMemo(() => {
    // Extract nutrition tags from meal_text
    const extractTags = (text: string | null) => {
      if (!text) return [];

      const tags: string[] = [];
      const lowerText = text.toLowerCase();

      // Common French/English nutrition tags
      if (lowerText.includes('frit') || lowerText.includes('fried') || lowerText.includes('burger') || lowerText.includes('kebab')) {
        tags.push('Fatty/Fried');
      }
      if (lowerText.includes('sucré') || lowerText.includes('dessert') || lowerText.includes('chocolate') || lowerText.includes('candy')) {
        tags.push('Sugary');
      }
      if (lowerText.includes('riz') || lowerText.includes('pâtes') || lowerText.includes('pasta') || lowerText.includes('rice')) {
        tags.push('Carbs');
      }
      if (lowerText.includes('salade') || lowerText.includes('légumes') || lowerText.includes('vegetable') || lowerText.includes('fruit')) {
        tags.push('Fiber');
      }
      if (lowerText.includes('22:') || lowerText.includes('23:') || lowerText.includes('tard') || lowerText.includes('late')) {
        tags.push('Late dinner');
      }

      return tags;
    };

    // Group by tags
    const tagGroups: Record<string, { count: number; totalEnergy: number; days: string[] }> = {};

    data.days.forEach(day => {
      if (!day.meal_text) return;

      const tags = extractTags(day.meal_text);
      if (tags.length === 0) return;

      tags.forEach(tag => {
        if (!tagGroups[tag]) {
          tagGroups[tag] = { count: 0, totalEnergy: 0, days: [] };
        }
        tagGroups[tag].count++;
        if (day.day_energy_composite) {
          tagGroups[tag].totalEnergy += day.day_energy_composite;
        }
        tagGroups[tag].days.push(day.day_date);
      });
    });

    // Convert to chart data
    return Object.entries(tagGroups).map(([tag, stats]) => ({
      tag,
      count: stats.count,
      avg_energy: stats.count > 0 ? stats.totalEnergy / stats.count : null,
      color: getTagColor(tag),
    }));
  }, [data.days]);

  const getTagColor = (tag: string) => {
    const colors: Record<string, string> = {
      'Fatty/Fried': '#ef4444',
      'Sugary': '#f97316',
      'Carbs': '#eab308',
      'Fiber': '#22c55e',
      'Late dinner': '#8b5cf6',
    };
    return colors[tag] || '#6b7280';
  };

  const daysWithMeals = data.days.filter(d => d.meal_text).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Énergie alimentaire moyenne</div>
          <div className="text-2xl font-bold text-orange-600">
            {data.summary.avgEnergy ? `${data.summary.avgEnergy.toFixed(1)}/10` : '—'}
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <div className="text-sm font-medium text-gray-600 mb-1">Jours avec repas noté</div>
          <div className="text-2xl font-bold text-green-600">
            {daysWithMeals}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Analyse des repas</h3>
        <MealAnalysisChart data={mealData} />
      </div>

      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Répartition des types de repas</h3>
        <div className="space-y-3">
          {mealData.map((tag, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: tag.color }}
                ></div>
                <span className="font-medium">{tag.tag}</span>
              </div>
              <div className="text-right">
                <div className="font-semibold">{tag.count} repas</div>
                <div className="text-sm text-gray-600">
                  Énergie: {tag.avg_energy?.toFixed(1) || 'N/A'}/10
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
