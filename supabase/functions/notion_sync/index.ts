// supabase/functions/notion_sync/index.ts
// deno-lint-ignore-file no-explicit-any
import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type Env = {
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  NOTION_API_KEY?: string;
  NOTION_DATABASE_ID?: string;
};

const NOTION_VERSION = "2022-06-28";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

// ---- helpers to safely read Notion props (handles undefineds) ----
const p = (page: any, name: string) => page.properties?.[name];

const title = (page: any, name: string) =>
  p(page, name)?.title?.map((t: any) => t.plain_text).join("")?.trim() || null;

const richText = (page: any, name: string) =>
  p(page, name)?.rich_text?.map((t: any) => t.plain_text).join("\n")?.trim() || null;

const numberProp = (page: any, name: string) => {
  const v = p(page, name)?.number;
  return typeof v === "number" ? v : null;
};

const selectProp = (page: any, name: string) =>
  p(page, name)?.select?.name || null;

const multiSelectProp = (page: any, name: string) =>
  (p(page, name)?.multi_select || []).map((x: any) => x?.name).filter(Boolean).join(", ") || null;

const dateProp = (page: any, name: string) => {
  const d = p(page, name)?.date;
  // return ISO date (YYYY-MM-DD) if present
  return d?.start ? d.start.slice(0, 10) : null;
};

// Parse a Notion select label into integer when possible (e.g., "34" -> 34)
function intFromSelectName(v: string | null): number | null {
  if (!v) return null;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
}

