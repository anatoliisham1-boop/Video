// Run: npm test  (Node's built-in test runner with TypeScript type stripping)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeQuests, syncZone, hasPerk, weekSummary, startTimer, pauseTimer, undoQuests, isTimer, addQuest, addStepsQuest, syncSteps, rerollGeo, devTools, parseOverpass, pickPlace, distanceM, bearing, canOpenGeo, startGeo, checkGeo, canOpenGate, completeEq, equip, finishOnboarding, fresh, GATE_MS, migrate, need, openGate, PRESETS, reward, step, tick, toggleGateTask, type Msg } from './logic.ts';

const at = (s: string) => new Date(s);
const rnd = () => 0.5;

test('completing a quest gives EXP, gold and hits the boss', () => {
  const g = fresh(at('2026-12-01T10:00')), m: Msg[] = [];
  tick(g, at('2026-12-01T10:00'), m, rnd);
  const bossHp = g.boss!.hp;
  step(g, 'q0', 'all', m);
  assert.ok(g.xp > 0 && g.gold > 0);
  assert.ok(g.boss!.hp < bossHp);
  step(g, 'q0', -1, m);
  assert.equal(g.boss!.hp, bossHp, 'undo restores boss HP');
});

test('finishing all quests gives the daily bonus and levels up', () => {
  const g = fresh(at('2026-12-01T10:00')), m: Msg[] = [];
  tick(g, at('2026-12-01T10:00'), m, rnd);
  for (const q of g.quests) step(g, q.id, 'all', m);
  assert.ok(g.bonus);
  assert.ok(g.lv >= 2 && g.pts >= 3);
  assert.ok(m.some(x => x.title === 'ЗАВДАННЯ ВИКОНАНО'));
});

test('a perfect day grows the streak, a missed day starts the penalty zone', () => {
  const g = fresh(at('2026-12-01T10:00')), m: Msg[] = [];
  tick(g, at('2026-12-01T10:00'), m, rnd);
  for (const q of g.quests) step(g, q.id, 'all', m);
  tick(g, at('2026-12-02T08:00'), m, rnd);
  assert.equal(g.streak, 1);
  assert.equal(g.penalty, false);
  tick(g, at('2026-12-03T08:00'), m, rnd);
  assert.equal(g.streak, 0);
  assert.equal(g.penalty, true);
  assert.ok(g.hp < 100);
  assert.equal(activeQuests(g).length, g.quests.length + 1);
  const xpBefore = g.xp, lvBefore = g.lv;
  startTimer(g, 'pen', at('2026-12-03T09:00').getTime());
  tick(g, at('2026-12-03T09:31'), m, rnd);
  assert.equal(g.penalty, false);
  assert.ok(g.xp > xpBefore || g.lv > lvBefore);
});

test('emergency quest appears at its time, can be done or fails after 2 hours', () => {
  const g = fresh(at('2026-12-01T08:00')), m: Msg[] = [];
  tick(g, at('2026-12-01T08:00'), m, rnd);
  const p = g.eqPlan['2026-12-01'];
  assert.ok(p && Object.keys(g.eqPlan).length === 7, 'a week is planned ahead');
  tick(g, new Date(p.at + 1000), m, rnd);
  assert.equal(g.eq!.state, 'on');
  completeEq(g, m);
  assert.equal(g.eq!.state, 'done');

  const p2 = g.eqPlan['2026-12-02'];
  tick(g, new Date(p2.at + 3 * 3600e3), m, rnd);
  assert.equal(g.eq!.state, 'fail');
});

test('boss escapes at the end of the week and a new one appears', () => {
  const g = fresh(at('2026-11-30T10:00')), m: Msg[] = [];
  tick(g, at('2026-11-30T10:00'), m, rnd);
  const first = g.boss!.name;
  tick(g, at('2026-12-07T10:00'), m, rnd);
  assert.notEqual(g.boss!.name, first);
  assert.ok(m.some(x => x.title === 'БОС ВТІК'));
});

