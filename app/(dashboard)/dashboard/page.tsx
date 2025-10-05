import { Suspense } from 'react';
import DashboardContainer from '../../../components/dashboards/DashboardContainer';

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-7xl p-4 md:p-8">
      <Suspense fallback={<div className="text-center py-8">Chargement...</div>}>
        <DashboardContainer />
      </Suspense>
    </main>
  );
}


