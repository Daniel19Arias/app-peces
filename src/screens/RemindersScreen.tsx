import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { TIPOS_RECORDATORIO, crearRecordatorio, estadoRecordatorio, textoCuando, textoRepeticion, tipoInfo } from '../logic';
import type { TipoRecordatorio } from '../logic';
import { Button, Card, Chip, SectionTitle, Stepper } from '../components/ui';
import { avisoDePrueba, estadoAvisos } from '../notifications';
import { exito } from '../haptics';
import type { EstadoAvisos } from '../notifications';
import { useStyles, useTheme } from '../theme';
import type { TankState } from './tankState';
import { useI18n } from '../i18n';

export default function RemindersScreen({ tank }: { tank: TankState }) {
  const { tx } = useI18n();
  const t = useTheme();
  const [permiso, setPermiso] = useState<EstadoAvisos | null>(null);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState(false);
  const [tipo, setTipo] = useState<TipoRecordatorio>('agua');
  const [cada, setCada] = useState(7);
  const [hora, setHora] = useState(18);
  const ahora = Date.now();
  const s = useStyles((p) => ({
    sub: { color: p.muted, fontSize: 13.5, lineHeight: 19 },
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    item: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: p.border },
    name: { color: p.text, fontSize: 16, fontWeight: '800' },
    actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 8, marginTop: 10 },
  }));

  const activar = async () => {
    const e = await estadoAvisos(true);
    setPermiso(e);
    setMsg(e === 'si' ? tx('✅ Avisos activados. Te avisaré a la hora de cada recordatorio.') : e === 'no-permiso' ? tx('No diste permiso. Puedes activarlo en los Ajustes del móvil → Notificaciones → Expo Go.') : tx('Los avisos no están disponibles aquí (por ejemplo en la versión web). Los recordatorios se ven igualmente en esta pantalla.'));
  };
  const probar = async () => {
    const e = await estadoAvisos(true);
    setPermiso(e);
    if (e !== 'si') return activar();
    exito();
    setMsg((await avisoDePrueba()) ? tx('🔔 En 5 segundos debería sonar un aviso. Si no llega, mira que Expo Go tenga las notificaciones permitidas.') : tx('No se pudo programar el aviso de prueba.'));
  };
  const guardar = () => {
    tank.anadirRecordatorio(crearRecordatorio(tipo, Date.now(), { cadaDias: cada, hora, minuto: 0 }));
    setForm(false);
    if (permiso === null) estadoAvisos(true).then(setPermiso);
  };
  const elegirTipo = (id: TipoRecordatorio) => { setTipo(id); setCada(tipoInfo(id).cadaDias); setHora(id === 'comida' ? 9 : 18); };
  const lista = [...tank.recordatorios].sort((a, b) => a.proxima - b.proxima);

  return (
    <View>
      <Card tone="accent">
        <SectionTitle>{tx('🔔 Avisos de «{nombre}»', { nombre: tank.nombre })}</SectionTitle>
        <Text style={s.sub}>{tx('Cambios de agua, limpieza del filtro y comida. Te aviso con una notificación del móvil y se repite sola.')}</Text>
        {Platform.OS === 'web' && <Text style={[s.sub, { marginTop: 6 }]}>{tx('En la versión web no suenan avisos; en el móvil (Expo Go) sí.')}</Text>}
        {msg ? <Text style={[s.sub, { marginTop: 8, color: t.text, fontWeight: '700' }]}>{msg}</Text> : null}
        <View style={s.actions}>
          {permiso !== 'si' && <Button label={tx('Activar avisos')} small onPress={activar} />}
          <Button label={tx('Probar aviso')} kind="ghost" small onPress={probar} />
        </View>
      </Card>

      <Card>
        <SectionTitle>Mis recordatorios</SectionTitle>
        {lista.length === 0 && <Text style={s.sub}>{tx('Aún no tienes ninguno. Añade el primero, por ejemplo el cambio de agua semanal.')}</Text>}
        {lista.map((r) => {
          const info = tipoInfo(r.tipo);
          const est = estadoRecordatorio(r, ahora);
          return (
            <View key={r.id} style={s.item}>
              <Text style={s.name}>{info.emoji} {tx(r.titulo)}</Text>
              <Text style={[s.sub, est === 'vencido' && { color: t.incompatible.fg, fontWeight: '700' }]}>{textoCuando(r, ahora)} · {textoRepeticion(r.cadaDias)}</Text>
              <View style={s.actions}>
                <Button label={tx('✅ Hecho')} small onPress={() => tank.recordatorioHecho(r.id)} />
                <Button label={tx('Mañana')} kind="ghost" small onPress={() => tank.recordatorioPosponer(r.id)} />
                <Button label={r.activo ? 'Pausar' : 'Reanudar'} kind="ghost" small onPress={() => tank.editarRecordatorio({ ...r, activo: !r.activo })} />
                <Button label="🗑️" kind="ghost" small onPress={() => tank.quitarRecordatorio(r)} />
              </View>
            </View>
          );
        })}
        <View style={{ height: 12 }} />
        {!form ? (
          <Button label={tx('+ Nuevo recordatorio')} onPress={() => setForm(true)} />
        ) : (
          <View>
            <View style={s.row}>
              {TIPOS_RECORDATORIO.map((x) => <Chip key={x.id} label={`${x.emoji} ${tx(x.nombre)}`} selected={x.id === tipo} onPress={() => elegirTipo(x.id)} />)}
            </View>
            <View style={[s.row, { marginTop: 8 }]}>
              <Stepper label={tx('Repetir cada (días)')} value={cada} unit="" step={1} min={1} max={90} onChange={setCada} />
              <Stepper label={tx('Hora del aviso')} value={hora} unit="h" step={1} min={0} max={23} onChange={setHora} />
            </View>
            <View style={{ flexDirection: 'row', columnGap: 10 }}>
              <View style={{ flex: 1 }}><Button label={tx('Guardar')} onPress={guardar} /></View>
              <View style={{ flex: 1 }}><Button label={tx('Cancelar')} kind="ghost" onPress={() => setForm(false)} /></View>
            </View>
          </View>
        )}
      </Card>
    </View>
  );
}
