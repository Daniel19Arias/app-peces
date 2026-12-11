import { getSpecies } from '../data/species';
import { PLANTS } from '../data/plants';
import type { Issue, Severity, Species, TankFish, TipoAgua, WaterParams } from '../types';
import { checkPair, checkSameSpecies, worst } from './compatibility';
import { LITROS_POR_CM } from './tankCheck';
import { checkWaterForSpecies } from './waterCheck';
import { nom } from '../i18n/datos';
import { txAhora } from '../i18n/strings';

export type Categoria =
  | 'tipo' | 'temperatura' | 'ph' | 'dureza' | 'temperamento'
  | 'tamano' | 'litros' | 'nivel' | 'grupo' | 'plantas';

/** Nombre (en español) de cada categoría; para mostrarlo, pásalo por `tx`. */
export const NOMBRE_CATEGORIA: Record<Categoria, string> = {
  tipo: 'Tipo de agua', temperatura: 'Temperatura', ph: 'pH', dureza: 'Dureza',
  temperamento: 'Carácter', tamano: 'Tamaño', litros: 'Litros', nivel: 'Zona del acuario',
  grupo: 'Grupo', plantas: 'Plantas',
};

export interface Motivo {
  categoria: Categoria;
  severity: Exclude<Severity, 'compatible'>;
  mensaje: string;
  /** Qué hacer para solucionarlo. */
  accion: string;
}

export interface TestResultado {
  /** compatible = verde, aviso = amarillo, incompatible = rojo. */
  severity: Severity;
  titulo: string;
  /** Resumen de qué hacer. */
  consejo: string;
  motivos: Motivo[];
}

/** Lo que hace falta saber del acuario seleccionado. */
export interface AcuarioTest {
  tipo: TipoAgua;
  litros: number;
  agua: WaterParams;
  peces: TankFish[];
  plantas: string[];
}

const CATEGORIA_POR_CODIGO: [RegExp, Categoria][] = [
  [/^agua-mixta$/, 'tipo'],
  [/^agua-temperatura|^rango-temperatura/, 'temperatura'],
  [/^agua-ph|^rango-ph/, 'ph'],
  [/^agua-gh|^rango-gh/, 'dureza'],
  [/^temperamento|^muerde-aletas/, 'temperamento'],
  [/^depredacion$|^diferencia-tamano$|^sobrepoblacion$/, 'tamano'],
  [/^volumen-minimo$/, 'litros'],
  [/^solitario$|^territorial$|^grupo-pequeno$/, 'grupo'],
];

function accionPara(i: Issue, cat: Categoria, nuevo: Species): string {
  switch (cat) {
    case 'tipo': return txAhora('No lo añadas a este acuario: agua dulce y marina no se pueden mezclar. Crea otro acuario.');
    case 'temperatura':
      return i.code.startsWith('rango')
        ? txAhora('Prefieren temperaturas distintas: no los juntes, o elige otra especie.')
        : txAhora('Ajusta el calentador a {a}–{b} °C (si tus otros peces lo aguantan) o elige otra especie.', { a: nuevo.temperatura[0], b: nuevo.temperatura[1] });
    case 'ph':
      return i.code.startsWith('rango')
        ? txAhora('Necesitan un pH distinto: mejor no juntarlos.')
        : txAhora('Corrige el pH poco a poco, nunca de golpe, hasta {a}–{b}.', { a: nuevo.ph[0], b: nuevo.ph[1] });
    case 'dureza':
      return i.code.startsWith('rango')
        ? txAhora('Necesitan una dureza distinta: mejor no juntarlos.')
        : txAhora('Ajusta la dureza (GH) a {a}–{b} °dGH poco a poco.', { a: nuevo.gh[0], b: nuevo.gh[1] });
    case 'temperamento': return txAhora('Mejor elige un pez de carácter parecido; si lo añades, pon muchos escondites y vigila.');
    case 'tamano':
      return i.code === 'depredacion'
        ? txAhora('No lo añadas: se comería a los peces más pequeños.')
        : i.code === 'sobrepoblacion'
          ? txAhora('Usa un acuario más grande o añade menos peces.')
          : txAhora('Vigila que el grande no acose al pequeño y ofrece escondites.');
    case 'litros': return txAhora('Necesita un acuario de al menos {n} L. Usa uno más grande.', { n: nuevo.litrosMinimos });
    case 'grupo':
      return i.code === 'grupo-pequeno'
        ? txAhora('Añade hasta {n} ejemplares: viven mejor en grupo.', { n: nuevo.grupoMinimo })
        : i.code === 'solitario' ? txAhora('Deja solo un ejemplar de esta especie.') : txAhora('Ofrece escondites y espacio a cada uno.');
    default: return txAhora('Revisa la ficha de la especie.');
  }
}

/**
 * Test de compatibilidad antes de añadir un pez a un acuario.
 * Reutiliza checkWaterForSpecies, checkPair y checkSameSpecies; añade volumen, zona y plantas.
 * `cantidad` es cuántos ejemplares se van a añadir (por defecto, el grupo mínimo).
 */