test('death drops a level and halves gold', () => {
  const g = fresh(at('2026-12-01T10:00')), m: Msg[] = [];
  g.lv = 5; g.gold = 100; g.hp = 5;
  tick(g, at('2026-12-01T10:00'), m, rnd);
  tick(g, at('2026-12-02T10:00'), m, rnd);
  assert.equal(g.lv, 4);
  assert.equal(g.gold, 50);
  assert.ok(need(1) > 0);
});

test('a habit kept 7 days in a row becomes a shadow that boosts rewards', () => {
  const g = fresh(at('2026-12-01T10:00')), m: Msg[] = [];
  tick(g, at('2026-12-01T10:00'), m, rnd);
  const base = reward(g, g.quests[0])[0];
  for (let i = 0; i < 7; i++) {
    step(g, 'q0', 'all', m);
    tick(g, new Date(at('2026-12-01T10:00').getTime() + (i + 1) * 864e5), m, rnd);
  }
  assert.equal(g.shadows.length, 1);
  assert.equal(g.shadows[0].from, 'q0');
  assert.ok(m.some(x => x.shadow));
  assert.ok(g.ach.includes('shadow'));
  g.penalty = false; g.streak = 0;
  assert.ok(reward(g, g.quests[0])[0] > base);
});

test('rank change produces an awakening message and old saves migrate', () => {
  const g = fresh(), m: Msg[] = [];
  tick(g, new Date(), m, rnd);
  g.lv = 9; g.xp = need(9) - 1;
  for (const q of g.quests) step(g, q.id, 'all', m);
  assert.ok(m.some(x => x.rank === 'D'));
  const old: any = { ...fresh(), v: 1 };
  delete old.look; delete old.shadows;
  const mg = migrate(old)!;
  assert.equal(mg.v, 7);
  assert.equal(mg.onboarded, true);
  assert.deepEqual(mg.shadows, []);
});

test('dungeon gate: once a week, 3 tasks give an item, timeout hurts', () => {
  const now = at('2026-12-01T10:00'), g = fresh(now), m: Msg[] = [];
  tick(g, now, m, rnd);
  assert.ok(canOpenGate(g, now));
  openGate(g, now, m, rnd);
  assert.equal(g.gate!.tasks.length, 3);
  assert.equal(new Set(g.gate!.tasks.map(t => t.name)).size, 3);
  assert.ok(!canOpenGate(g, now), 'only one gate a week');
  [0, 1, 2].forEach(i => toggleGateTask(g, i, m, rnd));
  assert.equal(g.gate!.state, 'cleared');
  assert.equal(g.inv.length, 1);
  assert.ok(m.some(x => x.item === g.inv[0]));
  equip(g, g.inv[0]);
  assert.ok(Object.values(g.gear).includes(g.inv[0]));
  tick(g, now, m, rnd);
  assert.ok(g.ach.includes('gate') && g.ach.includes('gear'));
  assert.ok(!canOpenGate(g, at('2026-12-03T10:00')));
  const next = at('2026-12-08T10:00');
  tick(g, next, m, rnd);
  assert.ok(canOpenGate(g, next));
  openGate(g, next, m, rnd);
  tick(g, new Date(next.getTime() + GATE_MS + 1000), m, rnd);
  assert.equal(g.gate!.state, 'failed');
  assert.ok(m.some(x => x.title === 'БРАМА ЗАКРИЛАСЯ'));
});

test('onboarding replaces starter quests with the picked presets', () => {
  const g = fresh();
  finishOnboarding(g, '  Тарас  ', { skin: 2, hair: 1, hairColor: 3, eyes: 1 }, [0, 6, 9]);
  assert.equal(g.name, 'Тарас');
  assert.equal(g.quests.length, 3);
  assert.equal(g.quests[1].name, PRESETS[6].name);
  assert.ok(g.onboarded);
});

