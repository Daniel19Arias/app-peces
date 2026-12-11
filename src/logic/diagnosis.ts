/** Diagnóstico orientativo por síntomas. NO sustituye a un veterinario de peces. */

export type SintomaId =
  | 'manchas-blancas' | 'aletas-rotas' | 'agua-turbia' | 'agua-verde' | 'boquea' | 'inapetente'
  | 'apatico' | 'frota' | 'hinchado' | 'escamas-erizadas' | 'ojos-saltones' | 'moho-algodon'
  | 'nada-raro' | 'manchas-negras' | 'mancha-oscura-piel' | 'muertes-subitas' | 'peleas' | 'huele-mal' | 'algas';

export interface Sintoma { id: SintomaId; texto: string; emoji: string; grupo: 'pez' | 'agua' }

export const SINTOMAS: readonly Sintoma[] = [
  { id: 'manchas-blancas', texto: 'Puntitos blancos como sal', emoji: '⚪', grupo: 'pez' },
  { id: 'moho-algodon', texto: 'Pelusa blanca como algodón', emoji: '☁️', grupo: 'pez' },
  { id: 'aletas-rotas', texto: 'Aletas rotas, deshilachadas o pegadas', emoji: '🎏', grupo: 'pez' },
  { id: 'boquea', texto: 'Boquea en la superficie', emoji: '😮', grupo: 'pez' },
  { id: 'frota', texto: 'Se frota contra las piedras o plantas', emoji: '🪨', grupo: 'pez' },
  { id: 'apatico', texto: 'Apático, quieto o escondido', emoji: '😴', grupo: 'pez' },
  { id: 'inapetente', texto: 'No quiere comer', emoji: '🍽️', grupo: 'pez' },
  { id: 'hinchado', texto: 'Tripa hinchada', emoji: '🎈', grupo: 'pez' },
  { id: 'escamas-erizadas', texto: 'Escamas erizadas (como piña)', emoji: '🍍', grupo: 'pez' },
  { id: 'ojos-saltones', texto: 'Ojos saltones o turbios', emoji: '👀', grupo: 'pez' },
  { id: 'manchas-negras', texto: 'Manchas negras en el cuerpo', emoji: '⚫', grupo: 'pez' },
  { id: 'mancha-oscura-piel', texto: 'Piel con zonas rojas o sangrantes', emoji: '🩸', grupo: 'pez' },
  { id: 'peleas', texto: 'Se persiguen o se pelean', emoji: '⚔️', grupo: 'pez' },
  { id: 'muertes-subitas', texto: 'Mueren peces de golpe', emoji: '💀', grupo: 'pez' },
  { id: 'agua-turbia', texto: 'Agua turbia o lechosa', emoji: '🌫️', grupo: 'agua' },
  { id: 'agua-verde', texto: 'Agua verde', emoji: '🟢', grupo: 'agua' },
  { id: 'algas', texto: 'Muchas algas en cristales o plantas', emoji: '🌿', grupo: 'agua' },
  { id: 'huele-mal', texto: 'Huele mal', emoji: '🤢', grupo: 'agua' },
  { id: 'nada-raro', texto: 'Nada raro, de lado o en espiral', emoji: '🌀', grupo: 'pez' },
];

export interface Problema {
  id: string;
  nombre: string;
  emoji: string;
  /** Síntomas típicos; los de `clave` pesan más. */
  sintomas: readonly SintomaId[];
  clave?: readonly SintomaId[];
  causas: readonly string[];
  hacer: readonly string[];
  /** Cuándo conviene acudir a un veterinario o tienda especializada. */
  veterinario?: string;
  /** Gravedad orientativa. */
  urgencia: 'baja' | 'media' | 'alta';
}

