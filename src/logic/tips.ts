import { SPECIES } from '../data/species';
import { PLANTS } from '../data/plants';
import type { Aquarium } from './aquariums';
import { T } from '../i18n/marca';
import { nom } from '../i18n/datos';

/** Consejo de cuidado. `texto` es una frase en español (se traduce con `tx(texto, vars)`). */
export interface Consejo {
  id: string;
  icono: string;
  texto: string;
  vars?: Record<string, string | number>;
  /** true si depende de los peces o plantas del usuario (no es un consejo general). */
  personal: boolean;
}

const GENERALES: { id: string; icono: string; texto: string }[] = [
  { id: 'g-agua', icono: '💧', texto: T('Cambia entre un 20 % y un 30 % del agua cada semana: es lo que más ayuda a tener peces sanos.') },
  { id: 'g-cloro', icono: '🧴', texto: T('Trata siempre el agua nueva con acondicionador: el cloro del grifo daña las branquias.') },
  { id: 'g-comida', icono: '🍽️', texto: T('Da solo lo que se coman en un par de minutos. La comida que sobra ensucia el agua.') },
  { id: 'g-filtro', icono: '🧽', texto: T('Aclara el material del filtro con agua del acuario, nunca con agua del grifo: así no matas las bacterias buenas.') },
  { id: 'g-cuarentena', icono: '🩺', texto: T('Si añades un pez nuevo, mantenlo unos días en cuarentena para no contagiar enfermedades a los demás.') },
  { id: 'g-aclimata', icono: '🛍️', texto: T('Al llegar a casa, deja la bolsa flotando unos 20 minutos para igualar la temperatura antes de soltar al pez.') },
  { id: 'g-observa', icono: '👀', texto: T('Mira a tus peces mientras comen: es el mejor momento para detectar a uno apagado o con manchas.') },
  { id: 'g-luz', icono: '💡', texto: T('Apaga la luz por la noche y no la dejes más de 8 horas al día: menos horas, menos algas.') },
  { id: 'g-nitritos', icono: '🧪', texto: T('Un test de nitritos y amoníaco tarda un minuto y te avisa de problemas antes de que los peces lo sufran.') },
  { id: 'g-termometro', icono: '🌡️', texto: T('Comprueba hoy el termómetro: los cambios bruscos de temperatura estresan más que una temperatura algo distinta.') },
  { id: 'g-sol', icono: '☀️', texto: T('Evita que el sol dé directamente en el acuario: calienta el agua y llena el cristal de algas.') },
  { id: 'g-vacaciones', icono: '🧳', texto: T('Si te vas unos días, haz un cambio de agua antes de irte: los peces adultos sanos aguantan sin comer un fin de semana.') },
];

const DIETA: Record<string, string> = {
  herbivoro: T('{n} es herbívoro: ofrécele verdura blanqueada (calabacín, espinaca) además de su alimento habitual.'),
  carnivoro: T('{n} es carnívoro: alterna alimento congelado o vivo con pienso de calidad, y no lo sobrealimentes.'),
  insectivoro: T('{n} come insectos: dale larvas o artemia congelada de vez en cuando.'),
  omnivoro: T('{n} come de todo: una dieta variada (escamas, congelado y algo vegetal) mejora su salud y su color.'),
};

const LUZ: Record<string, string> = {
  alta: T('{n} pide mucha luz: usa un temporizador (unas 8 horas) para que no se llene de algas.'),
  baja: T('{n} prefiere poca luz: evita el sol directo y deja que otras plantas le den sombra.'),
};

