import { Text, View } from 'react-native';
import { nivelConfianza } from '../logic/identify';
import { useI18n } from '../i18n';

/** Aviso según la confianza de la mejor candidata. No muestra nada si es alta. */
export function ConfianzaAviso({ confianza, demo }: { confianza: number; demo?: boolean }) {
  const { tx } = useI18n();
  if (demo) return null;
  const n = nivelConfianza(confianza);
  if (n === 'alta') return null;
  const baja = n === 'baja';
  return (
    <View style={{ backgroundColor: baja ? '#FEE2E2' : '#FEF3C7', borderRadius: 12, padding: 10, marginBottom: 12 }}>
      <Text style={{ color: baja ? '#991B1B' : '#92400E', fontWeight: '800', fontSize: 13, lineHeight: 19 }}>
        {baja
          ? tx('⚠️ Confianza BAJA: es muy posible que no sea ninguna de estas. No te fíes sin comprobarlo; prueba con otra foto más cerca y con buena luz.')
          : tx('⚠️ Confianza media: puede haber un error. Compara con la foto y confirma tú que sea la correcta.')}
      </Text>
    </View>
  );
}

export const etiquetaConfianza = (c: number) => `${c}% · ${{ alta: 'alta', media: 'media', baja: 'baja' }[nivelConfianza(c)]}`;
