import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { TankState } from '../screens/tankState';
import { useStyles, useTheme } from '../theme';
import { Button, Chip } from './ui';
import { useI18n } from '../i18n';

/** Lista de acuarios guardados: cambiar, crear, renombrar y borrar. */
export function AquariumSwitcher({ tank }: { tank: TankState }) {
  const { tx } = useI18n();
  const t = useTheme();
  const [confirmar, setConfirmar] = useState(false);
  const s = useStyles((p) => ({
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    input: { backgroundColor: p.surfaceAlt, borderRadius: 14, borderWidth: 1, borderColor: p.border, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, color: p.text, fontWeight: '700', marginTop: 4, marginBottom: 10 },
    label: { color: p.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
    actions: { flexDirection: 'row', columnGap: 10 },
  }));
  return (
    <View>
      <Text style={s.label}>{tx('Mis acuarios ({n})', { n: tank.acuarios.length })}</Text>
      <View style={s.row}>
        {tank.acuarios.map((a) => (
          <Chip key={a.id} label={`${a.tipo === 'marina' ? '🌊' : '💧'} ${tx(a.nombre)}`} selected={a.id === tank.activoId} onPress={() => { setConfirmar(false); tank.cambiarAcuario(a.id); }} />
        ))}
        <Chip label={tx('＋ Nuevo')} tone="ok" onPress={() => { setConfirmar(false); tank.nuevoAcuario(); }} />
      </View>
      <TextInput style={s.input} value={tank.nombre} onChangeText={tank.renombrar} placeholder={tx('Nombre del acuario')} placeholderTextColor={t.muted} maxLength={30} />
      <View style={s.actions}>
        {confirmar ? (
          <>
            <Button label={tx('Sí, borrar este acuario')} small onPress={() => { setConfirmar(false); tank.borrarAcuario(); }} />
            <Button label={tx('No')} kind="ghost" small onPress={() => setConfirmar(false)} />
          </>
        ) : (
          <Button label={tx('🗑️ Borrar este acuario')} kind="ghost" small onPress={() => setConfirmar(true)} />
        )}
      </View>
    </View>
  );
}
