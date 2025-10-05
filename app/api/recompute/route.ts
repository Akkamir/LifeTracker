import { createServerClient } from '../../../lib/supabase/server';
import { createClient as createSb } from '@supabase/supabase-js';
import { invokeEdgeFunction } from '../../../lib/functionsInvoker';

export async function POST(req: Request) {
  const authHeader = req.headers.get('authorization');
  let userId: string | null = null;
  if (authHeader?.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.split(' ')[1];
    const supaFromHeader = createSb(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: { user } } = await supaFromHeader.auth.getUser();
    userId = user?.id ?? null;
  }
  if (!userId) {
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  const url = new URL(req.url);
  const override = url.searchParams.get('user_id');
  const finalUserId = override && process.env.NODE_ENV !== 'production' ? override : userId;
  if (!finalUserId) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 });

  const { cycle_no } = await req.json();
  const parsed = Number(cycle_no);
  if (!parsed || Number.isNaN(parsed)) {
    return new Response(JSON.stringify({ error: 'missing or invalid cycle_no' }), { status: 400 });
  }

  const result = await invokeEdgeFunction('compute_cycle_metrics', { user_id: finalUserId, cycle_no: parsed });
  return new Response(JSON.stringify(result), { headers: { 'Content-Type': 'application/json' }, status: result.ok ? 200 : result.status ?? 500 });
}


