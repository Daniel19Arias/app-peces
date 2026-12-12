import { useMemo } from 'react';
import { Text } from 'react-native';
import { consejoDelDia } from '../logic';
import { Card } from './ui';
import { useStyles } from '../theme';
import type { TankState } from '../screens/tankState';
import { useI18n } from '../i18n';

/** Consejo del día: un truco de cuidado según los peces y plantas del acuario activo. */
export function ConsejoCard({ tank }: { tank: TankState }) {
  const { tx, lang } = useI18n();
  const a = tank.acuarioActivo;
  // Se recalcula al cambiar el acuario, sus peces/plantas o el idioma; dentro del mismo día el consejo es el mismo.
  const c = useMemo(() => consejoDelDia(a, Date.now()), [a.id, a.peces, a.plantas, a.registros, lang]);
  const s = useStyles((t) => ({
    tit: { fontWeight: '900', color: t.text, fontSize: 14.5 },
    txt: { color: t.text, fontSize: 14, lineHeight: 20, marginTop: 4 },
    sub: { color: t.muted, fontSize: 12, marginTop: 6 },
  }));
  return (
    <Card>
      <Text style={s.tit}>{tx('💡 Consejo del día')}</Text>
      <Text style={s.txt}>{c.icono} {tx(c.texto, c.vars)}</Text>
      <Text style={s.sub}>{c.personal ? tx('Según los peces y plantas de «{nombre}».', { nombre: a.nombre }) : tx('Consejo general de cuidado.')}</Text>
    </Card>
  );
}