test('steps from the phone fill the auto quest and the gate trial', () => {
  const now = at('2026-12-01T10:00'), g = fresh(now), m: Msg[] = [];
  tick(g, now, m, rnd);
  addStepsQuest(g, 8000);
  const q = g.quests.find(x => x.auto === 'steps')!;
  syncSteps(g, g.day, 3000, m, rnd);
  assert.equal(q.c, 3000);
  const xp = g.xp + g.lv * 1000;
  syncSteps(g, g.day, 2000, m, rnd);
  assert.equal(q.c, 3000, 'a lower reading never takes progress back');
  syncSteps(g, g.day, 9000, m, rnd);
  assert.equal(q.c, 8000);
  assert.ok(g.xp + g.lv * 1000 > xp);
  syncSteps(g, '2026-11-28', 12000, m, rnd);
  assert.equal(g.steps['2026-11-28'], 12000);
  tick(g, now, m, rnd);
  assert.ok(g.ach.includes('walk10k'));
  g.gate = { wk: 'x', rank: 'E', until: now.getTime() + 1e6, state: 'open', tasks: [{ name: 'a', stat: 'STR', done: true }, { name: 'b', stat: 'STR', done: true }, { name: '10 000 кроків за день', stat: 'AGI', done: false, steps: 10000 }] };
  syncSteps(g, g.day, 10500, m, rnd);
  assert.equal(g.gate.state, 'cleared');
});

test('map gate: picks a real place at the chosen distance and completes on arrival', () => {
  const here = { lat: 50.4501, lon: 30.5234 };
  const osm = { elements: [
    { type: 'way', id: 1, center: { lat: 50.4590, lon: 30.5234 }, tags: { leisure: 'park', name: 'Парк близько' } },           // ~1 km
    { type: 'node', id: 2, lat: 50.4771, lon: 30.5234, tags: { tourism: 'viewpoint', 'name:uk': 'Оглядовий', name: 'View' } }, // ~3 km
    { type: 'node', id: 3, lat: 50.4952, lon: 30.5234, tags: { historic: 'monument', name: 'Пам’ятник' } },                    // ~5 km
    { type: 'node', id: 4, lat: 50.4600, lon: 30.5300, tags: { leisure: 'park' } },                                            // no name
    { type: 'node', id: 5, lat: 50.4700, lon: 30.5300, tags: { leisure: 'park', name: 'Приватний', access: 'private' } },
    { type: 'node', id: 6, lat: 50.4700, lon: 30.5300, tags: { shop: 'bakery', name: 'Пекарня' } },
  ] };
  const places = parseOverpass(osm);
  assert.deepEqual(places.map(p => p.name), ['Парк близько', 'Оглядовий', 'Пам’ятник']);
  assert.equal(pickPlace(places, here, 3, rnd)!.name, 'Оглядовий');
  assert.ok(Math.abs(distanceM(here, places[1]) - 3000) < 50);
  assert.ok(Math.abs(bearing(here, places[1])) < 1, 'due north');

  const now = at('2026-12-01T10:00'), g = fresh(now), m: Msg[] = [];
  tick(g, now, m, rnd);
  assert.ok(canOpenGeo(g, now));
  assert.ok(!canOpenGeo(g, at('2026-12-01T22:00')), 'no new gates at night');
  startGeo(g, places[1], here, now, m);
  assert.equal(g.geo!.km, 3);
  assert.ok(!checkGeo(g, here, 10, m, rnd), 'still far away');
  const agi = g.st.AGI;
  assert.ok(checkGeo(g, { lat: 50.4770, lon: 30.5235 }, 15, m, rnd));
  assert.equal(g.geo!.state, 'done');
  assert.equal(g.st.AGI, agi + 1);
  assert.ok(g.ach.includes('geo'));
  assert.ok(!canOpenGeo(g, at('2026-12-01T12:00')), 'one map gate a day');

  const g2 = fresh(now);
  startGeo(g2, places[0], here, now, m);
  tick(g2, at('2026-12-01T21:30'), m, rnd);
  assert.equal(g2.geo!.state, 'expired');
});

