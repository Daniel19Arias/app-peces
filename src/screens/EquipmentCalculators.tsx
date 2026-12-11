import { useState } from 'react';
import { Text, View } from 'react-native';
import { calentador, co2Ppm, dosisAbono, estadoCo2, filtro, phParaCo2 } from '../logic';
import { Card, SectionTitle, Stepper } from '../components/ui';
import { useStyles, useTheme } from '../theme';
import type { TankState } from './tankState';

/** Calculadoras extra: abono, CO₂, calentador y filtro (se muestran bajo la calculadora principal). */
export default function EquipmentCalculators({ tank }: { tank: TankState }) {
  const t = useTheme();
  const [abMl, setAbMl] = useState(5);
  const [abL, setAbL] = useState(100);
  const [veces, setVeces] = useState(2);
  const [kh, setKh] = useState(4);
  const [phCo2, setPhCo2] = useState(tank.ph);
  const [hab, setHab] = useState(20);
  const [obj, setObj] = useState(tank.tipo === 'marina' ? 25 : Math.round(tank.temperatura));
  const s = useStyles((p) => ({
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    sub: { color: p.muted, fontSize: 13, lineHeight: 18 },
    big: { fontSize: 22, fontWeight: '900', color: p.text, letterSpacing: -0.3, marginTop: 4 },
    lt: { color: p.text, fontWeight: '700' },
  }));
  const ab = dosisAbono(tank.litros, abMl, abL, veces);
  const ppm = co2Ppm(kh, phCo2);
  const est = estadoCo2(ppm);
  const col = est.estado === 'ideal' ? t.ok.fg : est.estado === 'peligroso' ? t.incompatible.fg : t.aviso.fg;
  const ca = calentador(tank.litros, hab, obj);
  const fi = filtro(tank.litros, tank.tipo);

  return (
    <View>
      <Card>
        <SectionTitle>🌱 Dosificación de abono</SectionTitle>
        <Text style={s.sub}>Para los {tank.litros} L de «{tank.nombre}». Pon los datos de la etiqueta de TU abono.</Text>
        <View style={s.row}>
          <Stepper label="ml en la etiqueta" value={abMl} unit="ml" step={0.5} min={0.5} max={100} decimals={1} onChange={setAbMl} />
          <Stepper label="por cada litros" value={abL} unit="L" step={10} min={10} max={2000} onChange={setAbL} />
          <Stepper label="veces por semana" value={veces} unit="" step={1} min={1} max={7} onChange={setVeces} />
        </View>
        <Text style={s.big}>{ab.texto}</Text>
        <Text style={[s.sub, { marginTop: 6 }]}>⚠️ No pases de la dosis del fabricante: un exceso de abono trae algas. Si quieres un aviso, crea un recordatorio de «Abonado de plantas».</Text>
      </Card>

      <Card>
        <SectionTitle>🫧 CO₂ (pH y KH)</SectionTitle>
        <Text style={s.sub}>Estima el CO₂ disuelto con el pH y la dureza de carbonatos (KH) del agua. Solo vale si no usas otros ácidos ni tampones.</Text>
        <View style={s.row}>
          <Stepper label="KH" value={kh} unit="°dKH" step={0.5} min={0.5} max={20} decimals={1} onChange={setKh} />
          <Stepper label="pH con CO₂" value={phCo2} unit="" step={0.1} min={5.5} max={8.5} decimals={1} onChange={setPhCo2} />
        </View>
        <Text style={[s.big, { color: col }]}>≈ {ppm.toLocaleString('es-ES', { maximumFractionDigits: 1 })} mg/L</Text>
        <Text style={[s.lt, { marginTop: 4 }]}>{est.texto}</Text>
        <Text style={[s.sub, { marginTop: 6 }]}>Con KH {kh.toLocaleString('es-ES')}, para 15-30 mg/L el pH debería quedar entre {phParaCo2(kh, 30).toLocaleString('es-ES')} y {phParaCo2(kh, 15).toLocaleString('es-ES')}. Añade el CO₂ poco a poco durante días y observa a los peces.</Text>
      </Card>

      <Card>
        <SectionTitle>🔥 Calentador</SectionTitle>
        <View style={s.row}>
          <Stepper label="Temperatura de la habitación" value={hab} unit="°C" step={1} min={5} max={32} onChange={setHab} />
          <Stepper label="Temperatura del agua" value={obj} unit="°C" step={1} min={15} max={32} onChange={setObj} />
        </View>
        <Text style={s.big}>{ca.texto}</Text>
        {ca.necesarioW > 0 && <Text style={s.sub}>Hacen falta ≈ {ca.necesarioW.toLocaleString('es-ES')} W teóricos para {tank.litros} L (≈ 1 W por litro cada 8 °C de diferencia). Elige uno con termostato.</Text>}
      </Card>

      <Card>
        <SectionTitle>🌀 Filtro</SectionTitle>
        <Text style={s.big}>{fi.texto}</Text>
        <Text style={s.sub}>Caudal que debería indicar la caja del filtro para {tank.litros} L ({tank.tipo === 'marina' ? '6-10' : '4-6'} veces el volumen por hora). Con el material filtrante sucio el caudal real baja, así que mejor no quedarse justo. Los peces de aguas tranquilas (como los bettas) prefieren menos corriente.</Text>
      </Card>
    </View>
  );
}
