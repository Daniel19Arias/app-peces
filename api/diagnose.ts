import { validaPeticion } from '../src/logic/identify';
import { construyePromptDiagnostico, validaDiagnostico } from '../src/logic/photoDiagnosis';
import type { Idioma } from '../src/i18n/strings';

/** Función serverless (Vercel): diagnóstico orientativo por foto. Usa la misma clave GEMINI_API_KEY (gratis) o ANTHROPIC_API_KEY que /api/identify. */
const MODELO = process.env.IDENTIFY_MODEL || 'claude-haiku-5-5';
const MODELOS_GEMINI = [process.env.GEMINI_MODEL, 'gemini-3.5-flash', 'gemini-2.5-flash'].filter((m, i, a): m is string => !!m && a.indexOf(m) === i);
const MAX_POR_HORA = 15;
const intentos = new Map<string, number[]>();

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });

function limitado(ip: string): boolean {
  const ahora = Date.now();
  const lista = (intentos.get(ip) ?? []).filter((t) => ahora - t < 3_600_000);
  lista.push(ahora);
  intentos.set(ip, lista);
  if (intentos.size > 5000) intentos.clear();
  return lista.length > MAX_POR_HORA;
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type' } });
}

export async function POST(request: Request) {
  // El idioma llega en la URL (?idioma=en) y también en el cuerpo; el modelo escribe sus textos libres en él.
  const idiomaUrl: Idioma = new URL(request.url).searchParams.get('idioma') === 'en' ? 'en' : 'es';
  const gemini = process.env.GEMINI_API_KEY;
  const clave = process.env.ANTHROPIC_API_KEY;
  if (!gemini && !clave) return json({ error: 'no_configurado' }, 503);

  const ip = (request.headers.get('x-forwarded-for') ?? 'desconocida').split(',')[0].trim();
  if (limitado(ip)) return json({ error: 'demasiadas' }, 429);
  if (Number(request.headers.get('content-length') ?? 0) > 4_400_000) return json({ error: 'grande' }, 413);

  let body: unknown;
  try { body = await request.json(); } catch { return json({ error: 'invalida' }, 400); }
  const idioma: Idioma = (body as { idioma?: unknown } | null)?.idioma === 'en' || idiomaUrl === 'en' ? 'en' : 'es';
  if (validaPeticion(body, idioma)) return json({ error: 'invalida' }, 400);
  const { imagen, tipo } = body as { imagen: string; tipo: string };
  const PROMPT = construyePromptDiagnostico(idioma);

  try {
    let texto = '';
    if (gemini) {
      let r: Response | null = null;
      for (const modelo of MODELOS_GEMINI) {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
          method: 'POST',
          headers: { 'x-goog-api-key': gemini, 'content-type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: tipo, data: imagen } }, { text: PROMPT }] }], generationConfig: { maxOutputTokens: 1000, temperature: 0, responseMimeType: 'application/json' } }),
        });
        if (r.ok || ![403, 404, 429].includes(r.status)) break;
      }
      if (!r || !r.ok) return json({ error: 'proveedor' }, 502);
      const data = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      texto = data.candidates?.[0]?.content?.parts?.map((x) => x.text ?? '').join('') ?? '';
    } else {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': clave!, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODELO, max_tokens: 500, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: tipo, data: imagen } }, { type: 'text', text: PROMPT }] }] }),
      });
      if (!r.ok) return json({ error: 'proveedor' }, 502);
      const data = (await r.json()) as { content?: { type: string; text?: string }[] };
      texto = data.content?.find((c) => c.type === 'text')?.text ?? '';
    }
    const m = texto.match(/\{[\s\S]*\}/);
    return json(validaDiagnostico(m ? JSON.parse(m[0]) : {}));
  } catch {
    return json({ error: 'interno' }, 500);
  }
}
