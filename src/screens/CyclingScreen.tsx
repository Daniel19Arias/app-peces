import { useState } from 'react';
import { Text, View } from 'react-native';
import { PASOS_CICLADO, cicladoVacio, diasDesde, estadoCiclado, paramInfo } from '../logic';
import type { ParamId } from '../logic';
import { Button, Card, Chip, SectionTitle, Stepper } from '../components/ui';
import { useStyles, useTheme } from '../theme';
import type { TankState } from './tankState';
import { localeActual, useI18n } from '../i18n';

const CLAVES: ParamId[] = ['amoniaco', 'nitritos', 'nitratos'];

export default function CyclingScreen({ tank, goTo }: { tank: TankState; goTo: (t: 'diario') => void }) {
  const { tx } = useI18n();
  const t = useTheme();
  const c = tank.ciclado;
  const [form, setForm] = useState(false);
  const [vals, setVals] = useState<Record<string, number>>({ amoniaco: 0, nitritos: 0, nitratos: 0 });
  const [reiniciar, setReiniciar] = useState(false);
  const ahora = Date.now();
  const est = estadoCiclado(tank.registros, c.inicio);
  const s = useStyles((p) => ({
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    sub: { color: p.muted, fontSize: 13.5, lineHeight: 19 },
    big: { fontSize: 22, fontWeight: '900', color: p.text },
    bar: { height: 12, borderRadius: 6, backgroundColor: p.surfaceAlt, overflow: 'hidden', marginVertical: 10 },
    paso: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: p.border },
    box: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: p.border, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    boxOn: { backgroundColor: p.primary, borderColor: p.primary },
    pt: { color: p.text, fontWeight: '800', fontSize: 15 },
  }));

  if (c.inicio === null) {
    return (
      <Card tone="accent">
        <SectionTitle>{tx('🌱 Ciclar un acuario nuevo')}</SectionTitle>
        <Text style={s.sub}>{tx('Un acuario nuevo no tiene aún las bacterias buenas que transforman el amoníaco (venenoso) en nitratos. Ciclarlo lleva de 3 a 6 semanas,')} <Text style={{ fontWeight: '800' }}>{tx('antes de poner peces')}</Text>.</Text>
        <Text style={[s.sub, { marginTop: 8 }]}>{tx('Te guío paso a paso y, con las mediciones del Diario de «{nombre}», te digo en qué fase vas.', { nombre: tank.nombre })}</Text>
        <View style={{ height: 12 }} />
        <Button label={tx('Empezar ciclado hoy')} onPress={() => tank.setCiclado({ inicio: Date.now(), hechos: [] })} />
        <Text style={[s.sub, { marginTop: 10 }]}>{tx('Si ya tienes peces en el acuario, no hace falta esta guía: usa el Diario para vigilar el agua.')}</Text>
      </Card>
    );
  }

  const hecho = (id: string) => c.hechos.includes(id) || est.auto.includes(id);
  const alternar = (id: string) => {
    if (est.auto.includes(id)) return;
    tank.setCiclado((o) => ({ ...o, hechos: o.hechos.includes(id) ? o.hechos.filter((x) => x !== id) : [...o.hechos, id] }));
  };
  const apuntar = () => {
    tank.anadirRegistro({ fecha: Date.now(), valores: { ...vals } });
    setForm(false);
  };
  const dias = diasDesde(c.inicio, ahora);
  const fmt = (v?: number) => (v === undefined ? '—' : v.toFixed(2).replace(/\.?0+$/, '') || '0');

  return (
    <View>
      <Card tone="accent">
        <SectionTitle>{tx('🌱 Ciclado de «{nombre}»', { nombre: tank.nombre })}</SectionTitle>
        <Text style={s.sub}>{tx('Día {dias} · empezado el {fecha}', { dias: dias + 1, fecha: new Date(c.inicio).toLocaleDateString(localeActual()) })}</Text>
        <Text style={[s.big, { marginTop: 8 }]}>{est.titulo}</Text>
        <View style={s.bar}><View style={{ width: `${Math.round(est.progreso * 100)}%`, height: 12, backgroundColor: est.fase === 'ciclado' ? t.ok.fg : t.primary, borderRadius: 6 }} /></View>
        <Text style={s.sub}>{est.consejo}</Text>
        <View style={[s.row, { marginTop: 10 }]}>
          {CLAVES.map((k) => <Chip key={k} label={`${paramInfo(k).emoji} ${tx(paramInfo(k).nombre)}: ${fmt(est[k as 'amoniaco' | 'nitritos' | 'nitratos'])}`} tone="muted" />)}
        </View>
        <Text style={s.sub}>{tx('Objetivo: amoníaco 0, nitritos 0 y algo de nitratos.')}</Text>
      </Card>

      <Card>
        <SectionTitle>{tx('📝 Apuntar medición')}</SectionTitle>
        {!form ? (
          <View style={{ rowGap: 8 }}>
            <Button label={tx('+ Apuntar amoníaco, nitritos y nitratos')} onPress={() => setForm(true)} />
            <Button label={tx('Ver gráficas en el Diario')} kind="ghost" onPress={() => goTo('diario')} />
          </View>
        ) : (
          <View>
            <View style={s.row}>
              {CLAVES.map((k) => {
                const p = paramInfo(k);
                return <Stepper key={k} label={tx(p.nombre)} value={vals[k]} unit={p.unidad} step={p.paso} min={p.min} max={p.max} decimals={p.decimales} onChange={(v) => setVals((o) => ({ ...o, [k]: v }))} />;
              })}
            </View>
            <View style={{ flexDirection: 'row', columnGap: 10 }}>
              <View style={{ flex: 1 }}><Button label={tx('Guardar en el Diario')} onPress={apuntar} /></View>
              <View style={{ flex: 1 }}><Button label={tx('Cancelar')} kind="ghost" onPress={() => setForm(false)} /></View>
            </View>
          </View>
        )}
      </Card>

      <Card>
        <SectionTitle>Pasos</SectionTitle>
        {PASOS_CICLADO.map((p) => {
          const on = hecho(p.id);
          return (
            <View key={p.id} style={s.paso}>
              <Text accessibilityRole="button" accessibilityLabel={tx('Marcar {titulo}', { titulo: tx(p.titulo) })} onPress={() => alternar(p.id)} style={[s.box, on && s.boxOn, { textAlign: 'center', textAlignVertical: 'center', color: t.onPrimary, fontWeight: '900', lineHeight: 24 }]}>{on ? '✓' : ''}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.pt}>{p.emoji} {tx(p.titulo)}</Text>
                {p.dias ? <Text style={[s.sub, { fontSize: 12 }]}>{tx(p.dias)}</Text> : null}
                <Text style={s.sub}>{tx(p.texto)}</Text>
              </View>
            </View>
          );
        })}
        <Text style={[s.sub, { marginTop: 8 }]}>{tx('Los pasos con medición se marcan solos al apuntar los valores en el Diario.')}</Text>
        <View style={{ height: 10 }} />
        {reiniciar ? (
          <View style={{ flexDirection: 'row', columnGap: 10 }}>
            <Button label={tx('Sí, empezar de nuevo')} small onPress={() => { setReiniciar(false); tank.setCiclado(cicladoVacio()); }} />
            <Button label={tx('No')} kind="ghost" small onPress={() => setReiniciar(false)} />
          </View>
        ) : (
          <Button label={tx('Reiniciar guía')} kind="ghost" small onPress={() => setReiniciar(true)} />
        )}
      </Card>
    </View>
  );
}