// ---- value normalization ----
function hhFromFloat(val: number | null): string | null {
  if (val == null || Number.isNaN(val)) return null;
  const hours = Math.floor(val);
  const minutes = Math.round((val - hours) * 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:00`;
}

function normalizeBedtime(raw: string | null): string | null {
  if (!raw) return null;
  const m = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const h = String(Math.min(23, Math.max(0, parseInt(m[1], 10)))).padStart(2, "0");
  const min = String(Math.min(59, Math.max(0, parseInt(m[2], 10)))).padStart(2, "0");
  const s = m[3] ? String(Math.min(59, Math.max(0, parseInt(m[3], 10)))).padStart(2, "0") : "00";
  return `${h}:${min}:${s}`;
}

function parseDateFromDayName(dayName: string | null): string | null {
  // "September 29, 2025_Monday" -> "September 29, 2025"
  if (!dayName) return null;
  const part = dayName.split("_")[0]?.trim();
  // try to build ISO
  const d = new Date(part);
  if (!isNaN(d.valueOf())) {
    const iso = d.toISOString().slice(0, 10);
    return iso;
  }
  return null;
}

// optional: map select scales to integers if your DB expects numbers
function mapScale(v: string | null): number | null {
  if (!v) return null;
  const key = v.toLowerCase();
  if (key.includes("high")) return 3;
  if (key.includes("medium")) return 2;
  if (key.includes("low")) return 1;
  return null;
}

// Normalise l'intensité sportive vers l'enum Postgres ('No'|'Low'|'Medium'|'High')
function normalizeSportIntensity(label: string | null): "No"|"Low"|"Medium"|"High"|null {
  if (!label) return null;
  const s = label.toLowerCase();
  if (s === "no") return "No";
  if (s === "low") return "Low";
  if (s === "high" || s.includes(">") || s.includes("very") ) return "High";
  if (s === "yes" || s === "medium" ) return "Medium"; // 'Yes' mappé à 'Medium'
  return null;
}

function pickFirstFromCsv(v: string | null): string | null {
  if (!v) return null;
  const first = v.split(",")[0]?.trim();
  return first || null;
}

function normalizeWorkProgress(label: string | null): "No"|"Low"|"Medium"|"High"|null {
  if (!label) return null;
  const s = label.toLowerCase();
  if (s.startsWith("no")) return "No";
  if (s.startsWith("low")) return "Low";
  if (s.startsWith("medium")) return "Medium";
  if (s.startsWith("high")) return "High";
  if (s.startsWith("yes")) return "Medium";
  if (s.includes("> 8") || s.includes(">8")) return "High";
  if (s.includes("< 4") || s.includes("<4")) return "Low";
  return null;
}

function mapWorkProgressToBoolean(v: string | null): boolean | null {
  if (!v) return null;
  const key = v.toLowerCase();
  // Si c'est "High (> 8)" ou similaire, considérer comme true
  if (key.includes("high") || key.includes("yes") || key.includes("strong")) return true;
  // Si c'est "Medium" ou similaire, considérer comme true aussi (a fait du travail)
  if (key.includes("medium") || key.includes("moderate")) return true;
  // Seulement "No" ou "Low" = false
  if (key.includes("no") || key.includes("low")) return false;
  return null;
}

function mapContemplationToEnum(v: string | null): string | null {
  if (!v) return null;
  const key = v.toLowerCase();
  // Mapper les valeurs Notion vers les valeurs d'enum
  if (key.includes("mindfulness") || key.includes("meditation")) return "Mindfulness";
  if (key.includes("writing") || key.includes("journal")) return "Writing";
  if (key.includes("vibe") || key.includes("mood")) return "Vibe catching";
  if (key.includes("social")) return "Social";
  if (key.includes("creative") || key.includes("art")) return "Creative";
  if (key.includes("spiritual") || key.includes("prayer")) return "Spiritual";
  if (key.includes("nature") || key.includes("outdoor")) return "Nature";
  // Par défaut, retourner "None" si pas reconnu
  return "None";
}

// ---- Notion query via fetch (pagination)
async function notionQuery(database_id: string, cursor?: string, notionApiKey: string) {
  const url = `https://api.notion.com/v1/databases/${database_id}/query`;
  const body: any = { page_size: 100 };
  if (cursor) body.start_cursor = cursor;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${notionApiKey}`,
      "Content-Type": "application/json",
      "Notion-Version": NOTION_VERSION,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error("Notion query error", res.status, text);
    throw new Error(`Notion query failed ${res.status}`);
  }
  return await res.json();
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    // ---- ENV + input
    const env: Env = {
      SUPABASE_URL: Deno.env.get("SUPABASE_URL"),
      SUPABASE_SERVICE_ROLE_KEY: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
      NOTION_API_KEY: Deno.env.get("NOTION_API_KEY"),
      NOTION_DATABASE_ID: Deno.env.get("NOTION_DATABASE_ID"),
    };
    const { user_id } = await req.json().catch(() => ({}));
    if (!user_id) throw new Error("user_id missing");

    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
    }
    if (!env.NOTION_API_KEY) throw new Error("Missing NOTION_API_KEY");

    const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

    // ---- resolve Notion DB ID (profiles fallback)
    let notionDb = env.NOTION_DATABASE_ID || null;
    if (!notionDb) {
      const { data: prof, error: pErr } = await supabase
        .from("profiles").select("notion_database_id").eq("user_id", user_id).maybeSingle();
      if (pErr) throw pErr;
      notionDb = prof?.notion_database_id || null;
    }
    if (!notionDb) throw new Error("No NOTION_DATABASE_ID in env or profiles");

    // ---- ensure profile exists
    await supabase
      .from("profiles")
      .upsert({ user_id, notion_database_id: notionDb })
      .throwOnError();

    // ---- checkpoint
    const { data: syncRow, error: sErr } = await supabase
      .from("sync_state").select("last_synced_at").eq("user_id", user_id).maybeSingle();
    if (sErr) throw sErr;
    const checkpoint = syncRow?.last_synced_at ?? "1970-01-01T00:00:00Z";
    const nowIso = new Date().toISOString();

    // ---- Pull pages from Notion DB (pagination loop)
    const pages: any[] = [];
    let cursor: string | undefined = undefined;

    do {
      const resp = await notionQuery(notionDb, cursor, env.NOTION_API_KEY!);
      pages.push(...resp.results);
      cursor = resp.has_more ? resp.next_cursor ?? undefined : undefined;
    } while (cursor);

    // ---- Transform to 'days' rows; skip any that lack a usable day_date
    const rows = pages.map((page) => {
      const dayDate = dateProp(page, "Day") || parseDateFromDayName(title(page, "Day name"));

      const wakingHourFloat = numberProp(page, "Waking hour");
      const waking_time = hhFromFloat(wakingHourFloat);

  // "Heure de couché" est un nombre Notion (heures décimales), on le convertit en TIME
  const bedtimeFloat = numberProp(page, "Heure de couché");
  const bedtime = hhFromFloat(bedtimeFloat);

      // Build record with safe nulls
      return {
        user_id,
        day_date: dayDate,                                  // REQUIRED (we skip if null)
        day_name: title(page, "Day name"),
        waking_time,                                        // TIME "HH:MM:SS" or null
        hours_slept: numberProp(page, "Hours slept"),
        energy_sleep: Math.round(numberProp(page, "Energy (Sleep)/10") || 0),
        sleep_justification: richText(page, "Sleep score justification"),

        meal_text: richText(page, "Meal (Text desc)"),
        energy_food: Math.round(numberProp(page, "Energy (Food)/10") || 0),
        food_justification: richText(page, "Food score justification"),

        // Multi-Select -> join, puis on mappe la 1ère valeur vers l'enum attendue
        sport_intensity: normalizeSportIntensity(pickFirstFromCsv(multiSelectProp(page, "Sport Intensity") || selectProp(page, "Sport Intensity"))),
        sports: multiSelectProp(page, "Sports"),

        work_progress: normalizeWorkProgress(selectProp(page, "Work toward personal goals")),
        work_done: multiSelectProp(page, "Work done"),

        // Selects -> labels texte
        hydration: selectProp(page, "Hydration"),

        bedtime,                                            // TIME "HH:MM:SS" or null
        satisfaction: selectProp(page, "Satisfaction"),
        satisfaction_justification: richText(page, "Satisfaction justification"),

        // Week/Cycle sont des Selects → convertir le label en int si la colonne est INT
        week: intFromSelectName(selectProp(page, "Week")),
        cycle_no: intFromSelectName(selectProp(page, "Cycle N°_")) || 1,

        scan_body: Math.round(numberProp(page, "Scan Body /10") || 0),
        scan_mind: Math.round(numberProp(page, "Scan Mind/10") || 0),

        // housekeeping
        notion_page_id: page.id,
        notion_last_edited: page.last_edited_time,
        updated_at: new Date().toISOString(),
      };
    })
    .filter(r => !!r.day_date); // <-- prevent NOT NULL crash

    if (!rows.length) {
      return new Response(JSON.stringify({
        ok: true,
        message: "Nothing to sync (no rows with a valid Day/Day name)"
      }), { headers: cors });
    }

    // ---- Upsert into 'days' with better conflict resolution
    const { data, error } = await supabase
      .from("days")
      .upsert(rows, {
        onConflict: "notion_page_id",
        ignoreDuplicates: false,
      })
      .select();

    if (error) {
      console.error("Supabase upsert error", error);
      return new Response(JSON.stringify({ ok: false, stage: "upsert", error }), {
        status: 500,
        headers: cors
      });
    }

    // ---- Update checkpoint
    const { error: ckErr } = await supabase
      .from("sync_state")
      .upsert({ user_id, last_synced_at: nowIso }, { onConflict: "user_id" });
    if (ckErr) throw ckErr;

    const touchedCycles = [...new Set(rows.map(r => r.cycle_no).filter(Boolean))];

    return new Response(JSON.stringify({
      ok: true,
      user_id,
      inserted: data?.length ?? 0,
      updated: 0, // We'll calculate this properly if needed
      cycles_touched: touchedCycles,
      checkpoint_from: checkpoint,
      checkpoint_to: nowIso,
    }), { headers: cors });

  } catch (e) {
    console.error("notion_sync error", e);
    return new Response(JSON.stringify({ ok: false, error: String(e) }), {
      status: 500,
      headers: cors,
    });
  }
});

