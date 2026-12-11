import {
  anadirHecho, calcularLogros, calendarioMes, calentador, co2Ppm, crearAcuario, crearItem, crearRecordatorio, diasProgramados, dosisAbono,
  estadoCo2, filtro, formatoEuro, leerGuardado, limpiaCompras, limpiaHechos, marcarHecho, moverItem, parsePrecio, phParaCo2, rachaEstable,
  rachaSemanas, registrarHecho, serializar, sumaMeses, totalComprado, totalLista, MAX_HECHOS, tipoInfo,
} from '../logic';
import type { Entry, Hecho } from '../logic';

const DIA = 86_400_000;
const ahora = new Date(2026, 11, 11, 12, 0, 0).getTime();

describe('calendario e historial', () => {
  it('existe el tipo abonado y el tipo desconocido sigue siendo «otro»', () => {
    expect(tipoInfo('abono').nombre).toMatch(/Abonado/);
    expect(tipoInfo('xx' as any).id).toBe('otro');
  });
  it('proyecta las fechas de un recordatorio dentro del mes', () => {
    const r = crearRecordatorio('agua', ahora, { cadaDias: 7, hora: 18 }); // hoy 11 dic
    expect(diasProgramados(r, 2026, 11)).toEqual([11, 18, 25]);
    expect(diasProgramados(r, 2027, 0)).toEqual([1, 8, 15, 22, 29]);
    expect(diasProgramados(r, 2026, 10)).toEqual([]);
    expect(diasProgramados({ ...r, activo: false }, 2026, 11)).toEqual([]);
  });
  it('la cuadrícula empieza en lunes y marca hoy, tareas y hechos', () => {
    const r = crearRecordatorio('filtro', ahora, { cadaDias: 30, hora: 18 });
    const h = registrarHecho(r, new Date(2026, 11, 3, 10).getTime());
    const sem = calendarioMes(2026, 11, [r], [h], ahora);
    expect(sem.every((s) => s.length === 7)).toBe(true);
    // 1 dic 2026 es martes → un hueco al principio
    expect(sem[0][0]).toBeNull();
    expect(sem[0][1]?.dia).toBe(1);
    const dias = sem.flat().filter(Boolean) as NonNullable<(typeof sem)[0][0]>[];
    expect(dias).toHaveLength(31);
    expect(dias.find((d) => d.esHoy)?.dia).toBe(11);
    expect(dias.find((d) => d.dia === 11)?.programadas).toHaveLength(1);
    expect(dias.find((d) => d.dia === 3)?.hechas).toHaveLength(1);
  });
  it('suma meses cruzando de año', () => {
    expect(sumaMeses(2026, 11, 1)).toEqual({ anio: 2027, mes: 0 });
    expect(sumaMeses(2026, 0, -1)).toEqual({ anio: 2025, mes: 11 });
  });
  it('limita el historial y limpia datos corruptos', () => {
    const r = crearRecordatorio('agua', ahora);
    let hs: Hecho[] = [];
    for (let i = 0; i < MAX_HECHOS + 5; i++) hs = anadirHecho(hs, registrarHecho(r, ahora + i));
    expect(hs).toHaveLength(MAX_HECHOS);
    expect(limpiaHechos([null, { id: 'a', fecha: 'x' }, { id: 'b', fecha: 5, tipo: 'raro' }])).toEqual([{ id: 'b', recordatorioId: '', tipo: 'otro', titulo: 'Otro', fecha: 5 }]);
    expect(limpiaHechos('no')).toEqual([]);
  });
  it('hechos y compras se guardan con el acuario y los datos viejos siguen valiendo', () => {
    const a = crearAcuario('A');
    a.hechos = [registrarHecho(crearRecordatorio('agua', ahora), ahora)];
    a.compras = [crearItem('Filtro', 20, 1)];
    const back = leerGuardado(serializar({ version: 1, activoId: a.id, acuarios: [a] }))!.acuarios[0];
    expect(back.hechos).toHaveLength(1);
    expect(back.compras[0].nombre).toBe('Filtro');
    const viejo = leerGuardado(JSON.stringify({ acuarios: [{ id: 'x' }] }))!.acuarios[0];
    expect(viejo.hechos).toEqual([]);
    expect(viejo.compras).toEqual([]);
  });
  it('marcar hecho no cambia (sigue adelantando la fecha)', () => {
    const r = crearRecordatorio('abono', ahora, { cadaDias: 7, hora: 18 });
    expect(new Date(marcarHecho(r, ahora).proxima).getDate()).toBe(18);
  });
});

