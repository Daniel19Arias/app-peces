import { systemInsets, NAV_BAR_FALLBACK } from '../logic/insets';

const base = { android: true, insetTop: 0, insetBottom: 0, statusBarHeight: 24, gapBottom: null };
describe('systemInsets', () => {
  it('Android con insets 0 usa la altura de la barra de estado y reserva la navegación', () => {
    expect(systemInsets(base)).toEqual({ top: 24, bottom: NAV_BAR_FALLBACK });
  });
  it('respeta insets reales', () => {
    expect(systemInsets({ ...base, insetTop: 40, insetBottom: 34 })).toEqual({ top: 40, bottom: 34 });
  });
  it('no reserva si ya hay hueco medido bajo el contenido', () => {
    expect(systemInsets({ ...base, gapBottom: 48 }).bottom).toBe(0);
  });
  it('fuera de Android devuelve los insets tal cual', () => {
    expect(systemInsets({ ...base, android: false, insetTop: 47, insetBottom: 34, statusBarHeight: 0 })).toEqual({ top: 47, bottom: 34 });
  });
});
