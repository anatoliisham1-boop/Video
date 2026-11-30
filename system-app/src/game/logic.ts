// Pure game logic of the "System". No React, no storage: every function
// mutates the state it is given and pushes pop-up messages into `msgs`.

export type StatKey = 'STR' | 'AGI' | 'VIT' | 'INT' | 'PER';
export type Quest = { id: string; name: string; n: number; u: string; stat: StatKey; c: number; pen?: boolean };
export type Boss = { wk: string; name: string; hp: number; max: number; dead: boolean };
export type EqPlan = { at: number; until: number; name: string; stat: StatKey };
export type Eq = EqPlan & { day: string; state: 'wait' | 'on' | 'done' | 'fail' };
export type LogLine = { t: string; c: '' | 'p' | 'n' | 'g' };
export type Msg = { title: string; body: string; red?: boolean };

export type Game = {
  v: 1;
  lv: number; xp: number; hp: number; gold: number; streak: number; pts: number;
  st: Record<StatKey, number>;
  day: string; penalty: boolean; bonus: boolean;
  quests: Quest[]; pq: Quest | null;
  boss: Boss | null; bossN: number;
  eqPlan: Record<string, EqPlan>; eq: Eq | null;
  log: LogLine[];
};

export const STATS: Record<StatKey, string> = { STR: 'Сила', AGI: 'Спритність', VIT: 'Витривалість', INT: 'Інтелект', PER: 'Сприйняття' };
export const STAT_KEYS = Object.keys(STATS) as StatKey[];
export const RANKS: [number, string, string][] = [[60, 'S', '#b388ff'], [40, 'A', '#ff5c8a'], [30, 'B', '#ffd166'], [20, 'C', '#7dff9a'], [10, 'D', '#4fd8ff'], [1, 'E', '#8fb3c9']];
export const JOBS: Record<StatKey, string> = { STR: 'Берсерк', AGI: 'Тінь', VIT: 'Страж', INT: 'Маг', PER: 'Слідопит' };
export const TITLES: [number, string][] = [[1, 'Найслабший'], [5, 'Той, хто не здається'], [10, 'Пробуджений'], [20, 'Мисливець'], [30, 'Вбивця демонів'], [45, 'Монарх дисципліни']];
export const SHOP: [string, number][] = [['Серія улюбленого серіалу', 40], ['Солодке без докорів', 25], ['Година ігор', 50], ['Вечір нічого-не-роблення', 100], ['Покупка для себе', 200]];
export const BOSSES = ['Король Лінощів', 'Тінь Прокрастинації', 'Демон Нескінченного Скролу', 'Голем Втоми', 'Сирена «Ще 5 хвилин»', 'Гідра Відмовок'];
const EQS: [string, StatKey][] = [['Планка 2 хвилини', 'STR'], ['30 віджимань без зупинки', 'STR'], ['100 стрибків на місці', 'AGI'], ['Пройди або пробіжи 2 км', 'AGI'], ['Прибери свою кімнату', 'VIT'], ['Холодний душ', 'VIT'], ['Вивчи 15 нових слів', 'INT'], ['Прочитай статтю й перекажи її комусь', 'INT'], ['10 хвилин медитації', 'PER'], ['Напиши план на завтра', 'PER']];
const PENALTY: Quest = { id: 'pen', name: 'Штрафне завдання: прогулянка', n: 30, u: 'хв', stat: 'VIT', c: 0, pen: true };

export const EQ_MS = 2 * 3600e3;
const EQ_FROM = 9 * 60, EQ_TO = 21 * 60;

