import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { calendarioMes, fechaHora, hechosRecientes, nombreMes, sumaMeses, tipoInfo } from '../logic';
import { Button, Card, SectionTitle } from '../components/ui';
import { useStyles, useTheme } from '../theme';
import type { TankState } from './tankState';
import { useI18n } from '../i18n';

const DIAS = { es: ['L', 'M', 'X', 'J', 'V', 'S', 'D'], en: ['M', 'T', 'W', 'T', 'F', 'S', 'S'] } as const;

/** Calendario del mes con las tareas programadas, lo ya hecho y el historial. */
export default function CalendarScreen({ tank }: { tank: TankState }) {
  const { tx, lang } = useI18n();
  const t = useTheme();
  const hoy = new Date();
  const [ym, setYm] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() });
  const [sel, setSel] = useState<number | null>(hoy.getDate());
  const ahora = Date.now();
  const semanas = useMemo(() => calendarioMes(ym.anio, ym.mes, tank.recordatorios, tank.hechos, ahora), [ym, tank.recordatorios, tank.hechos]);
  const recientes = hechosRecientes(tank.hechos, 10);
  const dia = sel !== null ? semanas.flat().find((d) => d?.dia === sel) ?? null : null;
  const s = useStyles((p) => ({
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
    mes: { color: p.text, fontSize: 17, fontWeight: '800', textTransform: 'capitalize' },
    nav: { width: 38, height: 38, borderRadius: 19, backgroundColor: p.primarySoft, alignItems: 'center', justifyContent: 'center' },
    navTxt: { color: p.primary, fontSize: 20, fontWeight: '800' },
    fila: { flexDirection: 'row' },
    cab: { flex: 1, textAlign: 'center', color: p.muted, fontSize: 12, fontWeight: '700', paddingVertical: 4 },
    celda: { flex: 1, aspectRatio: 1, margin: 2, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    num: { color: p.text, fontWeight: '700', fontSize: 14 },
    pts: { flexDirection: 'row', height: 8, marginTop: 2 },
    sub: { color: p.muted, fontSize: 13.5, lineHeight: 19 },
    item: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: p.border },
    nombre: { color: p.text, fontWeight: '700', fontSize: 15 },
  }));
  const mover = (d: number) => { setYm((v) => { const n = sumaMeses(v.anio, v.mes, d); return { anio: n.anio, mes: n.mes }; }); setSel(null); };
  const esMesActual = ym.anio === hoy.getFullYear() && ym.mes === hoy.getMonth();

  return (
    <View>
      <Card tone="accent">
        <SectionTitle>{tx('📅 Calendario de «{nombre}»', { nombre: tank.nombre })}</SectionTitle>
        <View style={s.head}>
          <Pressable accessibilityLabel={tx('Mes anterior')} style={s.nav} onPress={() => mover(-1)}><Text style={s.navTxt}>‹</Text></Pressable>
          <Text style={s.mes}>{nombreMes(ym.anio, ym.mes)}</Text>
          <Pressable accessibilityLabel={tx('Mes siguiente')} style={s.nav} onPress={() => mover(1)}><Text style={s.navTxt}>›</Text></Pressable>
        </View>
        <View style={s.fila}>{DIAS[lang].map((d, i) => <Text key={i} style={s.cab}>{d}</Text>)}</View>
        {semanas.map((sem, i) => (
          <View key={i} style={s.fila}>
            {sem.map((d, j) => d === null ? <View key={j} style={s.celda} /> : (
              <Pressable
                key={j}
                accessibilityLabel={tx('Día {dia}: {programadas} por hacer, {hechas} hechas', { dia: d.dia, programadas: d.programadas.length, hechas: d.hechas.length })}
                onPress={() => setSel(d.dia)}
                style={[s.celda, { backgroundColor: sel === d.dia ? t.primarySoft : t.surfaceAlt }, d.esHoy && { borderWidth: 2, borderColor: t.primary }]}
              >
                <Text style={s.num}>{d.dia}</Text>
                <View style={s.pts}>
                  {d.programadas.length > 0 && <View style={{ width: 7, height: 7, borderRadius: 4, marginHorizontal: 1, backgroundColor: t.aviso.fg }} />}
                  {d.hechas.length > 0 && <View style={{ width: 7, height: 7, borderRadius: 4, marginHorizontal: 1, backgroundColor: t.ok.fg }} />}
                </View>
              </Pressable>
            ))}
          </View>
        ))}
        <Text style={[s.sub, { marginTop: 8 }]}>{tx('🟠 por hacer · 🟢 hecho')}</Text>
        {!esMesActual && <View style={{ marginTop: 8 }}><Button label={tx('Volver a este mes')} kind="ghost" small onPress={() => { setYm({ anio: hoy.getFullYear(), mes: hoy.getMonth() }); setSel(hoy.getDate()); }} /></View>}
      </Card>

      {dia && (
        <Card>
          <SectionTitle>{tx('Día {dia}', { dia: dia.dia })}</SectionTitle>
          {dia.programadas.length === 0 && dia.hechas.length === 0 && <Text style={s.sub}>{tx('Nada programado ni hecho este día.')}</Text>}
          {dia.programadas.map((x, i) => <Text key={'p' + i} style={s.nombre}>{tipoInfo(x.tipo).emoji} {tx(x.titulo)} <Text style={s.sub}>{tx('· por hacer')}</Text></Text>)}
          {dia.hechas.map((x, i) => <Text key={'h' + i} style={s.nombre}>✅ {tx(x.titulo)} <Text style={s.sub}>{tx('· hecho')}</Text></Text>)}
        </Card>
      )}

      {tank.recordatorios.length === 0 && (
        <Card><Text style={s.sub}>{tx('El calendario se rellena con tus avisos. Crea el cambio de agua, el abonado o la limpieza del filtro en «🔔 Avisos» y aparecerán aquí; al marcarlos como hechos quedan en el historial.')}</Text></Card>
      )}

      <Card>
        <SectionTitle>🕘 Historial</SectionTitle>
        {recientes.length === 0 && <Text style={s.sub}>{tx('Aún no has marcado ninguna tarea como hecha.')}</Text>}
        {recientes.map((h) => (
          <View key={h.id} style={[s.item, { flexDirection: 'row', alignItems: 'center' }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.nombre}>{tipoInfo(h.tipo).emoji} {tx(h.titulo)}</Text>
              <Text style={s.sub}>{fechaHora(h.fecha)}</Text>
            </View>
            <Button label="🗑️" kind="ghost" small onPress={() => tank.quitarHecho(h.id)} />
          </View>
        ))}
      </Card>
    </View>
  );
}
