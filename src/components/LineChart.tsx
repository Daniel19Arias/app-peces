import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { estadoValor, fechaCorta, pathRelleno, pathSuave } from '../logic';
import type { Punto, Pt } from '../logic';
import type { Range } from '../types';
import { useStyles, useTheme } from '../theme';

const H = 230;
const PAD = { l: 40, r: 16, t: 16, b: 28 };

interface Props {
  puntos: readonly Punto[];
  color: string;
  decimales: number;
  unidad: string;
  /** Zona ideal sombreada. */
  rango: Range | null;
  seleccion: number | null;
  onSelect: (i: number | null) => void;
}

/** Gráfica de líneas suaves con degradado, zona ideal, marcadores y animación de dibujo. */
export function LineChart({ puntos, color, decimales, unidad, rango, seleccion, onSelect }: Props) {
  const t = useTheme();
  const [w, setW] = useState(0);
  const [prog, setProg] = useState(0);
  const anim = useRef(new Animated.Value(0)).current;

  // La línea se «dibuja» de izquierda a derecha cada vez que cambian los datos.
  const firma = puntos.map((p) => `${p.t}:${p.v}`).join('|');
  useEffect(() => {
    anim.setValue(0);
    const id = anim.addListener(({ value }) => setProg(value));
    Animated.timing(anim, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => anim.removeListener(id);
  }, [firma, w, anim]);

  const s = useStyles((p) => ({ box: { height: H, borderRadius: 16, overflow: 'hidden', backgroundColor: p.surfaceAlt } }));

  const g = useMemo(() => {
    if (w <= 0 || !puntos.length) return null;
    const vals = puntos.map((p) => p.v);
    let lo = Math.min(...vals, ...(rango ? [rango[0]] : []));
    let hi = Math.max(...vals, ...(rango ? [rango[1]] : []));
    if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.12;
    lo -= pad; hi += pad;
    const iw = w - PAD.l - PAD.r;
    const ih = H - PAD.t - PAD.b;
    const t0 = puntos[0].t;
    const t1 = puntos[puntos.length - 1].t;
    const X = (tt: number) => PAD.l + (t1 === t0 ? iw / 2 : ((tt - t0) / (t1 - t0)) * iw);
    const Y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * ih;
    const pts: Pt[] = puntos.map((p) => ({ x: X(p.t), y: Y(p.v) }));
    const ticks = [0, 1, 2, 3].map((i) => lo + ((hi - lo) * i) / 3);
    return { pts, X, Y, ticks, iw, ih, t0, t1, fondo: PAD.t + ih };
  }, [w, puntos, rango]);

  const gid = useMemo(() => `g${Math.random().toString(36).slice(2, 8)}`, []);
  const fmt = (v: number) => v.toFixed(decimales);

  return (
    <View style={s.box} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {g && (
        <Svg width={w} height={H}>
          <Defs>
            <LinearGradient id={`${gid}f`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.45} />
              <Stop offset="1" stopColor={color} stopOpacity={0.02} />
            </LinearGradient>
            <ClipPath id={`${gid}c`}>
              <Rect x={0} y={0} width={PAD.l + g.iw * prog + (prog >= 1 ? PAD.r : 0)} height={H} />
            </ClipPath>
          </Defs>

          {g.ticks.map((v, i) => (
            <G key={i}>
              <Line x1={PAD.l} x2={w - PAD.r} y1={g.Y(v)} y2={g.Y(v)} stroke={t.border} strokeWidth={1} strokeDasharray="3 5" />
              <SvgText x={PAD.l - 6} y={g.Y(v) + 4} fontSize={10.5} fill={t.muted} textAnchor="end">{fmt(v)}</SvgText>
            </G>
          ))}

          {rango && (
            <G>
              <Rect
                x={PAD.l} width={g.iw}
                y={Math.max(PAD.t, g.Y(rango[1]))}
                height={Math.max(2, Math.min(g.fondo, g.Y(rango[0])) - Math.max(PAD.t, g.Y(rango[1])))}
                fill="#2FB67C" opacity={t.dark ? 0.22 : 0.18} rx={6}
              />
              <SvgText x={w - PAD.r - 4} y={Math.max(PAD.t, g.Y(rango[1])) + 12} fontSize={10} fontWeight="bold" fill={t.ok.fg} textAnchor="end">
                zona ideal {rango[0]}–{rango[1]}
              </SvgText>
            </G>
          )}

          <G clipPath={`url(#${gid}c)`}>
            {g.pts.length > 1 && <Path d={pathRelleno(g.pts, g.fondo)} fill={`url(#${gid}f)`} />}
            {g.pts.length > 1 && <Path d={pathSuave(g.pts)} stroke={color} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          </G>

          {g.pts.map((p, i) => {
            const aparece = prog * (g.pts.length + 1) > i + 0.5;
            if (!aparece) return null;
            const fuera = estadoValor(puntos[i].v, rango) === 'fuera';
            const sel = seleccion === i;
            return (
              <G key={puntos[i].entryId}>
                {sel && <Circle cx={p.x} cy={p.y} r={13} fill={color} opacity={0.2} />}
                <Circle cx={p.x} cy={p.y} r={sel ? 7 : 5} fill={t.surface} stroke={fuera ? '#E5484D' : color} strokeWidth={3} />
                <Circle cx={p.x} cy={p.y} r={18} fill="transparent" onPress={() => onSelect(sel ? null : i)} />
              </G>
            );
          })}

          <SvgText x={PAD.l} y={H - 8} fontSize={10.5} fill={t.muted}>{fechaCorta(g.t0)}</SvgText>
          {g.t1 !== g.t0 && <SvgText x={w - PAD.r} y={H - 8} fontSize={10.5} fill={t.muted} textAnchor="end">{fechaCorta(g.t1)}</SvgText>}
          {puntos.length > 2 && g.t1 - g.t0 > 86_400_000 * 3 && (
            <SvgText x={PAD.l + g.iw / 2} y={H - 8} fontSize={10.5} fill={t.muted} textAnchor="middle">{fechaCorta((g.t0 + g.t1) / 2)}</SvgText>
          )}
        </Svg>
      )}
      <Bubbles />
      {unidad ? <Text style={{ position: 'absolute', top: 4, left: 8, fontSize: 10.5, color: t.muted, fontWeight: '700' }}>{unidad}</Text> : null}
    </View>
  );
}

/** Burbujitas que suben por detrás de la gráfica (tema pecera). */
function Bubbles() {
  const items = useRef([
    { left: '12%', size: 8, dur: 5200, delay: 0 },
    { left: '38%', size: 5, dur: 6400, delay: 1500 },
    { left: '64%', size: 10, dur: 5800, delay: 700 },
    { left: '86%', size: 6, dur: 7000, delay: 2600 },
  ]).current;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      {items.map((b, i) => <Bubble key={i} {...b} />)}
    </View>
  );
}

function Bubble({ left, size, dur, delay }: { left: string; size: number; dur: number; delay: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: dur, delay, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v, dur, delay]);
  return (
    <Animated.View
      style={{
        position: 'absolute', left: left as `${number}%`, bottom: 0, width: size, height: size, borderRadius: size / 2,
        borderWidth: 1.2, borderColor: 'rgba(255,255,255,0.7)', backgroundColor: 'rgba(255,255,255,0.18)',
        opacity: v.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 0.8, 0.5, 0] }),
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -H] }) }, { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 6, -4] }) }],
      }}
    />
  );
}

