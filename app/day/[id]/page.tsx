export default async function DayDetailPage(props: any) {
  const params = await props.params;
  return (
    <main className="mx-auto max-w-3xl p-4 md:p-8">
      <h1 className="text-2xl font-semibold">Jour {params.id}</h1>
      <div className="mt-4 rounded-lg border bg-white p-4">Détails à venir (toutes les colonnes + lien Notion).</div>
    </main>
  );
}


