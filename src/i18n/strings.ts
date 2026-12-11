/** Idiomas y textos. Lógica pura (sin React) para poder probarla. */
export type Idioma = 'es' | 'en';
export const IDIOMAS: readonly Idioma[] = ['es', 'en'];

/** Idioma del sistema → idioma de la app. Todo lo que no sea inglés se queda en español. */
export function idiomaDesdeLocale(locale: string | undefined | null): Idioma {
  return /^en(\b|[-_])/i.test((locale ?? '').trim()) ? 'en' : 'es';
}

export const es = {
  'tab.acuario': 'Mi acuario', 'tab.peces': 'Especies', 'tab.plantas': 'Plantas', 'tab.cuidados': 'Cuidados', 'tab.diario': 'Diario',
  'header.sub': 'Comprueba si tus peces pueden vivir juntos',
  'lang.toggle': 'Cambiar idioma a inglés',
  'theme.toggle': 'Cambiar entre modo claro y oscuro',
  'care.avisos': '🔔 Avisos', 'care.calculadora': '🧮 Calculadora', 'care.diagnostico': '🩺 Diagnóstico', 'care.ciclado': '🌱 Ciclado', 'care.calendario': '📅 Calendario', 'care.compra': '🛒 Compra', 'care.logros': '🏅 Logros',
  // Especies
  'sp.identify': '📷 Identificar un pez por foto',
  'sp.search': 'Buscar entre {n} especies…',
  'sp.dulce': '💧 Dulce', 'sp.marina': '🌊 Marino', 'sp.todas': 'Todas',
  'sp.temperamento': 'Carácter', 'sp.tamano': 'Tamaño', 'sp.temperatura': 'Temperatura del agua',
  'sp.todos': 'Todos', 'sp.pacifico': 'Pacíficos', 'sp.semiagresivo': 'Semiagresivos', 'sp.agresivo': 'Agresivos',
  'sp.peque': 'Pequeños (≤ 6 cm)', 'sp.medio': 'Medianos (6–15 cm)', 'sp.grande': 'Grandes (> 15 cm)',
  'sp.fria': 'Fría (hasta 22 °C)', 'sp.templada': 'Templada (22–26 °C)', 'sp.calida': 'Cálida (desde 26 °C)',
  'sp.compat': '✅ Compatibles con mi acuario',
  'sp.compatHint': 'Oculta las especies que no se pueden añadir a «{nombre}».',
  'sp.limpiar': 'Quitar filtros',
  'sp.results': '{n} resultados',
  'sp.empty': 'Sin resultados. Prueba con otro nombre o quita algún filtro.',
  // Diagnóstico
  'dg.title': '🩺 ¿Qué le pasa a mis peces?',
  'dg.intro': 'Marca lo que ves y te digo qué puede ser y qué hacer.',
  'dg.aviso': 'Esto es solo orientativo y no sustituye a un veterinario o a una tienda especializada. Si dudas o el pez empeora, pide ayuda profesional.',
  'dg.foto.title': '📷 Diagnóstico por foto',
  'dg.foto.intro': 'Haz una foto a tu pez y busco señales de puntos blancos, hongos o aletas dañadas. Si no estoy seguro, te lo digo.',
  'dg.foto.camara': '📸 Hacer foto', 'dg.foto.galeria': '🖼️ Elegir de la galería', 'dg.foto.demo': 'Ver ejemplo (modo demo)',
  'dg.foto.privacidad': 'La foto se envía de forma segura para analizarla y no se guarda.',
  'dg.foto.revisa': 'Revisa la foto: ¿se ve bien el pez y la zona afectada? Si no, elige otra antes de analizarla.',
  'dg.foto.analizar': '🔎 Analizar esta foto', 'dg.foto.otra': 'Elegir otra foto', 'dg.foto.otraIntento': 'Probar con otra foto',
  'dg.foto.analizando': 'Analizando la foto…',
  'dg.foto.permiso': 'Necesito permiso para usar la cámara. Puedes elegir una foto de la galería.',
  'dg.foto.noLeer': 'No se pudo leer la foto. Prueba con otra.',
  'dg.foto.sinServicio': 'El servicio de diagnóstico por foto no está disponible ahora mismo. Puedes ver cómo funciona con un ejemplo o marcar los síntomas a mano.',
  'dg.foto.error': 'No se pudo analizar la foto. Inténtalo más tarde.',
  'dg.foto.demoAviso': '🧪 MODO DEMO: este resultado es de ejemplo y NO viene de tu foto.',
  'dg.foto.noSeguro': '🤔 No estoy seguro. La foto no me permite decir qué le pasa (o no veo ninguna señal clara). Prefiero no adivinar con la salud de tu pez. Prueba con una foto más cerca, enfocada y con buena luz, o marca los síntomas a mano.',
  'dg.foto.sano': '✅ No veo señales claras de las enfermedades que reconozco por foto. Eso no garantiza que esté sano: si notas síntomas, márcalos a mano abajo.',
  'dg.foto.confianza': 'Confianza',
  'dg.foto.altaC': 'alta', 'dg.foto.mediaC': 'media', 'dg.foto.bajaC': 'baja',
  'dg.foto.avisoMedia': '⚠️ Confianza media: puede haber un error. Compara con lo que ves y, si dudas, consulta con una tienda especializada.',
  'dg.foto.avisoBaja': '⚠️ Confianza BAJA: es muy posible que no sea ninguna de estas. No trates a tu pez solo por esta foto.',
  'dg.manual': 'Marcar síntomas a mano',
  'dg.pez': 'En los peces', 'dg.agua': 'En el agua', 'dg.borrar': 'Borrar selección',
  'dg.causas': 'Causas probables', 'dg.hacer': 'Qué hacer', 'dg.vet': 'Ve al veterinario o a una tienda especializada: ',
  'dg.tratamiento': 'Tratamiento sugerido',
  'dg.probable': 'Lo más probable', 'dg.posible': 'Posible',
  'dg.urg.baja': 'Poco urgente', 'dg.urg.media': 'Vigílalo de cerca', 'dg.urg.alta': 'Actúa pronto',
  'dg.ninguno': 'No encuentro un problema claro con esos síntomas. Mide el agua (amoníaco, nitritos) y, si dudas, pregunta en una tienda especializada.',
} as const;