describe('calculadoras de equipo', () => {
  it('calentador: ≈ 1 W/L para 8 °C', () => {
    const c = calentador(100, 17, 25);
    expect(c.necesarioW).toBe(100);
    expect(c.comercialW).toBe(100);
    expect(c.unidades).toBe(1);
    expect(calentador(60, 20, 25).comercialW).toBe(50);
  });
  it('calentador: dos unidades si pasa de 300 W y sin calentar si no hace falta', () => {
    const c = calentador(400, 15, 27);
    expect(c.unidades).toBe(2);
    expect(c.comercialW).toBe(300);
    expect(calentador(100, 26, 25).comercialW).toBe(0);
    expect(calentador(0, 20, 25).texto).toBe('—');
  });
  it('filtro: 4-6× en dulce y 6-10× en marina', () => {
    expect(filtro(100)).toMatchObject({ minLh: 400, maxLh: 600 });
    expect(filtro(100, 'marina')).toMatchObject({ minLh: 600, maxLh: 1000 });
    expect(filtro(-1).minLh).toBe(0);
  });
  it('abono: dosis por vez y semanal', () => {
    const d = dosisAbono(200, 5, 100, 3);
    expect(d.mlPorDosis).toBe(10);
    expect(d.mlSemana).toBe(30);
    expect(dosisAbono(0, 5, 100, 3).mlSemana).toBe(0);
  });
  it('CO₂ con la fórmula 3·KH·10^(7−pH)', () => {
    expect(co2Ppm(4, 7)).toBe(12);
    expect(co2Ppm(4, 6.6)).toBeCloseTo(30.1, 0);
    expect(phParaCo2(4, 30)).toBeCloseTo(6.6, 1);
    expect(co2Ppm(0, 7)).toBe(0);
    expect(estadoCo2(20).estado).toBe('ideal');
    expect(estadoCo2(5).estado).toBe('bajo');
    expect(estadoCo2(35).estado).toBe('alto');
    expect(estadoCo2(60).estado).toBe('peligroso');
  });
});

describe('lista de compra', () => {
  it('interpreta precios en formato español', () => {
    expect(parsePrecio('12,5')).toBe(12.5);
    expect(parsePrecio('12.50 €')).toBe(12.5);
    expect(parsePrecio('1.234,56')).toBe(1234.56);
    expect(parsePrecio('abc')).toBe(0);
    expect(parsePrecio('-3')).toBe(3);
  });
  it('suma lo pendiente por lista y lo comprado aparte', () => {
    const a = crearItem('Filtro', 20, 1, 'compra');
    const b = crearItem('Pez', 3.5, 6, 'compra');
    const c = { ...crearItem('Plantas', 10, 2, 'compra'), comprado: true };
    const d = crearItem('Luz LED', 50, 1, 'deseo');
    const todos = [a, b, c, d];
    expect(totalLista(todos, 'compra')).toBe(41);
    expect(totalLista(todos, 'deseo')).toBe(50);
    expect(totalComprado(todos)).toBe(20);
    expect(moverItem(d).lista).toBe('compra');
    expect(formatoEuro(5)).toMatch(/^5,00/);
  });
  it('normaliza valores raros', () => {
    const i = crearItem('  ', -4, 0);
    expect(i).toMatchObject({ nombre: 'Sin nombre', precio: 0, cantidad: 1 });
    expect(limpiaCompras([null, { id: 'z', nombre: 'X', precio: 'caro', cantidad: 2, lista: 'otra', comprado: true }])).toMatchObject([{ id: 'z', precio: 0, cantidad: 2, lista: 'deseo', comprado: true }]);
  });
});

