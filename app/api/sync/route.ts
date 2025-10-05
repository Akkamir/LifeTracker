import { createServerClient } from '../../../lib/supabase/server';
import { createClient as createSb } from '@supabase/supabase-js';
import { invokeEdgeFunction } from '../../../lib/functionsInvoker';

export async function POST(req: Request) {
  const authHeader = req.headers.get('authorization');
  let userId: string | null = null;

  // Essayer d'abord avec le token Bearer
  if (authHeader?.toLowerCase().startsWith('bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      const supaFromToken = createSb(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data: { user } } = await supaFromToken.auth.getUser();
      userId = user?.id ?? null;
    } catch (error) {
      console.error('Erreur lecture token Bearer:', error);
    }
  }

  // Fallback : utiliser les cookies serveur
  if (!userId) {
    try {
      const supabase = await createServerClient();
      const { data: { user }, error } = await supabase.auth.getUser();
      if (!error && user) {
        userId = user.id;
      }
    } catch (error) {
      console.error('Erreur lecture cookies serveur:', error);
    }
  }

  const url = new URL(req.url);
  const override = url.searchParams.get('user_id');
  const finalUserId = override && process.env.NODE_ENV !== 'production' ? override : userId;

  if (!finalUserId) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 });
  }

  const result = await invokeEdgeFunction('notion_sync', { user_id: finalUserId });
  return new Response(JSON.stringify(result), { headers: { 'Content-Type': 'application/json' }, status: result.ok ? 200 : result.status ?? 500 });
}