export type Clave = keyof typeof es;

export const en: Record<Clave, string> = {
  'tab.acuario': 'My tank', 'tab.peces': 'Species', 'tab.plantas': 'Plants', 'tab.cuidados': 'Care', 'tab.diario': 'Journal',
  'header.sub': 'Check whether your fish can live together',
  'lang.toggle': 'Cambiar idioma a español',
  'theme.toggle': 'Switch between light and dark mode',
  'care.avisos': '🔔 Reminders', 'care.calculadora': '🧮 Calculator', 'care.diagnostico': '🩺 Diagnosis', 'care.ciclado': '🌱 Cycling', 'care.calendario': '📅 Calendar', 'care.compra': '🛒 Shopping', 'care.logros': '🏅 Achievements',
  'sp.identify': '📷 Identify a fish by photo',
  'sp.search': 'Search {n} species…',
  'sp.dulce': '💧 Freshwater', 'sp.marina': '🌊 Marine', 'sp.todas': 'All',
  'sp.temperamento': 'Temperament', 'sp.tamano': 'Size', 'sp.temperatura': 'Water temperature',
  'sp.todos': 'All', 'sp.pacifico': 'Peaceful', 'sp.semiagresivo': 'Semi-aggressive', 'sp.agresivo': 'Aggressive',
  'sp.peque': 'Small (≤ 6 cm)', 'sp.medio': 'Medium (6–15 cm)', 'sp.grande': 'Large (> 15 cm)',
  'sp.fria': 'Cool (up to 22 °C)', 'sp.templada': 'Mild (22–26 °C)', 'sp.calida': 'Warm (from 26 °C)',
  'sp.compat': '✅ Compatible with my tank',
  'sp.compatHint': 'Hides species that cannot be added to “{nombre}”.',
  'sp.limpiar': 'Clear filters',
  'sp.results': '{n} results',
  'sp.empty': 'No results. Try another name or remove a filter.',
  'dg.title': '🩺 What is wrong with my fish?',
  'dg.intro': 'Tick what you see and I will tell you what it could be and what to do.',
  'dg.aviso': 'This is only a guide and does not replace a vet or a specialist shop. If in doubt, or if the fish gets worse, ask a professional.',
  'dg.foto.title': '📷 Diagnosis by photo',
  'dg.foto.intro': 'Take a photo of your fish and I will look for signs of white spots, fungus or damaged fins. If I am not sure, I will say so.',
  'dg.foto.camara': '📸 Take photo', 'dg.foto.galeria': '🖼️ Choose from gallery', 'dg.foto.demo': 'See an example (demo mode)',
  'dg.foto.privacidad': 'The photo is sent securely to be analysed and is not stored.',
  'dg.foto.revisa': 'Check the photo: can you see the fish and the affected area clearly? If not, pick another one before analysing.',
  'dg.foto.analizar': '🔎 Analyse this photo', 'dg.foto.otra': 'Choose another photo', 'dg.foto.otraIntento': 'Try another photo',
  'dg.foto.analizando': 'Analysing the photo…',
  'dg.foto.permiso': 'I need permission to use the camera. You can pick a photo from the gallery instead.',
  'dg.foto.noLeer': 'The photo could not be read. Try another one.',
  'dg.foto.sinServicio': 'Photo diagnosis is not available right now. You can see how it works with an example, or tick the symptoms by hand.',
  'dg.foto.error': 'The photo could not be analysed. Please try again later.',
  'dg.foto.demoAviso': '🧪 DEMO MODE: this result is an example and does NOT come from your photo.',
  'dg.foto.noSeguro': '🤔 I am not sure. The photo does not let me say what is wrong (or I see no clear sign). I would rather not guess with your fish’s health. Try a closer, sharper photo in good light, or tick the symptoms by hand.',
  'dg.foto.sano': '✅ I see no clear signs of the diseases I can recognise from a photo. That does not guarantee the fish is healthy: if you notice symptoms, tick them by hand below.',
  'dg.foto.confianza': 'Confidence',
  'dg.foto.altaC': 'high', 'dg.foto.mediaC': 'medium', 'dg.foto.bajaC': 'low',
  'dg.foto.avisoMedia': '⚠️ Medium confidence: there may be a mistake. Compare with what you see and, if in doubt, ask a specialist shop.',
  'dg.foto.avisoBaja': '⚠️ LOW confidence: it is quite possible it is none of these. Do not treat your fish based on this photo alone.',
  'dg.manual': 'Tick symptoms by hand',
  'dg.pez': 'On the fish', 'dg.agua': 'In the water', 'dg.borrar': 'Clear selection',
  'dg.causas': 'Likely causes', 'dg.hacer': 'What to do', 'dg.vet': 'See a vet or a specialist shop: ',
  'dg.tratamiento': 'Suggested treatment',
  'dg.probable': 'Most likely', 'dg.posible': 'Possible',
  'dg.urg.baja': 'Not urgent', 'dg.urg.media': 'Keep a close eye', 'dg.urg.alta': 'Act soon',
  'dg.ninguno': 'I cannot find a clear problem with those symptoms. Test the water (ammonia, nitrite) and, if in doubt, ask a specialist shop.',
};

