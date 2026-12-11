import {
  crearAcuario, crearRecordatorio, cuantosCaben, diagnosticar, avisosGraves, dosis, estadoCiclado, estadoRecordatorio,
  leerGuardado, litrosCambio, litrosDesdeMedidas, marcarHecho, ocupacion, posponer, proximosAvisos, primeraFecha, serializar,
  textoCuando, textoRepeticion, SINTOMAS, PROBLEMAS, PASOS_CICLADO,
} from '../logic';
import type { Entry } from '../logic';

const DIA = 86_400_000;
const ahora = new Date(2026, 11, 11, 12, 0, 0).getTime();

describe('recordatorios', () => {
  it('primer aviso: hoy si la hora no ha pasado, si no mañana', () => {
    expect(new Date(primeraFecha(ahora, 18, 0)).getDate()).toBe(11);
    expect(new Date(primeraFecha(ahora, 9, 0)).getDate()).toBe(12);
  });
  it('marcar hecho adelanta cadaDias a la misma hora', () => {
    const r = crearRecordatorio('agua', ahora, { cadaDias: 7, hora: 18 });
    const h = marcarHecho(r, ahora);
    const d = new Date(h.proxima);
    expect([d.getMonth(), d.getDate(), d.getHours()]).toEqual([11, 18, 18]);
  });
  it('posponer lleva el aviso a mañana', () => {
    const r = crearRecordatorio('comida', ahora);
    expect(new Date(posponer(r, ahora).proxima).getDate()).toBe(12);
  });
  it('estado y textos', () => {
    const r = crearRecordatorio('agua', ahora, { hora: 18 });
    expect(estadoRecordatorio(r, ahora)).toBe('hoy');
    expect(textoCuando(r, ahora)).toBe('Hoy a las 18:00');
    expect(estadoRecordatorio({ ...r, proxima: ahora - 3 * DIA }, ahora)).toBe('vencido');
    expect(textoCuando({ ...r, proxima: ahora - 3 * DIA }, ahora)).toContain('Retrasado 3 días');
    expect(estadoRecordatorio({ ...r, activo: false }, ahora)).toBe('pausado');
    expect(textoRepeticion(1)).toBe('cada día');
    expect(textoRepeticion(10)).toBe('cada 10 días');
  });
  it('próximos avisos: repite y nunca en el pasado', () => {
    const r = crearRecordatorio('agua', ahora, { cadaDias: 7, hora: 18 });
    const a = proximosAvisos(r, ahora);
    expect(a).toHaveLength(4);
    expect(a.every((t) => t > ahora)).toBe(true);
    expect(new Date(a[1]).getDate()).toBe(18);
    const vencido = proximosAvisos({ ...r, proxima: ahora - 5 * DIA }, ahora);
    expect(vencido[0]).toBeGreaterThan(ahora);
    expect(proximosAvisos({ ...r, activo: false }, ahora)).toEqual([]);
  });
  it('se guardan y se leen con el acuario; datos viejos sin recordatorios siguen funcionando', () => {
    const a = crearAcuario('X');
    a.recordatorios = [crearRecordatorio('filtro', ahora)];
    a.ciclado = { inicio: ahora, hechos: ['montar', 'inventado'] };
    const back = leerGuardado(serializar({ version: 1, activoId: a.id, acuarios: [a] }))!;
    expect(back.acuarios[0].recordatorios).toHaveLength(1);
    expect(back.acuarios[0].ciclado).toEqual({ inicio: ahora, hechos: ['montar'] });
    const viejo = JSON.stringify({ version: 1, activoId: 'a', acuarios: [{ id: 'a', nombre: 'Viejo', tipo: 'dulce' }] });
    const v = leerGuardado(viejo)!.acuarios[0];
    expect(v.recordatorios).toEqual([]);
    expect(v.ciclado).toEqual({ inicio: null, hechos: [] });
  });
  it('descarta recordatorios corruptos', () => {
    const raw = JSON.stringify({ acuarios: [{ id: 'a', recordatorios: [null, { id: 'r', tipo: 'raro', cadaDias: -4, hora: 99 }] }] });
    const r = leerGuardado(raw)!.acuarios[0].recordatorios;
    expect(r).toHaveLength(1);
    expect([r[0].tipo, r[0].cadaDias, r[0].hora]).toEqual(['otro', 1, 23]);
  });
});

