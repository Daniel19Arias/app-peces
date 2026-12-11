import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { alertas } from '../logic';
import { Card } from './ui';
import { useStyles } from '../theme';
import type { TankState } from '../screens/tankState';
import { useI18n } from '../i18n';

/** Avisos inteligentes del diario: valores peligrosos, cambios bruscos y salidas de rango. */
export function AlertasCard({ tank }: { tank: TankState }) {
  const { tx, lang } = useI18n();
  const lista = useMemo(() => alertas(tank.registros, tank.peces.map((p) => p.speciesId), Date.now()), [tank.registros, tank.peces, lang]);
  const s = useStyles((t) => ({
    tit: { fontWeight: '900', color: t.text, fontSize: 14.5 },
    det: { color: t.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
    fila: { marginTop: 8 },
  }));
  if (!lista.length) return null;
  return (
    <Card tone="accent">
      <Text style={s.tit}>{tx('🚨 Alertas de tu agua')}</Text>
      {lista.map((a) => (
        <View key={a.param} style={s.fila}>
          <Text style={s.tit}>{a.gravedad === 'peligro' ? '🔴' : '🟠'} {a.titulo}</Text>
          <Text style={s.det}>{a.detalle}</Text>
        </View>
      ))}
    </Card>
  );
}
