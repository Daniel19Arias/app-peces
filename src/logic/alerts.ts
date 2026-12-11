import { paramInfo, rangoIdeal, serie } from './diary';
import type { Entry, ParamId } from './diary';

export type Gravedad = 'aviso' | 'peligro';
export interface Alerta { param: ParamId; gravedad: Gravedad; titulo: string; detalle: string }

const DIA = 86_400_000;

/** Valores a partir de los cuales el parámetro es peligroso por sí solo (independiente de los peces). */
const PELIGRO_ABS: Partial<Record<ParamId, number>> = { amoniaco: 0.5, nitritos: 0.5, nitratos: 80 };

/**
 * Alertas inteligentes a partir del historial: valor peligroso, subida/bajada brusca
 * respecto a las mediciones anteriores del propio acuario, y salida del rango de los peces.
 * Solo mira mediciones de los últimos 14 días y necesita al menos 2 para hablar de cambios.
 */
export function alertas(entries: readonly Entry[], especiesIds: readonly string[], ahora: number): Alerta[] {
  const out: Alerta[] = [];
  for (const param of ['amoniaco', 'nitritos', 'nitratos', 'ph', 'temperatura', 'gh'] as ParamId[]) {
    const pts = serie(entries, param, 14, ahora);
    if (!pts.length) continue;
    const info = paramInfo(param);
    const ult = pts[pts.length - 1];
    const f = (v: number) => `${v.toFixed(info.decimales)}${info.unidad ? ' ' + info.unidad : ''}`;
    const abs = PELIGRO_ABS[param];
    let hecho = false;

    if (abs !== undefined && ult.v >= abs) {
      out.push({ param, gravedad: 'peligro', titulo: `${info.nombre} peligroso`, detalle: `Última medición: ${f(ult.v)}. Haz un cambio de agua parcial y vuelve a medir.` });
      hecho = true;
    }

    if (pts.length >= 2) {
      const prev = pts.slice(0, -1);
      const media = prev.reduce((a, p) => a + p.v, 0) / prev.length;
      const dif = ult.v - media;
      const dias = Math.max(1, (ult.t - prev[prev.length - 1].t) / DIA);
      // Cambio brusco: más de 6 pasos del medidor respecto a la media reciente, o 3 pasos en un día.
      const brusco = Math.abs(dif) >= info.paso * 6 || (Math.abs(ult.v - prev[prev.length - 1].v) >= info.paso * 3 && dias <= 1.5);
      const critico = param === 'temperatura' ? Math.abs(dif) >= 3 : param === 'ph' ? Math.abs(dif) >= 0.8 : false;
      if (!hecho && (brusco || critico) && Math.abs(dif) >= info.paso) {
        out.push({
          param, gravedad: critico ? 'peligro' : 'aviso',
          titulo: `${info.nombre} ${dif > 0 ? 'sube' : 'baja'} de golpe`,
          detalle: `Ahora ${f(ult.v)}, antes rondaba ${f(media)}. Los cambios rápidos estresan a los peces: confirma la medición.`,
        });
        hecho = true;
      }
      // Tendencia: 3 subidas seguidas de un tóxico que ya no es cero.
      if (!hecho && (param === 'amoniaco' || param === 'nitritos') && pts.length >= 3) {
        const [a, b, c] = pts.slice(-3).map((p) => p.v);
        if (c > b && b > a && c > 0) {
          out.push({ param, gravedad: 'aviso', titulo: `${info.nombre} subiendo`, detalle: `Tres mediciones seguidas al alza (${f(a)} → ${f(c)}). Vigila y cambia agua si sigue.` });
          hecho = true;
        }
      }
    }

    if (!hecho) {
      const r = rangoIdeal(param, especiesIds);
      if (r && (ult.v < r[0] || ult.v > r[1]) && !PELIGRO_ABS[param]) {
        out.push({ param, gravedad: 'aviso', titulo: `${info.nombre} fuera de rango`, detalle: `${f(ult.v)}; tus peces están cómodos entre ${r[0]} y ${r[1]}.` });
      }
    }
  }
  return out.sort((a, b) => (a.gravedad === b.gravedad ? 0 : a.gravedad === 'peligro' ? -1 : 1));
}