describe('calculadora', () => {
  it('litros desde medidas', () => {
    expect(litrosDesdeMedidas(100, 40, 50, 1)).toBe(200);
    expect(litrosDesdeMedidas(60, 30, 35, 0.9)).toBe(56.7);
    expect(litrosDesdeMedidas(0, 30, 35)).toBe(0);
    expect(litrosDesdeMedidas(NaN, 30, 35)).toBe(0);
  });
  it('ocupación', () => {
    expect(ocupacion(60, []).estado).toBe('holgado');
    const o = ocupacion(60, [{ speciesId: 'neon', cantidad: 6 }]);
    expect(o.usadoCm).toBe(21);
    expect(o.capacidadCm).toBe(40);
    expect(ocupacion(20, [{ speciesId: 'neon', cantidad: 10 }]).estado).toBe('sobrepoblado');
  });
  it('cuántos caben', () => {
    const c = cuantosCaben(120, [{ speciesId: 'neon', cantidad: 6 }], 'neon')!;
    expect(c.masCaben).toBe(Math.floor((80 - 21) / 3.5));
    expect(cuantosCaben(10, [], 'neon')!.masCaben).toBe(0);
    expect(cuantosCaben(100, [], 'no-existe')).toBeNull();
  });
  it('dosis proporcional', () => {
    expect(dosis(50, 5, 100).ml).toBe(2.5);
    expect(dosis(0, 5, 100).ml).toBe(0);
    expect(dosis(10, 0, 100).texto).toBe('—');
    expect(litrosCambio(80, 25)).toBe(20);
    expect(litrosCambio(80, 500)).toBe(80);
  });
});

describe('diagnóstico', () => {
  it('manchas blancas → punto blanco primero', () => {
    const r = diagnosticar(['manchas-blancas', 'frota']);
    expect(r[0].problema.id).toBe('punto-blanco');
  });
  it('sin síntomas no hay resultados', () => expect(diagnosticar([])).toEqual([]));
  it('agua turbia → brote bacteriano', () => expect(diagnosticar(['agua-turbia'])[0].problema.id).toBe('agua-turbia-bacteriana'));
  it('avisos graves', () => {
    expect(avisosGraves(['muertes-subitas'])).toHaveLength(1);
    expect(avisosGraves(['escamas-erizadas'])[0]).toContain('veterinario');
    expect(avisosGraves(['algas'])).toEqual([]);
  });
  it('datos coherentes', () => {
    const ids = new Set(SINTOMAS.map((s) => s.id));
    for (const p of PROBLEMAS) {
      expect(p.hacer.length).toBeGreaterThan(0);
      expect(p.causas.length).toBeGreaterThan(0);
      for (const s of p.sintomas) expect(ids.has(s)).toBe(true);
    }
    for (const s of SINTOMAS) expect(PROBLEMAS.some((p) => p.sintomas.includes(s.id))).toBe(true);
  });
  it('las enfermedades graves avisan del veterinario', () => {
    for (const id of ['punto-blanco', 'hidropesia', 'terciopelo']) expect(PROBLEMAS.find((p) => p.id === id)!.veterinario).toBeTruthy();
  });
});

describe('ciclado', () => {
  const e = (d: number, v: Entry['valores']): Entry => ({ id: String(d), fecha: ahora - d * DIA, valores: v });
  const inicio = ahora - 40 * DIA;
  it('sin empezar y sin datos', () => {
    expect(estadoCiclado([], null).fase).toBe('inicio');
    expect(estadoCiclado([], inicio).fase).toBe('sin-datos');
  });
  it('fase de amoníaco', () => {
    const s = estadoCiclado([e(30, { amoniaco: 2 }), e(28, { amoniaco: 2 })], inicio);
    expect(s.fase).toBe('amoniaco');
    expect(s.auto).toContain('fuente');
  });
  it('fase de nitritos', () => {
    const s = estadoCiclado([e(30, { amoniaco: 2 }), e(20, { amoniaco: 0.25, nitritos: 1 })], inicio);
    expect(s.fase).toBe('nitritos');
    expect(s.auto).toContain('nitritos');
  });
  it('fase de nitratos y ciclado completo', () => {
    const base = [e(30, { amoniaco: 2 }), e(20, { nitritos: 1 })];
    expect(estadoCiclado([...base, e(10, { amoniaco: 0, nitritos: 0.05, nitratos: 20 })].map((x) => x), inicio).fase).toMatch(/nitratos|ciclado/);
    const fin = estadoCiclado([...base, e(2, { amoniaco: 0, nitritos: 0, nitratos: 25 })], inicio);
    expect(fin.fase).toBe('ciclado');
    expect(fin.progreso).toBe(1);
    expect(fin.auto).toContain('prueba');
  });
  it('ignora mediciones anteriores al inicio', () => {
    expect(estadoCiclado([e(60, { amoniaco: 3 })], inicio).fase).toBe('sin-datos');
  });
  it('los pasos tienen ids únicos', () => expect(new Set(PASOS_CICLADO.map((p) => p.id)).size).toBe(PASOS_CICLADO.length));
});
