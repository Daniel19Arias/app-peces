import { SPECIES } from '../data/species';
import { PLANTS } from '../data/plants';
import { aCompartido, crearAcuario, crearApiSupabase, densidad, estadoMapa, importarCompartido, leerGuardado, moverColocado, serializar, sincronizarMapa, validaCompartido } from '../logic';
import type { SesionNube } from '../logic';

const tankDe = (litros: number, peces: { speciesId: string; cantidad: number }[]) => ({ litros, agua: { temperatura: 25, ph: 7, gh: 8 }, peces });
const sesion: SesionNube = { url: 'https://x.supabase.co/', anonKey: 'k', token: 't', userId: 'u1', nombre: 'Dani' };

describe('mapa', () => {
  const dulce = SPECIES.filter((s) => (s.agua ?? 'dulce') === 'dulce');
  it('sincroniza: añade, conserva posiciones y quita lo que sobra', () => {
    const a = dulce[0].id, b = dulce[1].id;
    let m = sincronizarMapa([], [{ speciesId: a, cantidad: 3 }, { speciesId: b, cantidad: 1 }], [PLANTS[0].id]);
    expect(m).toHaveLength(3);
    m = moverColocado(m, `pez:${a}`, 2, -1); // se limita a 0..1
    expect(m.find((c) => c.ref === a)).toMatchObject({ x: 1, y: 0 });
    const m2 = sincronizarMapa(m, [{ speciesId: a, cantidad: 3 }], []);
    expect(m2).toEqual([m.find((c) => c.ref === a)]);
  });
  it('densidad por niveles', () => {
    const s = dulce[0];
    const necesarios = s.tallaAdultaCm * 1.5;
    expect(densidad(tankDe(necesarios * 4, [{ speciesId: s.id, cantidad: 1 }])).nivel).toBe('holgado');
    expect(densidad(tankDe(necesarios * 0.5, [{ speciesId: s.id, cantidad: 1 }])).nivel).toBe('sobrepoblado');
    expect(densidad(tankDe(100, [])).ocupacion).toBe(0);
  });
  it('marca incompatibilidades y avisa si están cerca', () => {
    const par = dulce.flatMap((a) => dulce.map((b) => [a, b] as const)).find(([a, b]) => a.id !== b.id && a.depredador && b.tallaAdultaCm * 2.5 <= a.tallaAdultaCm);
    expect(par).toBeDefined();
    const [a, b] = par!;
    const t = tankDe(1000, [{ speciesId: a.id, cantidad: 1 }, { speciesId: b.id, cantidad: 1 }]);
    const cerca = [{ id: `pez:${a.id}`, tipo: 'pez' as const, ref: a.id, x: 0.5, y: 0.5 }, { id: `pez:${b.id}`, tipo: 'pez' as const, ref: b.id, x: 0.55, y: 0.5 }];
    const e = estadoMapa(cerca, t);
    expect(e[cerca[1].id].severity).toBe('incompatible');
    expect(e[cerca[1].id].cerca).toEqual([cerca[0].id]);
    const lejos = estadoMapa([cerca[0], { ...cerca[1], x: 0.95, y: 0.95 }], t);
    expect(lejos[cerca[1].id].cerca).toEqual([]);
  });
  it('el mapa se guarda y se lee, y un mapa corrupto se limpia', () => {
    const ac = crearAcuario('Test');
    ac.mapa = [{ id: 'pez:x', tipo: 'pez', ref: 'x', x: 0.3, y: 0.7 }];
    const leido = leerGuardado(serializar({ version: 1, activoId: ac.id, acuarios: [ac] }));
    expect(leido!.acuarios[0].mapa).toEqual(ac.mapa);
    const sucio = leerGuardado(JSON.stringify({ acuarios: [{ id: 'a', mapa: [{ id: 1 }, { id: 'p', tipo: 'pez', ref: 'r', x: 9, y: 'no' }] }] }));
    expect(sucio!.acuarios[0].mapa).toEqual([{ id: 'p', tipo: 'pez', ref: 'r', x: 1, y: 0.5 }]);
  });
  it('un acuario antiguo sin mapa se lee con mapa vacío', () => {
    expect(leerGuardado(JSON.stringify({ acuarios: [{ id: 'a' }] }))!.acuarios[0].mapa).toEqual([]);
  });
});

describe('comunidad', () => {
  it('compartir no incluye diario, fotos ni avisos', () => {
    const ac = crearAcuario('Mío');
    ac.registros = [{ id: 'r', fecha: 1, valores: { ph: 7 } }];
    const c = aCompartido(ac);
    expect(Object.keys(c).sort()).toEqual(['gh', 'litros', 'mapa', 'nombre', 'peces', 'ph', 'plantas', 'temperatura', 'tipo']);
  });
  it('valida lo recibido: descarta lo desconocido y limita valores', () => {
    const id = SPECIES.find((s) => (s.agua ?? 'dulce') === 'dulce')!.id;
    const v = validaCompartido({ nombre: ' Hola ', tipo: 'dulce', litros: -5, ph: 99, peces: [{ speciesId: id, cantidad: 999 }, { speciesId: 'nada', cantidad: 1 }, null], plantas: [PLANTS[0].id, 'zzz'], mapa: [{ tipo: 'pez', ref: id, x: 5, y: 0.2 }, { tipo: 'pez', ref: 'nada', x: 0, y: 0 }] });
    expect(v).toMatchObject({ nombre: 'Hola', litros: 1, ph: 10, plantas: [PLANTS[0].id] });
    expect(v!.peces).toEqual([{ speciesId: id, cantidad: 50 }]);
    expect(v!.mapa).toEqual([{ id: `pez:${id}`, tipo: 'pez', ref: id, x: 1, y: 0.2 }]);
    expect(validaCompartido({ nombre: '' })).toBeNull();
    expect(validaCompartido(null)).toBeNull();
  });
  it('importar crea un acuario nuevo con id distinto y sin diario', () => {
    const c = validaCompartido({ nombre: 'Genial', tipo: 'dulce', litros: 120 })!;
    const a = importarCompartido(c);
    expect(a.nombre).toContain('Genial');
    expect(a.registros).toEqual([]);
    expect(a.litros).toBe(120);
  });
  it('cliente: publica con upsert y cabeceras, y descarta filas inválidas al listar', async () => {
    const llamadas: { url: string; init: any }[] = [];
    const f = async (url: string, init?: any) => {
      llamadas.push({ url, init });
      return { ok: true, status: 200, json: async () => [{ id: 'a1', owner: 'u2', owner_name: 'Eva', data: { nombre: 'Bonito', litros: 50 }, likes_count: 3, created_at: '2026-01-01' }, { id: 'a2', data: 'basura' }] };
    };
    const api = crearApiSupabase(sesion, f);
    const l = await api.listar();
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ id: 'a1', autor: 'Eva', likes: 3 });
    await api.publicar('loc1', validaCompartido({ nombre: 'N' })!);
    const pub = llamadas[1];
    expect(pub.url).toBe('https://x.supabase.co/rest/v1/shared_tanks?on_conflict=owner,local_id');
    expect(pub.init.headers).toMatchObject({ apikey: 'k', Authorization: 'Bearer t', Prefer: expect.stringContaining('merge-duplicates') });
    expect(JSON.parse(pub.init.body)).toMatchObject({ local_id: 'loc1', owner_name: 'Dani' });
  });
  it('cliente: un error del servidor se propaga', async () => {
    const api = crearApiSupabase(sesion, async () => ({ ok: false, status: 401, json: async () => ({}) }));
    await expect(api.listar()).rejects.toThrow('401');
  });
});
