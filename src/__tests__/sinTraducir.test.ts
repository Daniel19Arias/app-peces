import * as fs from 'fs';
import * as path from 'path';
import { SPECIES } from '../data/species';
import { PLANTS } from '../data/plants';
import { EN_TEXTOS } from '../i18n/en';
import { ESPECIES_EN, PLANTAS_EN } from '../i18n/en/fichas';
import { nom, notasDe, revisarDe } from '../i18n/datos';
import { setIdiomaActual, tx, txAhora } from '../i18n/strings';

/**
 * Detecta textos sin traducir. La frase en español es la clave: todo lo que pasa por
 * `tx('…')`, `txAhora('…')` o `T('…')` tiene que tener su versión en inglés en src/i18n/en/.
 */
const RAIZ = path.resolve(__dirname, '..', '..');

function archivos(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['__tests__', 'node_modules', 'en'].includes(e.name)) continue;
      archivos(p, out);
    } else if (/\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
}
const FUENTES = [...archivos(path.join(RAIZ, 'src')), path.join(RAIZ, 'App.tsx')].filter((f) => !f.endsWith(path.join('i18n', 'strings.ts')));

/** Frases literales pasadas a tx / txAhora / T (la primera cadena del argumento). */
function frases(src: string): string[] {
  const out: string[] = [];
  const re = /(?<![\w.])(?:tx|txAhora|T)\(\s*(?:(')((?:[^'\\\n]|\\.)*)'|(")((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`)/g;
  for (const m of src.matchAll(re)) {
    const raw = m[2] ?? m[4] ?? m[5] ?? '';
    out.push(raw.replace(/\\(['"`\\])/g, '$1').replace(/\\n/g, '\n'));
  }
  return out;
}
const marcas = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort().join();

describe('traducciones ES → EN', () => {
  const usadas = new Map<string, string>();
  for (const f of FUENTES) for (const fr of frases(fs.readFileSync(f, 'utf8'))) if (!usadas.has(fr)) usadas.set(fr, path.relative(RAIZ, f));

  it('encuentra frases marcadas en el código (el test funciona)', () => {
    expect(usadas.size).toBeGreaterThan(300);
  });

  it('cada frase marcada con tx/txAhora/T tiene traducción al inglés', () => {
    const faltan = [...usadas].filter(([fr]) => EN_TEXTOS[fr] === undefined && /[A-Za-zÁ-ú]{3}/.test(fr)).map(([fr, f]) => `${f}: ${fr}`);
    expect(faltan).toEqual([]);
  });

  it('la traducción conserva los mismos {marcadores} y no está vacía', () => {
    const mal = Object.entries(EN_TEXTOS).filter(([es, en]) => !en.trim() || marcas(es) !== marcas(en)).map(([es]) => es);
    expect(mal).toEqual([]);
  });

  it('no sobran traducciones de frases que ya no existen en el código', () => {
    // Una clave cuenta como usada si aparece como literal en cualquier fuente (algunas se pasan por variables).
    const todo = [...FUENTES, ...archivos(path.join(RAIZ, 'api'))].map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    const sobran = Object.keys(EN_TEXTOS).filter((k) => !usadas.has(k) && !todo.includes(k) && !todo.includes(k.replace(/'/g, "\\'")));
    expect(sobran).toEqual([]);
  });

  it('la lógica y los textos de pantalla nunca dejan JSX con texto en español sin tx()', () => {
    const sueltos: string[] = [];
    const SP = /[áéíóúñ¿¡]|\b(el|la|los|las|de|del|que|con|para|tu|tus|no|si|un|una|por|se|es|en|mi|al|sin|más|hay|ya)\b/i;
    for (const f of FUENTES.filter((x) => /(screens|components)/.test(x) || x.endsWith('App.tsx'))) {
      const src = fs.readFileSync(f, 'utf8');
      // Texto JSX suelto entre etiquetas: >Texto en español<
      for (const m of src.matchAll(/(?<![=\-\w])>([^<>{}\n=;&|]*[A-Za-zÁ-ú]{3}[^<>{}\n=;&|]*)<(?=\/|[A-Za-z])/g)) {
        const t = m[1].trim();
        if (t && SP.test(t) && !/^[\w.\-]+$/.test(t)) sueltos.push(`${path.relative(RAIZ, f)}: ${t}`);
      }
      // Atributos de texto con cadena literal en español: label="Texto"
      for (const m of src.matchAll(/\b(?:label|title|placeholder|accessibilityLabel|hint|subtitle)="([^"{}\n]*[A-Za-zÁ-ú]{3}[^"{}\n]*)"/g)) {
        if (SP.test(m[1])) sueltos.push(`${path.relative(RAIZ, f)}: ${m[1]}`);
      }
    }
    expect(sueltos).toEqual([]);
  });
});

describe('fichas de especies y plantas', () => {
  it('cada especie y planta tiene nombre y notas en inglés', () => {
    expect(SPECIES.filter((s) => !ESPECIES_EN[s.id]).map((s) => s.id)).toEqual([]);
    expect(PLANTS.filter((p) => !PLANTAS_EN[p.id]).map((p) => p.id)).toEqual([]);
  });
  it('cada «revisar» tiene traducción', () => {
    const sin = [...SPECIES, ...PLANTS].filter((x) => x.revisar && EN_TEXTOS[x.revisar] === undefined).map((x) => x.id);
    expect(sin).toEqual([]);
  });
  it('el nombre y las notas cambian con el idioma y vuelven al español', () => {
    const sp = SPECIES[0];
    setIdiomaActual('en');
    expect(nom(sp)).toBe(ESPECIES_EN[sp.id].n);
    expect(notasDe(sp)).toBe(ESPECIES_EN[sp.id].t);
    if (sp.revisar) expect(revisarDe(sp)).toBe(EN_TEXTOS[sp.revisar]);
    setIdiomaActual('es');
    expect(nom(sp)).toBe(sp.nombreComun);
    expect(notasDe(sp)).toBe(sp.notas);
  });
});

describe('cambio de idioma instantáneo', () => {
  it('txAhora sigue al idioma activo y tx(lang) no depende de él', () => {
    setIdiomaActual('en');
    expect(txAhora('Cerrar')).toBe('Close');
    expect(tx('es', 'Cerrar')).toBe('Cerrar');
    setIdiomaActual('es');
    expect(txAhora('Cerrar')).toBe('Cerrar');
  });
});
