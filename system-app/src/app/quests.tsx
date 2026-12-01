import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AddQuest } from '../components/modals';
import ZoneCard from '../components/ZoneCard';
import { Bar, Btn, s, Screen, Win } from '../components/ui';
import { useGame } from '../state/GameContext';
import { C, F } from '../theme';
import { activeQuests, isTimer, pauseTimer, startTimer, timerElapsed, VERIFY, addQuest, completeEq, daysLeftInWeek, removeQuest, reward, shadowDays, hasPerk, hhmm, STATS, step, ymd, type Game, type Quest } from '../game/logic';

export default function QuestsScreen() {
  const { g, apply, now, steps } = useGame();
  const [adding, setAdding] = useState(false);
  if (!g) return null;
  const quests = activeQuests(g), left = quests.filter(q => q.c < q.n).length;

  return (
    <Screen title="ЗАВДАННЯ" gold={g.gold}>
      <ZoneCard />

      <EqCard g={g} now={now} onDone={() => apply((d, m) => completeEq(d, m))} />

      <Win title="ЩОДЕННЕ ЗАВДАННЯ">
        {quests.length ? quests.map(q => (
          <QuestRow key={q.id} g={g} q={q} now={now} onTimer={run => apply((x, m) => (run ? startTimer(x, q.id, Date.now()) : pauseTimer(x, q.id, Date.now(), m)))} autoOn={q.auto === 'steps' && steps === 'ok'} onStep={d => apply((x, m) => step(x, q.id, d, m))} onDelete={() => apply(x => removeQuest(x, q.id))} />
        )) : <Text style={s.sub}>Немає завдань. Система чекає.</Text>}
        <Text style={[s.small, { marginTop: 10 }]}>
          Серія: {g.streak} дн. (+{Math.min(g.streak, 10) * 10}%) · {left ? <Text style={{ color: C.red }}>Невиконано: {left}. Опівночі — штрафна зона.</Text> : 'Усе виконано. Гравець у безпеці.'}
        </Text>
        <View style={{ marginTop: 12 }}><Btn label="+ Нове завдання" onPress={() => setAdding(true)} /></View>
      </Win>

      {g.boss && <BossCard g={g} now={now} />}

      <AddQuest visible={adding} onClose={() => setAdding(false)} onAdd={(n, c, u, stt) => { apply(d => addQuest(d, n, c, u, stt)); setAdding(false); }} />
    </Screen>
  );
}

