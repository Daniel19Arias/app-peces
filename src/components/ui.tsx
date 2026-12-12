import { Pressable, Text, TextInput, View } from 'react-native';
import type { ReactNode } from 'react';
import type { Severity } from '../types';
import { useStyles, useTheme } from '../theme';
import { FadeIn, Squish } from './Motion';
import { useI18n } from '../i18n';

export function useSeverityStyle() {
  const t = useTheme();
  return (s: Severity) => (s === 'compatible' ? t.ok : t[s]);
}

export function Card({ children, tone }: { children: ReactNode; tone?: 'plain' | 'accent' }) {
  const s = useStyles((t) => ({
    card: {
      backgroundColor: t.surface, borderRadius: 22, padding: 16, marginBottom: 14,
      borderWidth: 1, borderColor: t.border,
      shadowColor: t.shadow, shadowOpacity: t.dark ? 0.4 : 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2,
    },
    accent: { borderLeftWidth: 5, borderLeftColor: t.primary },
  }));
  return <FadeIn><View style={[s.card, tone === 'accent' && s.accent]}>{children}</View></FadeIn>;
}

export function Button({ label, onPress, kind = 'primary', small }: { label: string; onPress: () => void; kind?: 'primary' | 'ghost'; small?: boolean }) {
  const { tx } = useI18n();
  const s = useStyles((t) => ({
    btn: { backgroundColor: t.primary, paddingVertical: small ? 8 : 12, paddingHorizontal: 16, borderRadius: 14, alignItems: 'center' },
    ghost: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: t.primary },
    text: { color: t.onPrimary, fontWeight: '700', fontSize: small ? 13 : 15 },
    textGhost: { color: t.primary },
  }));
  return (
    <Squish accessibilityRole="button" onPress={onPress} style={[s.btn, kind === 'ghost' && s.ghost]}>
      <Text style={[s.text, kind === 'ghost' && s.textGhost]}>{tx(label)}</Text>
    </Squish>
  );
}

