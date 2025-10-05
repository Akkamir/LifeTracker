import { createServerClient } from '../../lib/supabase/server';
import WhoAmIClient from '../../components/debug/WhoAmIClient';

export default async function WhoAmI() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <main className="mx-auto max-w-3xl p-4 md:p-8">
      <h1 className="text-2xl font-semibold mb-3">Who am I?</h1>
      <pre className="bg-gray-100 p-3 rounded text-sm overflow-x-auto">{JSON.stringify(user, null, 2)}</pre>
      <WhoAmIClient />
    </main>
  );
}


