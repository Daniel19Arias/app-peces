import { PARAMS } from './diary';
import type { Entry, ParamId } from './diary';
import { estadoRecordatorio, textoCuando, tipoInfo } from './reminders';
import type { Recordatorio } from './reminders';

/** Datos que muestra el widget de la pantalla de inicio (pura lógica; el dibujo nativo va aparte). */
export interface DatosWidget {
  acuario: string;
  proximaTarea: { emoji: string; titulo: string; cuando: string; vencida: boolean } | null;
  parametros: { id: ParamId; etiqueta: string; valor: string }[];
  /** Fecha (ms) de la última medición usada, o null. */
  medidoEn: number | null;
}

/** La tarea activa que antes toca (las vencidas primero). */
export function proximaTarea(rs: readonly Recordatorio[]): Recordatorio | null {
  return [...rs].filter((r) => r.activo).sort((a, b) => a.proxima - b.proxima)[0] ?? null;
}

/** Para cada parámetro, su último valor conocido (de la medición más reciente que lo tenga). */
export function ultimosParametros(registros: readonly Entry[], ids: readonly ParamId[] = ['ph', 'temperatura', 'nitritos', 'nitratos']) {
  const orden = [...registros].sort((a, b) => b.fecha - a.fecha);
  const out: { id: ParamId; etiqueta: string; valor: string; fecha: number }[] = [];
  for (const id of ids) {
    const p = PARAMS.find((x) => x.id === id)!;
    const e = orden.find((x) => typeof x.valores[id] === 'number');
    if (e) out.push({ id, etiqueta: p.nombre, valor: `${(e.valores[id] as number).toFixed(p.decimales)}${p.unidad ? ' ' + p.unidad : ''}`, fecha: e.fecha });
  }
  return out;
}

export function datosWidget(a: { nombre: string; recordatorios: readonly Recordatorio[]; registros: readonly Entry[] }, ahora: number): DatosWidget {
  const r = proximaTarea(a.recordatorios);
  const ps = ultimosParametros(a.registros);
  return {
    acuario: a.nombre,
    proximaTarea: r ? { emoji: tipoInfo(r.tipo).emoji, titulo: r.titulo, cuando: textoCuando(r, ahora), vencida: estadoRecordatorio(r, ahora) === 'vencido' } : null,
    parametros: ps.map(({ id, etiqueta, valor }) => ({ id, etiqueta, valor })),
    medidoEn: ps.length ? Math.max(...ps.map((p) => p.fecha)) : null,
  };
}
