"use client";
import { createClient } from "../../lib/supabase/client";

export function SyncButton() {
  const supabase = createClient();
  async function runSync() {
    const { data: { session } } = await supabase.auth.getSession();
    const { data: { user } } = await supabase.auth.getUser();

    // Mode développement : utiliser override si pas de session
    const urlParams = new URLSearchParams(window.location.search);
    const devLogin = urlParams.get('dev_login') === 'true';
    const userId = user?.id || '936ab9a9-f6ce-4813-86b0-c83d3f76448d'; // Votre UUID

    const headers: Record<string, string> = {};
    if (session?.access_token) headers["Authorization"] = `Bearer ${session.access_token}`;

    const url = !session?.access_token && (devLogin || process.env.NODE_ENV !== 'production')
      ? `/api/sync?user_id=${encodeURIComponent(userId)}`
      : "/api/sync";

    const res = await fetch(url, { method: "POST", headers });
    const json = await res.json();
    if (!res.ok) alert(json.error || "Erreur sync");
    else alert("Sync ok !");
  }
  return <button onClick={runSync} className="border px-3 py-2 rounded">Sync now</button>;
}

export function RecomputeButton({ cycleNo }: { cycleNo: number }) {
  const supabase = createClient();
  async function run() {
    const { data: { session } } = await supabase.auth.getSession();
    const { data: { user } } = await supabase.auth.getUser();

    // Mode développement : utiliser override si pas de session
    const urlParams = new URLSearchParams(window.location.search);
    const devLogin = urlParams.get('dev_login') === 'true';
    const userId = user?.id || '936ab9a9-f6ce-4813-86b0-c83d3f76448d'; // Votre UUID

    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (session?.access_token) headers["Authorization"] = `Bearer ${session.access_token}`;

    const url = !session?.access_token && (devLogin || process.env.NODE_ENV !== 'production')
      ? `/api/recompute?user_id=${encodeURIComponent(userId)}`
      : "/api/recompute";

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ cycle_no: cycleNo }),
    });
    const json = await res.json();
    if (!res.ok) alert(json.error || "Erreur recompute");
    else alert("Recompute ok !");
  }
  return <button onClick={run} className="border px-3 py-2 rounded">Recompute (cycle {cycleNo})</button>;
}


