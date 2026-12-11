import { useMemo, useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import { getPlant, getSpecies } from '..';
import { clamp01, densidad, estadoMapa, moverColocado, sincronizarMapa } from '../logic';
import type { Colocado, NivelDensidad } from '../logic';
import { useStyles, useTheme } from '../theme';
import type { TankState } from '../screens/tankState';
import { Card, SectionTitle } from './ui';

const TAM = 44;
const NIVELES: Record<NivelDensidad, { texto: string; tono: 'ok' | 'aviso' | 'incompatible' }> = {
  holgado: { texto: 'Holgado', tono: 'ok' },
  justo: { texto: 'Justo', tono: 'ok' },
  lleno: { texto: 'Casi lleno', tono: 'aviso' },
  sobrepoblado: { texto: 'Sobrepoblado', tono: 'incompatible' },
};

function Marca({ c, ancho, alto, color, borde, cantidad, seleccionado, onSelect, onMove }: {
  c: Colocado; ancho: number; alto: number; color: string; borde: string; cantidad?: number; seleccionado: boolean;
  onSelect: () => void; onMove: (x: number, y: number) => void;
}) {
  const ini = useRef({ x: 0, y: 0 });
  const ref = useRef({ c, ancho, alto, onMove, onSelect });
  ref.current = { c, ancho, alto, onMove, onSelect };
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { ini.current = { x: ref.current.c.x, y: ref.current.c.y }; ref.current.onSelect(); },
    onPanResponderMove: (_e, g) => {
      const { ancho: w, alto: h } = ref.current;
      ref.current.onMove(clamp01(ini.current.x + g.dx / Math.max(1, w - TAM)), clamp01(ini.current.y + g.dy / Math.max(1, h - TAM)));
    },
  }), []);
  const sp = c.tipo === 'pez' ? getSpecies(c.ref) : undefined;
  const icono = c.tipo === 'planta' ? '🌿' : sp?.agua === 'marina' ? '🐠' : '🐟';
  const nombre = c.tipo === 'pez' ? sp?.nombreComun : getPlant(c.ref)?.nombreComun;
  return (
    <View
      {...pan.panHandlers}
      accessibilityLabel={`${nombre ?? c.ref}. Arrastra para moverlo`}
      style={{
        position: 'absolute', width: TAM, height: TAM, borderRadius: TAM / 2, alignItems: 'center', justifyContent: 'center',
        left: c.x * (ancho - TAM), top: c.y * (alto - TAM), backgroundColor: color,
        borderWidth: seleccionado ? 3 : 2, borderColor: seleccionado ? '#fff' : borde, zIndex: seleccionado ? 5 : 1,
      }}
    >
      <Text style={{ fontSize: 22 }}>{icono}</Text>
      {cantidad && cantidad > 1 ? (
        <View style={{ position: 'absolute', right: -4, bottom: -4, backgroundColor: '#0b3954', borderRadius: 9, paddingHorizontal: 5, minWidth: 18, alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>×{cantidad}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Esquema del acuario: arrastra peces y plantas; el color indica compatibilidad y se ve la densidad. */
export function MapaAcuario({ tank }: { tank: TankState }) {
  const th = useTheme();
  const [ancho, setAncho] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const s = useStyles((t) => ({
    lienzo: { borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: t.border, backgroundColor: t.primarySoft },
    arena: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '9%', backgroundColor: t.surfaceAlt, opacity: 0.8 },
    meta: { color: t.muted, fontSize: 13, lineHeight: 18, marginTop: 8 },
    barra: { height: 10, borderRadius: 5, backgroundColor: t.surfaceAlt, overflow: 'hidden', marginTop: 6 },
    zona: { color: t.muted, fontSize: 12, marginTop: 4 },
  }));
  const mapa = useMemo(() => sincronizarMapa(tank.mapa, tank.peces, tank.plantas), [tank.mapa, tank.peces, tank.plantas]);
  const estados = useMemo(() => estadoMapa(mapa, tank.tank), [mapa, tank.tank]);
  const dens = useMemo(() => densidad(tank.tank), [tank.tank]);
  if (mapa.length === 0) return null;

  const alto = Math.round(Math.max(ancho, 240) * 0.62);
  const nivel = NIVELES[dens.nivel];
  const colNivel = th[nivel.tono];
  const elegido = sel ? mapa.find((c) => c.id === sel) : undefined;
  const estado = elegido ? estados[elegido.id] : undefined;
  const cantidades = new Map(tank.peces.map((p) => [`pez:${p.speciesId}`, p.cantidad]));
  const mover = (id: string, x: number, y: number) => tank.setMapa(moverColocado(mapa, id, x, y));
  const pctZona = (cm: number) => (dens.cmTotales > 0 ? Math.round((cm / dens.cmTotales) * 100) : 0);

  return (
    <Card>
      <SectionTitle>🗺️ Mapa del acuario</SectionTitle>
      <Text style={s.meta}>Arrastra cada pez o planta donde quieras. El color indica cómo encaja: verde bien, naranja aviso, rojo problema.</Text>
      <View
        style={[s.lienzo, { height: alto, marginTop: 10 }]}
        onLayout={(e) => setAncho(e.nativeEvent.layout.width)}
      >
        <View style={s.arena} pointerEvents="none" />
        {ancho > 0 && mapa.map((c) => {
          const st = estados[c.id];
          const col = th[st.severity === 'compatible' ? 'ok' : st.severity];
          return (
            <Marca
              key={c.id} c={c} ancho={ancho} alto={alto} color={col.bg} borde={col.fg}
              cantidad={cantidades.get(c.id)} seleccionado={sel === c.id}
              onSelect={() => setSel(c.id)} onMove={(x, y) => mover(c.id, x, y)}
            />
          );
        })}
      </View>
      {elegido && estado && (
        <Text style={[s.meta, { color: th.text }]}>
          {(elegido.tipo === 'pez' ? getSpecies(elegido.ref)?.nombreComun : getPlant(elegido.ref)?.nombreComun) ?? elegido.ref}
          {estado.motivos.length === 0 ? ': sin problemas.' : `: ${estado.motivos.join(' ')}`}
          {estado.cerca.length > 0 ? ' ⚠️ Está demasiado cerca de un pez incompatible; sepáralos en el esquema.' : ''}
        </Text>
      )}
      <Text style={[s.meta, { fontWeight: '800', color: colNivel.fg }]}>
        Densidad: {nivel.texto} · {Math.round(dens.cmTotales)} cm de pez adulto, necesitan ~{Math.round(dens.litrosNecesarios)} L de {tank.litros} L
      </Text>
      <View style={s.barra}>
        <View style={{ height: 10, width: `${Math.min(100, Math.round(dens.ocupacion * 100))}%`, backgroundColor: colNivel.fg }} />
      </View>
      {dens.cmTotales > 0 && (
        <Text style={s.zona}>
          Reparto: superficie {pctZona(dens.zonas.superficie)}% · medio {pctZona(dens.zonas.medio)}% · fondo {pctZona(dens.zonas.fondo)}%
        </Text>
      )}
    </Card>
  );
}
