import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { crearItem, formatoEuro, parsePrecio, subtotal, totalComprado, totalLista } from '../logic';
import type { ItemCompra, ListaCompra } from '../logic';
import { Button, Card, Chip, SectionTitle, Segmented } from '../components/ui';
import { useStyles, useTheme } from '../theme';
import type { TankState } from './tankState';
import { useI18n } from '../i18n';

/** Lista de deseos y lista de compra con coste total estimado. */
export default function ShoppingScreen({ tank }: { tank: TankState }) {
  const { tx } = useI18n();
  const t = useTheme();
  const [lista, setLista] = useState<ListaCompra>('compra');
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [cant, setCant] = useState(1);
  const s = useStyles((p) => ({
    sub: { color: p.muted, fontSize: 13.5, lineHeight: 19 },
    big: { fontSize: 28, fontWeight: '900', color: p.text, letterSpacing: -0.5 },
    item: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: p.border },
    nombre: { color: p.text, fontSize: 16, fontWeight: '800' },
    actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 8, marginTop: 8 },
    input: { backgroundColor: p.surfaceAlt, color: p.text, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, marginBottom: 8 },
  }));
  const items = tank.compras.filter((i) => i.lista === lista);
  const pendientes = items.filter((i) => !i.comprado);
  const hechos = items.filter((i) => i.comprado);
  const total = totalLista(tank.compras, lista);

  const anadir = () => {
    if (!nombre.trim()) return;
    tank.anadirCompra(crearItem(nombre, parsePrecio(precio), cant, lista));
    setNombre(''); setPrecio(''); setCant(1);
  };
  const fila = (i: ItemCompra) => (
    <View key={i.id} style={s.item}>
      <Text style={[s.nombre, i.comprado && { textDecorationLine: 'line-through', color: t.muted }]}>{i.nombre}</Text>
      <Text style={s.sub}>{i.cantidad} × {formatoEuro(i.precio)} = {formatoEuro(subtotal(i))}</Text>
      <View style={s.actions}>
        <Button label={i.comprado ? 'Deshacer' : '✅ Comprado'} small kind={i.comprado ? 'ghost' : 'primary'} onPress={() => tank.editarCompra({ ...i, comprado: !i.comprado })} />
        <Button label={i.lista === 'deseo' ? 'Pasar a compra' : 'Volver a deseos'} small kind="ghost" onPress={() => tank.moverCompra(i.id)} />
        <Button label="🗑️" small kind="ghost" onPress={() => tank.quitarCompra(i.id)} />
      </View>
    </View>
  );

  return (
    <View>
      <Card tone="accent">
        <SectionTitle>{tx('🛒 Compras de «{nombre}»', { nombre: tank.nombre })}</SectionTitle>
        <Segmented value={lista} onChange={setLista} options={[{ value: 'compra', label: tx('🛒 Lista de compra') }, { value: 'deseo', label: tx('⭐ Deseos') }]} />
        <Text style={[s.sub, { marginTop: 10 }]}>{lista === 'compra' ? tx('Coste estimado de lo que falta por comprar:') : tx('Coste estimado de tus deseos:')}</Text>
        <Text style={s.big}>{formatoEuro(total)}</Text>
        <Text style={s.sub}>{tx('Ya comprado en total: {compras}. Los precios son los que tú escribes, no se consultan en tiendas.', { compras: formatoEuro(totalComprado(tank.compras)) })}</Text>
      </Card>

      <Card>
        <SectionTitle>{lista === 'compra' ? tx('Por comprar') : tx('Mis deseos')}</SectionTitle>
        {pendientes.length === 0 && <Text style={s.sub}>{lista === 'compra' ? tx('Nada pendiente. Añade lo que necesitas: alimento, acondicionador, un filtro…') : tx('Apunta aquí los peces, plantas o equipo que te gustaría tener.')}</Text>}
        {pendientes.map(fila)}
        {hechos.length > 0 && <Text style={[s.sub, { marginTop: 12, fontWeight: '700' }]}>{tx('Comprado')}</Text>}
        {hechos.map(fila)}
      </Card>

      <Card>
        <SectionTitle>{lista === 'compra' ? tx('Añadir a la compra') : tx('Añadir a deseos')}</SectionTitle>
        <TextInput value={nombre} onChangeText={setNombre} placeholder={tx('Nombre (p. ej. Calentador 100 W)')} placeholderTextColor={t.muted} style={s.input} maxLength={60} accessibilityLabel={tx('Nombre del producto')} />
        <TextInput value={precio} onChangeText={setPrecio} placeholder={tx('Precio por unidad en € (p. ej. 12,50)')} placeholderTextColor={t.muted} style={s.input} keyboardType="decimal-pad" accessibilityLabel={tx('Precio por unidad')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
          <Text style={[s.sub, { marginRight: 8 }]}>{tx('Cantidad:')}</Text>
          {[1, 2, 3, 5, 10].map((n) => <Chip key={n} label={String(n)} selected={cant === n} onPress={() => setCant(n)} />)}
        </View>
        <Button label={tx('+ Añadir')} onPress={anadir} />
      </Card>
    </View>
  );
}
