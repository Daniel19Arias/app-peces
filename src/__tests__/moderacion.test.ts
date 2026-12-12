import { crearApiSupabase, filtraBloqueados, MOTIVOS_DENUNCIA } from '../logic';
import type { PublicacionComunidad, SesionNube } from '../logic';

const sesion: SesionNube = { url: 'https://x.supabase.co', anonKey: 'anon', token: 'tok', userId: 'yo' };
const acuario = { nombre: 'A', tipo: 'dulce' as const, litros: 60, temperatura: 25, ph: 7, gh: 8, peces: [], plantas: [], mapa: [] };
const pub = (id: string, owner: string): PublicacionComunidad => ({ id, owner, autor: owner, acuario, likes: 0, fecha: '' });

function falso(respuesta: unknown = []) {
  const llamadas: { url: string; init: any }[] = [];
  const f = async (url: string, init?: any) => { llamadas.push({ url, init }); return { ok: true, status: 200, json: async () => respuesta }; };
  return { f, llamadas };
}

describe('moderación de la comunidad', () => {
  it('oculta lo de usuarios bloqueados pero nunca lo propio', () => {
    const l = [pub('1', 'a'), pub('2', 'b'), pub('3', 'yo')];
    expect(filtraBloqueados(l, ['a', 'yo'], 'yo').map((p) => p.id)).toEqual(['2', '3']);
  });
  it('denuncia con motivo válido y detalle recortado', async () => {
    const { f, llamadas } = falso();
    await crearApiSupabase(sesion, f).denunciar('t1', 'spam', 'x'.repeat(900));
    const c = llamadas[0];
    expect(c.url).toBe('https://x.supabase.co/rest/v1/reports');
    expect(c.init.method).toBe('POST');
    const body = JSON.parse(c.init.body);
    expect(body).toMatchObject({ tank_id: 't1', reason: 'spam' });
    expect(body.details).toHaveLength(500);
  });
  it('rechaza motivos desconocidos', async () => {
    await expect(crearApiSupabase(sesion, falso().f).denunciar('t1', 'raro' as never)).rejects.toThrow();
    expect(MOTIVOS_DENUNCIA).toContain('ofensivo');
  });
  it('bloquea, desbloquea y lista; no deja bloquearse a uno mismo', async () => {
    const { f, llamadas } = falso([{ blocked: 'a' }]);
    const api = crearApiSupabase(sesion, f);
    await api.bloquear('a');
    expect(JSON.parse(llamadas[0].init.body)).toEqual({ blocked: 'a' });
    await api.desbloquear('a');
    expect(llamadas[1].url).toContain('blocked_users?blocker=eq.yo&blocked=eq.a');
    expect(llamadas[1].init.method).toBe('DELETE');
    expect(await api.misBloqueados()).toEqual(['a']);
    await expect(api.bloquear('yo')).rejects.toThrow();
  });
});