export function testAnadirPez(acuario: AcuarioTest, nuevo: Species, cantidad?: number): TestResultado {
  const n = Math.max(1, cantidad ?? nuevo.grupoMinimo);
  const crudos: Issue[] = [];

  const existentes = acuario.peces
    .filter((p) => p.cantidad > 0)
    .map((p) => ({ sp: getSpecies(p.speciesId), cantidad: p.cantidad }))
    .filter((x): x is { sp: Species; cantidad: number } => Boolean(x.sp));

  const mezcla = (nuevo.agua ?? 'dulce') !== acuario.tipo;
  if (mezcla) {
    crudos.push({
      severity: 'incompatible', code: 'agua-mixta',
      message: txAhora(acuario.tipo === 'dulce' ? '{n} es marino y tu acuario es de agua dulce.' : '{n} es de agua dulce y tu acuario es marino.', { n: nom(nuevo) }),
    });
  } else {
    crudos.push(...checkWaterForSpecies(acuario.agua, nuevo));
    const yaHay = existentes.find((e) => e.sp.id === nuevo.id)?.cantidad ?? 0;
    crudos.push(...checkSameSpecies(nuevo, yaHay + n));
    for (const e of existentes) {
      if (e.sp.id !== nuevo.id) crudos.push(...checkPair(nuevo, e.sp).issues);
    }
    if (acuario.litros < nuevo.litrosMinimos) {
      crudos.push({
        severity: 'aviso', code: 'volumen-minimo',
        message: txAhora('{n}: se recomiendan al menos {min} L (tu acuario: {l} L).', { n: nom(nuevo), min: nuevo.litrosMinimos, l: acuario.litros }),
      });
    }
    const cm = existentes.reduce((s, e) => s + e.sp.tallaAdultaCm * e.cantidad, 0) + nuevo.tallaAdultaCm * n;
    const necesarios = cm * LITROS_POR_CM;
    if (necesarios > acuario.litros) {
      crudos.push({
        severity: 'aviso', code: 'sobrepoblacion',
        message: txAhora('Con este pez habría {cm} cm de pez adulto, que necesitan ~{need} L (tienes {l} L).', { cm: Math.round(cm), need: Math.round(necesarios), l: acuario.litros }),
      });
    }
  }

  const motivos: Motivo[] = crudos.map((i) => {
    const categoria = CATEGORIA_POR_CODIGO.find(([re]) => re.test(i.code))?.[1] ?? 'temperamento';
    return { categoria, severity: i.severity, mensaje: i.message, accion: accionPara(i, categoria, nuevo) };
  });

  if (!mezcla) {
    // Zona del acuario: aviso si todos tus peces nadan ya donde nadaría el nuevo.
    const zonas = existentes.map((e) => e.sp.nivel).filter((z) => z && z !== 'todos');
    if (nuevo.nivel && nuevo.nivel !== 'todos' && zonas.length > 0 && zonas.every((z) => z === nuevo.nivel)) {
      motivos.push({
        categoria: 'nivel', severity: 'aviso',
        mensaje: txAhora('{n} nada en la misma zona que todos tus peces ({zona}); puede quedar muy apretado.', { n: nom(nuevo), zona: txAhora(nuevo.nivel === 'medio' ? 'zona media' : nuevo.nivel) }),
        accion: txAhora('Mejor un pez de otra zona (superficie, medio o fondo) para repartir el espacio.'),
      });
    }
    // Plantas: herbívoros se las comen.
    const plantas = acuario.plantas.map((id) => PLANTS.find((p) => p.id === id)).filter(Boolean);
    if (nuevo.dieta === 'herbivoro' && plantas.length > 0) {
      motivos.push({
        categoria: 'plantas', severity: 'aviso',
        mensaje: txAhora('{n} es herbívoro y puede comerse tus plantas.', { n: nom(nuevo) }),
        accion: txAhora('Elige plantas duras (anubias, helecho de Java) o dale verdura aparte.'),
      });
    }
  }

  const severity = worst(motivos.map((m) => ({ severity: m.severity, code: m.categoria, message: m.mensaje })));
  const titulo = txAhora(severity === 'compatible' ? 'Cabe sin problemas' : severity === 'aviso' ? 'Cabe, pero con ojo' : 'No es buena idea');
  const consejo =
    severity === 'compatible'
      ? txAhora('{n} encaja con tu agua, tus peces y tus plantas. Puedes añadirlo.', { n: nom(nuevo) })
      : severity === 'aviso'
        ? txAhora('Se puede añadir si sigues los consejos de abajo.')
        : txAhora('Mejor no lo añadas tal cual: soluciona primero los motivos en rojo.');
  const orden = { incompatible: 0, aviso: 1 } as const;
  motivos.sort((a, b) => orden[a.severity] - orden[b.severity]);
  return { severity, titulo, consejo, motivos };
}
