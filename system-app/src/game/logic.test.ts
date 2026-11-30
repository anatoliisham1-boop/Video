// Run: npm test  (Node's built-in test runner with TypeScript type stripping)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeQuests, completeEq, fresh, migrate, need, reward, step, tick, type Msg } from './logic.ts';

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
  step(g, 'pen', 'all', m);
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
  assert.equal(mg.v, 2);
  assert.deepEqual(mg.shadows, []);
});
