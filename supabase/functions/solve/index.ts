// Weather-aware treatment personalization.
//
// The vetted KB entry is passed in by the client and is the ground truth. Gemini only
// reorders, emphasizes for the current weather, simplifies, and (optionally) translates.
// It must never invent new treatments, chemicals, or dosages. The API key stays here on
// the server (a Supabase secret), never in the app. On any failure the client falls back
// to the offline KB, so this is a pure enhancement.

const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');
const GEMINI_MODEL = Deno.env.get('GEMINI_MODEL') ?? 'gemini-2.0-flash';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(obj: unknown, status: number): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, 'content-type': 'application/json' },
  });
}

interface Entry {
  summary: string;
  steps: string[];
  prevention: string[];
}

function buildPrompt(crop: string, disease: string, entry: Entry, context: Record<string, unknown> | undefined, locale: string): string {
  const conditions = context
    ? [
        context.season ? `season: ${context.season}` : null,
        context.conditionKey ? `weather: ${context.conditionKey}` : null,
        context.humidity != null ? `humidity: ${context.humidity}%` : null,
        context.temperatureC != null ? `temperature: ${context.temperatureC}C` : null,
      ]
        .filter(Boolean)
        .join(', ')
    : 'unknown';

  return [
    'You are an agricultural extension assistant for smallholder farmers in Ghana.',
    `Crop: ${crop}. Diagnosis: ${disease}.`,
    `Current field conditions: ${conditions}.`,
    '',
    'Below is vetted treatment guidance. Do NOT invent new treatments, chemicals, or dosages.',
    'Only reorder the steps, emphasize what matters most under the current conditions, and',
    'simplify the wording for a farmer with limited reading. Keep it short and practical.',
    '',
    `Summary: ${entry.summary}`,
    `Steps:\n${entry.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
    `Prevention:\n${entry.prevention.map((p) => `- ${p}`).join('\n')}`,
    '',
    locale && locale !== 'en'
      ? `Write the output in the language with code "${locale}".`
      : 'Write in clear, simple English.',
  ].join('\n');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method-not-allowed' }, 405);

  try {
    if (!GEMINI_API_KEY) return json({ error: 'not-configured' }, 500);

    const body = await req.json().catch(() => null);
    const crop = String(body?.crop ?? '');
    const disease = String(body?.disease ?? '');
    const locale = String(body?.locale ?? 'en');
    const context = body?.context as Record<string, unknown> | undefined;
    const entry = body?.entry as Entry | undefined;
    if (!entry?.summary || !Array.isArray(entry.steps) || !Array.isArray(entry.prevention)) {
      return json({ error: 'bad-request' }, 400);
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildPrompt(crop, disease, entry, context, locale) }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'object',
              properties: {
                summary: { type: 'string' },
                steps: { type: 'array', items: { type: 'string' } },
                prevention: { type: 'array', items: { type: 'string' } },
              },
              required: ['summary', 'steps', 'prevention'],
            },
          },
        }),
      },
    );
    if (!res.ok) return json({ error: 'llm-failed', status: res.status }, 502);

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return json({ error: 'empty-response' }, 502);

    const plan = JSON.parse(text);
    // Fall back to the KB fields if the model returns anything unusable, so we never
    // hand back an empty or malformed plan.
    return json(
      {
        summary: typeof plan.summary === 'string' && plan.summary.trim() ? plan.summary : entry.summary,
        steps: Array.isArray(plan.steps) && plan.steps.length ? plan.steps : entry.steps,
        prevention: Array.isArray(plan.prevention) && plan.prevention.length ? plan.prevention : entry.prevention,
      },
      200,
    );
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
