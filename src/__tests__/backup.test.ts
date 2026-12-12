import { crearAcuario, crearCopia, leerCopia, mezclaCopia, nombreArchivoCopia, resumenCopia, ERRORES_COPIA, FORMATO_COPIA } from '../logic';
import type { Saved } from '../logic';

const FOTO = 'data:image/jpeg;base64,AAAA';

function ejemplo(): Saved {
  const a = crearAcuario('Salón');
  a.peces = [{ speciesId: 'neon', cantidad: 6 }];
  a.plantas = ['anubias'];
  a.registros = [{ id: 'r1', fecha: 1000, valores: { ph: 7.1 } }];
  a.fotos = [{ id: 'f1', fecha: 5, nota: 'hola' }, { id: 'f2', fecha: 6, nota: '' }];
  a.hechos = [{ id: 'h1', recordatorioId: 'x', titulo: 'Cambio de agua', fecha: 9 } as any];
  a.compras = [{ id: 'c1', nombre: 'Filtro', precio: 20, comprado: false } as any];
  return { version: 1, activoId: a.id, acuarios: [a] };
}

describe('copia de seguridad', () => {
  it('exporta e importa sin perder datos (acuarios, diario, fotos, listas)', () => {
    const s = ejemplo();
    const r = leerCopia(crearCopia(s, { f1: FOTO, f2: FOTO, otra: FOTO }, 123));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.saved.acuarios[0].nombre).toBe('Salón');
    expect(r.saved.acuarios[0].peces).toEqual([{ speciesId: 'neon', cantidad: 6 }]);
    expect(r.saved.acuarios[0].registros).toHaveLength(1);
    expect(r.saved.acuarios[0].hechos).toHaveLength(s.acuarios[0].hechos.length);
    expect(r.saved.acuarios[0].compras).toHaveLength(s.acuarios[0].compras.length);
    expect(Object.keys(r.fotos).sort()).toEqual(['f1', 'f2']); // «otra» no la usa nadie: no se exporta
    expect(r.exportado).toBe(123);
    expect(r.descartadas).toBe(0);
    expect(resumenCopia(r.saved, r.fotos)).toMatchObject({ acuarios: 1, peces: 6, plantas: 1, registros: 1, fotos: 2 });
  });

  it('rechaza archivos que no son una copia, sin lanzar', () => {
    expect(leerCopia('')).toEqual({ ok: false, error: ERRORES_COPIA.vacio });
    expect(leerCopia(null)).toEqual({ ok: false, error: ERRORES_COPIA.vacio });
    expect(leerCopia('{no json')).toEqual({ ok: false, error: ERRORES_COPIA.json });
    expect(leerCopia('[1,2]')).toEqual({ ok: false, error: ERRORES_COPIA.noEsCopia });
    expect(leerCopia('null')).toEqual({ ok: false, error: ERRORES_COPIA.noEsCopia });
    expect(leerCopia(JSON.stringify({ app: 'otra', formato: 1, saved: ejemplo() }))).toEqual({ ok: false, error: ERRORES_COPIA.noEsCopia });
    expect(leerCopia(JSON.stringify({ app: 'app-peces', saved: ejemplo() }))).toEqual({ ok: false, error: ERRORES_COPIA.noEsCopia });
    // Un guardado normal de la app (sin envoltorio) tampoco vale
    expect(leerCopia(JSON.stringify(ejemplo()))).toEqual({ ok: false, error: ERRORES_COPIA.noEsCopia });
  });

  it('rechaza una copia de un formato más nuevo y una sin acuarios válidos', () => {
    const c = JSON.parse(crearCopia(ejemplo(), {}, 1));
    expect(leerCopia(JSON.stringify({ ...c, formato: FORMATO_COPIA + 1 }))).toEqual({ ok: false, error: ERRORES_COPIA.version });
    expect(leerCopia(JSON.stringify({ ...c, saved: { version: 1, activoId: 'x', acuarios: [{ basura: true }] } }))).toEqual({ ok: false, error: ERRORES_COPIA.sinAcuarios });
  });

  it('sanea datos manipulados y descarta fotos que no son imágenes', () => {
    const c = JSON.parse(crearCopia(ejemplo(), { f1: FOTO, f2: FOTO }, 1));
    c.saved.acuarios[0].litros = 'mucho';
    c.saved.acuarios[0].peces.push({ speciesId: 5 });
    c.fotos.f1 = 'javascript:alert(1)';
    delete c.fotos.f2;
    const r = leerCopia(JSON.stringify(c));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.saved.acuarios[0].litros).toBe(60);
    expect(r.saved.acuarios[0].peces).toHaveLength(1);
    expect(r.fotos).toEqual({});
    expect(r.descartadas).toBe(2);
  });

  it('no deja pasar fotos demasiado grandes al exportar', () => {
    const grande = 'data:image/png;base64,' + 'A'.repeat(1_600_000);
    expect(JSON.parse(crearCopia(ejemplo(), { f1: grande, f2: FOTO }, 1)).fotos).toEqual({ f2: FOTO });
  });

  it('«añadir» conserva lo que ya hay y suma lo de la copia', () => {
    const actual = ejemplo();
    const otro = crearAcuario('Oficina');
    const copia: Saved = { version: 1, activoId: otro.id, acuarios: [otro, { ...actual.acuarios[0], nombre: 'Salón (copia)', registros: [] }] };
    const m = mezclaCopia(actual, copia);
    expect(m.acuarios.map((a) => a.nombre).sort()).toEqual(['Oficina', 'Salón (copia)']);
    // el diario del móvil no se pierde aunque la copia no lo tenga
    expect(m.acuarios.find((a) => a.id === actual.acuarios[0].id)!.registros).toHaveLength(1);
    expect(m.activoId).toBe(otro.id);
  });

  it('nombre del archivo con la fecha', () => {
    expect(nombreArchivoCopia(new Date(2026, 11, 2, 10).getTime())).toBe('peces-copia-2026-12-02.json');
  });
});
