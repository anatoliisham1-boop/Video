import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, AppState, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts, RussoOne_400Regular } from '@expo-google-fonts/russo-one';
import { Exo2_400Regular, Exo2_500Medium, Exo2_700Bold } from '@expo-google-fonts/exo-2';
import {
  activeQuests, addQuest, buy, completeEq, daysLeftInWeek, fresh, JOBS, need, rankOf, removeQuest, reward, SHOP, spendPoint,
  STAT_KEYS, STATS, step, tick, titleOf, topStat, ymd, ACHIEVEMENTS, EYE_COLORS, HAIR_COLORS, HAIR_STYLES, SKINS, SHADOW_BONUS, SHADOW_DAYS, setLook, shadowMult, type Game, type Look, type Msg, type Quest, type StatKey,
} from './src/game/logic';
import { loadGame, saveGame } from './src/storage';
import Avatar from './src/components/Avatar';
import { setupNotifications, syncNotifications } from './src/notifications';

const C = { vio: '#b388ff', bg: '#04060c', win: 'rgba(10,24,44,0.92)', cy: '#4fd8ff', ink: '#e6f6ff', mut: '#8fb3c9', red: '#ff3b5c', gold: '#ffd166', field: '#02101d' };
const TIERS = ['E', 'D', 'C', 'B', 'A', 'S'];
const tierOf = (lv: number) => TIERS.indexOf(rankOf(lv)[1]);
const F = { d: 'RussoOne_400Regular', r: 'Exo2_400Regular', m: 'Exo2_500Medium', b: 'Exo2_700Bold' };

export default function App() {
  const [fonts] = useFonts({ RussoOne_400Regular, Exo2_400Regular, Exo2_500Medium, Exo2_700Bold });
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {fonts ? <Main /> : <View style={[s.root, s.center]}><ActivityIndicator color={C.cy} /></View>}
    </SafeAreaProvider>
  );
}

