import { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, F } from '../theme';

/** Holographic "System" window with corner brackets. */
export function Win({ title, children, tone = C.cy, icon = '!' }: { title: string; children: ReactNode; tone?: string; icon?: string }) {
  return (
    <View style={[s.win, { borderColor: tone, shadowColor: tone }]}>
      <View style={[s.corner, { top: -3, left: -3, borderRightWidth: 0, borderBottomWidth: 0, borderColor: tone }]} />
      <View style={[s.corner, { bottom: -3, right: -3, borderLeftWidth: 0, borderTopWidth: 0, borderColor: tone }]} />
      <View style={[s.hd, { borderBottomColor: tone + '44' }]}>
        <View style={[s.ic, { borderColor: tone }]}><Text style={[s.icT, { color: tone }]}>{icon}</Text></View>
        <Text style={[s.h2, { color: tone }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

/** Page shell: glow background, safe area, title row with gold. */
export function Screen({ title, gold, children }: { title: string; gold?: number; children: ReactNode }) {
  return (
    <View style={s.root}>
      <View style={[s.glow, { top: -160, left: -120, backgroundColor: '#0d2a4a' }]} />
      <View style={[s.glow, { bottom: -180, right: -140, backgroundColor: '#1b0f3a' }]} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={s.scroll}>
          <View style={s.top}>
            <Text style={s.h1}>{title}</Text>
            {gold !== undefined && <Text style={s.gold}>{gold} ◆</Text>}
          </View>
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

export const KV = ({ k, v }: { k: string; v: string }) => (
  <View style={{ flexDirection: 'row', gap: 10 }}>
    <Text style={[s.txt, { color: C.mut, width: 60 }]}>{k}</Text>
    <Text style={[s.txt, { fontFamily: F.b, flex: 1 }]} numberOfLines={1}>{v}</Text>
  </View>
);

export const Bar = ({ label, value, pct, color }: { label: string; value: string; pct: number; color: string }) => (
  <View style={{ marginTop: 12 }}>
    <View style={s.row}><Text style={s.small}>{label}</Text><Text style={s.small}>{value}</Text></View>
    <View style={s.bar}><View style={{ height: '100%', width: `${Math.max(0, Math.min(1, pct)) * 100}%`, backgroundColor: color }} /></View>
  </View>
);

export function Btn({ label, onPress, disabled, small, tone = C.cy, wide }: { label: string; onPress: () => void; disabled?: boolean; small?: boolean; tone?: string; wide?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={6} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [s.btn, small && s.btnSmall, wide && { alignSelf: 'stretch' }, { borderColor: tone, opacity: disabled ? 0.25 : 1, backgroundColor: pressed ? tone + '33' : tone + '14' }]}>
      <Text style={[s.btnT, { color: tone }]}>{label}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 420, height: 420, borderRadius: 210, opacity: 0.7 },
  scroll: { padding: 16, paddingBottom: 32, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 8 },
  h1: { fontFamily: F.d, fontSize: 28, color: C.cy, textShadowColor: '#2bc6ffaa', textShadowRadius: 14 },
  gold: { fontFamily: F.d, fontSize: 22, color: C.gold },
  sub: { fontFamily: F.r, fontSize: 15, color: C.mut },
  win: { backgroundColor: C.win, borderWidth: 1, borderRadius: 6, padding: 16, shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  corner: { position: 'absolute', width: 14, height: 14, borderWidth: 2 },
  hd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingBottom: 10, marginBottom: 12, borderBottomWidth: 1 },
  ic: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  icT: { fontFamily: F.b, fontSize: 12 },
  h2: { fontFamily: F.d, fontSize: 18, letterSpacing: 0.6, flexShrink: 1, textAlign: 'center' },
  txt: { fontFamily: F.r, fontSize: 15, color: C.ink },
  small: { fontFamily: F.r, fontSize: 13, color: C.mut, lineHeight: 19 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bar: { height: 12, backgroundColor: C.field, borderWidth: 1, borderColor: '#2bc6ff55', borderRadius: 2, overflow: 'hidden', marginTop: 4 },
  btn: { minWidth: 44, height: 44, paddingHorizontal: 12, borderWidth: 1, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { height: 32 },
  btnT: { fontFamily: F.d, fontSize: 15 },
  qt: { fontFamily: F.m, fontSize: 16, color: C.ink },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#2bc6ff22' },
  ov: { flex: 1, backgroundColor: '#000b', alignItems: 'center', justifyContent: 'center', padding: 16 },
  input: { fontFamily: F.r, fontSize: 16, color: C.ink, backgroundColor: C.field, borderWidth: 1, borderColor: '#2bc6ff66', borderRadius: 4, paddingHorizontal: 12, minHeight: 44 },
  chip: { borderWidth: 1, borderColor: C.cy, borderRadius: 4, paddingHorizontal: 10, paddingVertical: 8 },
  lab: { fontFamily: F.m, fontSize: 13, color: C.ink, marginTop: 12, marginBottom: 6 },
  swRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sw: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: '#ffffff22' },
  swOn: { borderColor: '#4fd8ff', transform: [{ scale: 1.12 }] },
  idle: { padding: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: '#2bc6ff44', borderRadius: 4 },
});
