import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { checkTank, crearAcuario, nuevoId } from '../logic';
import type { Aquarium, Entry } from '../logic';
import { cargar, guardar } from '../storage';
import type { Species, Tank, TankFish, TipoAgua } from '../types';

type Upd<T> = T | ((prev: T) => T);
const aplica = <T,>(u: Upd<T>, prev: T): T => (typeof u === 'function' ? (u as (p: T) => T)(prev) : u);

/** Estado compartido: varios acuarios guardados en el dispositivo; las pestañas usan el activo. */
export function useTankState() {
  const [acuarios, setAcuarios] = useState<Aquarium[]>(() => [crearAcuario('Mi acuario')]);
  const [activoId, setActivoId] = useState<string>(() => acuarios[0].id);
  const [cargado, setCargado] = useState(false);
  const inicial = useRef(true);

  // Cargar lo guardado al abrir la app.
  useEffect(() => {
    let vivo = true;
    cargar().then((s) => {
      if (!vivo) return;
      if (s) { setAcuarios(s.acuarios); setActivoId(s.activoId); }
      setCargado(true);
    });
    return () => { vivo = false; };
  }, []);

  // Guardar en cada cambio (tras la carga inicial).
  useEffect(() => {
    if (!cargado) return;
    if (inicial.current) { inicial.current = false; return; }
    const h = setTimeout(() => guardar({ version: 1, activoId, acuarios }), 300);
    return () => clearTimeout(h);
  }, [acuarios, activoId, cargado]);

  const activo = acuarios.find((a) => a.id === activoId) ?? acuarios[0];

  const edita = useCallback(
    (patch: (a: Aquarium) => Partial<Aquarium>) =>
      setAcuarios((l) => l.map((a) => (a.id === activoId ? { ...a, ...patch(a) } : a))),
    [activoId],
  );

  const tank: Tank = useMemo(
    () => ({ litros: activo.litros, agua: { temperatura: activo.temperatura, ph: activo.ph, gh: activo.gh }, peces: activo.peces }),
    [activo.litros, activo.temperatura, activo.ph, activo.gh, activo.peces],
  );
  const informe = useMemo(() => checkTank(tank), [tank]);

  /** Cambiar entre dulce y marino reinicia valores típicos y vacía peces y plantas (no se pueden mezclar). */
  const setTipo = (t: TipoAgua) => {
    if (t === activo.tipo) return;
    const base = crearAcuario(activo.nombre, t);
    edita(() => ({ tipo: t, peces: [], plantas: [], litros: base.litros, temperatura: base.temperatura, ph: base.ph, gh: base.gh }));
  };

  const anadir = (s: Species) =>
    edita((a) => ({ peces: a.peces.some((x) => x.speciesId === s.id) ? a.peces : [...a.peces, { speciesId: s.id, cantidad: s.grupoMinimo }] }));

  return {
    // Acuario activo (misma API que antes)
    tipo: activo.tipo, setTipo,
    litros: activo.litros, setLitros: (v: number) => edita(() => ({ litros: v })),
    temperatura: activo.temperatura, setTemperatura: (v: number) => edita(() => ({ temperatura: v })),
    ph: activo.ph, setPh: (v: number) => edita(() => ({ ph: v })),
    gh: activo.gh, setGh: (v: number) => edita(() => ({ gh: v })),
    peces: activo.peces,
    setPeces: (u: Upd<TankFish[]>) => edita((a) => ({ peces: aplica(u, a.peces) })),
    tank, informe, anadir,
    // Plantas del acuario
    plantas: activo.plantas,
    alternarPlanta: (id: string) => edita((a) => ({ plantas: a.plantas.includes(id) ? a.plantas.filter((x) => x !== id) : [...a.plantas, id] })),
    // Diario
    registros: activo.registros,
    anadirRegistro: (e: Omit<Entry, 'id'>) => edita((a) => ({ registros: [...a.registros, { ...e, id: nuevoId() }] })),
    quitarRegistro: (id: string) => edita((a) => ({ registros: a.registros.filter((r) => r.id !== id) })),
    setRegistros: (r: Entry[]) => edita(() => ({ registros: r })),
    // Varios acuarios
    acuarios, activoId, nombre: activo.nombre, cargado,
    renombrar: (n: string) => edita(() => ({ nombre: n })),
    cambiarAcuario: (id: string) => setActivoId(id),
    nuevoAcuario: (tipo: TipoAgua = 'dulce') => {
      const a = crearAcuario(`Acuario ${acuarios.length + 1}`, tipo);
      setAcuarios((l) => [...l, a]);
      setActivoId(a.id);
    },
    borrarAcuario: () => {
      if (acuarios.length <= 1) {
        const a = crearAcuario('Mi acuario');
        setAcuarios([a]); setActivoId(a.id);
        return;
      }
      const resto = acuarios.filter((a) => a.id !== activoId);
      setAcuarios(resto); setActivoId(resto[0].id);
    },
  };
}

export type TankState = ReturnType<typeof useTankState>;