function Main() {
  const [g, setG] = useState<Game | null>(null);
  const [queue, setQueue] = useState<Msg[]>([]);
  const [now, setNow] = useState(Date.now());
  const [adding, setAdding] = useState(false);
  const [styling, setStyling] = useState(false);
  const ref = useRef<Game | null>(null);

  const commit = useCallback((next: Game, msgs: Msg[]) => {
    ref.current = next; setG(next);
    if (msgs.length) setQueue(q => [...q, ...msgs]);
    saveGame(next); syncNotifications(next);
  }, []);

  const apply = useCallback((fn: (d: Game, msgs: Msg[]) => void) => {
    if (!ref.current) return;
    const d = JSON.parse(JSON.stringify(ref.current)) as Game, msgs: Msg[] = [];
    fn(d, msgs);
    commit(d, msgs);
  }, [commit]);

  const runTick = useCallback(() => {
    if (!ref.current) return;
    const before = JSON.stringify(ref.current), d = JSON.parse(before) as Game, msgs: Msg[] = [];
    tick(d, new Date(), msgs);
    if (JSON.stringify(d) !== before) commit(d, msgs);
  }, [commit]);

  useEffect(() => {
    loadGame().then(loaded => {
      const msgs: Msg[] = [];
      tick(loaded, new Date(), msgs);
      commit(loaded, msgs);
      setupNotifications().then(ok => ok && ref.current && syncNotifications(ref.current));
    });
    const iv = setInterval(() => { setNow(Date.now()); runTick(); }, 1000);
    const sub = AppState.addEventListener('change', st => st === 'active' && runTick());
    return () => { clearInterval(iv); sub.remove(); };
  }, [commit, runTick]);

  if (!g) return <View style={[s.root, s.center]}><ActivityIndicator color={C.cy} /></View>;

  const r = rankOf(g.lv), quests = activeQuests(g), left = quests.filter(q => q.c < q.n).length;
  const mx = Math.max(20, ...STAT_KEYS.map(k => g.st[k]));

  return (
    <View style={s.root}>
      <View style={[s.glow, { top: -160, left: -120, backgroundColor: '#0d2a4a' }]} />
      <View style={[s.glow, { bottom: -180, right: -140, backgroundColor: '#1b0f3a' }]} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
        <ScrollView contentContainerStyle={s.scroll}>
          <View style={s.top}>
            <Text style={s.h1}>[ СИСТЕМА ]</Text>
            <Text style={s.gold}>{g.gold} ◆</Text>
          </View>
          <Text style={s.sub}>Ти обраний гравцем. Виконуй щоденні завдання — або отримаєш штраф.</Text>

          <Win title="СТАТУС">
            <View style={s.avatarBox}>
              <Avatar lv={g.lv} st={g.st} hp={g.hp} look={g.look} shadows={g.shadows.length} streak={g.streak} rankColor={r[2]} tier={tierOf(g.lv)} size={230} />
              <Pressable onPress={() => setStyling(true)} style={s.styleBtn} hitSlop={8}><Text style={[s.small, { color: C.cy }]}>Вигляд ✎</Text></Pressable>
            </View>
            <View style={s.who}>
              <View style={[s.rank, { borderColor: r[2], shadowColor: r[2] }]}><Text style={[s.rankT, { color: r[2], textShadowColor: r[2] }]}>{r[1]}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={s.lvn}>{g.lv}</Text>
                <KV k="Рівень" v={'Ранг ' + r[1]} />
                <KV k="Клас" v={g.lv < 5 ? 'Немає' : JOBS[topStat(g)]} />
                <KV k="Титул" v={titleOf(g.lv)} />
              </View>
            </View>
            <Bar label="HP" value={`${g.hp} / 100`} pct={g.hp / 100} color={C.red} />
            <Bar label="EXP" value={`${g.xp} / ${need(g.lv)}`} pct={g.xp / need(g.lv)} color={C.cy} />
            <View style={{ marginTop: 14, gap: 6 }}>
              {STAT_KEYS.map(k => (
                <View key={k} style={s.st}>
                  <Text style={[s.txt, { width: 108 }]}>{STATS[k]}</Text>
                  <View style={s.mini}><View style={[s.miniFill, { width: `${(g.st[k] / mx) * 100}%` }]} /></View>
                  <Text style={s.stV}>{g.st[k]}</Text>
                  <Btn label="+" small disabled={!g.pts} onPress={() => apply(d => spendPoint(d, k))} />
                </View>
              ))}
            </View>
            {!!g.pts && <Text style={[s.txt, { color: C.gold, marginTop: 8 }]}>Доступно очок: {g.pts}</Text>}
            {g.penalty && <View style={s.pen}><Text style={[s.txt, { color: '#ffd0d8' }]}><Text style={{ fontFamily: F.d, color: C.red }}>ШТРАФНА ЗОНА</Text> · EXP ×0.5, доки не виконаєш штрафне завдання.</Text></View>}
          </Win>

          <EqCard g={g} now={now} onDone={() => apply((d, m) => completeEq(d, m))} />

          <Win title="ЩОДЕННЕ ЗАВДАННЯ">
            {quests.length ? quests.map(q => (
              <QuestRow key={q.id} g={g} q={q}
                onStep={d => apply((x, m) => step(x, q.id, d, m))}
                onDelete={() => apply(x => removeQuest(x, q.id))} />
            )) : <Text style={s.sub}>Немає завдань. Система чекає.</Text>}
            <Text style={[s.small, { marginTop: 10 }]}>
              Серія: {g.streak} дн. (+{Math.min(g.streak, 10) * 10}%) · {left ? <Text style={{ color: C.red }}>Невиконано: {left}. Опівночі — штрафна зона.</Text> : 'Усе виконано. Гравець у безпеці.'}
            </Text>
            <View style={{ marginTop: 12 }}><Btn label="+ Нове завдання" onPress={() => setAdding(true)} /></View>
          </Win>

          {g.boss && <BossCard g={g} />}

          <Win title="ТІНІ" tone={C.vio}>
            {g.shadows.length ? <>
              <Text style={[s.small, { marginBottom: 8 }]}>Звички, які ти тримав {SHADOW_DAYS} днів поспіль, стали тінями. Разом вони дають +{Math.round((shadowMult(g) - 1) * 100)}% EXP і золота.</Text>
              {g.shadows.map(sh => (
                <View key={sh.id} style={s.item}>
                  <View style={s.shadowDot} />
                  <View style={{ flex: 1 }}><Text style={s.qt}>{sh.name}</Text><Text style={s.small}>{STATS[sh.stat]} · пробуджена {sh.born}</Text></View>
                  <Text style={[s.small, { color: C.vio }]}>+{SHADOW_BONUS * 100}%</Text>
                </View>
              ))}
            </> : <Text style={s.small}>Тримай будь-яку звичку {SHADOW_DAYS} днів поспіль, і вона стане твоєю тінню: з'явиться поруч з аватаром і назавжди даватиме +{SHADOW_BONUS * 100}% до нагород. Прогрес видно під кожним завданням.</Text>}
          </Win>

          <Win title="ДОСЯГНЕННЯ" tone={C.gold}>
            <Text style={[s.small, { marginBottom: 8 }]}>Відкрито {g.ach.length} з {ACHIEVEMENTS.length} · кожне +25 ◆</Text>
            <View style={s.achGrid}>
              {ACHIEVEMENTS.map(a => {
                const on = g.ach.includes(a.id);
                return (
                  <View key={a.id} style={[s.ach, on && { borderColor: C.gold, backgroundColor: '#ffd16614' }]}>
                    <Text style={[s.achName, { color: on ? C.gold : C.mut }]}>{on ? a.name : '???'}</Text>
                    <Text style={[s.small, { fontSize: 12, lineHeight: 16 }]}>{a.desc}</Text>
                  </View>
                );
              })}
            </View>
          </Win>

          <Win title="МАГАЗИН">
            {SHOP.map(([name, price], i) => (
              <View key={name} style={s.item}>
                <Text style={[s.txt, { flex: 1 }]}>{name}</Text>
                <Btn label={`${price} ◆`} disabled={g.gold < price} onPress={() => apply((d, m) => buy(d, i, m))} />
              </View>
            ))}
          </Win>

          <Win title="ЖУРНАЛ">
            {g.log.length ? g.log.slice(0, 25).map((l, i) => (
              <Text key={i} style={[s.small, s.logLine, { color: l.c === 'p' ? C.cy : l.c === 'n' ? C.red : l.c === 'g' ? C.gold : C.mut }]}>{l.t}</Text>
            )) : <Text style={s.small}>Система фіксуватиме тут кожну твою дію.</Text>}
          </Win>

          <Win title="ПРАВИЛА СИСТЕМИ">
            {[
              'Кожне виконане завдання дає EXP і золото. Усі завдання за день — бонус +50 EXP.',
              'Серія ідеальних днів: +10% нагород за день, до +100%.',
              'Новий рівень: +3 очки характеристик і повне HP.',
              'Ранг: E (1–9), D (10–19), C (20–29), B (30–39), A (40–59), S (60+).',
              'Не виконав усе до півночі — штрафна зона: −HP, серія скидається, з’являється штрафне завдання, EXP ×0.5.',
              'Раз на день (9:00–21:00) — позачергове завдання на 2 години: +60 EXP, +30 ◆, +1 характеристика. Провал: −10 HP.',
              'Щотижня — бос. Завдання б’ють його; переміг до неділі: +200 EXP, +100 ◆, +3 очки. Не встиг: −25 HP.',
              'HP 0 — смерть: −1 рівень і половина золота.',
              `Звичка ${SHADOW_DAYS} днів поспіль стає тінню: вона з'являється поруч з аватаром і дає +${SHADOW_BONUS * 100}% до нагород.`,
              'Аватар росте разом з тобою: одяг змінюється з рангом, Сила робить плечі ширшими, Спритність додає швидкість, Інтелект запалює очі, Сприйняття — іскри навколо.',
              'Телефон нагадає о 20:00 і 23:00, про позачергові завдання і про боса.',
            ].map((t, i) => <Text key={i} style={[s.small, { marginBottom: 6 }]}>• {t}</Text>)}
            <ResetBtn onReset={() => commit(fresh(), [])} />
          </Win>
        </ScrollView>
      </SafeAreaView>

      <AddQuest visible={adding} onClose={() => setAdding(false)} onAdd={(n, c, u, st) => { apply(d => addQuest(d, n, c, u, st)); setAdding(false); }} />
      <LookModal visible={styling} g={g} onClose={() => setStyling(false)} onSave={look => { apply(d => setLook(d, look)); setStyling(false); }} />
      <SystemModal msg={queue[0]} onOk={() => setQueue(q => q.slice(1))} />
    </View>
  );
}

function Win({ title, children, tone = C.cy }: { title: string; children: ReactNode; tone?: string }) {
  return (
    <View style={[s.win, { borderColor: tone, shadowColor: tone }]}>
      <View style={[s.corner, { top: -3, left: -3, borderRightWidth: 0, borderBottomWidth: 0, borderColor: tone }]} />
      <View style={[s.corner, { bottom: -3, right: -3, borderLeftWidth: 0, borderTopWidth: 0, borderColor: tone }]} />
      <View style={[s.hd, { borderBottomColor: tone + '44' }]}>
        <View style={[s.ic, { borderColor: tone }]}><Text style={[s.icT, { color: tone }]}>!</Text></View>
        <Text style={[s.h2, { color: tone }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

const KV = ({ k, v }: { k: string; v: string }) => (
  <View style={{ flexDirection: 'row', gap: 10 }}><Text style={[s.txt, { color: C.mut, width: 56 }]}>{k}</Text><Text style={[s.txt, { fontFamily: F.b, flex: 1 }]} numberOfLines={1}>{v}</Text></View>
);

const Bar = ({ label, value, pct, color }: { label: string; value: string; pct: number; color: string }) => (
  <View style={{ marginTop: 12 }}>
    <View style={s.row}><Text style={s.small}>{label}</Text><Text style={s.small}>{value}</Text></View>
    <View style={s.bar}><View style={{ height: '100%', width: `${Math.max(0, Math.min(1, pct)) * 100}%`, backgroundColor: color }} /></View>
  </View>
);

function Btn({ label, onPress, disabled, small, tone = C.cy }: { label: string; onPress: () => void; disabled?: boolean; small?: boolean; tone?: string }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={6}
      style={({ pressed }) => [s.btn, small && s.btnSmall, { borderColor: tone, opacity: disabled ? 0.25 : 1, backgroundColor: pressed ? tone + '33' : tone + '14' }]}>
      <Text style={[s.btnT, { color: tone }]}>{label}</Text>
    </Pressable>
  );
}

function QuestRow({ g, q, onStep, onDelete }: { g: Game; q: Quest; onStep: (d: number | 'all') => void; onDelete: () => void }) {
  const [x, gold] = reward(g, q), done = q.c >= q.n, one = q.n === 1, inc = Math.max(1, Math.round(q.n / 10));
  return (
    <View style={s.q}>
      <View style={s.row}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={[s.qt, q.pen && { color: '#ffb3c0' }]}>{q.name}{done && <Text style={{ color: C.cy, fontSize: 12 }}>  [ВИКОНАНО]</Text>}</Text>
          <Text style={s.small}>{STATS[q.stat]} · +{x} EXP · +{gold} ◆{!q.pen && (g.shadows.some(sh => sh.from === q.id) ? <Text style={{ color: C.vio }}> · тінь ✦</Text> : (q.sk || 0) > 0 ? <Text style={{ color: C.vio }}> · тінь {q.sk}/{SHADOW_DAYS}</Text> : null)}</Text>
        </View>
        {!q.pen && <Pressable onPress={onDelete} hitSlop={8} style={s.del}><Text style={{ color: C.mut, fontSize: 18 }}>×</Text></Pressable>}
      </View>
      <View style={[s.row, { marginTop: 8, gap: 6 }]}>
        <Text style={[s.cnt, done && { color: C.cy }]}>{q.c}/{q.n}{q.u ? ' ' + q.u : ''}</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {one ? <Btn label={done ? '↺' : '✓'} onPress={() => onStep(done ? -1 : 1)} /> : <>
            <Btn label="−" onPress={() => onStep(-1)} disabled={!q.c} />
            <Btn label={'+' + inc} onPress={() => onStep(inc)} disabled={done} />
            <Btn label="✓" onPress={() => onStep('all')} disabled={done} />
          </>}
        </View>
      </View>
      <View style={s.qbar}><View style={[s.qfill, { width: `${(q.c / q.n) * 100}%` }]} /></View>
    </View>
  );
}

function EqCard({ g, now, onDone }: { g: Game; now: number; onDone: () => void }) {
  const e = g.eq;
  if (e && e.state === 'on') {
    const sec = Math.max(0, Math.floor((e.until - now) / 1000));
    const t = [sec / 3600 | 0, (sec / 60 | 0) % 60, sec % 60].map(n => String(n).padStart(2, '0')).join(':');
    return (
      <Win title="ПОЗАЧЕРГОВЕ ЗАВДАННЯ" tone={C.gold}>
        <Text style={s.qt}>{e.name}</Text>
        <Text style={s.small}>{STATS[e.stat]} +1 · +60 EXP · +30 ◆ · провал −10 HP</Text>
        <View style={[s.row, { marginTop: 10 }]}>
          <Text style={s.timer}>{t}</Text>
          <Btn label="Виконано" tone={C.gold} onPress={onDone} />
        </View>
      </Win>
    );
  }
  const text = !e || e.day !== todayKey(now)
    ? (g.eqPlan[todayKey(now)] ? 'Система готує позачергове завдання. Будь напоготові.' : 'Позачергових завдань сьогодні більше не буде.')
    : e.state === 'done' ? 'Позачергове завдання виконано. Система задоволена.' : e.state === 'fail' ? 'Позачергове завдання провалено.' : 'Система готує позачергове завдання.';
  return <View style={s.idle}><Text style={s.small}>{text}</Text></View>;
}

const todayKey = (t: number) => ymd(new Date(t));

function BossCard({ g }: { g: Game }) {
  const b = g.boss!, dl = daysLeftInWeek(new Date());
  return (
    <Win title="БОС ТИЖНЯ" tone={C.red}>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <View style={[s.bossFace, b.dead && { borderColor: C.mut }]}>
          <Text style={[s.bossEyes, b.dead && { color: C.mut }]}>{b.dead ? '× ×' : '◉ ◉'}</Text>
          <Text style={[s.bossMouth, b.dead && { color: C.mut }]}>{b.dead ? '—' : 'ᴧᴧᴧᴧ'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.bossName, b.dead && { color: C.mut, textDecorationLine: 'line-through' }]}>{b.name}</Text>
          <Bar label="HP боса" value={`${b.hp} / ${b.max}`} pct={b.hp / b.max} color={C.red} />
          <Text style={[s.small, { marginTop: 8 }]}>{b.dead ? "Переможений. Новий бос з'явиться в понеділок." : `Залишилось днів: ${dl}. Виконуй завдання, щоб бити боса.`}</Text>
        </View>
      </View>
    </Win>
  );
}

function AddQuest({ visible, onClose, onAdd }: { visible: boolean; onClose: () => void; onAdd: (name: string, n: number, u: string, st: StatKey) => void }) {
  const [name, setName] = useState(''), [n, setN] = useState('1'), [u, setU] = useState(''), [st, setSt] = useState<StatKey>('STR');
  const submit = () => { if (!name.trim()) return; onAdd(name, parseInt(n, 10) || 1, u, st); setName(''); setN('1'); setU(''); };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.ov}>
        <View style={{ width: '100%', maxWidth: 440 }}>
          <Win title="НОВЕ ЗАВДАННЯ">
            <TextInput style={s.input} placeholder="Назва, напр. «Присідання»" placeholderTextColor={C.mut} value={name} onChangeText={setName} maxLength={50} autoFocus />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <TextInput style={[s.input, { flex: 1 }]} placeholder="Ціль" placeholderTextColor={C.mut} keyboardType="number-pad" value={n} onChangeText={setN} maxLength={3} />
              <TextInput style={[s.input, { flex: 2 }]} placeholder="одиниця (разів, км…)" placeholderTextColor={C.mut} value={u} onChangeText={setU} maxLength={10} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {STAT_KEYS.map(k => (
                <Pressable key={k} onPress={() => setSt(k)} style={[s.chip, st === k && { backgroundColor: C.cy }]}>
                  <Text style={[s.small, { color: st === k ? C.bg : C.cy, fontFamily: F.m }]}>{STATS[k]}</Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
              <Btn label="Скасувати" tone={C.mut} onPress={onClose} />
              <Btn label="Додати" onPress={submit} disabled={!name.trim()} />
            </View>
          </Win>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function SystemModal({ msg, onOk }: { msg?: Msg; onOk: () => void }) {
  return (
    <Modal visible={!!msg} transparent animationType="fade" onRequestClose={onOk}>
      <View style={s.ov}>
        {msg && <View style={{ width: '100%', maxWidth: 420 }}>
          <Win title={msg.title} tone={msg.red ? C.red : msg.shadow ? C.vio : msg.rank ? rankColor(msg.rank) : C.cy}>
            {msg.rank && <Text style={[s.bigRank, { color: rankColor(msg.rank), textShadowColor: rankColor(msg.rank) }]}>{msg.rank}</Text>}
            {msg.shadow && <Text style={[s.bigRank, { color: C.vio, textShadowColor: C.vio, fontSize: 64, lineHeight: 76 }]}>✦</Text>}
            <Text style={[s.txt, { textAlign: 'center', marginBottom: 16 }]}>{msg.body}</Text>
            <Btn label={msg.rank ? 'ПРИЙНЯТИ' : 'OK'} tone={msg.red ? C.red : msg.shadow ? C.vio : msg.rank ? rankColor(msg.rank) : C.cy} onPress={onOk} />
          </Win>
        </View>}
      </View>
    </Modal>
  );
}

const rankColor = (r: string) => RANKS_BY_LETTER[r] ?? C.cy;
const RANKS_BY_LETTER: Record<string, string> = { E: '#8fb3c9', D: '#4fd8ff', C: '#7dff9a', B: '#ffd166', A: '#ff5c8a', S: '#b388ff' };

function LookModal({ visible, g, onClose, onSave }: { visible: boolean; g: Game; onClose: () => void; onSave: (l: Look) => void }) {
  const [look, set] = useState<Look>(g.look);
  useEffect(() => { if (visible) set(g.look); }, [visible, g.look]);
  const r = rankOf(g.lv);
  const Swatches = ({ colors, k }: { colors: string[]; k: keyof Look }) => (
    <View style={s.swRow}>{colors.map((c, i) => (
      <Pressable key={c} onPress={() => set({ ...look, [k]: i })} style={[s.sw, { backgroundColor: c }, look[k] === i && s.swOn]} accessibilityLabel={`${k} ${i + 1}`} />
    ))}</View>
  );
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.ov}>
        <ScrollView style={{ width: '100%', maxWidth: 440 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 16 }}>
          <Win title="ВИГЛЯД">
            <View style={{ alignItems: 'center' }}>
              <Avatar lv={g.lv} st={g.st} hp={g.hp} look={look} shadows={g.shadows.length} streak={g.streak} rankColor={r[2]} tier={tierOf(g.lv)} size={170} />
            </View>
            <Text style={s.lab}>Шкіра</Text><Swatches colors={SKINS} k="skin" />
            <Text style={s.lab}>Зачіска</Text>
            <View style={s.swRow}>{HAIR_STYLES.map((h, i) => (
              <Pressable key={h} onPress={() => set({ ...look, hair: i })} style={[s.chip, look.hair === i && { backgroundColor: C.cy }]}>
                <Text style={[s.small, { color: look.hair === i ? C.bg : C.cy, fontFamily: F.m }]}>{h}</Text>
              </Pressable>
            ))}</View>
            <Text style={s.lab}>Колір волосся</Text><Swatches colors={HAIR_COLORS} k="hairColor" />
            <Text style={s.lab}>Колір очей (світяться з 10 рівня)</Text><Swatches colors={EYE_COLORS} k="eyes" />
            <Text style={[s.small, { marginTop: 12 }]}>Одяг не обирається: його видає Система за ранг. Наступний комплект — на рангу {TIERS[Math.min(5, tierOf(g.lv) + 1)]}.</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
              <Btn label="Скасувати" tone={C.mut} onPress={onClose} />
              <Btn label="Зберегти" onPress={() => onSave(look)} />
            </View>
          </Win>
        </ScrollView>
      </View>
    </Modal>
  );
}

function ResetBtn({ onReset }: { onReset: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
  return (
    <Pressable onPress={() => { if (armed) { setArmed(false); onReset(); } else setArmed(true); }} style={{ paddingVertical: 10 }}>
      <Text style={[s.small, { textDecorationLine: 'underline', color: armed ? C.red : C.mut }]}>{armed ? 'Точно? Натисни ще раз' : 'Скинути гравця'}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 420, height: 420, borderRadius: 210, opacity: 0.7 },
  scroll: { padding: 16, paddingBottom: 48, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 8 },
  h1: { fontFamily: F.d, fontSize: 32, color: C.cy, textShadowColor: '#2bc6ffaa', textShadowRadius: 14 },
  gold: { fontFamily: F.d, fontSize: 22, color: C.gold },
  sub: { fontFamily: F.r, fontSize: 15, color: C.mut, marginTop: -8 },
  win: { backgroundColor: C.win, borderWidth: 1, borderRadius: 6, padding: 16, shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  corner: { position: 'absolute', width: 14, height: 14, borderWidth: 2 },
  hd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingBottom: 10, marginBottom: 12, borderBottomWidth: 1 },
  ic: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  icT: { fontFamily: F.b, fontSize: 12 },
  h2: { fontFamily: F.d, fontSize: 18, letterSpacing: 0.6 },
  who: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  avatarBox: { alignItems: 'center', marginTop: -6, marginBottom: 8 },
  styleBtn: { position: 'absolute', top: 0, right: 0, borderWidth: 1, borderColor: '#2bc6ff66', borderRadius: 4, paddingHorizontal: 10, paddingVertical: 6 },
  shadowDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#070a14', borderWidth: 2, borderColor: '#b388ff' },
  achGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ach: { width: '48%', flexGrow: 1, borderWidth: 1, borderColor: '#2bc6ff33', borderRadius: 4, padding: 10 },
  achName: { fontFamily: F.d, fontSize: 14, marginBottom: 2 },
  bigRank: { fontFamily: F.d, fontSize: 110, lineHeight: 120, textAlign: 'center', textShadowRadius: 24 },
  lab: { fontFamily: F.m, fontSize: 13, color: C.ink, marginTop: 12, marginBottom: 6 },
  swRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sw: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: '#ffffff22' },
  swOn: { borderColor: '#4fd8ff', transform: [{ scale: 1.12 }] },
  rank: { width: 84, height: 84, borderWidth: 2, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000a', shadowOpacity: 0.8, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  rankT: { fontFamily: F.d, fontSize: 60, lineHeight: 70, textShadowRadius: 14 },
  lvn: { fontFamily: F.d, fontSize: 40, color: C.ink, lineHeight: 44 },
  txt: { fontFamily: F.r, fontSize: 15, color: C.ink },
  small: { fontFamily: F.r, fontSize: 13, color: C.mut, lineHeight: 19 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bar: { height: 12, backgroundColor: C.field, borderWidth: 1, borderColor: '#2bc6ff55', borderRadius: 2, overflow: 'hidden', marginTop: 4 },
  st: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mini: { flex: 1, height: 6, backgroundColor: C.field, borderRadius: 2, overflow: 'hidden' },
  miniFill: { height: '100%', backgroundColor: C.cy },
  stV: { fontFamily: F.d, fontSize: 18, color: C.ink, width: 36, textAlign: 'right' },
  pen: { marginTop: 14, padding: 10, borderWidth: 1, borderColor: C.red, backgroundColor: '#ff3b5c1a', borderRadius: 4 },
  btn: { minWidth: 44, height: 44, paddingHorizontal: 12, borderWidth: 1, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { height: 32 },
  btnT: { fontFamily: F.d, fontSize: 15 },
  q: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2bc6ff22' },
  qt: { fontFamily: F.m, fontSize: 16, color: C.ink },
  cnt: { fontFamily: F.d, fontSize: 18, color: C.ink },
  del: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  qbar: { height: 4, backgroundColor: C.field, borderRadius: 2, overflow: 'hidden', marginTop: 10 },
  qfill: { height: '100%', backgroundColor: C.cy },
  timer: { fontFamily: F.d, fontSize: 30, color: C.gold },
  idle: { padding: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: '#2bc6ff44', borderRadius: 4 },
  bossFace: { width: 96, height: 96, borderRadius: 10, borderWidth: 2, borderColor: C.red, backgroundColor: '#2a0a14', alignItems: 'center', justifyContent: 'center', gap: 4 },
  bossEyes: { fontSize: 22, color: C.red, letterSpacing: 4 },
  bossMouth: { fontSize: 16, color: C.red },
  bossName: { fontFamily: F.d, fontSize: 20, color: C.ink, lineHeight: 24 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#2bc6ff22' },
  logLine: { paddingVertical: 3, borderBottomWidth: 1, borderBottomColor: '#2bc6ff14' },
  ov: { flex: 1, backgroundColor: '#000b', alignItems: 'center', justifyContent: 'center', padding: 16 },
  input: { fontFamily: F.r, fontSize: 16, color: C.ink, backgroundColor: C.field, borderWidth: 1, borderColor: '#2bc6ff66', borderRadius: 4, paddingHorizontal: 12, minHeight: 44 },
  chip: { borderWidth: 1, borderColor: C.cy, borderRadius: 4, paddingHorizontal: 10, paddingVertical: 8 },
});
