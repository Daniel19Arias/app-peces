import { IDS_FOTO, construyePromptDiagnostico, enlazaDiagnostico, validaDiagnostico, CONFIANZA_MIN_DIAG } from '../logic/photoDiagnosis';
import { PROBLEMAS } from '../logic/diagnosis';
import { PROBLEMAS_EN } from '../i18n/strings';

describe('validaDiagnostico', () => {
  it('acepta una enfermedad con confianza suficiente, ordena y recorta a 3', () => {
    const r = validaDiagnostico({ estado: 'enfermo', candidatas: [
      { id: 'terciopelo', confianza: 20 }, { id: 'punto-blanco', confianza: 70 }, { id: 'hongos', confianza: 15 }, { id: 'ojos-saltones', confianza: 16 }, { id: 'hidropesia', confianza: 17 },
    ] });
    expect(r.estado).toBe('enfermo');
    expect(r.candidatas.map((c) => c.id)).toEqual(['punto-blanco', 'terciopelo', 'hidropesia']);
  });
  it('responde «no seguro» si la mejor no llega al mínimo', () => {
    expect(validaDiagnostico({ estado: 'enfermo', candidatas: [{ id: 'hongos', confianza: CONFIANZA_MIN_DIAG - 1 }] })).toEqual({ estado: 'no_seguro', candidatas: [] });
  });
  it('descarta ids inventados y duplicados', () => {
    expect(validaDiagnostico({ estado: 'enfermo', candidatas: [{ id: 'peste-inventada', confianza: 99 }] }).estado).toBe('no_seguro');
    const r = validaDiagnostico({ estado: 'enfermo', candidatas: [{ id: 'hongos', confianza: 80 }, { id: 'hongos', confianza: 60 }] });
    expect(r.candidatas).toHaveLength(1);
  });
  it('basura o formato raro → no seguro; «sano» se respeta', () => {
    for (const x of [null, 'x', {}, { estado: 'enfermo' }, { estado: 'quien-sabe', candidatas: [] }, { estado: 'enfermo', candidatas: [{ id: 'hongos', confianza: 'alta' }] }])
      expect(validaDiagnostico(x).estado).toBe('no_seguro');
    expect(validaDiagnostico({ estado: 'sano' })).toEqual({ estado: 'sano', candidatas: [] });
  });
  it('acota la confianza a 0–100', () => {
    expect(validaDiagnostico({ estado: 'enfermo', candidatas: [{ id: 'hongos', confianza: 400 }] }).candidatas[0].confianza).toBe(100);
  });
});

describe('fichas', () => {
  it('todos los ids de foto existen en PROBLEMAS y tienen tratamiento en inglés', () => {
    for (const id of IDS_FOTO) {
      const p = PROBLEMAS.find((x) => x.id === id);
      expect(p).toBeDefined();
      const en = PROBLEMAS_EN[id];
      expect(en.hacer).toHaveLength(p!.hacer.length);
      expect(en.causas).toHaveLength(p!.causas.length);
      expect(Boolean(en.veterinario)).toBe(Boolean(p!.veterinario));
    }
  });
  it('enlaza candidatas con su tratamiento y su nivel', () => {
    const r = enlazaDiagnostico([{ id: 'punto-blanco', confianza: 80 }]);
    expect(r[0].problema.hacer.length).toBeGreaterThan(0);
    expect(r[0].nivel).toBe('alta');
  });
  it('el prompt lista los ids y pide «no_seguro» ante la duda', () => {
    const p = construyePromptDiagnostico();
    for (const id of IDS_FOTO) expect(p).toContain(`"${id}"`);
    expect(p).toContain('no_seguro');
  });
});
