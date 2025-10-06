"use client";
import { useEffect, useState } from 'react';
import { createClient } from '../../lib/supabase/client';

export default function WhoAmIClient() {
  const supabase = createClient();
  const [state, setState] = useState<any>({ user: null, session: null });

  useEffect(() => {
    (async () => {
      const [{ data: { user } }, { data: { session } }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.auth.getSession(),
      ]);
      setState({ user, session });
    })();
  }, [supabase]);

  return (
    <div className="mt-4">
      <h2 className="text-sm font-medium">Client</h2>
      <pre className="bg-gray-100 p-3 rounded text-xs overflow-x-auto">{JSON.stringify(state, null, 2)}</pre>
    </div>
  );
}



