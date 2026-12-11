import { agrupaPorMes, construyePromptTira, crearAcuario, crearFoto, datosWidget, editaFoto, filtraFotos, FILTRO_INICIAL, parejaComparar, informeHtml, leerGuardado, limpiaFotos, resumenTexto, serializar, validaTira, valoresAGuardar, crearRecordatorio } from '../logic';

const ahora = new Date(2026, 11, 11, 12).getTime();

describe('tira reactiva', () => {
  it('acepta valores válidos y redondea', () => {
    const r = validaTira({ legible: true, valores: { ph: 7.24, nitritos: 0.5, nitratos: 20.4, gh: null } });
    expect(r).toEqual({ legible: true, valores: { ph: 7.2, nitritos: 0.5, nitratos: 20 } });
  });
  it('descarta fuera de rango, no numéricos y la temperatura', () => {
    const r = validaTira({ legible: true, valores: { ph: 14, nitratos: '20', temperatura: 25, amoniaco: 1 } });
    expect(r.valores).toEqual({ amoniaco: 1 });
  });
  it('ilegible o basura → no legible', () => {
    expect(validaTira({ legible: false, valores: { ph: 7 } })).toEqual({ legible: false, valores: {} });
    expect(validaTira(null)).toEqual({ legible: false, valores: {} });
    expect(validaTira({ legible: true, valores: {} }).legible).toBe(false);
  });
  it('el prompt pide null ante la duda', () => {
    expect(construyePromptTira()).toContain('null');
  });
  it('solo se guardan los confirmados', () => {
    expect(valoresAGuardar({ ph: 7, nitratos: 20 }, ['ph'])).toEqual({ ph: 7 });
  });
});

describe('álbum', () => {
  it('agrupa por mes, recientes primero', () => {
    const fs = [crearFoto(new Date(2026, 10, 3).getTime()), crearFoto(new Date(2026, 11, 1).getTime()), crearFoto(new Date(2026, 11, 9).getTime())];
    const g = agrupaPorMes(fs);
    expect(g.map((x) => x.titulo)).toEqual(['diciembre 2026', 'noviembre 2026']);
    expect(g[0].fotos[0].fecha).toBeGreaterThan(g[0].fotos[1].fecha);
  });
  it('limpia datos corruptos y se conserva al guardar/leer', () => {
    expect(limpiaFotos([{ id: 'a', fecha: 1, nota: 'x' }, { id: 3 }, null])).toHaveLength(1);
    const a = crearAcuario('T');
    a.fotos = [crearFoto(ahora, 'hola')];
    const back = leerGuardado(serializar({ version: 1, activoId: a.id, acuarios: [a] }));
    expect(back?.acuarios[0].fotos).toEqual(a.fotos);
    expect(leerGuardado(JSON.stringify({ acuarios: [{ id: 'z' }] }))?.acuarios[0].fotos).toEqual([]);
  });
});

describe('widget', () => {
  it('próxima tarea y últimos parámetros', () => {
    const a = crearAcuario('Sala');
    a.recordatorios = [crearRecordatorio('filtro', ahora), { ...crearRecordatorio('agua', ahora), proxima: ahora - 1000 }];
    a.registros = [
      { id: '1', fecha: ahora - 5 * 86_400_000, valores: { ph: 6.8, nitratos: 10 } },
      { id: '2', fecha: ahora - 86_400_000, valores: { ph: 7.1 } },
    ];
    const d = datosWidget(a, ahora);
    expect(d.proximaTarea?.titulo).toBe('Cambio de agua');
    expect(d.proximaTarea?.vencida).toBe(true);
    expect(d.parametros.find((p) => p.id === 'ph')?.valor).toBe('7.1');
    expect(d.parametros.find((p) => p.id === 'nitratos')?.valor).toBe('10 mg/L');
  });
  it('sin datos no inventa nada', () => {
    const d = datosWidget(crearAcuario('Vacío'), ahora);
    expect(d.proximaTarea).toBeNull();
    expect(d.parametros).toEqual([]);
    expect(d.medidoEn).toBeNull();
  });
});

describe('exportar', () => {
  it('escapa HTML en el informe', () => {
    const a = crearAcuario('<script>alert(1)</script>');
    expect(informeHtml(a, ahora)).not.toContain('<script>alert');
    expect(informeHtml(a, ahora)).toContain('&lt;script&gt;');
  });
  it('el resumen incluye mediciones', () => {
    const a = crearAcuario('Sala');
    a.registros = [{ id: '1', fecha: ahora, valores: { ph: 7.2 } }];
    expect(resumenTexto(a, ahora)).toContain('pH 7.2');
  });
});

describe('álbum: filtros, edición y comparar', () => {
  const ahora = new Date(2026, 11, 10).getTime();
  const dia = 86_400_000;
  const a = { ...crearFoto(ahora - 100 * dia, 'filtro nuevo'), titulo: 'Tras limpieza' };
  const b = crearFoto(ahora - 10 * dia, 'brotes');
  const c = crearFoto(ahora - 1 * dia);
  const todas = [a, b, c];
  it('ordena y filtra por rango', () => {
    expect(filtraFotos(todas, FILTRO_INICIAL, ahora).map((f) => f.id)).toEqual([c.id, b.id, a.id]);
    expect(filtraFotos(todas, { ...FILTRO_INICIAL, orden: 'antiguas' }, ahora)[0].id).toBe(a.id);
    expect(filtraFotos(todas, { ...FILTRO_INICIAL, rango: '30d' }, ahora)).toHaveLength(2);
    expect(filtraFotos(todas, { ...FILTRO_INICIAL, rango: 'anio' }, ahora)).toHaveLength(3);
  });
  it('busca en título y nota sin modificar la lista', () => {
    expect(filtraFotos(todas, { ...FILTRO_INICIAL, texto: 'LIMPIEZA' }, ahora)).toEqual([a]);
    expect(filtraFotos(todas, { ...FILTRO_INICIAL, texto: 'brot' }, ahora)).toEqual([b]);
    expect(todas.map((f) => f.id)).toEqual([a.id, b.id, c.id]);
  });
  it('edita título y nota con límites, y los limpia al leer', () => {
    const e = editaFoto(c, '  Nuevo  ', 'x'.repeat(500));
    expect(e.titulo).toBe('Nuevo');
    expect(e.nota).toHaveLength(140);
    expect(editaFoto(e, '', '').titulo).toBeUndefined();
    expect(limpiaFotos([e])[0].titulo).toBe('Nuevo');
  });
  it('compara dos fotos sin importar el orden', () => {
    const p = parejaComparar(c, a);
    expect(p.antes.id).toBe(a.id);
    expect(p.despues.id).toBe(c.id);
    expect(p.dias).toBe(99);
  });
});