export function Chip({ label, selected, onPress, tone }: { label: string; selected?: boolean; onPress?: () => void; tone?: 'ok' | 'aviso' | 'incompatible' | 'muted' }) {
  const { tx } = useI18n();
  const t = useTheme();
  const s = useStyles((p) => ({
    chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: p.surfaceAlt, borderWidth: 1, borderColor: p.border, marginRight: 6, marginBottom: 6 },
    on: { backgroundColor: p.primary, borderColor: p.primary },
    text: { color: p.text, fontSize: 13, fontWeight: '600' },
    textOn: { color: p.onPrimary },
  }));
  const toned = tone && tone !== 'muted' ? t[tone] : undefined;
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : 'text'} accessibilityState={{ selected: !!selected, disabled: !onPress }} hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }} style={[s.chip, selected && s.on, toned && { backgroundColor: toned.bg, borderColor: toned.bg }]}>
      <Text style={[s.text, selected && s.textOn, toned && { color: toned.fg }]}>{tx(label)}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void }) {
  const { tx } = useI18n();
  const s = useStyles((t) => ({
    wrap: { flexDirection: 'row', backgroundColor: t.surfaceAlt, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: t.border },
    item: { flex: 1, minHeight: 44, justifyContent: 'center', paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
    on: { backgroundColor: t.primary },
    text: { color: t.muted, fontWeight: '700', fontSize: 14 },
    textOn: { color: t.onPrimary },
  }));
  return (
    <View style={s.wrap}>
      {options.map((o) => (
        <Pressable key={o.value} accessibilityRole="radio" accessibilityState={{ checked: value === o.value, selected: value === o.value }} accessibilityLabel={tx(o.label)} style={[s.item, value === o.value && s.on]} onPress={() => onChange(o.value)}>
          <Text style={[s.text, value === o.value && s.textOn]}>{tx(o.label)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function SearchBar({ value, onChangeText, placeholder }: { value: string; onChangeText: (v: string) => void; placeholder: string }) {
  const { tx } = useI18n();
  const t = useTheme();
  const s = useStyles((p) => ({
    wrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: p.surface, borderRadius: 16, borderWidth: 1, borderColor: p.border, paddingHorizontal: 14, marginBottom: 10 },
    input: { flex: 1, paddingVertical: 12, fontSize: 16, color: p.text },
  }));
  return (
    <View style={s.wrap}>
      <Text style={{ marginRight: 8 }} importantForAccessibility="no" accessibilityElementsHidden>🔍</Text>
      <TextInput accessibilityLabel={tx(placeholder)} style={s.input} value={value} onChangeText={onChangeText} placeholder={tx(placeholder)} placeholderTextColor={t.muted} autoCapitalize="none" autoCorrect={false} />
    </View>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  const { tx } = useI18n();
  const s = useStyles((t) => ({
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, marginTop: 4 },
    h: { fontSize: 19, fontWeight: '800', color: t.text, letterSpacing: -0.3 },
  }));
  return <View style={s.row}><Text accessibilityRole="header" style={s.h}>{typeof children === 'string' ? tx(children) : children}</Text>{right}</View>;
}

/** Pareja etiqueta/valor para fichas de especie y planta. */
export function Fact({ label, value }: { label: string; value: string }) {
  const { tx } = useI18n();
  const s = useStyles((t) => ({
    box: { backgroundColor: t.surfaceAlt, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10, marginRight: 8, marginBottom: 8, minWidth: 88 },
    l: { color: t.muted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
    v: { color: t.text, fontSize: 14, fontWeight: '700', marginTop: 2 },
  }));
  return <View style={s.box}><Text style={s.l}>{tx(label)}</Text><Text style={s.v}>{value}</Text></View>;
}

export function UnverifiedNote({ revisar }: { revisar?: string }) {
  const { tx } = useI18n();
  const t = useTheme();
  return (
    <View style={{ backgroundColor: t.aviso.bg, borderRadius: 12, padding: 10, marginTop: 4 }}>
      <Text style={{ color: t.aviso.fg, fontSize: 12.5, fontWeight: '700' }}>{tx('⚠️ Dato sin verificar')}</Text>
      {revisar ? <Text style={{ color: t.aviso.fg, fontSize: 12.5, marginTop: 2 }}>{tx(revisar)}</Text> : null}
    </View>
  );
}

export function Stepper({ label, value, unit, step, min, max, onChange, decimals = 0 }: {
  label: string; value: number; unit: string; step: number; min: number; max: number;
  onChange: (v: number) => void; decimals?: number;
}) {
  const s = useStyles((t) => ({
    box: { flex: 1, minWidth: 150, marginBottom: 10, backgroundColor: t.surfaceAlt, borderRadius: 16, padding: 10 },
    label: { color: t.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    btn: { width: 44, height: 44, borderRadius: 22, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center' },
    btnText: { fontSize: 22, color: t.primary, fontWeight: '800', lineHeight: 26 },
    value: { fontSize: 17, fontWeight: '800', color: t.text },
  }));
  const { tx } = useI18n();
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  return (
    <View style={s.box}>
      <Text style={s.label}>{tx(label)}</Text>
      <View style={s.row}>
        <Pressable accessibilityRole="button" accessibilityLabel={tx('Menos {label}', { label: tx(label) })} style={s.btn} onPress={() => set(value - step)}><Text style={s.btnText}>−</Text></Pressable>
        <Text accessibilityLabel={`${tx(label)}: ${value.toFixed(decimals)}${unit ? ` ${unit}` : ''}`} style={s.value}>{value.toFixed(decimals)}{unit ? ` ${unit}` : ''}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={tx('Más {label}', { label: tx(label) })} style={s.btn} onPress={() => set(value + step)}><Text style={s.btnText}>+</Text></Pressable>
      </View>
    </View>
  );
}
