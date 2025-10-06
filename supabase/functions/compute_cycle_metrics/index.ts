import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function pearson(x: number[], y: number[]) {
  const n = Math.min(x.length, y.length);
  if (n === 0) return 0;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const vx = x[i] - mx;
    const vy = y[i] - my;
    num += vx * vy;
    dx += vx * vx;
    dy += vy * vy;
  }
  return dx === 0 || dy === 0 ? 0 : num / Math.sqrt(dx * dy);
}

serve(async (req) => {
  try {
    const { user_id, cycle_no } = await req.json();
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: rows } = await supabase
      .from('v_day_numeric')
      .select('*')
      .eq('user_id', user_id)
      .eq('cycle_no', cycle_no);

    const xs = (key: string) => rows?.map((r: any) => Number(r[key] ?? 0)) ?? [];
    const target = xs('satisfaction_score');
    const candidates = ['hours_slept','sleep_debt','sport_intensity_score','hydration_score','bedtime_hour_decimal','waking_hour_decimal','day_energy_composite'];
    const pearsonMap: Record<string, number> = {};
    for (const k of candidates) {
      pearsonMap[k] = pearson(xs(k), target);
    }

    const metrics = { pearson: pearsonMap };
    await supabase.from('cycle_metrics').upsert({ user_id, cycle_no, metrics });

    return new Response(JSON.stringify({ ok: true, metrics }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500 });
  }
});