/** Consejos que dependen de lo que hay en el acuario. */
export function consejosPersonales(a: Aquarium, ahora: number): Consejo[] {
  const out: Consejo[] = [];
  const add = (id: string, icono: string, texto: string, vars?: Consejo['vars']) => out.push({ id, icono, texto, vars, personal: true });

  if (!a.peces.length) add('p-vacio', '🌱', T('Tu acuario aún no tiene peces: déjalo «ciclar» unas semanas antes de añadirlos.'));
  else {
    const ultimo = a.registros.reduce((m, r) => Math.max(m, r.fecha), 0);
    const dias = Math.floor((ahora - ultimo) / 86_400_000);
    if (!ultimo) add('p-medir', '📈', T('Aún no has apuntado ninguna medición: mide el agua hoy y anótala en el diario.'));
    else if (dias >= 7) add('p-medir', '📈', T('Hace {d} días que no mides el agua: hoy es un buen día para hacer un test.'), { d: dias });
  }

  for (const p of a.peces) {
    const s = SPECIES.find((x) => x.id === p.speciesId);
    if (!s) continue;
    const n = nom(s);
    const v = { n };
    add(`f-${s.id}-temp`, '🌡️', T('{n} vive bien entre {a} y {b} °C: comprueba que el calentador mantiene esa temperatura.'), { n, a: s.temperatura[0], b: s.temperatura[1] });
    if (s.dieta) add(`f-${s.id}-dieta`, '🍽️', DIETA[s.dieta], v);
    if (s.grupoMinimo >= 3) add(`f-${s.id}-grupo`, '🐟', T('{n} vive en grupo: procura tener al menos {min} para que se sienta seguro.'), { n, min: s.grupoMinimo });
    if (s.nivel === 'fondo') add(`f-${s.id}-fondo`, '⬇️', T('{n} vive en el fondo: asegúrate de que le llega comida, por ejemplo pastillas que se hundan.'), v);
    if (s.nivel === 'superficie') add(`f-${s.id}-sup`, '⬆️', T('{n} nada cerca de la superficie y puede saltar: mantén el acuario bien tapado.'), v);
    if (s.territorial || s.solitario) add(`f-${s.id}-terr`, '🏠', T('{n} es territorial: revisa que tenga escondites y reordena la decoración si hay peleas.'), v);
    if (s.depredador) add(`f-${s.id}-dep`, '⚠️', T('{n} es depredador: no lo juntes con peces pequeños que le quepan en la boca.'), v);
    if (s.agua === 'marina') add(`f-${s.id}-sal`, '🧂', T('{n} es marino: mide la salinidad con refractómetro cada semana; necesita agua muy estable.'), v);
    else add(`f-${s.id}-ph`, '🧪', T('{n} se siente mejor con el pH entre {a} y {b}: mídelo y no lo corrijas de golpe.'), { n, a: s.ph[0], b: s.ph[1] });
  }

  for (const id of a.plantas) {
    const pl = PLANTS.find((x) => x.id === id);
    if (!pl) continue;
    const n = nom(pl);
    const v = { n };
    if (LUZ[pl.luz]) add(`l-${pl.id}-luz`, '💡', LUZ[pl.luz], v);
    if (pl.co2) add(`l-${pl.id}-co2`, '🫧', T('{n} rinde mejor con CO₂ añadido; sin él, vigila que no se debilite.'), v);
    if (pl.crecimiento === 'rapido') add(`l-${pl.id}-poda`, '✂️', T('{n} crece rápido: recórtala cada semana y retira las hojas muertas.'), v);
    if (pl.posicion === 'epifita') add(`l-${pl.id}-epi`, '🪨', T('{n} se ata a una roca o tronco: no entierres el rizoma o se pudrirá.'), v);
    if (pl.posicion === 'flotante') add(`l-${pl.id}-flot`, '🍃', T('{n} flota y tapa la luz: retira un poco si las plantas de abajo se oscurecen.'), v);
    if (pl.posicion === 'primer plano') add(`l-${pl.id}-raiz`, '🌱', T('{n} se alimenta por la raíz: de vez en cuando entierra una pastilla de abono cerca.'), v);
  }
  return out;
}

/** Número de día (local) para elegir el consejo: cambia a medianoche. */
export function numeroDeDia(ahora: number): number {
  const d = new Date(ahora);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/**
 * El consejo de hoy para este acuario. Es el mismo todo el día y cambia al siguiente.
 * Si hay peces o plantas, dos de cada tres días el consejo es sobre ellos; el resto, un consejo general.
 */
export function consejoDelDia(a: Aquarium, ahora: number): Consejo {
  const n = numeroDeDia(ahora);
  const personales = consejosPersonales(a, ahora);
  // La medición pendiente es lo más útil: pasa por delante.
  const urgente = personales.find((c) => c.id === 'p-medir' || c.id === 'p-vacio');
  const g = GENERALES[((Math.floor(n / 3) % GENERALES.length) + GENERALES.length) % GENERALES.length];
  const general: Consejo = { ...g, personal: false };
  const resto = personales.filter((c) => c !== urgente);
  if (urgente && n % 4 === 0) return urgente;
  if (resto.length && n % 3 !== 2) return resto[(n - Math.floor(n / 3)) % resto.length];
  return general;
}

export const TOTAL_CONSEJOS_GENERALES = GENERALES.length;