test('map gate reroll swaps the target at most twice; dev tools reset gates', () => {
  const here = { lat: 50.4501, lon: 30.5234 }, now = at('2026-12-01T10:00'), g = fresh(now), m: Msg[] = [];
  const a = { id: 'a', name: 'A', kind: 'Парк', lat: 50.4771, lon: 30.5234 }, b = { ...a, id: 'b', name: 'B', lat: 50.4772 };
  startGeo(g, a, here, now, m);
  assert.equal(pickPlace([a, b], here, 3, rnd, ['a'])!.id, 'b');
  rerollGeo(g, b, here, m); rerollGeo(g, a, here, m); rerollGeo(g, b, here, m);
  assert.equal(g.geo!.rerolls, 2);
  assert.equal(g.geo!.id, 'a', 'third reroll ignored');
  devTools.arriveGeo(g, m);
  assert.equal(g.geo!.state, 'done');
  assert.ok(!canOpenGeo(g, now));
  devTools.newGeo(g);
  assert.ok(canOpenGeo(g, now));
  devTools.emergencyNow(g, now);
  tick(g, now, m, rnd);
  assert.equal(g.eq!.state, 'on');
});

test('minute quests complete only by timer and pay ×1.25; steps quests pay ×1.5', () => {
  const now = at('2026-12-01T10:00'), g = fresh(now), m: Msg[] = [];
  tick(g, now, m, rnd);
  addQuest(g, 'Медитація', 10, 'хв', 'PER');
  const q = g.quests[g.quests.length - 1];
  assert.ok(isTimer(q));
  step(g, q.id, 'all', m);
  assert.equal(q.c, 0, 'manual completion is ignored');
  const t0 = now.getTime();
  startTimer(g, q.id, t0);
  pauseTimer(g, q.id, t0 + 4.5 * 60e3, m);
  assert.equal(q.c, 4);
  startTimer(g, q.id, t0 + 5 * 60e3);
  tick(g, new Date(t0 + 11 * 60e3), m, rnd);
  assert.equal(q.c, 10);
  const plain = { id: 'x', name: 'x', n: 10, u: 'разів', stat: 'PER' as const, c: 0 };
  g.penalty = false;
  assert.ok(reward(g, q)[0] > reward(g, plain)[0]);
  addStepsQuest(g, 10000);
  const sq = g.quests.find(z => z.auto)!;
  assert.ok(reward(g, sq)[0] > reward(g, { ...sq, auto: undefined })[0]);
});

test('impossible completions are questioned and can be honestly undone', () => {
  const now = at('2026-12-01T10:00'), g = fresh(now), m: Msg[] = [];
  tick(g, now, m, rnd);
  g.stepsLinked = true; g.steps[g.day] = 500;
  const t = now.getTime();
  step(g, 'q2', 'all', m, 'manual', t); // "Біг 3 км"
  const flag = m.find(x => x.confirm);
  assert.ok(flag && flag.confirm!.includes('q2'), 'run without steps is suspicious');
  const gold = g.gold;
  undoQuests(g, flag!.confirm!, m);
  assert.equal(g.quests.find(q => q.id === 'q2')!.c, 0);
  assert.ok(g.gold < gold);

  const g2 = fresh(now), m2: Msg[] = [];
  tick(g2, now, m2, rnd);
  ['q0', 'q1', 'q3', 'q4'].forEach((id, i) => step(g2, id, 'all', m2, 'manual', t + i * 5000));
  assert.ok(m2.some(x => x.confirm && x.confirm.length === 4), 'four quests in 15 s');
  const m3: Msg[] = [];
  step(g2, 'q5', 'all', m3, 'manual', t + 30000);
  assert.ok(!m3.some(x => x.confirm), 'no second question right away');
});

test('the steps quest cannot be ticked by hand', () => {
  const g = fresh(), m: Msg[] = [];
  addStepsQuest(g, 8000);
  const q = g.quests.find(z => z.auto)!;
  step(g, q.id, 'all', m);
  assert.equal(q.c, 0);
});

