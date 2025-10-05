import { createServerClient } from '../../../lib/supabase/server';
import { createClient as createSb } from '@supabase/supabase-js';

export async function GET(req: Request) {
  // Essayer d'abord avec les cookies (serveur)
  const supabase = await createServerClient();
  let user = null;
  const { data: { user: initialUser }, error } = await supabase.auth.getUser();
  if (initialUser && !error) {
    user = initialUser;
  }

  if (!user) {
    // Fallback : essayer avec le token Bearer directement
    const authHeader = req.headers.get('authorization');
    if (authHeader?.toLowerCase().startsWith('bearer ')) {
      const token = authHeader.split(' ')[1];
      const supaFromToken = createSb(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data: { user: tokenUser } } = await supaFromToken.auth.getUser();
      if (tokenUser) {
        user = tokenUser;
      }
    }
  }

  if (!user) {
    return new Response(JSON.stringify({ error: 'unauthorized', details: error?.message }), { status: 401 });
  }

  try {
    // Vérifier la table profiles
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // Vérifier les données dans days
    const { data: days } = await supabase
      .from('days')
      .select('*')
      .eq('user_id', user.id)
      .limit(5);

    // Vérifier les vues
    const { data: cycleSummary } = await supabase
      .from('v_cycle_summary')
      .select('*')
      .eq('user_id', user.id);

    const { data: dayNumeric } = await supabase
      .from('v_day_numeric')
      .select('*')
      .eq('user_id', user.id)
      .limit(5);

    return new Response(JSON.stringify({
      user_id: user.id,
      profile,
      days_count: days?.length || 0,
      days: days,
      cycle_summary: cycleSummary,
      day_numeric: dayNumeric,
      timestamp: new Date().toISOString()
    }, null, 2), {
      headers: { 'Content-Type': 'application/json' },
      status: 200
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: String(error) }), { status: 500 });
  }
}

