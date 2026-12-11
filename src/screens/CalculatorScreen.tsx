import { useState } from 'react';
import { Text, View } from 'react-native';
import { cuantosCaben, dosis, litrosCambio, litrosDesdeMedidas, ocupacion } from '../logic';
import { getSpecies } from '../data/species';
import { Button, Card, SectionTitle, Segmented, Stepper } from '../components/ui';
import { useStyles, useTheme } from '../theme';
import type { TankState } from './tankState';

const ESTADO = {
  holgado: { txt: 'Holgado', icon: '✅' },
  justo: { txt: 'Justo', icon: '⚠️' },
  lleno: { txt: 'Muy lleno', icon: '⚠️' },
  sobrepoblado: { txt: 'Sobrepoblado', icon: '⛔' },
} as const;

export default function CalculatorScreen({ tank }: { tank: TankState }) {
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
        <SectionTitle>📐 Litros de mi acuario</SectionTitle>
        <View style={s.row}>
          <Stepper label="Largo" value={largo} unit="cm" step={5} min={10} max={300} onChange={setLargo} />
          <Stepper label="Ancho" value={ancho} unit="cm" step={5} min={10} max={150} onChange={setAncho} />
          <Stepper label="Alto" value={alto} unit="cm" step={5} min={10} max={100} onChange={setAlto} />
        </View>
        <Text style={s.sub}>Nivel de agua respecto al cristal (por sustrato, bordes y decoración):</Text>
        <View style={{ height: 6 }} />
        <Segmented value={llenado} onChange={setLlenado} options={[{ value: '100', label: 'Lleno' }, { value: '90', label: 'Normal' }, { value: '80', label: 'Con mucha roca' }]} />
        <Text style={[s.big, { marginTop: 12 }]}>≈ {litros.toLocaleString('es-ES')} L</Text>
        <Text style={s.sub}>Medidas interiores del cristal en cm. Es una estimación: con sustrato y adornos cabe algo menos.</Text>
        <View style={{ height: 10 }} />
        <Button label={`Usar ${Math.round(litros)} L en «${tank.nombre}»`} onPress={() => tank.setLitros(Math.min(2000, Math.max(5, Math.round(litros))))} />
      </Card>

      <Card>
        <SectionTitle>🐟 ¿Cuántos peces caben?</SectionTitle>
        <Text style={s.sub}>Tu acuario: {tank.litros} L · regla prudente: unos {tank.tipo === 'marina' ? '4' : '1,5'} L por cada cm de pez adulto.</Text>
        <View style={s.bar}><View style={{ width: `${Math.round(pct * 100)}%`, height: 12, backgroundColor: color, borderRadius: 6 }} /></View>
        <Text style={{ color: t.text, fontWeight: '800' }}>
          {ESTADO[oc.estado].icon} {ESTADO[oc.estado].txt} · {Math.round(oc.usadoCm)} de {Math.round(oc.capacidadCm)} cm ocupados
        </Text>
        {tank.peces.length === 0 ? (
          <Text style={[s.sub, { marginTop: 8 }]}>Añade especies en la pestaña «Especies» y aquí verás cuántos más de cada una caben.</Text>
        ) : (
          <View style={{ marginTop: 8 }}>
            {tank.peces.map((p) => {
              const sp = getSpecies(p.speciesId);
              const c = cuantosCaben(tank.litros, tank.peces, p.speciesId, tank.tipo);
              if (!sp || !c) return null;
              return (
                <View key={p.speciesId} style={s.line}>
                  <Text style={s.lt}>{sp.nombreComun} (tienes {p.cantidad}){'\n'}<Text style={[s.sub, { fontWeight: '400' }]}>{c.motivo}</Text></Text>
                  <Text style={s.lv}>{c.masCaben === 0 ? 'ya no caben más' : `caben ${c.masCaben} más`}</Text>
                </View>
              );
            })}
          </View>
        )}
        <Text style={[s.sub, { marginTop: 8 }]}>Es una guía orientativa: la filtración, las plantas y el carácter de cada especie también cuentan.</Text>
      </Card>

      <Card>
        <SectionTitle>💧 Dosis de productos</SectionTitle>
        <View style={s.row}>
          <Stepper label="Cambio de agua" value={cambio} unit="%" step={5} min={5} max={100} onChange={setCambio} />
        </View>
        <Text style={s.sub}>Agua nueva en el cambio: {nueva.toLocaleString('es-ES')} L (de {tank.litros} L)</Text>

        <Text style={[s.lt, { marginTop: 14 }]}>🧴 Acondicionador (para el agua nueva)</Text>
        <View style={s.row}>
          <Stepper label="ml en la etiqueta" value={acMl} unit="ml" step={0.5} min={0.5} max={100} decimals={1} onChange={setAcMl} />
          <Stepper label="por cada litros" value={acL} unit="L" step={10} min={10} max={2000} onChange={setAcL} />
        </View>
        <Text style={s.big}>{dAc.texto}</Text>

        <Text style={[s.lt, { marginTop: 14 }]}>🌱 Fertilizante (para todo el acuario)</Text>
        <View style={s.row}>
          <Stepper label="ml en la etiqueta" value={feMl} unit="ml" step={0.5} min={0.5} max={100} decimals={1} onChange={setFeMl} />
          <Stepper label="por cada litros" value={feL} unit="L" step={10} min={10} max={2000} onChange={setFeL} />
        </View>
        <Text style={s.big}>{dFe.texto}</Text>
        <Text style={[s.sub, { marginTop: 8 }]}>⚠️ Cambia los dos números por los de la etiqueta de TU producto (cada marca es distinta). Los valores iniciales son solo un ejemplo. Nunca pases de la dosis del fabricante.</Text>
      </Card>
    </View>
  );
}
