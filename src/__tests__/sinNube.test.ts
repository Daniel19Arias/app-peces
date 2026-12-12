import * as fs from 'fs';
import * as path from 'path';
import { construirFaq, GUIAS } from '../data/ayuda';
import { setIdiomaActual, txAhora } from '../i18n/strings';

const RAIZ = path.resolve(__dirname, '..', '..');
const leer = (f: string) => fs.readFileSync(path.join(RAIZ, f), 'utf8');

describe('modo sin nube (sin variables de Supabase)', () => {
  const cargar = (url?: string, key?: string) => {
    const antes = { ...process.env };
    delete process.env.EXPO_PUBLIC_SUPABASE_URL; delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    if (url) process.env.EXPO_PUBLIC_SUPABASE_URL = url;
    if (key) process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = key;
    let m: typeof import('../config');
    jest.isolateModules(() => { m = require('../config'); });
    process.env = antes;
    return m!;
  };

  it('el interruptor está apagado sin variables o con solo una', () => {
    expect(cargar().nubeActiva()).toBe(false);
    expect(cargar('https://x.supabase.co').nubeActiva()).toBe(false);
  });
  it('se enciende al definir URL y clave', () => {
    expect(cargar('https://x.supabase.co/', 'k').nubeActiva()).toBe(true);
  });

  it('la pantalla del acuario oculta cuenta y comunidad tras el interruptor', () => {
    const t = leer('src/screens/TankScreen.tsx');
    expect(t).toMatch(/NUBE && <ComunidadCard/);
    expect(t).toMatch(/NUBE && <CuentaCard/);
  });

  it('la ayuda sin nube no menciona cuenta, nube ni comunidad', () => {
    const textos = construirFaq(false).flatMap((f) => [f.p, f.r]);
    expect(textos.join(' ')).not.toMatch(/nube|crea una cuenta|comunidad|sincroniza sola/i);
    expect(GUIAS.acuario.pasos.join(' ')).not.toMatch(/nube/i); // el entorno de test no define Supabase
  });
  it('la ayuda con nube sí habla de la cuenta', () => {
    expect(construirFaq(true).map((f) => f.r).join(' ')).toMatch(/cuenta/);
  });
  it('los textos nuevos están en inglés', () => {
    setIdiomaActual('en');
    for (const f of construirFaq(false)) {
      expect(txAhora(f.p)).not.toMatch(/[¿¡]|[áéíóú]/);
      expect(txAhora(f.r)).not.toMatch(/[¿¡]|[áéíóú]/);
    }
    setIdiomaActual('es');
  });
});
