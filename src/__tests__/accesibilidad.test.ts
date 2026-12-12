import { AJUSTES_POR_DEFECTO, contraste, escalar, escalarEstilo, esOscuro, factorTexto, leerAjustes, TAMANOS_TEXTO } from '../logic/accesibilidad';
import { DARK, LIGHT } from '../paletas';
import { FAQ, GUIAS, ORDEN_AYUDA } from '../data/ayuda';
import { EN_TEXTOS } from '../i18n/en';

describe('tema', () => {
  it('automático sigue al sistema y los modos manuales mandan', () => {
    expect(esOscuro('auto', true)).toBe(true);
    expect(esOscuro('auto', false)).toBe(false);
    expect(esOscuro('claro', true)).toBe(false);
    expect(esOscuro('oscuro', false)).toBe(true);
  });
  it('lee ajustes guardados y ignora valores raros', () => {
    expect(leerAjustes(null)).toEqual(AJUSTES_POR_DEFECTO);
    expect(leerAjustes('no es json')).toEqual(AJUSTES_POR_DEFECTO);
    expect(leerAjustes(JSON.stringify({ tema: 'oscuro', texto: 'grande' }))).toEqual({ tema: 'oscuro', texto: 'grande' });
    expect(leerAjustes(JSON.stringify({ tema: 'rosa', texto: 99 }))).toEqual(AJUSTES_POR_DEFECTO);
  });
});

describe('tamaño de letra', () => {
  it('los factores crecen y normal no cambia nada', () => {
    const f = TAMANOS_TEXTO.map(factorTexto);
    expect(f[0]).toBe(1);
    expect([...f].sort((a, b) => a - b)).toEqual(f);
  });
  it('escala fontSize y lineHeight y deja el resto igual', () => {
    expect(escalar(20, 1.3)).toBe(26);
    expect(escalarEstilo({ fontSize: 16, lineHeight: 20, padding: 8, color: 'red' }, 1.3)).toEqual({ fontSize: 21, lineHeight: 26, padding: 8, color: 'red' });
    const e = { fontSize: 12 };
    expect(escalarEstilo(e, 1)).toBe(e);
  });
});

describe('contraste de las paletas (WCAG AA, 4.5:1)', () => {
  it('calcula bien el ratio', () => {
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
    expect(contraste('#777777', '#777777')).toBeCloseTo(1, 5);
  });
  for (const [nombre, p] of [['claro', LIGHT], ['oscuro', DARK]] as const) {
    it(`paleta ${nombre}`, () => {
      const pares: [string, string, string][] = [
        ['texto/fondo', p.text, p.bg], ['texto/tarjeta', p.text, p.surface],
        ['apagado/fondo', p.muted, p.bg], ['apagado/tarjeta', p.muted, p.surface], ['apagado/tarjeta2', p.muted, p.surfaceAlt], ['apagado/suave', p.muted, p.primarySoft],
        ['botón', p.onPrimary, p.primary], ['primario/tarjeta', p.primary, p.surface], ['primario/suave', p.primary, p.primarySoft], ['primario/fondo', p.primary, p.bg],
        ['cabecera', p.onHeader, p.header],
        ['ok', p.ok.fg, p.ok.bg], ['aviso', p.aviso.fg, p.aviso.bg], ['incompatible', p.incompatible.fg, p.incompatible.bg],
      ];
      for (const [n, a, b] of pares) expect([n, contraste(a, b) >= 4.5]).toEqual([n, true]);
    });
  }
});

describe('ayuda', () => {
  it('hay guía para cada pantalla y preguntas frecuentes, todo traducido', () => {
    expect(ORDEN_AYUDA.length).toBe(5);
    expect(FAQ.length).toBeGreaterThanOrEqual(5);
    const textos = [...ORDEN_AYUDA.flatMap((k) => [GUIAS[k].titulo, ...GUIAS[k].pasos]), ...FAQ.flatMap((f) => [f.p, f.r])];
    for (const k of ORDEN_AYUDA) expect(GUIAS[k].pasos.length).toBeGreaterThan(0);
    expect(textos.filter((t) => !EN_TEXTOS[t])).toEqual([]);
  });
});
