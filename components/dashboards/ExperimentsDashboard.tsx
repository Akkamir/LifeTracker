"use client";
import { FilteredData } from '../../lib/types';

interface ExperimentsDashboardProps {
  data: FilteredData;
}

export default function ExperimentsDashboard({ data }: ExperimentsDashboardProps) {
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg border">
        <h3 className="text-lg font-semibold mb-4">Expériences A/B</h3>
        <div className="text-center py-12 text-gray-500">
          <p>Fonctionnalité d'expériences A/B à implémenter</p>
          <p className="text-sm mt-2">Cette section permettra de comparer des périodes avec différents comportements</p>
        </div>
      </div>
    </div>
  );
}