function QuestRow({ g, q, now, autoOn, onStep, onTimer, onDelete }: { g: Game; q: Quest; now: number; autoOn: boolean; onStep: (d: number | 'all') => void; onTimer: (run: boolean) => void; onDelete: () => void }) {
  const [x, gold] = reward(g, q), done = q.c >= q.n, one = q.n === 1, inc = Math.max(1, Math.round(q.n / 10));
  const isShadow = g.shadows.some(sh => sh.from === q.id);
  const timer = isTimer(q), running = !!q.ts;
  const el = timer ? Math.min(q.n * 60e3, timerElapsed(q, now)) : 0;
  const mmss = (ms: number) => `${Math.floor(ms / 60e3)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
  const pct = timer ? el / (q.n * 60e3) : q.c / q.n;
  const badge = q.auto === 'steps' && autoOn ? { t: `✓ Підтверджено телефоном ×${VERIFY.steps}`, c: '#7dff9a' }
    : q.auto === 'steps' ? { t: 'Рахує телефон: дозволь доступ до кроків на вкладці «Статус»', c: C.red }
    : timer ? { t: `⏱ Таймер ×${VERIFY.timer}`, c: C.gold }
    : { t: 'на чесному слові', c: C.mut };
  return (
    <View style={st.q}>
      <View style={s.row}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={[s.qt, q.pen && { color: '#ffb3c0' }]}>{q.name}{done && <Text style={{ color: C.cy, fontSize: 12 }}>  [ВИКОНАНО]</Text>}</Text>
          <Text style={s.small}>
            {STATS[q.stat]} · +{x} EXP · +{gold} ◆
            {!q.pen && (isShadow ? <Text style={{ color: C.vio }}> · тінь ✦</Text> : (q.sk || 0) > 0 ? <Text style={{ color: C.vio }}> · тінь {q.sk}/{shadowDays(g)}</Text> : null)}
          </Text>
          <Text style={[s.small, { fontSize: 12, color: badge.c }]}>{badge.t}</Text>
        </View>
        {!q.pen && <Pressable onPress={onDelete} hitSlop={8} style={st.del} accessibilityLabel={`Видалити ${q.name}`}><Text style={{ color: C.mut, fontSize: 18 }}>×</Text></Pressable>}
      </View>
      <View style={[s.row, { marginTop: 8, gap: 6 }]}>
        <Text style={[st.cnt, done && { color: C.cy }, running && { color: C.gold }]}>
          {timer ? `${mmss(el)} / ${q.n} хв` : `${q.c}/${q.n}${q.u ? ' ' + q.u : ''}`}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {timer ? (done ? null : <Btn label={running ? 'Пауза' : el > 0 ? '▶ Далі' : '▶ Старт'} tone={C.gold} onPress={() => onTimer(!running)} />)
            : q.auto ? null : one ? <Btn label={done ? '↺' : '✓'} onPress={() => onStep(done ? -1 : 1)} /> : <>
            <Btn label="−" onPress={() => onStep(-1)} disabled={!q.c} />
            <Btn label={'+' + inc} onPress={() => onStep(inc)} disabled={done} />
            <Btn label="✓" onPress={() => onStep('all')} disabled={done} />
          </>}
        </View>
      </View>
      <View style={st.qbar}><View style={[st.qfill, { width: `${pct * 100}%` }, running && { backgroundColor: C.gold }]} /></View>
      {running && <Text style={[s.small, { fontSize: 12, marginTop: 4 }]}>Таймер іде, навіть якщо закрити гру. Система повідомить, коли час вийде.</Text>}
    </View>
  );
}

function EqCard({ g, now, onDone }: { g: Game; now: number; onDone: () => void }) {
  const e = g.eq, today = ymd(new Date(now));
  if (e && e.state === 'on') {
    const sec = Math.max(0, Math.floor((e.until - now) / 1000));
    const t = [(sec / 3600) | 0, ((sec / 60) | 0) % 60, sec % 60].map(n => String(n).padStart(2, '0')).join(':');
    return (
      <Win title="ПОЗАЧЕРГОВЕ ЗАВДАННЯ" tone={C.gold}>
        <Text style={s.qt}>{e.name}</Text>
        <Text style={s.small}>{STATS[e.stat]} +1 · +60 EXP · +30 ◆ · провал −10 HP</Text>
        <View style={[s.row, { marginTop: 10 }]}>
          <Text style={st.timer}>{t}</Text>
          <Btn label="Виконано" tone={C.gold} onPress={onDone} />
        </View>
      </Win>
    );
  }
  const text = !e || e.day !== today
    ? (g.eqPlan[today] ? (hasPerk(g, 'hunterSense') ? `Чуття мисливця: позачергове завдання з’явиться о ${hhmm(g.eqPlan[today].at)}.` : 'Система готує позачергове завдання. Будь напоготові.') : 'Позачергових завдань сьогодні більше не буде.')
    : e.state === 'done' ? 'Позачергове завдання виконано. Система задоволена.' : e.state === 'fail' ? 'Позачергове завдання провалено.' : 'Система готує позачергове завдання.';
  return <View style={s.idle}><Text style={s.small}>{text}</Text></View>;
}

function BossCard({ g, now }: { g: Game; now: number }) {
  const b = g.boss!, dl = daysLeftInWeek(new Date(now));
  return (
    <Win title="БОС ТИЖНЯ" tone={C.red} icon="☠">
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <View style={[st.bossFace, b.dead && { borderColor: C.mut }]}>
          <Text style={[st.bossEyes, b.dead && { color: C.mut }]}>{b.dead ? '× ×' : '◉ ◉'}</Text>
          <Text style={[st.bossMouth, b.dead && { color: C.mut }]}>{b.dead ? '—' : 'ᴧᴧᴧᴧ'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[st.bossName, b.dead && { color: C.mut, textDecorationLine: 'line-through' }]}>{b.name}</Text>
          <Bar label="HP боса" value={`${b.hp} / ${b.max}`} pct={b.hp / b.max} color={C.red} />
          <Text style={[s.small, { marginTop: 8 }]}>{b.dead ? "Переможений. Новий бос з'явиться в понеділок." : `Залишилось днів: ${dl}. Кожне завдання б'є боса.`}</Text>
        </View>
      </View>
    </Win>
  );
}

const st = StyleSheet.create({
  q: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2bc6ff22' },
  cnt: { fontFamily: F.d, fontSize: 18, color: C.ink, flexShrink: 1 },
  del: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  qbar: { height: 4, backgroundColor: C.field, borderRadius: 2, overflow: 'hidden', marginTop: 10 },
  qfill: { height: '100%', backgroundColor: C.cy },
  timer: { fontFamily: F.d, fontSize: 30, color: C.gold },
  bossFace: { width: 96, height: 96, borderRadius: 10, borderWidth: 2, borderColor: C.red, backgroundColor: '#2a0a14', alignItems: 'center', justifyContent: 'center', gap: 4 },
  bossEyes: { fontSize: 22, color: C.red, letterSpacing: 4 },
  bossMouth: { fontSize: 16, color: C.red },
  bossName: { fontFamily: F.d, fontSize: 20, color: C.ink, lineHeight: 24 },
});
