import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Linking, Modal, PanResponder, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { distancia, limitaDesplazamiento, limitaZoom, zoomPellizco } from '../logic/zoom';
import { useI18n } from '../i18n';

export type FotoVisor = { url: string; titulo: string; credito?: string; fuente?: string };

/**
 * Visor a pantalla completa: fondo oscuro, apertura suave, zoom con pellizco (dos dedos),
 * arrastre al ampliar, doble toque para ampliar/reducir y cierre tocando fuera o con ✕.
 * Solo usa APIs de React Native incluidas en Expo Go.
 */
export function ImageViewer({ foto, onClose, pie, onBorrar, onEditar }: { foto: FotoVisor | null; onClose: () => void; pie?: ReactNode; onBorrar?: () => void; onEditar?: () => void }) {
  const { tx } = useI18n();
  const { width, height } = useWindowDimensions();
  const lado = Math.min(width - 24, height * 0.7, 900);
  const aparece = useRef(new Animated.Value(0)).current;
  const zoom = useRef(new Animated.Value(1)).current;
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const est = useRef({ zoom: 1, x: 0, y: 0, d0: 0, z0: 1, x0: 0, y0: 0, moved: false, ultimoToque: 0 });
  const [cargando, setCargando] = useState(true);
  const ladoRef = useRef(lado);
  ladoRef.current = lado;

  useEffect(() => {
    if (!foto) return;
    est.current = { zoom: 1, x: 0, y: 0, d0: 0, z0: 1, x0: 0, y0: 0, moved: false, ultimoToque: 0 };
    zoom.setValue(1); x.setValue(0); y.setValue(0); aparece.setValue(0); setCargando(true);
    Animated.timing(aparece, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [foto?.url]); // eslint-disable-line react-hooks/exhaustive-deps

  const cierra = () => {
    Animated.timing(aparece, { toValue: 0, duration: 160, useNativeDriver: true }).start(() => onClose());
  };

  const aplica = (z: number, px: number, py: number) => {
    const c = est.current;
    c.zoom = limitaZoom(z);
    c.x = limitaDesplazamiento(px, ladoRef.current, c.zoom);
    c.y = limitaDesplazamiento(py, ladoRef.current, c.zoom);
    zoom.setValue(c.zoom); x.setValue(c.x); y.setValue(c.y);
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          const c = est.current;
          c.d0 = 0; c.z0 = c.zoom; c.x0 = c.x; c.y0 = c.y; c.moved = false;
        },
        onPanResponderMove: (e, g) => {
          const c = est.current;
          const t = e.nativeEvent.touches;
          if (Math.abs(g.dx) + Math.abs(g.dy) > 6) c.moved = true;
          if (t.length >= 2) {
            c.moved = true;
            const d = distancia({ x: t[0].pageX, y: t[0].pageY }, { x: t[1].pageX, y: t[1].pageY });
            if (!c.d0) { c.d0 = d; c.z0 = c.zoom; return; }
            aplica(zoomPellizco(c.z0, c.d0, d), c.x, c.y);
          } else if (c.zoom > 1) {
            c.d0 = 0;
            aplica(c.zoom, c.x0 + g.dx, c.y0 + g.dy);
          }
        },
        onPanResponderRelease: () => {
          const c = est.current;
          if (c.moved) { c.x0 = c.x; c.y0 = c.y; return; }
          const ahora = Date.now();
          if (ahora - c.ultimoToque < 300) {
            c.ultimoToque = 0;
            const z = c.zoom > 1 ? 1 : 2.5;
            Animated.parallel([
              Animated.timing(zoom, { toValue: z, duration: 180, useNativeDriver: true }),
              Animated.timing(x, { toValue: 0, duration: 180, useNativeDriver: true }),
              Animated.timing(y, { toValue: 0, duration: 180, useNativeDriver: true }),
            ]).start();
            c.zoom = z; c.x = 0; c.y = 0;
          } else {
            c.ultimoToque = ahora;
          }
        },
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  if (!foto) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={cierra} statusBarTranslucent>
      <Animated.View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', opacity: aparece }}>
        {/* Tocar fuera de la foto cierra */}
        <Pressable style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} onPress={cierra} accessibilityLabel={tx('Cerrar foto')} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} pointerEvents="box-none">
          <Animated.View
            {...pan.panHandlers}
            style={{ width: lado, height: lado, transform: [{ translateX: x }, { translateY: y }, { scale: zoom }, { scale: aparece.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }}
          >
            <Image source={{ uri: foto.url, cache: 'force-cache' }} style={{ width: lado, height: lado }} resizeMode="contain" onLoadEnd={() => setCargando(false)} accessibilityLabel={foto.titulo} />
            {cargando && <Text style={{ position: 'absolute', alignSelf: 'center', top: '48%', color: '#ccc' }}>{tx('Cargando…')}</Text>}
          </Animated.View>
        </View>
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 28 }}>
          <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700', textAlign: 'center' }}>{foto.titulo}</Text>
          {foto.credito ? (
            <Pressable onPress={() => foto.fuente && Linking.openURL(foto.fuente)} accessibilityRole="link">
              <Text style={{ color: '#ddd', fontSize: 12, textAlign: 'center', marginTop: 4, textDecorationLine: 'underline' }}>{foto.credito}</Text>
            </Pressable>
          ) : null}
          {pie}
          <Text style={{ color: '#999', fontSize: 11, textAlign: 'center', marginTop: 4 }}>{tx('Pellizca para ampliar · toca fuera para cerrar')}</Text>
        </View>
        {(onBorrar || onEditar) && (
          <View style={{ position: 'absolute', top: 44, left: 16, flexDirection: 'row', columnGap: 10 }}>
            {onEditar && (
              <Pressable onPress={onEditar} accessibilityRole="button" accessibilityLabel={tx('Editar título y nota')} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 18 }}>✏️</Text>
              </Pressable>
            )}
            {onBorrar && (
              <Pressable onPress={onBorrar} accessibilityRole="button" accessibilityLabel={tx('Borrar foto')} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(220,60,60,0.75)', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 18 }}>🗑️</Text>
              </Pressable>
            )}
          </View>
        )}
        <Pressable onPress={cierra} accessibilityRole="button" accessibilityLabel={tx('Cerrar')} style={{ position: 'absolute', top: 44, right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 20 }}>✕</Text>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}