test('penalty zone: opens in the morning, steps clear it, timeout costs a level', () => {
  const g = fresh(at('2026-12-01T10:00')), m: Msg[] = [];
  tick(g, at('2026-12-01T10:00'), m, rnd);
  g.stepsLinked = true; g.lv = 5;
  tick(g, at('2026-12-02T06:00'), m, rnd); // missed everything
  assert.equal(g.zone!.state, 'pending');
  assert.equal(g.pq, null);
  assert.ok(g.penalty);
  tick(g, at('2026-12-02T08:30'), m, rnd);
  assert.equal(g.zone!.state, 'active');
  assert.equal(g.zone!.until, at('2026-12-02T12:30').getTime());
  syncZone(g, 1500, m);
  assert.equal(g.zone!.state, 'active');
  syncZone(g, 3100, m);
  assert.equal(g.zone!.state, 'cleared');
  assert.ok(!g.penalty);
  assert.equal(g.lv, 5);

  const g2 = fresh(at('2026-12-01T10:00'));
  tick(g2, at('2026-12-01T10:00'), m, rnd);
  g2.stepsLinked = true; g2.lv = 5;
  tick(g2, at('2026-12-02T15:00'), m, rnd); // first opened at 15:00 -> zone started at 12:00
  assert.equal(g2.zone!.start, at('2026-12-02T12:00').getTime());
  tick(g2, at('2026-12-02T16:30'), m, rnd);
  assert.equal(g2.zone!.state, 'failed');
  assert.equal(g2.lv, 4);
});

test('skills unlock from stats and change the rules', () => {
  const g = fresh(at('2026-12-01T10:00')), m: Msg[] = [];
  tick(g, at('2026-12-01T10:00'), m, rnd);
  g.st.VIT = 20;
  tick(g, at('2026-12-01T10:01'), m, rnd);
  assert.ok(g.perks.includes('secondWind'));
  assert.ok(m.some(x => x.title === 'НОВА НАВИЧКА'));
  g.streak = 4;
  tick(g, at('2026-12-02T08:00'), m, rnd); // missed day, saved by second wind
  assert.ok(!g.penalty);
  assert.equal(g.streak, 4);
  tick(g, at('2026-12-03T08:00'), m, rnd); // second miss the same week -> penalty
  assert.ok(g.penalty);
  g.st.STR = 25;
  const hp = g.boss!.hp;
  addQuest(g, 'x', 1, '', 'STR');
  const q = g.quests[g.quests.length - 1];
  const [x] = reward(g, q);
  step(g, q.id, 'all', m);
  assert.equal(hp - g.boss!.hp, Math.round(x * 1.2));
  g.st.INT = 25;
  assert.ok(hasPerk(g, 'fastLearner'));
});

test('living shadows grow, hit the boss, and leave when neglected', () => {
  const g = fresh(at('2026-12-01T10:00')), m: Msg[] = [];
  tick(g, at('2026-12-01T10:00'), m, rnd);
  g.shadows.push({ id: 's', from: 'q0', name: 'Віджимання', stat: 'STR', born: '2026-11-20', lv: 1, xp: 4, loyal: 7 });
  const hp = g.boss!.hp;
  step(g, 'q0', 'all', m);
  const afterQuest = g.boss!.hp;
  tick(g, at('2026-12-02T08:00'), m, rnd);
  const sh = g.shadows.find(x => x.id === 's')!;
  assert.equal(sh.lv, 2);
  assert.ok(g.boss!.hp < afterQuest && afterQuest < hp, 'shadow struck the boss at midnight');
  for (let d = 3; d <= 9; d++) tick(g, at(`2026-12-0${d}T08:00`), m, rnd);
  assert.ok(!g.shadows.some(x => x.id === 's'), 'neglected shadow left');
  assert.ok(m.some(x => x.title === 'ТІНЬ ПОКИНУЛА ТЕБЕ'));
  const w = weekSummary(g, at('2026-12-09T08:00'));
  assert.equal(typeof w.quests, 'number');
});