export const PROBLEMAS: readonly Problema[] = [
  {
    id: 'punto-blanco', nombre: 'Punto blanco (Ich)', emoji: '⚪', urgencia: 'alta',
    sintomas: ['manchas-blancas', 'frota', 'apatico', 'inapetente', 'boquea'], clave: ['manchas-blancas'],
    causas: ['Parásito que entra con peces nuevos o tras un cambio brusco de temperatura o estrés.'],
    hacer: [
      'Sube poco a poco la temperatura 1–2 °C al día hasta unos 28–30 °C si tus peces lo toleran (no lo hagas con peces de agua fría).',
      'Añade aireación: con calor el agua lleva menos oxígeno.',
      'Compra en la tienda un medicamento específico contra el punto blanco y sigue la etiqueta hasta el final, aunque ya no veas puntos.',
      'Aspira el fondo y cambia un 20 % del agua cada 2–3 días; quita el carbón activo del filtro mientras dure el tratamiento.',
    ],
    veterinario: 'Si más de la mitad de los peces están afectados, si hay peces con piel dañada o si no mejora a los 5–7 días.',
  },
  {
    id: 'hongos', nombre: 'Hongos', emoji: '☁️', urgencia: 'media',
    sintomas: ['moho-algodon', 'aletas-rotas', 'apatico', 'inapetente'], clave: ['moho-algodon'],
    causas: ['Heridas por peleas o roces.', 'Agua sucia o restos de comida pudriéndose.', 'Pez debilitado por estrés.'],
    hacer: [
      'Separa al pez afectado en un recipiente aparte con agua del acuario si puedes.',
      'Mejora la calidad del agua: cambia un 25 % y retira restos de comida.',
      'Usa un antifúngico específico de acuariofilia siguiendo la etiqueta.',
    ],
    veterinario: 'Si la pelusa crece rápido, cubre mucho cuerpo o el pez deja de comer.',
  },
  {
    id: 'podredumbre-aletas', nombre: 'Podredumbre de aletas', emoji: '🎏', urgencia: 'media',
    sintomas: ['aletas-rotas', 'apatico', 'inapetente', 'mancha-oscura-piel'], clave: ['aletas-rotas'],
    causas: ['Agua con mucho amoníaco, nitritos o nitratos.', 'Mordiscos de otros peces.', 'Estrés o bacterias aprovechando una herida.'],
    hacer: [
      'Mide amoníaco, nitritos y nitratos y haz un cambio de agua del 30 %.',
      'Comprueba si algún compañero muerde las aletas (mira peleas) y sepáralo si es necesario.',
      'Si empeora, trata con un antibacteriano para acuarios.',
    ],
    veterinario: 'Si la podredumbre llega al cuerpo, hay zonas rojas o sangrantes o el pez está muy débil.',
  },
  {
    id: 'agua-mala', nombre: 'Agua con amoníaco o nitritos', emoji: '☣️', urgencia: 'alta',
    sintomas: ['boquea', 'apatico', 'inapetente', 'muertes-subitas', 'mancha-oscura-piel', 'agua-turbia', 'huele-mal'], clave: ['boquea', 'muertes-subitas'],
    causas: ['Acuario nuevo sin ciclar.', 'Demasiada comida o demasiados peces.', 'Filtro limpiado con agua del grifo o apagado mucho rato.'],
    hacer: [
      'Mide amoníaco y nitritos con un test de gotas (en el Diario puedes apuntarlos).',
      'Cambia entre un 30 y un 50 % del agua ya, con acondicionador.',
      'Deja de dar de comer 1–2 días y repite mediciones cada día.',
      'Revisa que el filtro funcione y no lo limpies del todo de una vez.',
    ],
    veterinario: 'No suele hacer falta veterinario: lo importante es corregir el agua cuanto antes.',
  },
  {
    id: 'agua-turbia-bacteriana', nombre: 'Agua lechosa (brote bacteriano)', emoji: '🌫️', urgencia: 'baja',
    sintomas: ['agua-turbia', 'huele-mal'], clave: ['agua-turbia'],
    causas: ['Acuario recién montado que aún se está ciclando.', 'Exceso de comida.', 'Filtro nuevo o recién lavado.'],
    hacer: [
      'No cambies todo el agua: suele pasar sola en 3–7 días.',
      'Da menos comida y retira lo que sobre.',
      'Mide amoníaco y nitritos; si suben, haz cambios parciales.',
    ],
  },
  {
    id: 'algas-verdes', nombre: 'Agua verde / exceso de algas', emoji: '🟢', urgencia: 'baja',
    sintomas: ['agua-verde', 'algas'], clave: ['agua-verde', 'algas'],
    causas: ['Demasiadas horas de luz o sol directo sobre el acuario.', 'Nitratos y fosfatos altos.', 'Pocas plantas que compitan por los nutrientes.'],
    hacer: [
      'Reduce la luz a 6–8 horas al día y evita el sol directo.',
      'Haz cambios de agua regulares y no sobrealimentes.',
      'Añade plantas de crecimiento rápido.',
      'Para el agua verde, un cubierto de oscuridad de 3 días suele ayudar (sin luz, con aireación).',
    ],
  },
  {
    id: 'hidropesia', nombre: 'Hidropesía', emoji: '🍍', urgencia: 'alta',
    sintomas: ['escamas-erizadas', 'hinchado', 'ojos-saltones', 'inapetente', 'apatico'], clave: ['escamas-erizadas'],
    causas: ['Infección bacteriana interna o fallo de riñón, a menudo por mala calidad del agua o estrés prolongado.'],
    hacer: [
      'Separa al pez en un recipiente tranquilo con agua limpia del acuario.',
      'Mejora el agua en el acuario principal y vigila a los demás.',
      'Un antibacteriano específico puede ayudar si se actúa pronto, pero el pronóstico suele ser reservado.',
    ],
    veterinario: 'Conviene consultar con un veterinario de peces o una tienda especializada cuanto antes.',
  },
  {
    id: 'estrenimiento', nombre: 'Estreñimiento / tripa hinchada', emoji: '🎈', urgencia: 'baja',
    sintomas: ['hinchado', 'inapetente', 'nada-raro'], clave: ['hinchado'],
    causas: ['Exceso de comida seca o poca fibra.', 'Falta de variedad en la dieta.'],
    hacer: [
      'Ayuna al pez 1–2 días.',
      'Después ofrece guisante cocido sin piel, bien troceado, o comida viva/congelada.',
      'Reduce la cantidad y ofrece variedad.',
    ],
    veterinario: 'Si la tripa sigue hinchada tras una semana, o hay escamas erizadas.',
  },
  {
    id: 'vejiga-natatoria', nombre: 'Problema de vejiga natatoria', emoji: '🌀', urgencia: 'media',
    sintomas: ['nada-raro', 'hinchado', 'inapetente'], clave: ['nada-raro'],
    causas: ['Estreñimiento o comida que flota y hace tragar aire.', 'Cambios bruscos de temperatura.', 'Infección en algunos casos.'],
    hacer: [
      'Ayuno de 1–2 días y después guisante cocido.',
      'Mantén la temperatura estable y algo más cálida dentro de lo que tolere la especie.',
      'Prueba con comida que se hunda.',
    ],
    veterinario: 'Si no mejora en una semana o se acompaña de hinchazón o heridas.',
  },
  {
    id: 'ojos-saltones', nombre: 'Ojos saltones (exoftalmia)', emoji: '👀', urgencia: 'media',
    sintomas: ['ojos-saltones', 'apatico', 'inapetente'], clave: ['ojos-saltones'],
    causas: ['Mala calidad del agua (la causa más habitual).', 'Infección bacteriana o golpe.'],
    hacer: [
      'Mide el agua y cambia el 30 %.',
      'Mantén al pez tranquilo, con poca luz.',
      'Si afecta a un solo ojo suele ser un golpe; si son los dos, sospecha del agua.',
    ],
    veterinario: 'Si persiste más de una semana o los ojos se vuelven turbios.',
  },
  {
    id: 'agresion', nombre: 'Peleas entre peces', emoji: '⚔️', urgencia: 'media',
    sintomas: ['peleas', 'aletas-rotas', 'apatico', 'mancha-oscura-piel'], clave: ['peleas'],
    causas: ['Especies incompatibles o territoriales.', 'Poco espacio o pocos escondites.', 'Grupo demasiado pequeño en especies de banco.'],
    hacer: [
      'Mira en la pestaña de compatibilidad si esos peces pueden vivir juntos.',
      'Añade plantas, rocas o troncos para crear escondites y romper la línea de visión.',
      'Separa al agresor unos días o devuélvelo a la tienda si no se calma.',
    ],
  },
  {
    id: 'parasitos-piel', nombre: 'Parásitos de la piel (frotarse)', emoji: '🪨', urgencia: 'media',
    sintomas: ['frota', 'apatico', 'boquea', 'mancha-oscura-piel'], clave: ['frota'],
    causas: ['Parásitos externos o branquiales.', 'Agua con mala calidad o con cloro.'],
    hacer: [
      'Mide el agua primero: un agua mala irrita igual.',
      'Si el agua está bien, pregunta en una tienda por un antiparasitario de amplio espectro.',
    ],
    veterinario: 'Si el pez respira muy deprisa, tiene manchas visibles o hay varios afectados.',
  },
  {
    id: 'terciopelo', nombre: 'Enfermedad del terciopelo (Oodinium)', emoji: '🟡', urgencia: 'alta',
    sintomas: ['manchas-blancas', 'frota', 'boquea', 'apatico', 'inapetente'],
    causas: ['Parásito muy pequeño: la piel parece cubierta de polvo dorado.'],
    hacer: [
      'Tratamiento específico de tienda; tarda y es delicado.',
      'Oscurece el acuario unos días y cambia agua con frecuencia.',
    ],
    veterinario: 'Es grave y se propaga rápido: pide ayuda a una tienda especializada o veterinario de peces.',
  },
  {
    id: 'puntos-negros', nombre: 'Manchas negras', emoji: '⚫', urgencia: 'baja',
    sintomas: ['manchas-negras'], clave: ['manchas-negras'],
    causas: ['Cicatrización tras una herida.', 'Exceso de amoníaco que "quema" la piel.', 'En algunos peces es su color natural.'],
    hacer: ['Mide amoníaco y nitritos.', 'Si el pez come y nada bien, suele ser benigno; vigila que no se extienda.'],
    veterinario: 'Si crece, se hincha o el pez se ve decaído.',
  },
];

