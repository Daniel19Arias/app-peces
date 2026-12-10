import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ReactNode } from 'react';
import type { Severity } from '../types';

export const COLORS = {
  bg: '#F2F8FB',
  card: '#FFFFFF',
  primary: '#0A7EA4',
  text: '#12303D',
  muted: '#5F7A87',
  border: '#D5E4EB',
  ok: { bg: '#E3F6EA', fg: '#17693A', icon: '✅' },
  aviso: { bg: '#FFF3D6', fg: '#8A5A00', icon: '⚠️' },
  incompatible: { bg: '#FDE3E3', fg: '#9B1C1C', icon: '⛔' },
} as const;

export function severityStyle(s: Severity) {
  return s === 'compatible' ? COLORS.ok : COLORS[s];
}

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function Button({ label, onPress, kind = 'primary' }: { label: string; onPress: () => void; kind?: 'primary' | 'ghost' }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.btn, kind === 'ghost' && styles.btnGhost, pressed && { opacity: 0.7 }]}>
      <Text style={[styles.btnText, kind === 'ghost' && { color: COLORS.primary }]}>{label}</Text>
    </Pressable>
  );
}

export function Stepper({ label, value, unit, step, min, max, onChange, decimals = 0 }: {
  label: string; value: number; unit: string; step: number; min: number; max: number;
  onChange: (v: number) => void; decimals?: number;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepLabel}>{label}</Text>
      <View style={styles.stepRow}>
        <Pressable accessibilityLabel={`Menos ${label}`} style={styles.stepBtn} onPress={() => set(value - step)}>
          <Text style={styles.stepBtnText}>−</Text>
        </Pressable>
        <Text style={styles.stepValue}>{value.toFixed(decimals)} {unit}</Text>
        <Pressable accessibilityLabel={`Más ${label}`} style={styles.stepBtn} onPress={() => set(value + step)}>
          <Text style={styles.stepBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: COLORS.border },
  btn: { backgroundColor: COLORS.primary, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center' },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: COLORS.primary },
  btnText: { color: '#fff', fontWeight: '600' },
  stepper: { flex: 1, minWidth: 140, marginBottom: 8 },
  stepLabel: { color: COLORS.muted, fontSize: 13, marginBottom: 4 },
  stepRow: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#E4F1F7', alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 22, color: COLORS.primary, fontWeight: '700', lineHeight: 26 },
  stepValue: { minWidth: 78, textAlign: 'center', fontSize: 16, fontWeight: '600', color: COLORS.text },
});