export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const weekKey = (now: Date) => { const d = new Date(now); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
const dayDiff = (a: string, b: string) => Math.round((new Date(b + 'T12:00').getTime() - new Date(a + 'T12:00').getTime()) / 864e5);
export const need = (lv: number) => 40 + lv * 15;
export const rankOf = (lv: number) => RANKS.find(r => lv >= r[0])!;
export const titleOf = (lv: number) => TITLES.filter(t => lv >= t[0]).pop()![1];
export const topStat = (g: Game) => STAT_KEYS.reduce((a, k) => (g.st[k] > g.st[a] ? k : a), STAT_KEYS[0]);
export const daysLeftInWeek = (now: Date) => 7 - ((now.getDay() + 6) % 7);

export function fresh(now = new Date()): Game {
  const qs: [string, number, string, StatKey][] = [['Віджимання', 50, 'разів', 'STR'], ['Присідання', 50, 'разів', 'STR'], ['Біг', 3, 'км', 'AGI'], ['Читання', 20, 'сторінок', 'INT'], ['Без телефону перед сном', 1, '', 'PER'], ['Сон до 23:30', 1, '', 'VIT']];
  return {
    v: 1, lv: 1, xp: 0, hp: 100, gold: 0, streak: 0, pts: 0,
    st: { STR: 10, AGI: 10, VIT: 10, INT: 10, PER: 10 },
    day: ymd(now), penalty: false, bonus: false,
    quests: qs.map((q, i) => ({ id: 'q' + i, name: q[0], n: q[1], u: q[2], stat: q[3], c: 0 })), pq: null,
    boss: null, bossN: 0, eqPlan: {}, eq: null, log: [],
  };
}

export const activeQuests = (g: Game): Quest[] => (g.penalty && g.pq ? [...g.quests, g.pq] : g.quests);

export function reward(g: Game, q: Quest): [number, number] {
  const base = Math.min(40, 8 + Math.round(Math.sqrt(q.n) * 3));
  const m = (1 + Math.min(g.streak, 10) / 10) * (g.penalty && !q.pen ? 0.5 : 1);
  return [Math.round(base * m), Math.round((base / 2) * m)];
}

const log = (g: Game, t: string, c: LogLine['c'] = '') => { g.log.unshift({ t, c }); g.log = g.log.slice(0, 60); };

function gainXP(g: Game, n: number, msgs: Msg[]) {
  g.xp += n;
  while (g.xp >= need(g.lv)) {
    g.xp -= need(g.lv);
    const old = rankOf(g.lv)[1];
    g.lv++; g.hp = 100; g.pts += 3;
    log(g, 'Рівень підвищено: ' + g.lv, 'p');
    const r = rankOf(g.lv)[1];
    msgs.push({ title: 'РІВЕНЬ ПІДВИЩЕНО', body: `Рівень ${g.lv}. HP відновлено.\nОтримано 3 очки характеристик.` + (r !== old ? `\n\nРанг підвищено до ${r}!` : '') });
  }
}

function hurt(g: Game, n: number, why: string, msgs: Msg[]) {
  g.hp -= n;
  log(g, `−${n} HP · ${why}`, 'n');
  if (g.hp <= 0) {
    g.hp = 60; g.gold = Math.floor(g.gold / 2);
    if (g.lv > 1) { g.lv--; g.xp = 0; }
    log(g, 'Гравець загинув.', 'n');
    msgs.push({ title: 'ВИ ЗАГИНУЛИ', body: 'Рівень знижено. Втрачено половину золота.', red: true });
  }
}

function hitBoss(g: Game, n: number, msgs: Msg[]) {
  const b = g.boss;
  if (!b || b.dead) return;
  b.hp = Math.max(0, b.hp - n);
  if (!b.hp) {
    b.dead = true; g.gold += 100; g.pts += 3;
    log(g, 'Бос переможений: ' + b.name, 'g');
    msgs.push({ title: 'БОС ПЕРЕМОЖЕНИЙ', body: `${b.name} повержений.\nНагорода: +200 EXP, +100 ◆, +3 очки характеристик.` });
    gainXP(g, 200, msgs);
  }
}

/** Day change: penalties for unfinished quests, streak, reset counters. */
function rollover(g: Game, now: Date, msgs: Msg[]) {
  const t = ymd(now);
  if (g.day === t) return;
  const days = Math.min(7, Math.max(1, dayDiff(g.day, t)));
  const missed = g.quests.filter(q => q.c < q.n);
  const penLeft = g.penalty && g.pq && g.pq.c < g.pq.n;
  if (missed.length || penLeft || days > 1) {
    const dmg = missed.length * 8 + (days - 1) * g.quests.length * 8 + (penLeft ? 15 : 0);
    if (dmg) hurt(g, dmg, 'невиконано: ' + (missed.length + (penLeft ? 1 : 0)), msgs);
    g.streak = 0; g.penalty = true; g.pq = { ...PENALTY };
    msgs.push({ title: 'ШТРАФНА ЗОНА', body: `Щоденне завдання не виконано.\n−${dmg} HP. Серію скинуто.\nEXP зменшено вдвічі, доки не виконаєш штрафне завдання.`, red: true });
  } else {
    g.streak++;
    log(g, 'Ідеальний день. Серія: ' + g.streak, 'p');
  }
  g.quests.forEach(q => (q.c = 0));
  g.bonus = false; g.day = t;
}

function ensureBoss(g: Game, now: Date, msgs: Msg[]) {
  const wk = weekKey(now);
  if (g.boss && g.boss.wk === wk) return;
  if (g.boss && !g.boss.dead) {
    hurt(g, 25, 'бос втік: ' + g.boss.name, msgs);
    msgs.push({ title: 'БОС ВТІК', body: `${g.boss.name} не переможений до кінця тижня.\n−25 HP.`, red: true });
  }
  const max = 600 + g.lv * 40;
  g.boss = { wk, name: BOSSES[g.bossN % BOSSES.length], hp: max, max, dead: false };
  g.bossN++;
  log(g, "З'явився бос тижня: " + g.boss.name, 'n');
}

/** Emergency quests are planned a week ahead so the phone can notify even if the app is closed. */
function planAhead(g: Game, now: Date, rnd: () => number) {
  const today = ymd(now);
  for (const k of Object.keys(g.eqPlan)) if (k < today) delete g.eqPlan[k];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now); d.setDate(d.getDate() + i); d.setHours(0, 0, 0, 0);
    const key = ymd(d);
    if (g.eqPlan[key] || (g.eq && g.eq.day === key)) continue;
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const start = i === 0 ? Math.max(nowMin + 3, EQ_FROM) : EQ_FROM;
    if (start > EQ_TO) continue;
    const at = new Date(d); at.setMinutes(start + Math.floor(rnd() * (EQ_TO - start)));
    const p = EQS[Math.floor(rnd() * EQS.length)];
    g.eqPlan[key] = { at: at.getTime(), until: at.getTime() + EQ_MS, name: p[0], stat: p[1] };
  }
}