export interface ResultadoDiagnostico { problema: Problema; coincidencias: number; puntuacion: number }

/** Ordena los problemas por parecido con los síntomas marcados. */
export function diagnosticar(marcados: readonly SintomaId[]): ResultadoDiagnostico[] {
  if (!marcados.length) return [];
  const set = new Set(marcados);
  const out: ResultadoDiagnostico[] = [];
  for (const p of PROBLEMAS) {
    const coinc = p.sintomas.filter((s) => set.has(s));
    if (!coinc.length) continue;
    const claves = (p.clave ?? []).filter((s) => set.has(s)).length;
    // Qué parte de lo marcado explica y qué parte de sus síntomas aparece.
    const explica = coinc.length / marcados.length;
    const cubre = coinc.length / p.sintomas.length;
    const puntuacion = Math.round((0.5 * explica + 0.3 * cubre + 0.2 * (claves > 0 ? 1 : 0)) * 100);
    out.push({ problema: p, coincidencias: coinc.length, puntuacion });
  }
  return out.sort((a, b) => b.puntuacion - a.puntuacion || b.coincidencias - a.coincidencias).slice(0, 4);
}

/** Avisos de urgencia independientes del problema probable. */
export function avisosGraves(marcados: readonly SintomaId[]): string[] {
  const set = new Set(marcados);
  const out: string[] = [];
  if (set.has('muertes-subitas')) out.push('Si están muriendo peces de golpe, mide ya amoníaco y nitritos y cambia agua: puede ser un problema del agua o un contagio.');
  if (set.has('escamas-erizadas') || set.has('ojos-saltones')) out.push('Escamas erizadas u ojos saltones pueden indicar una infección interna: consulta con un veterinario o una tienda especializada.');
  if (set.has('mancha-oscura-piel') && set.has('apatico')) out.push('Piel dañada y apatía a la vez: no esperes mucho antes de pedir ayuda profesional.');
  return out;
}

export const AVISO_ORIENTATIVO = 'Esto es solo orientativo y no sustituye a un veterinario o a una tienda especializada. Si dudas o el pez empeora, pide ayuda profesional.';
