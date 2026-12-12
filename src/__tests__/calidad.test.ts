import { EN_TEXTOS } from '../i18n/en';
import { setIdiomaActual, tx } from '../i18n/strings';

describe('textos con número (plurales)', () => {
  it('tienen traducción al inglés con {n}', () => {
    for (const k of ['{n} seleccionada', '{n} seleccionadas', 'Borrar {n} foto', 'Borrar {n} fotos', 'Buscar entre {n} plantas…', 'Anónimo']) {
      expect(EN_TEXTOS[k]).toBeTruthy();
    }
    expect(tx('en', '{n} seleccionadas', { n: 3 })).toBe('3 selected');
    expect(tx('en', 'Buscar entre {n} plantas…', { n: 12 })).toBe('Search 12 plants…');
  });
});

describe('cloud: sesión de comunidad sin red', () => {
  it('devuelve null en vez de lanzar si la sesión falla', async () => {
    jest.resetModules();
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://x.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'k';
    jest.doMock('@react-native-async-storage/async-storage', () => ({
      getItem: async () => JSON.stringify({ access: 'a', refresh: 'r', expira: 1, userId: 'u', email: 'a@b.c' }),
      setItem: async () => {}, removeItem: async () => {},
    }));
    (global as any).fetch = jest.fn().mockRejectedValue(new Error('offline'));
    setIdiomaActual('es');
    const { sesionParaComunidad } = require('../cloud');
    await expect(sesionParaComunidad()).resolves.toBeNull();
  });
});