describe('logros y rachas', () => {
  const med = (diasAtras: number, valores: Entry['valores']): Entry => ({ id: String(diasAtras), fecha: ahora - diasAtras * DIA, valores });
  const bien = { amoniaco: 0, nitritos: 0, nitratos: 10 };

  it('racha estable: cuenta desde la primera medición buena tras la última mala', () => {
    const r = [med(40, { amoniaco: 1 }), med(30, bien), med(20, bien), med(10, bien), med(1, bien)];
    expect(rachaEstable(r, [], 'dulce', ahora)).toEqual({ actual: 30, mejor: 30 });
  });
  it('una medición mala rompe la racha pero conserva la mejor', () => {
    const r = [med(50, bien), med(40, bien), med(30, bien), med(2, { nitratos: 90 })];
    expect(rachaEstable(r, [], 'dulce', ahora)).toEqual({ actual: 0, mejor: 20 });
  });
  it('un hueco de más de 14 días reinicia y dejar de medir la corta', () => {
    const r = [med(60, bien), med(10, bien), med(1, bien)];
    expect(rachaEstable(r, [], 'dulce', ahora).actual).toBe(10);
    expect(rachaEstable([med(40, bien), med(30, bien)], [], 'dulce', ahora).actual).toBe(0);
    expect(rachaEstable([], [], 'dulce', ahora)).toEqual({ actual: 0, mejor: 0 });
  });
  it('solo con temperatura y sin peces no se puede evaluar → no cuenta', () => {
    expect(rachaEstable([med(2, { temperatura: 25 })], [], 'dulce', ahora).actual).toBe(0);
  });
  it('racha de semanas con cambio de agua', () => {
    const agua = (d: number): Hecho => ({ id: String(d), recordatorioId: 'r', tipo: 'agua', titulo: 'Agua', fecha: ahora - d * DIA });
    expect(rachaSemanas([agua(1), agua(8), agua(15), agua(22)], 'agua', ahora)).toEqual({ actual: 4, mejor: 4 });
    // esta semana aún sin hacer: la racha sigue viva desde la anterior
    expect(rachaSemanas([agua(9), agua(16)], 'agua', ahora).actual).toBe(2);
    // se saltó una semana
    expect(rachaSemanas([agua(1), agua(15), agua(22)], 'agua', ahora)).toEqual({ actual: 1, mejor: 2 });
    expect(rachaSemanas([], 'agua', ahora)).toEqual({ actual: 0, mejor: 0 });
  });
  it('logros: se desbloquean y muestran progreso', () => {
    const regs = [med(35, bien), med(25, bien), med(14, bien), med(1, bien)];
    const hechos: Hecho[] = Array.from({ length: 10 }, (_, i) => ({ id: String(i), recordatorioId: 'r', tipo: 'filtro', titulo: 'F', fecha: ahora - i * DIA }));
    const r = calcularLogros({ registros: regs, hechos, especiesIds: [], tipo: 'dulce' }, ahora);
    const por = (id: string) => r.logros.find((l) => l.id === id)!;
    expect(por('estable-7').conseguido).toBe(true);
    expect(por('estable-30').conseguido).toBe(true);
    expect(por('estable-90').conseguido).toBe(false);
    expect(por('estable-90').progreso).toBeCloseTo(34 / 90, 2);
    expect(por('tareas-10').conseguido).toBe(true);
    expect(por('agua-4').actual).toBe(0);
    expect(por('diario-10').actual).toBe(4);
  });
});
