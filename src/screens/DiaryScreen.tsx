import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { PARAMS, PERIODOS, entradasEjemplo, estadoValor, fechaHora, paramInfo, rangoIdeal, resumen, serie } from '../logic';
import type { Entry, ParamId } from '../logic';
import { AlertasCard } from '../components/AlertasCard';
import { LineChart } from '../components/LineChart';
import { Button, Card, Chip, SectionTitle, Segmented, Stepper } from '../components/ui';
import { useStyles, useTheme } from '../theme';
import type { TankState } from './tankState';
import StripModal from './StripModal';
import { AlbumCard } from './AlbumCard';
import { ExportCard } from './ExportCard';
import { useI18n } from '../i18n';

const DIA = 86_400_000;
const FLECHA = { sube: '↗ subiendo', baja: '↘ bajando', estable: '→ estable' } as const;

export default function DiaryScreen({ tank }: { tank: TankState }) {
  const { tx } = useI18n();
  const t = useTheme();
  const [param, setParam] = useState<ParamId>('ph');
  const [periodo, setPeriodo] = useState<(typeof PERIODOS)[number]['id']>('30d');
  const [sel, setSel] = useState<number | null>(null);
  const [form, setForm] = useState(false);
  const [tira, setTira] = useState(false);
  const [vals, setVals] = useState<Record<ParamId, number>>(() => inicial(tank));
  const [hace, setHace] = useState(0);
  const info = paramInfo(param);
  const dias = PERIODOS.find((p) => p.id === periodo)!.dias;

  const ahora = Date.now();
  const puntos = useMemo(() => serie(tank.registros, param, dias, ahora), [tank.registros, param, dias]);
  const rango = useMemo(
    () => (param === 'gh' && tank.tipo === 'marina' ? null : rangoIdeal(param, tank.peces.map((p) => p.speciesId))),
    [param, tank.peces, tank.tipo],
  );
  const res = resumen(puntos, param);
  const fmt = (v: number) => `${v.toFixed(info.decimales)}${info.unidad ? ' ' + info.unidad : ''}`;
  const puntoSel = sel !== null ? puntos[sel] : null;
  const estadoUlt = res ? estadoValor(res.ultimo, rango) : 'sin-rango';

  const s = useStyles((p) => ({
    container: { padding: 16, paddingBottom: 28, maxWidth: 720, width: '100%', alignSelf: 'center' },
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    big: { fontSize: 30, fontWeight: '900', color: p.text, letterSpacing: -0.5 },
    sub: { color: p.muted, fontSize: 13, marginTop: 2 },
    stats: { flexDirection: 'row', marginTop: 12, columnGap: 8 },
    stat: { flex: 1, backgroundColor: p.surfaceAlt, borderRadius: 14, padding: 10 },
    statL: { color: p.muted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
    statV: { color: p.text, fontSize: 15, fontWeight: '800', marginTop: 2 },
    tip: { color: p.muted, fontSize: 13, marginTop: 10, minHeight: 18 },
    empty: { alignItems: 'center', paddingVertical: 26 },
    emptyText: { color: p.muted, textAlign: 'center', marginVertical: 10, fontSize: 14 },
    item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: p.border },
    itemDate: { fontWeight: '800', color: p.text, fontSize: 14 },
    itemVals: { color: p.muted, fontSize: 12.5, marginTop: 2, lineHeight: 17 },
    del: { padding: 8 },
  }));

  const abrirForm = () => { setVals(inicial(tank, tank.registros)); setHace(0); setForm(true); };
  const guardar = () => {
    tank.anadirRegistro({ fecha: Date.now() - hace * DIA, valores: { ...vals } });
    setForm(false);
    setSel(null);
  };

  const lista = [...tank.registros].sort((a, b) => b.fecha - a.fecha).slice(0, 30);
  const texto = (e: Entry) => PARAMS.filter((p) => e.valores[p.id] !== undefined).map((p) => `${p.emoji} ${(e.valores[p.id] as number).toFixed(p.decimales)}`).join('  ');

  return (
    <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
      <AlertasCard tank={tank} />
      <Card>
        <SectionTitle>{tx('📈 Diario de «{nombre}»', { nombre: tank.nombre })}</SectionTitle>
        <View style={s.row}>
          {PARAMS.map((p) => (
            <Chip key={p.id} label={`${p.emoji} ${tx(p.nombre)}`} selected={p.id === param} onPress={() => { setParam(p.id); setSel(null); }} />
          ))}
        </View>
        <View style={{ height: 8 }} />
        <Segmented value={periodo} onChange={(v) => { setPeriodo(v); setSel(null); }} options={PERIODOS.map((p) => ({ value: p.id, label: p.label }))} />

        <View style={{ marginTop: 14 }}>
          {res ? (
            <>
              <Text style={s.big}>{fmt(res.ultimo)}</Text>
              <Text style={s.sub}>
                {FLECHA[res.tendencia]}
                {estadoUlt === 'ok' ? tx(' · ✅ dentro de la zona ideal') : estadoUlt === 'fuera' ? tx(' · ⚠️ fuera de la zona ideal') : ''}
              </Text>
            </>
          ) : (
            <Text style={s.sub}>{tx('Sin mediciones de {nombre} en este periodo.', { nombre: tx(info.nombre).toLowerCase() })}</Text>
          )}
        </View>

        <View style={{ marginTop: 12 }}>
          {puntos.length > 0 ? (
            <LineChart puntos={puntos} color={info.color} decimales={info.decimales} unidad={info.unidad} rango={rango} seleccion={sel} onSelect={setSel} />
          ) : (
            <View style={s.empty}>
              <Text style={{ fontSize: 44 }}>🐠</Text>
              <Text style={s.emptyText}>{tx('Aún no hay datos para dibujar la gráfica.')}{'\n'}{tx('Apunta tu primera medición.')}</Text>
              {tank.registros.length === 0 && <Button label={tx('Rellenar con datos de ejemplo')} kind="ghost" small onPress={() => tank.setRegistros(entradasEjemplo(Date.now()))} />}
            </View>
          )}
        </View>
        <Text style={s.tip}>
          {puntoSel ? `📍 ${fechaHora(puntoSel.t)} · ${fmt(puntoSel.v)}` : puntos.length ? tx('Toca un punto de la línea para ver su valor.') : ''}
        </Text>
        {!rango && puntos.length > 0 && info.idealGenerico === null && (
          <Text style={s.sub}>{tx('Añade peces al acuario para ver la zona ideal sombreada.')}</Text>
        )}

        {res && (
          <View style={s.stats}>
            <View style={s.stat}><Text style={s.statL}>{tx('Mínimo')}</Text><Text style={s.statV}>{fmt(res.min)}</Text></View>
            <View style={s.stat}><Text style={s.statL}>{tx('Media')}</Text><Text style={s.statV}>{fmt(res.media)}</Text></View>
            <View style={s.stat}><Text style={s.statL}>{tx('Máximo')}</Text><Text style={s.statV}>{fmt(res.max)}</Text></View>
          </View>
        )}
      </Card>

      <Card>
        <SectionTitle>{tx('📝 Nueva medición')}</SectionTitle>
        {!form ? (
          <>
            <Button label={tx('+ Apuntar medición de hoy')} onPress={abrirForm} />
            <View style={{ height: 8 }} />
            <Button label={tx('🧪 Leer tira reactiva con la cámara')} kind="ghost" onPress={() => setTira(true)} />
          </>
        ) : (
          <View>
            <View style={s.row}>
              {PARAMS.map((p) => (
                <Stepper key={p.id} label={tx(p.nombre)} value={vals[p.id]} unit={p.unidad} step={p.paso} min={p.min} max={p.max} decimals={p.decimales} onChange={(v) => setVals((o) => ({ ...o, [p.id]: v }))} />
              ))}
              <Stepper label={tx('Hace (días)')} value={hace} unit="" step={1} min={0} max={365} onChange={setHace} />
            </View>
            <View style={{ flexDirection: 'row', columnGap: 10 }}>
              <View style={{ flex: 1 }}><Button label={tx('Guardar')} onPress={guardar} /></View>
              <View style={{ flex: 1 }}><Button label={tx('Cancelar')} kind="ghost" onPress={() => setForm(false)} /></View>
            </View>
          </View>
        )}
      </Card>

      {lista.length > 0 && (
        <Card>
          <SectionTitle>{tx('Últimas mediciones')}</SectionTitle>
          {lista.map((e) => (
            <View key={e.id} style={s.item}>
              <View style={{ flex: 1 }}>
                <Text style={s.itemDate}>{fechaHora(e.fecha)}</Text>
                <Text style={s.itemVals}>{texto(e)}</Text>
              </View>
              <Pressable style={s.del} accessibilityLabel={tx('Borrar medición')} onPress={() => tank.quitarRegistro(e.id)}>
                <Text style={{ fontSize: 18, color: t.muted }}>🗑️</Text>
              </Pressable>
            </View>
          ))}
        </Card>
      )}

      <AlbumCard tank={tank} />
      <ExportCard tank={tank} />
      <StripModal visible={tira} onClose={() => setTira(false)} tank={tank} />
    </ScrollView>
  );
}

/** Valores iniciales del formulario: la última medición, o los del acuario / por defecto. */
function inicial(tank: TankState, registros: readonly Entry[] = []): Record<ParamId, number> {
  const ult = [...registros].sort((a, b) => b.fecha - a.fecha)[0]?.valores ?? {};
  const out = {} as Record<ParamId, number>;
  for (const p of PARAMS) {
    const base = p.id === 'ph' ? tank.ph : p.id === 'temperatura' ? tank.temperatura : p.id === 'gh' ? tank.gh : p.porDefecto;
    out[p.id] = ult[p.id] ?? base;
  }
  return out;
}
