export default async function DashboardCyclePage(props: any) {
  const params = await props.params;
  const cycle = Number(params?.cycle);
  return (
    <main className="mx-auto max-w-6xl p-4 md:p-8">
      <h1 className="text-2xl font-semibold">Cycle {isNaN(cycle) ? '—' : cycle}</h1>
      <p className="mt-2 text-sm text-gray-600">Vue cycle — données connectées à venir.</p>
    </main>
  );
}


