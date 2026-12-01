import { useRef, useState, type ComponentRef } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import Avatar from './Avatar';
import { Btn, s } from './ui';
import { C, F, tierOf } from '../theme';
import { rankOf, titleOf, weekSummary, type Game } from '../game/logic';

const fmt = (n: number) => n.toLocaleString('uk-UA').replace(/,/g, ' ');
const dm = (d: Date) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;

/** The card itself: a fixed-size "System" status window, captured as an image for stories. */
function Card({ g }: { g: Game }) {
  const now = new Date(), from = new Date(now); from.setDate(from.getDate() - 6);
  const r = rankOf(g.lv), w = weekSummary(g, now);
  const stats: [string, string][] = [
    [String(w.quests), 'завдань'],
    [`${w.perfect}/7`, 'ідеальних днів'],
    [w.avgSteps ? fmt(w.avgSteps) : '—', 'кроків на день'],
    [String(w.streak), 'днів серія'],
  ];
  return (
    <View style={st.card}>
      <View style={[st.glow, { top: -80, left: -60, backgroundColor: '#0d2a4a' }]} />
      <View style={[st.glow, { bottom: -90, right: -70, backgroundColor: '#1b0f3a' }]} />
      <Text style={st.brand}>[ СИСТЕМА ]</Text>
      <Text style={st.week}>Звіт за тиждень {dm(from)}–{dm(now)}</Text>
      <View style={st.hero}>
        <Avatar lv={g.lv} st={g.st} hp={g.hp} look={g.look} shadows={g.shadows.length} streak={g.streak} rankColor={r[2]} tier={tierOf(g.lv)} size={150} gear={g.gear} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={[st.rank, { borderColor: r[2] }]}><Text style={[st.rankT, { color: r[2], textShadowColor: r[2] }]}>{r[1]}</Text></View>
          <Text style={st.name} numberOfLines={1}>{g.name || 'Гравець'}</Text>
          <Text style={st.sub}>Рівень {g.lv} · {titleOf(g.lv)}</Text>
        </View>
      </View>
      <View style={st.grid}>
        {stats.map(([v, l]) => (
          <View key={l} style={st.cell}><Text style={st.v}>{v}</Text><Text style={st.l}>{l}</Text></View>
        ))}
      </View>
      <Text style={st.line}>
        {[w.shadows ? `тіней: ${w.shadows}` : '', w.kills ? `босів переможено: ${w.kills}` : '', w.geo ? `брам на мапі: ${w.geo}` : ''].filter(Boolean).join('  ·  ') || 'Шлях від рангу E починається з першого кроку'}
      </Text>
      <Text style={st.foot}>Прокачую себе в реальному житті</Text>
    </View>
  );
}

export default function ShareCard({ g, visible, onClose }: { g: Game; visible: boolean; onClose: () => void }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const share = async () => {
    setErr(''); setBusy(true);
    try {
      const uri = await captureRef(ref, { format: 'png', quality: 1, width: 1080 });
      if (!(await Sharing.isAvailableAsync())) { setErr('Поділитися з цього пристрою неможливо.'); return; }
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Мій тиждень у Системі', UTI: 'public.png' });
    } catch (e: any) {
      setErr('Не вдалося створити картинку. ' + (e?.message || ''));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[s.ov, { backgroundColor: '#000000f2' }]}>
        <ScrollView contentContainerStyle={{ alignItems: 'center', paddingVertical: 16, gap: 14 }}>
          <View ref={ref} collapsable={false}><Card g={g} /></View>
          {Platform.OS === 'web'
            ? <Text style={s.small}>Поділитися можна з телефона.</Text>
            : <Btn label={busy ? 'Готую картинку…' : 'Поділитися'} wide disabled={busy} onPress={share} />}
          {!!err && <Text style={[s.small, { color: C.red }]}>{err}</Text>}
          <Btn label="Закрити" tone={C.mut} wide onPress={onClose} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  card: { width: 340, height: 520, backgroundColor: '#04060c', borderWidth: 1.5, borderColor: C.cy, borderRadius: 10, padding: 20, overflow: 'hidden' },
  glow: { position: 'absolute', width: 260, height: 260, borderRadius: 130, opacity: 0.8 },
  brand: { fontFamily: F.d, fontSize: 26, color: C.cy, textShadowColor: '#2bc6ffaa', textShadowRadius: 12 },
  week: { fontFamily: F.m, fontSize: 13, color: C.mut, marginTop: 2 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  rank: { width: 64, height: 64, borderWidth: 2, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000a' },
  rankT: { fontFamily: F.d, fontSize: 44, lineHeight: 52, textShadowRadius: 12 },
  name: { fontFamily: F.d, fontSize: 20, color: C.ink },
  sub: { fontFamily: F.r, fontSize: 13, color: C.mut },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  cell: { width: '48%', flexGrow: 1, borderWidth: 1, borderColor: '#2bc6ff44', borderRadius: 6, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#0a182c' },
  v: { fontFamily: F.d, fontSize: 24, color: C.ink },
  l: { fontFamily: F.r, fontSize: 12, color: C.mut },
  line: { fontFamily: F.m, fontSize: 13, color: C.vio, marginTop: 12, textAlign: 'center' },
  foot: { position: 'absolute', bottom: 14, left: 0, right: 0, textAlign: 'center', fontFamily: F.m, fontSize: 12, color: '#5f7d92' },
});
