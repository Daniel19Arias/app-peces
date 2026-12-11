import { useState } from 'react';
import { Platform, Share, Text, View } from 'react-native';
import { informeHtml, resumenTexto } from '../logic';
import { Button, Card, SectionTitle } from '../components/ui';
import { useStyles } from '../theme';
import type { TankState } from './tankState';
import { useI18n } from '../i18n';

/** Compartir el acuario y su diario: texto por cualquier app (móvil) o informe imprimible / PDF (web). */
export function ExportCard({ tank }: { tank: TankState }) {
  const { tx } = useI18n();
  const [aviso, setAviso] = useState('');
  const s = useStyles((t) => ({ muted: { color: t.muted, fontSize: 13, lineHeight: 19, marginTop: 8 } }));
  const a = tank.acuarioActivo;

  const compartir = async () => {
    try { await Share.share({ title: a.nombre, message: resumenTexto(a, Date.now()) }); setAviso(''); }
    catch { setAviso(tx('No se pudo abrir el menú de compartir.')); }
  };
  const pdf = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const w = window.open('', '_blank');
    if (!w) return setAviso(tx('El navegador bloqueó la ventana. Permite las ventanas emergentes e inténtalo de nuevo.'));
    w.document.write(informeHtml(a, Date.now()));
    w.document.close();
    w.focus();
    w.print(); // en el diálogo de impresión elige «Guardar como PDF»
  };

  return (
    <Card>
      <SectionTitle>{tx('📤 Compartir o exportar')}</SectionTitle>
      <View style={{ flexDirection: 'row', columnGap: 10 }}>
        <View style={{ flex: 1 }}><Button label={tx('Compartir resumen')} small onPress={compartir} /></View>
        {Platform.OS === 'web' && <View style={{ flex: 1 }}><Button label={tx('Informe PDF')} small kind="ghost" onPress={pdf} /></View>}
      </View>
      {aviso ? <Text style={s.muted}>⚠️ {tx(aviso)}</Text> : null}
      <Text style={s.muted}>{tx('Se comparte un resumen de «{nombre}»: peces, plantas, últimas mediciones y cuidados.', { nombre: a.nombre })} {Platform.OS === 'web' ? '' : tx('El PDF solo está en la versión web por ahora.')}</Text>
    </Card>
  );
}
