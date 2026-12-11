import { useState } from 'react';
import { Image, Linking, Pressable, Text, View } from 'react-native';
import type { Species } from '../types';
import { fotoDe } from '../data/imagenes';
import { useStyles } from '../theme';

/** Foto de la especie (por URL, con caché del sistema) o, si falta o falla, un marcador de pecera. */
export function FishPhoto({ sp, size = 46, radius }: { sp: Pick<Species, 'id' | 'nombreComun' | 'agua'>; size?: number; radius?: number }) {
  const foto = fotoDe(sp.id);
  const [fallo, setFallo] = useState(false);
  const r = radius ?? size / 2;
  const s = useStyles((t) => ({
    box: { width: size, height: size, borderRadius: r, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  }));
  return (
    <View style={s.box}>
      {foto && !fallo ? (
        <Image
          source={{ uri: foto.url, cache: 'force-cache' }}
          style={{ width: size, height: size }}
          resizeMode="cover"
          onError={() => setFallo(true)}
          accessibilityLabel={`Foto de ${sp.nombreComun}`}
        />
      ) : (
        <Text style={{ fontSize: size * 0.5 }} accessibilityLabel="Sin foto">{sp.agua === 'marina' ? '🐠' : '🐟'}</Text>
      )}
    </View>
  );
}

/** Crédito de la foto (autor, licencia y enlace). Nada si la especie no tiene foto. */
export function FotoCredito({ id }: { id: string }) {
  const foto = fotoDe(id);
  if (!foto) return null;
  return (
    <Pressable onPress={() => Linking.openURL(foto.fuente)} accessibilityRole="link" style={{ marginTop: 8 }}>
      <Text style={{ fontSize: 11.5, textDecorationLine: 'underline', color: '#666' }}>
        Foto: {foto.autor} · {foto.licencia} · Wikimedia Commons
      </Text>
    </Pressable>
  );
}
