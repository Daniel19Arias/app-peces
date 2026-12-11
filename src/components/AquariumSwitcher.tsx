import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { TankState } from '../screens/tankState';
import { useStyles, useTheme } from '../theme';
import { Button, Chip } from './ui';

/** Lista de acuarios guardados: cambiar, crear, renombrar y borrar. */
export function AquariumSwitcher({ tank }: { tank: TankState }) {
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
      <Text style={s.label}>Mis acuarios ({tank.acuarios.length})</Text>
      <View style={s.row}>
        {tank.acuarios.map((a) => (
          <Chip key={a.id} label={`${a.tipo === 'marina' ? '🌊' : '💧'} ${a.nombre}`} selected={a.id === tank.activoId} onPress={() => { setConfirmar(false); tank.cambiarAcuario(a.id); }} />
        ))}
        <Chip label="＋ Nuevo" tone="ok" onPress={() => { setConfirmar(false); tank.nuevoAcuario(); }} />
      </View>
      <TextInput style={s.input} value={tank.nombre} onChangeText={tank.renombrar} placeholder="Nombre del acuario" placeholderTextColor={t.muted} maxLength={30} />
      <View style={s.actions}>
        {confirmar ? (
          <>
            <Button label="Sí, borrar este acuario" small onPress={() => { setConfirmar(false); tank.borrarAcuario(); }} />
            <Button label="No" kind="ghost" small onPress={() => setConfirmar(false)} />
          </>
        ) : (
          <Button label="🗑️ Borrar este acuario" kind="ghost" small onPress={() => setConfirmar(true)} />
        )}
      </View>
    </View>
  );
}
