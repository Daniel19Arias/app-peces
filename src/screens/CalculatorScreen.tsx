import { useState } from 'react';
import { Text, View } from 'react-native';
import { cuantosCaben, dosis, litrosCambio, litrosDesdeMedidas, ocupacion } from '../logic';
import { getSpecies } from '../data/species';
import { Button, Card, SectionTitle, Segmented, Stepper } from '../components/ui';
import { useStyles, useTheme } from '../theme';
import type { TankState } from './tankState';
import { T, localeActual, nom, useI18n } from '../i18n';

const ESTADO = {
  holgado: { txt: T('Holgado'), icon: '✅' },
  justo: { txt: T('Justo'), icon: '⚠️' },
  lleno: { txt: T('Muy lleno'), icon: '⚠️' },
  sobrepoblado: { txt: T('Sobrepoblado'), icon: '⛔' },
} as const;

export default function CalculatorScreen({ tank }: { tank: TankState }) {
  const { tx } = useI18n();
  const t = useTheme();
  const [largo, setLargo] = useState(60);
  const [ancho, setAncho] = useState(30);
  const [alto, setAlto] = useState(35);
  const [llenado, setLlenado] = useState<'100' | '90' | '80'>('90');
  const [cambio, setCambio] = useState(25);
  const [acMl, setAcMl] = useState(5);
  const [acL, setAcL] = useState(100);
  const [feMl, setFeMl] = useState(5);
  const [feL, setFeL] = useState(100);
  const s = useStyles((p) => ({
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    sub: { color: p.muted, fontSize: 13, lineHeight: 18 },
    big: { fontSize: 30, fontWeight: '900', color: p.text, letterSpacing: -0.5 },
    bar: { height: 12, borderRadius: 6, backgroundColor: p.surfaceAlt, overflow: 'hidden', marginVertical: 8 },
    line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: p.border },
    lt: { color: p.text, fontWeight: '700', flex: 1, paddingRight: 8 },
    lv: { color: p.primary, fontWeight: '800' },
  }));

  const litros = litrosDesdeMedidas(largo, ancho, alto, Number(llenado) / 100);
  const oc = ocupacion(tank.litros, tank.peces, tank.tipo);
  const pct = Math.min(1, oc.porcentaje);
  const color = oc.estado === 'holgado' ? t.ok.fg : oc.estado === 'sobrepoblado' ? t.incompatible.fg : t.aviso.fg;
  const nueva = litrosCambio(tank.litros, cambio);
  const dAc = dosis(nueva, acMl, acL);
  const dFe = dosis(tank.litros, feMl, feL);

  return (
    <View>
      <Card>
        <SectionTitle>{tx('📐 Litros de mi acuario')}</SectionTitle>
        <View style={s.row}>
          <Stepper label={tx('Largo')} value={largo} unit="cm" step={5} min={10} max={300} onChange={setLargo} />
          <Stepper label={tx('Ancho')} value={ancho} unit="cm" step={5} min={10} max={150} onChange={setAncho} />
          <Stepper label={tx('Alto')} value={alto} unit="cm" step={5} min={10} max={100} onChange={setAlto} />
        </View>
        <Text style={s.sub}>{tx('Nivel de agua respecto al cristal (por sustrato, bordes y decoración):')}</Text>
        <View style={{ height: 6 }} />
        <Segmented value={llenado} onChange={setLlenado} options={[{ value: '100', label: tx('Lleno') }, { value: '90', label: tx('Normal') }, { value: '80', label: tx('Con mucha roca') }]} />
        <Text style={[s.big, { marginTop: 12 }]}>≈ {litros.toLocaleString(localeActual())} L</Text>
        <Text style={s.sub}>{tx('Medidas interiores del cristal en cm. Es una estimación: con sustrato y adornos cabe algo menos.')}</Text>
        <View style={{ height: 10 }} />
        <Button label={tx('Usar {litros} L en «{nombre}»', { litros: Math.round(litros), nombre: tank.nombre })} onPress={() => tank.setLitros(Math.min(2000, Math.max(5, Math.round(litros))))} />
      </Card>

      <Card>
        <SectionTitle>{tx('🐟 ¿Cuántos peces caben?')}</SectionTitle>
        <Text style={s.sub}>{tx('Tu acuario: {litros} L · regla prudente: unos {regla} L por cada cm de pez adulto.', { litros: tank.litros, regla: tank.tipo === 'marina' ? '4' : tx('1,5') })}</Text>
        <View style={s.bar}><View style={{ width: `${Math.round(pct * 100)}%`, height: 12, backgroundColor: color, borderRadius: 6 }} /></View>
        <Text style={{ color: t.text, fontWeight: '800' }}>
          {ESTADO[oc.estado].icon} {tx(ESTADO[oc.estado].txt)} · {tx('{usado} de {total} cm ocupados', { usado: Math.round(oc.usadoCm), total: Math.round(oc.capacidadCm) })}
        </Text>
        {tank.peces.length === 0 ? (
          <Text style={[s.sub, { marginTop: 8 }]}>{tx('Añade especies en la pestaña «Especies» y aquí verás cuántos más de cada una caben.')}</Text>
        ) : (
          <View style={{ marginTop: 8 }}>
            {tank.peces.map((p) => {
              const sp = getSpecies(p.speciesId);
              const c = cuantosCaben(tank.litros, tank.peces, p.speciesId, tank.tipo);
              if (!sp || !c) return null;
              return (
                <View key={p.speciesId} style={s.line}>
                  <Text style={s.lt}>{tx('{n} (tienes {cant})', { n: nom(sp), cant: p.cantidad })}{'\n'}<Text style={[s.sub, { fontWeight: '400' }]}>{c.motivo}</Text></Text>
                  <Text style={s.lv}>{c.masCaben === 0 ? tx('ya no caben más') : tx('caben {masCaben} más', { masCaben: c.masCaben })}</Text>
                </View>
              );
            })}
          </View>
        )}
        <Text style={[s.sub, { marginTop: 8 }]}>{tx('Es una guía orientativa: la filtración, las plantas y el carácter de cada especie también cuentan.')}</Text>
      </Card>

      <Card>
        <SectionTitle>{tx('💧 Dosis de productos')}</SectionTitle>
        <View style={s.row}>
          <Stepper label={tx('Cambio de agua')} value={cambio} unit="%" step={5} min={5} max={100} onChange={setCambio} />
        </View>
        <Text style={s.sub}>{tx('Agua nueva en el cambio: {litros2} L (de {litros} L)', { litros2: nueva.toLocaleString(localeActual()), litros: tank.litros })}</Text>

        <Text style={[s.lt, { marginTop: 14 }]}>{tx('🧴 Acondicionador (para el agua nueva)')}</Text>
        <View style={s.row}>
          <Stepper label={tx('ml en la etiqueta')} value={acMl} unit="ml" step={0.5} min={0.5} max={100} decimals={1} onChange={setAcMl} />
          <Stepper label={tx('por cada litros')} value={acL} unit="L" step={10} min={10} max={2000} onChange={setAcL} />
        </View>
        <Text style={s.big}>{dAc.texto}</Text>

        <Text style={[s.lt, { marginTop: 14 }]}>{tx('🌱 Fertilizante (para todo el acuario)')}</Text>
        <View style={s.row}>
          <Stepper label={tx('ml en la etiqueta')} value={feMl} unit="ml" step={0.5} min={0.5} max={100} decimals={1} onChange={setFeMl} />
          <Stepper label={tx('por cada litros')} value={feL} unit="L" step={10} min={10} max={2000} onChange={setFeL} />
        </View>
        <Text style={s.big}>{dFe.texto}</Text>
        <Text style={[s.sub, { marginTop: 8 }]}>{tx('⚠️ Cambia los dos números por los de la etiqueta de TU producto (cada marca es distinta). Los valores iniciales son solo un ejemplo. Nunca pases de la dosis del fabricante.')}</Text>
      </Card>
    </View>
  );
}
