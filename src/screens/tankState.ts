import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { anadirHecho, checkTank, crearAcuario, marcarHecho, moverItem, nuevoId, posponer, registrarHecho } from '../logic';
import type { Aquarium, Ciclado, Colocado, Entry, Foto, ItemCompra, Recordatorio, Saved } from '../logic';
import { mezclaCopia } from '../logic';
import { cancelar, programar } from '../notifications';
import { borrarFoto, cargar, guardar, guardarFoto } from '../storage';
import { sincroniza } from '../cloud';
import { nubeActiva } from '../config';
import type { ResultadoSync } from '../cloud';
import { AppState } from 'react-native';
import { exito, toque } from '../haptics';
import type { Species, Tank, TankFish, TipoAgua } from '../types';
import { txAhora } from '../i18n/strings';
import { useI18n } from '../i18n';

type Upd<T> = T | ((prev: T) => T);
const aplica = <T,>(u: Upd<T>, prev: T): T => (typeof u === 'function' ? (u as (p: T) => T)(prev) : u);

/** Estado compartido: varios acuarios guardados en el dispositivo; las pestañas usan el activo. */
export function useTankState() {
  const { lang } = useI18n();
  const [acuarios, setAcuarios] = useState<Aquarium[]>(() => [crearAcuario(txAhora('Mi acuario'))]);
  const [activoId, setActivoId] = useState<string>(() => acuarios[0].id);
  const [cargado, setCargado] = useState(false);
  const inicial = useRef(true);
  const [nubeEstado, setNubeEstado] = useState<ResultadoSync['estado']>('sin-sesion');
  const ultimo = useRef<{ activoId: string; acuarios: Aquarium[] }>({ activoId: '', acuarios: [] });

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

  ultimo.current = { activoId, acuarios };

  // Sincronizar con la nube (si hay cuenta). Sin internet no pasa nada: se reintenta al guardar o al volver a la app.
  const enCurso = useRef(false);
  const sync = useCallback(async () => {
    if (enCurso.current) return; // evita dos sincronizaciones a la vez (al abrir + al volver a la app)
    enCurso.current = true;
    let r: ResultadoSync;
    try { r = await sincroniza({ version: 1, ...ultimo.current }); } catch { r = { estado: 'error' }; } finally { enCurso.current = false; }
    setNubeEstado(r.estado);
    if (r.estado === 'actualizado') {
      inicial.current = true; // lo traído de la nube ya está guardado: que no cuente como cambio local
      setAcuarios(r.saved.acuarios); setActivoId(r.saved.activoId);
      guardar(r.saved);
    }
  }, []);
  useEffect(() => {
    if (!cargado || !nubeActiva()) return;
    sync();
    const sub = AppState.addEventListener('change', (e) => { if (e === 'active') sync(); });
    return () => sub.remove();
  }, [cargado, sync]);
  useEffect(() => {
    if (!cargado || inicial.current) return;
    const h = setTimeout(sync, 4000);
    return () => clearTimeout(h);
  }, [acuarios, cargado, sync]);

  // Mantener los avisos locales al día: se reprograman al abrir y al cambiar (no pide permisos aquí).
  useEffect(() => {
    if (!cargado) return;
    const h = setTimeout(() => {
      for (const a of acuarios) for (const r of a.recordatorios) programar(r, a.nombre).catch(() => {});
    }, 600);
    return () => clearTimeout(h);
  }, [acuarios, cargado, lang]); // al cambiar de idioma se reprograman con el texto nuevo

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
    // Mapa visual
    mapa: activo.mapa,
    setMapa: (m: Colocado[]) => edita(() => ({ mapa: m })),
    // Diario
    registros: activo.registros,
    anadirRegistro: (e: Omit<Entry, 'id'>) => { exito(); edita((a) => ({ registros: [...a.registros, { ...e, id: nuevoId() }] })); },
    quitarRegistro: (id: string) => edita((a) => ({ registros: a.registros.filter((r) => r.id !== id) })),
    setRegistros: (r: Entry[]) => edita(() => ({ registros: r })),
    // Álbum (la imagen ya está guardada con `guardarFoto`; aquí solo la ficha)
    fotos: activo.fotos,
    anadirFoto: (f: Foto) => { exito(); edita((a) => ({ fotos: [...a.fotos, f] })); },
    editarFoto: (f: Foto) => edita((a) => ({ fotos: a.fotos.map((x) => (x.id === f.id ? f : x)) })),
    quitarFotos: (ids: string[]) => { ids.forEach((id) => borrarFoto(id).catch(() => {})); edita((a) => ({ fotos: a.fotos.filter((f) => !ids.includes(f.id)) })); },
    quitarFoto: (id: string) => { borrarFoto(id).catch(() => {}); edita((a) => ({ fotos: a.fotos.filter((f) => f.id !== id) })); },
    // Recordatorios
    recordatorios: activo.recordatorios,
    anadirRecordatorio: (r: Recordatorio) => edita((a) => ({ recordatorios: [...a.recordatorios, r] })),
    editarRecordatorio: (r: Recordatorio) => edita((a) => ({ recordatorios: a.recordatorios.map((x) => (x.id === r.id ? r : x)) })),
    quitarRecordatorio: (r: Recordatorio) => {
      cancelar(r).catch(() => {});
      edita((a) => ({ recordatorios: a.recordatorios.filter((x) => x.id !== r.id) }));
    },
    recordatorioHecho: (id: string) => {
      exito();
      edita((a) => {
        const ahora = Date.now();
        const r = a.recordatorios.find((x) => x.id === id);
        return {
          recordatorios: a.recordatorios.map((x) => (x.id === id ? marcarHecho(x, ahora) : x)),
          hechos: r ? anadirHecho(a.hechos, registrarHecho(r, ahora)) : a.hechos,
        };
      });
    },
    // Historial de tareas hechas
    hechos: activo.hechos,
    quitarHecho: (id: string) => edita((a) => ({ hechos: a.hechos.filter((h) => h.id !== id) })),
    // Lista de deseos y de compra
    compras: activo.compras,
    anadirCompra: (i: ItemCompra) => edita((a) => ({ compras: [...a.compras, i] })),
    editarCompra: (i: ItemCompra) => edita((a) => ({ compras: a.compras.map((x) => (x.id === i.id ? i : x)) })),
    moverCompra: (id: string) => edita((a) => ({ compras: a.compras.map((x) => (x.id === id ? moverItem(x) : x)) })),
    quitarCompra: (id: string) => edita((a) => ({ compras: a.compras.filter((x) => x.id !== id) })),
    recordatorioPosponer: (id: string) => { toque(); edita((a) => ({ recordatorios: a.recordatorios.map((x) => (x.id === id ? posponer(x, Date.now()) : x)) })); },
    // Ciclado
    ciclado: activo.ciclado,
    setCiclado: (u: Upd<Ciclado>) => edita((a) => ({ ciclado: aplica(u, a.ciclado) })),
    // Varios acuarios
    acuarios, activoId, nombre: activo.nombre, cargado, acuarioActivo: activo, nubeEstado, sincronizar: sync,
    /** Restaura una copia de seguridad ya validada: imágenes primero, luego los datos. `reemplazar` borra lo actual. */
    restaurarCopia: async (saved: Saved, fotos: Record<string, string>, reemplazar: boolean) => {
      for (const [id, uri] of Object.entries(fotos)) await guardarFoto(id, uri);
      const actual = ultimo.current;
      const nuevo = reemplazar ? saved : mezclaCopia({ version: 1, ...actual }, saved);
      if (reemplazar) {
        const quedan = new Set(nuevo.acuarios.flatMap((a) => a.fotos.map((f) => f.id)));
        for (const a of actual.acuarios) {
          a.recordatorios.forEach((r) => cancelar(r).catch(() => {}));
          a.fotos.filter((f) => !quedan.has(f.id)).forEach((f) => borrarFoto(f.id).catch(() => {}));
        }
      }
      setAcuarios(nuevo.acuarios); setActivoId(nuevo.activoId);
    },
    importarAcuario: (a: Aquarium) => { setAcuarios((l) => [...l, a]); setActivoId(a.id); },
    renombrar: (n: string) => edita(() => ({ nombre: n })),
    cambiarAcuario: (id: string) => setActivoId(id),
    nuevoAcuario: (tipo: TipoAgua = 'dulce') => {
      const a = crearAcuario(`Acuario ${acuarios.length + 1}`, tipo);
      setAcuarios((l) => [...l, a]);
      setActivoId(a.id);
    },
    borrarAcuario: () => {
      activo.recordatorios.forEach((r) => cancelar(r).catch(() => {}));
      activo.fotos.forEach((f) => borrarFoto(f.id).catch(() => {}));
      if (acuarios.length <= 1) {
        const a = crearAcuario(txAhora('Mi acuario'));
        setAcuarios([a]); setActivoId(a.id);
        return;
      }
      const resto = acuarios.filter((a) => a.id !== activoId);
      setAcuarios(resto); setActivoId(resto[0].id);
    },
  };
}

export type TankState = ReturnType<typeof useTankState>;
