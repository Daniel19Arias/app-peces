import { limpiaCandidatas, validaPeticion } from '../src/logic/identify';

/** Función serverless (Vercel). La clave de la API vive SOLO en la variable de entorno GEMINI_API_KEY (gratis) o ANTHROPIC_API_KEY. */
const MODELO = process.env.IDENTIFY_MODEL || 'claude-haiku-5-5';
const MODELO_GEMINI = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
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

const PROMPT_PEZ = `Eres un experto ictiólogo y acuarista. Mira la foto e identifica el pez (de acuario).
Responde SOLO con JSON, sin texto extra, con este formato:
{"esPez": true|false, "candidatas": [{"nombreComun": "en español", "nombreCientifico": "Género especie", "confianza": 0-100}]}
Da como máximo 3 candidatas ordenadas de más a menos probable; la suma de confianzas no debe pasar de 100. Si no hay un pez claro en la foto, pon esPez=false y candidatas=[]. No inventes: si dudas, baja la confianza.`;

const PROMPT_PLANTA = `Eres un experto botánico y acuarista. Mira la foto e identifica la planta (de acuario o acuática).
Responde SOLO con JSON, sin texto extra, con este formato:
{"esPlanta": true|false, "candidatas": [{"nombreComun": "en español", "nombreCientifico": "Género especie", "confianza": 0-100}]}
Da como máximo 3 candidatas ordenadas de más a menos probable; la suma de confianzas no debe pasar de 100. Si no hay una planta clara en la foto, pon esPlanta=false y candidatas=[]. No inventes: si dudas, baja la confianza.`;

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type' } });
}

export async function POST(request: Request) {
  const gemini = process.env.GEMINI_API_KEY;
  const clave = process.env.ANTHROPIC_API_KEY;
  if (!gemini && !clave) return json({ error: 'no_configurado', mensaje: 'El servicio de identificación aún no está configurado.' }, 503);

  const ip = (request.headers.get('x-forwarded-for') ?? 'desconocida').split(',')[0].trim();
  if (limitado(ip)) return json({ error: 'demasiadas', mensaje: 'Demasiados intentos. Prueba de nuevo en un rato.' }, 429);

  const largo = Number(request.headers.get('content-length') ?? 0);
  if (largo > 4_400_000) return json({ error: 'grande', mensaje: 'La imagen es demasiado grande.' }, 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalida', mensaje: 'Petición no válida.' }, 400);
  }
  const fallo = validaPeticion(body);
  if (fallo) return json({ error: 'invalida', mensaje: fallo }, 400);
  const { imagen, tipo } = body as { imagen: string; tipo: string };
  const planta = (body as { categoria?: unknown }).categoria === 'planta';
  const PROMPT = planta ? PROMPT_PLANTA : PROMPT_PEZ;

  try {
    let texto = '';
    if (gemini) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELO_GEMINI}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': gemini, 'content-type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: tipo, data: imagen } }, { text: PROMPT }] }], generationConfig: { maxOutputTokens: 500, temperature: 0.2 } }),
      });
      if (!r.ok) return json({ error: 'proveedor', mensaje: 'El servicio de visión no respondió bien. Inténtalo más tarde.' }, 502);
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
      if (!r.ok) return json({ error: 'proveedor', mensaje: 'El servicio de visión no respondió bien. Inténtalo más tarde.' }, 502);
      const data = (await r.json()) as { content?: { type: string; text?: string }[] };
      texto = data.content?.find((c) => c.type === 'text')?.text ?? '';
    }
    const m = texto.match(/\{[\s\S]*\}/);
    const parsed = m ? JSON.parse(m[0]) : {};
    const candidatas = (planta ? parsed.esPlanta : parsed.esPez) === false ? [] : limpiaCandidatas(parsed.candidatas);
    return json({ candidatas });
  } catch {
    return json({ error: 'interno', mensaje: 'No se pudo analizar la foto.' }, 500);
  }
}
