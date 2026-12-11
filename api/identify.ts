import { construyePrompt, validaPeticion, validaRespuesta } from '../src/logic/identify';
import { construyePromptTira, validaTira } from '../src/logic/strip';
import { SPECIES } from '../src/data/species';
import { PLANTS } from '../src/data/plants';
import { tx, type Idioma } from '../src/i18n/strings';

/** Función serverless (Vercel). La clave de la API vive SOLO en la variable de entorno GEMINI_API_KEY (gratis) o ANTHROPIC_API_KEY. */
const MODELO = process.env.IDENTIFY_MODEL || 'claude-haiku-5-5';
/** Modelos Gemini a probar en orden (el primero que exista y tenga cuota gratis). Los «Pro» ya son de pago en el plan gratis. */
const MODELOS_GEMINI = [process.env.GEMINI_MODEL, 'gemini-3.5-flash', 'gemini-2.5-flash'].filter((m, i, a): m is string => !!m && a.indexOf(m) === i);
const MAX_POR_HORA = 15;
const intentos = new Map<string, number[]>();

const idiomaDe = (x: unknown): Idioma => ((x as { idioma?: unknown } | null)?.idioma === 'en' ? 'en' : 'es');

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
  // El idioma llega en la URL (?idioma=en) para no necesitar cabeceras extra en el preflight de CORS.
  const len: Idioma = new URL(request.url).searchParams.get('idioma') === 'en' ? 'en' : 'es';
  const gemini = process.env.GEMINI_API_KEY;
  const clave = process.env.ANTHROPIC_API_KEY;
  if (!gemini && !clave) return json({ error: 'no_configurado', mensaje: tx(len, 'El servicio de identificación aún no está configurado.') }, 503);

  const ip = (request.headers.get('x-forwarded-for') ?? 'desconocida').split(',')[0].trim();
  if (limitado(ip)) return json({ error: 'demasiadas', mensaje: tx(len, 'Demasiados intentos. Prueba de nuevo en un rato.') }, 429);

  const largo = Number(request.headers.get('content-length') ?? 0);
  if (largo > 4_400_000) return json({ error: 'grande', mensaje: tx(len, 'La imagen es demasiado grande.') }, 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalida', mensaje: tx(len, 'Petición no válida.') }, 400);
  }
  const idioma: Idioma = idiomaDe(body) === 'en' || len === 'en' ? 'en' : 'es';
  const fallo = validaPeticion(body, idioma);
  if (fallo) return json({ error: 'invalida', mensaje: fallo }, 400);
  const { imagen, tipo } = body as { imagen: string; tipo: string };
  const categoria = (body as { categoria?: unknown }).categoria;
  const tira = categoria === 'tira';
  const planta = categoria === 'planta';
  const permitidas = planta ? PLANTS : SPECIES;
  const PROMPT = tira ? construyePromptTira(idioma) : construyePrompt(planta ? 'planta' : 'pez', permitidas, idioma);

  try {
    let texto = '';
    if (gemini) {
      let r: Response | null = null;
      for (const modelo of MODELOS_GEMINI) {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
          method: 'POST',
          headers: { 'x-goog-api-key': gemini, 'content-type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: tipo, data: imagen } }, { text: PROMPT }] }], generationConfig: { maxOutputTokens: 2000, temperature: 0, responseMimeType: 'application/json' } }),
        });
        if (r.ok || ![403, 404, 429].includes(r.status)) break; // si el modelo no existe o no tiene cuota, prueba el siguiente
      }
      if (!r || !r.ok) return json({ error: 'proveedor', mensaje: tx(idioma, 'El servicio de visión no respondió bien. Inténtalo más tarde.') }, 502);
      const data = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      texto = data.candidates?.[0]?.content?.parts?.map((x) => x.text ?? '').join('') ?? '';
    } else {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': clave!, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({
          model: MODELO,
          max_tokens: 500,
          messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: tipo, data: imagen } }, { type: 'text', text: PROMPT }] }],
        }),
      });
      if (!r.ok) return json({ error: 'proveedor', mensaje: tx(idioma, 'El servicio de visión no respondió bien. Inténtalo más tarde.') }, 502);
      const data = (await r.json()) as { content?: { type: string; text?: string }[] };
      texto = data.content?.find((c) => c.type === 'text')?.text ?? '';
    }
    const m = texto.match(/\{[\s\S]*\}/);
    const parsed = m ? JSON.parse(m[0]) : {};
    if (tira) return json(validaTira(parsed));
    const { identificado, candidatas, observacion } = validaRespuesta(parsed, permitidas, idioma);
    return json({ identificado, candidatas, ...(observacion && { observacion }) });
  } catch {
    return json({ error: 'interno', mensaje: tx(idioma, 'No se pudo analizar la foto.') }, 500);
  }
}