export const DICCIONARIOS: Record<Idioma, Record<Clave, string>> = { es, en };

/** Traduce una clave y sustituye `{nombre}` por los valores dados. Si falta en inglés, cae al español. */
export function traduce(lang: Idioma, clave: Clave, vars?: Record<string, string | number>): string {
  let txt = DICCIONARIOS[lang][clave] ?? es[clave];
  if (vars) for (const [k, v] of Object.entries(vars)) txt = txt.split(`{${k}}`).join(String(v));
  return txt;
}

/** Textos en inglés de las fichas que salen del diagnóstico por foto (los ids son los de `PROBLEMAS`). */
export const PROBLEMAS_EN: Record<string, { nombre: string; causas: string[]; hacer: string[]; veterinario: string }> = {
  'punto-blanco': {
    nombre: 'White spot (Ich)',
    causas: ['A parasite that arrives with new fish or after a sudden temperature change or stress.'],
    hacer: [
      'Raise the temperature slowly by 1–2 °C a day to about 28–30 °C if your fish tolerate it (not for cold-water fish).',
      'Add aeration: warm water holds less oxygen.',
      'Buy a medication specific to white spot at a shop and follow the label to the end, even when the spots are gone.',
      'Vacuum the substrate and change 20 % of the water every 2–3 days; remove activated carbon from the filter during treatment.',
    ],
    veterinario: 'If more than half of the fish are affected, if some have damaged skin, or if there is no improvement after 5–7 days.',
  },
  terciopelo: {
    nombre: 'Velvet disease (Oodinium)',
    causas: ['A very small parasite: the skin looks dusted with gold powder.'],
    hacer: ['Use a specific treatment from a shop; it takes time and is delicate.', 'Darken the tank for a few days and change water often.'],
    veterinario: 'It is serious and spreads fast: ask a specialist shop or a fish vet for help.',
  },
  hongos: {
    nombre: 'Fungus',
    causas: ['Wounds from fights or rubbing.', 'Dirty water or rotting leftover food.', 'A fish weakened by stress.'],
    hacer: [
      'If you can, move the affected fish to a separate container with water from the tank.',
      'Improve water quality: change 25 % and remove leftover food.',
      'Use an aquarium antifungal medication and follow the label.',
    ],
    veterinario: 'If the fluff grows fast, covers a lot of the body, or the fish stops eating.',
  },
  'podredumbre-aletas': {
    nombre: 'Fin rot',
    causas: ['Water with a lot of ammonia, nitrite or nitrate.', 'Fin nipping by other fish.', 'Stress or bacteria taking advantage of a wound.'],
    hacer: [
      'Test ammonia, nitrite and nitrate and change 30 % of the water.',
      'Check whether a tank mate nips fins and separate it if needed.',
      'If it gets worse, treat with an aquarium antibacterial.',
    ],
    veterinario: 'If the rot reaches the body, there are red or bleeding areas, or the fish is very weak.',
  },
  'ojos-saltones': {
    nombre: 'Pop-eye (exophthalmia)',
    causas: ['Poor water quality (the most common cause).', 'Bacterial infection or an injury.'],
    hacer: [
      'Test the water and change 30 %.',
      'Keep the fish calm, in low light.',
      'If only one eye is affected it is usually an injury; if both, suspect the water.',
    ],
    veterinario: 'If it lasts more than a week or the eyes turn cloudy.',
  },
  hidropesia: {
    nombre: 'Dropsy',
    causas: ['An internal bacterial infection or kidney failure, often from poor water quality or prolonged stress.'],
    hacer: [
      'Move the fish to a quiet container with clean tank water.',
      'Improve the water in the main tank and watch the others.',
      'A specific antibacterial can help if started early, but the outlook is usually guarded.',
    ],
    veterinario: 'Consult a fish vet or a specialist shop as soon as possible.',
  },
};
