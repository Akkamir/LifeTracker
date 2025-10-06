export async function GET() {
  const apiKey = process.env.NOTION_API_KEY;
  const dbId = process.env.NOTION_DATABASE_ID;
  if (!apiKey || !dbId) {
    return new Response(JSON.stringify({ ok: false, error: 'Missing NOTION_API_KEY or NOTION_DATABASE_ID' }), { status: 500 });
  }
  try {
    const res = await fetch(`https://api.notion.com/v1/databases/${dbId}`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      cache: 'no-store'
    });
    const text = await res.text();
    let data: any;
    try { data = JSON.parse(text); } catch { data = text; }
    if (!res.ok) {
      return new Response(JSON.stringify({ ok: false, status: res.status, data }), { status: res.status });
    }
    const title = Array.isArray(data?.title) ? data.title.map((t: any) => t?.plain_text).join('') : null;
    return new Response(JSON.stringify({ ok: true, status: res.status, title, id: data?.id }), { headers: { 'Content-Type': 'application/json' } });
  } catch (e: any) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500 });
  }
}



