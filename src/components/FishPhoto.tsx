import { useState } from 'react';
import { Image, Linking, Pressable, Text, View } from 'react-native';
import { ImageViewer } from './ImageViewer';
import type { Species } from '../types';
import { fotoDe, type FotoEspecie } from '../data/imagenes';
import { fotoPlantaDe } from '../data/imagenesPlantas';
import { useStyles } from '../theme';
import { nom, useI18n } from '../i18n';

const creditoTxt = (f: FotoEspecie) => `Foto: ${f.autor} · ${f.licencia} · Wikimedia Commons`;

/** Miniatura con foto por URL (caché del sistema) o marcador si falta o falla. Si `ampliable`, al tocarla se abre en grande. */
function Miniatura({ foto, titulo, marcador, size, radius, ampliable }: { foto?: FotoEspecie; titulo: string; marcador: string; size: number; radius: number; ampliable?: boolean }) {
  const { tx } = useI18n();
  const [fallo, setFallo] = useState(false);
  const [grande, setGrande] = useState(false);
  const s = useStyles((t) => ({
    box: { width: size, height: size, borderRadius: radius, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  }));
  const hayFoto = !!foto && !fallo;
  const contenido = (
    <View style={s.box}>
      {hayFoto ? (
        <Image source={{ uri: foto!.url, cache: 'force-cache' }} style={{ width: size, height: size }} resizeMode="cover" onError={() => setFallo(true)} accessibilityLabel={tx('Foto de {titulo}', { titulo })} />
      ) : (
        <Text style={{ fontSize: size * 0.5 }} accessibilityLabel={tx('Sin foto')}>{marcador}</Text>
      )}
    </View>
  );
  if (!ampliable || !hayFoto) return contenido;
  return (
    <>
      <Pressable onPress={() => setGrande(true)} accessibilityRole="imagebutton" accessibilityLabel={tx('Ampliar foto de {titulo}', { titulo })}>{contenido}</Pressable>
      <ImageViewer foto={grande ? { url: foto!.url, titulo, credito: creditoTxt(foto!), fuente: foto!.fuente } : null} onClose={() => setGrande(false)} />
    </>
  );
}

/** Foto de la especie o, si falta o falla, un marcador de pecera. */
export function FishPhoto({ sp, size = 46, radius, ampliable }: { sp: Pick<Species, 'id' | 'nombreComun' | 'agua'>; size?: number; radius?: number; ampliable?: boolean }) {
  useI18n();
  return <Miniatura foto={fotoDe(sp.id)} titulo={nom(sp)} marcador={sp.agua === 'marina' ? '🐠' : '🐟'} size={size} radius={radius ?? size / 2} ampliable={ampliable} />;
}

/** Foto de la planta o, si falta o falla, el marcador 🌿. */
export function PlantPhoto({ plant, size = 46, radius, ampliable }: { plant: { id: string; nombreComun: string }; size?: number; radius?: number; ampliable?: boolean }) {
  useI18n();
  return <Miniatura foto={fotoPlantaDe(plant.id)} titulo={nom(plant)} marcador="🌿" size={size} radius={radius ?? size / 2} ampliable={ampliable} />;
}

/** Crédito de la foto (autor, licencia y enlace). Nada si la especie no tiene foto. */
export function FotoCredito({ id, planta }: { id: string; planta?: boolean }) {
  const foto = planta ? fotoPlantaDe(id) : fotoDe(id);
  if (!foto) return null;
  return (
    <Pressable onPress={() => Linking.openURL(foto.fuente)} accessibilityRole="link" style={{ marginTop: 8 }}>
      <Text style={{ fontSize: 11.5, textDecorationLine: 'underline', color: '#666' }}>
        {creditoTxt(foto)}
      </Text>
    </Pressable>
  );
}