function tickEq(g: Game, now: Date, msgs: Msg[]) {
  const today = ymd(now), t = now.getTime();
  if ((!g.eq || g.eq.day !== today) && g.eqPlan[today] && t >= g.eqPlan[today].at) {
    if (g.eq && g.eq.state === 'on') failEq(g, msgs);
    g.eq = { ...g.eqPlan[today], day: today, state: 'wait' };
    delete g.eqPlan[today];
  }
  const e = g.eq;
  if (!e) return;
  if (e.state === 'wait') {
    if (t > e.until) return failEq(g, msgs);
    e.state = 'on';
    msgs.push({ title: 'ПОЗАЧЕРГОВЕ ЗАВДАННЯ', body: `«${e.name}»\nЧас: до ${hhmm(e.until)}.\nНагорода: +60 EXP, +30 ◆, +1 ${STATS[e.stat]}.\nПровал: −10 HP.` });
  } else if (e.state === 'on' && t > e.until) failEq(g, msgs);
}

function failEq(g: Game, msgs: Msg[]) {
  const e = g.eq!;
  e.state = 'fail';
  hurt(g, 10, 'позачергове провалено: ' + e.name, msgs);
  msgs.push({ title: 'ЗАВДАННЯ ПРОВАЛЕНО', body: `«${e.name}»\nЧас вийшов. −10 HP.`, red: true });
}

export const hhmm = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

/** Run everything time-based. Call on app start, on resume and every second. */
export function tick(g: Game, now: Date, msgs: Msg[], rnd: () => number = Math.random) {
  rollover(g, now, msgs);
  ensureBoss(g, now, msgs);
  planAhead(g, now, rnd);
  tickEq(g, now, msgs);
}

export function step(g: Game, id: string, d: number | 'all', msgs: Msg[]) {
  const q = activeQuests(g).find(x => x.id === id);
  if (!q) return;
  const was = q.c >= q.n;
  const inc = d === 'all' ? q.n - q.c : d;
  q.c = Math.max(0, Math.min(q.n, q.c + inc));
  const now = q.c >= q.n;
  const [x, gold] = reward(g, q);
  if (!was && now) {
    g.gold += gold;
    log(g, `+${x} EXP +${gold} ◆ · ${q.name}`, 'p');
    gainXP(g, x, msgs);
    hitBoss(g, x, msgs);
    if (q.pen) {
      g.penalty = false; g.pq = null;
      log(g, 'Штраф знято.', 'g');
      msgs.push({ title: 'ШТРАФ ЗНЯТО', body: 'Штрафне завдання виконано. EXP знову повний.' });
    }
    if (!g.bonus && g.quests.length && g.quests.every(z => z.c >= z.n)) {
      g.bonus = true; g.gold += 20;
      log(g, 'Щоденне завдання виконано: +50 EXP +20 ◆', 'g');
      msgs.push({ title: 'ЗАВДАННЯ ВИКОНАНО', body: 'Щоденне завдання виконано.\nНагорода: +50 EXP, +20 ◆.\nСерія продовжиться опівночі.' });
      gainXP(g, 50, msgs);
      hitBoss(g, 100, msgs);
    }
  } else if (was && !now) {
    g.gold = Math.max(0, g.gold - gold);
    g.xp = Math.max(0, g.xp - x);
    if (g.boss && !g.boss.dead) g.boss.hp = Math.min(g.boss.max, g.boss.hp + x);
  }
}

export function completeEq(g: Game, msgs: Msg[]) {
  const e = g.eq;
  if (!e || e.state !== 'on') return;
  e.state = 'done'; g.gold += 30; g.st[e.stat]++;
  log(g, `+60 EXP +30 ◆ +1 ${STATS[e.stat]} · ${e.name}`, 'g');
  gainXP(g, 60, msgs);
  hitBoss(g, 150, msgs);
}

export function addQuest(g: Game, name: string, n: number, u: string, stat: StatKey) {
  const clean = name.trim().slice(0, 50);
  if (!clean) return;
  g.quests.push({ id: 'q' + Date.now(), name: clean, n: Math.max(1, Math.min(999, Math.round(n) || 1)), u: u.trim().slice(0, 10), stat, c: 0 });
}

export function removeQuest(g: Game, id: string) { g.quests = g.quests.filter(q => q.id !== id); }

export function spendPoint(g: Game, k: StatKey) { if (g.pts > 0) { g.pts--; g.st[k]++; } }

export function buy(g: Game, i: number, msgs: Msg[]) {
  const it = SHOP[i];
  if (!it || g.gold < it[1]) return;
  g.gold -= it[1];
  log(g, `Куплено: ${it[0]} (−${it[1]} ◆)`, 'g');
  msgs.push({ title: 'ПОКУПКА', body: `Отримано: ${it[0]}.\nНасолоджуйся, гравцю.` });
}
