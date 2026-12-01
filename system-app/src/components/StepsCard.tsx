import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Btn, s, Win } from './ui';
import { useGame } from '../state/GameContext';
import { C, F } from '../theme';
import { addStepsQuest, STEP_GOAL, ymd } from '../game/logic';

const DAYS = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const fmt = (n: number) => n.toLocaleString('uk-UA').replace(/,/g, ' ');

export default function StepsCard() {
  const { g, apply, steps, linkSteps, now } = useGame();
  const [busy, setBusy] = useState(false);
  if (!g || Platform.OS === 'web') return null;

  if (!g.stepsLinked || steps === 'denied' || steps === 'unavailable') {
    return (
      <Win title="КРОКИ" tone="#7dff9a" icon="➜">
        <Text style={[s.txt, { marginBottom: 8 }]}>Підключи кроки з телефона, і Система сама зараховуватиме завдання на ходьбу.</Text>
        {steps === 'denied' && <Text style={[s.small, { color: C.red, marginBottom: 8 }]}>Доступ заборонено. Увімкни його: Параметри → Приватність і безпека → Рух і фітнес → Expo Go (або «Система»).</Text>}
        {steps === 'unavailable' && <Text style={[s.small, { color: C.red, marginBottom: 8 }]}>Цей телефон не віддає кроки застосункам.</Text>}
        <Btn label={busy ? 'Підключаю…' : 'Підключити кроки'} tone="#7dff9a" disabled={busy} onPress={async () => { setBusy(true); await linkSteps(); setBusy(false); }} />
      </Win>
    );
  }

  const todayKey = ymd(new Date(now));
  const today = g.steps[todayKey] || 0;
  const quest = g.quests.find(q => q.auto === 'steps');
  const goal = quest?.n || STEP_GOAL;
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() - (6 - i)); return { key: ymd(d), label: DAYS[d.getDay()], v: g.steps[ymd(d)] || 0 }; });
  const max = Math.max(goal, ...week.map(w => w.v));
  const known = week.filter(w => w.v > 0);
  const avg = known.length ? Math.round(known.reduce((a, w) => a + w.v, 0) / known.length) : 0;

  return (
    <Win title="КРОКИ" tone="#7dff9a" icon="➜">
      <View style={st.top}>
        <View>
          <Text style={st.big}>{fmt(today)}</Text>
          <Text style={s.small}>сьогодні · ≈ {(today * 0.00075).toFixed(1)} км</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[st.goal, today >= goal && { color: '#7dff9a' }]}>{Math.min(100, Math.round((today / goal) * 100))}%</Text>
          <Text style={s.small}>ціль {fmt(goal)}</Text>
        </View>
      </View>
      <View style={st.bar}><View style={[st.fill, { width: `${Math.min(1, today / goal) * 100}%` }]} /></View>

      <View style={st.chart}>
        {week.map(w => (
          <View key={w.key} style={st.col}>
            <Text style={[st.colV, w.key === todayKey && { color: C.ink }]} numberOfLines={1}>{w.v ? (w.v >= 1000 ? (w.v / 1000).toFixed(1) + 'k' : w.v) : ''}</Text>
            <View style={st.colTrack}>
              <View style={[st.colFill, { height: `${(w.v / max) * 100}%`, backgroundColor: w.v >= goal ? '#7dff9a' : w.key === todayKey ? '#7dff9acc' : '#7dff9a55' }]} />
              <View style={[st.goalLine, { bottom: `${(goal / max) * 100}%` }]} />
            </View>
            <Text style={[s.small, { fontSize: 12 }, w.key === todayKey && { color: C.ink, fontFamily: F.b }]}>{w.label}</Text>
          </View>
        ))}
      </View>
      <Text style={[s.small, { marginTop: 6 }]}>
        Середнє за тиждень: {fmt(avg)}{Platform.OS === 'android' ? ' · на Android кроки рахуються, лише коли гра відкрита' : ''}
      </Text>
      {!quest && <View style={{ marginTop: 10 }}><Btn label="Додати щоденне завдання: 8 000 кроків" tone="#7dff9a" onPress={() => apply(d => addStepsQuest(d, 8000))} /></View>}
    </Win>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  big: { fontFamily: F.d, fontSize: 40, lineHeight: 46, color: C.ink },
  goal: { fontFamily: F.d, fontSize: 24, color: C.mut },
  bar: { height: 10, backgroundColor: C.field, borderRadius: 2, overflow: 'hidden', marginTop: 10, borderWidth: 1, borderColor: '#7dff9a44' },
  fill: { height: '100%', backgroundColor: '#7dff9a' },
  chart: { flexDirection: 'row', gap: 6, height: 130, marginTop: 16 },
  col: { flex: 1, alignItems: 'center', gap: 4 },
  colV: { fontFamily: F.m, fontSize: 11, color: C.mut, height: 14 },
  colTrack: { flex: 1, width: '100%', justifyContent: 'flex-end', backgroundColor: '#7dff9a0d', borderRadius: 3, overflow: 'hidden' },
  colFill: { width: '100%', borderRadius: 3 },
  goalLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#7dff9a88' },
});
