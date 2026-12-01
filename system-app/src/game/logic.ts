// Pure game logic of the "System". No React, no storage: every function
// mutates the state it is given and pushes pop-up messages into `msgs`.

export type StatKey = 'STR' | 'AGI' | 'VIT' | 'INT' | 'PER';
export type Quest = { id: string; name: string; n: number; u: string; stat: StatKey; c: number; pen?: boolean; sk?: number; auto?: 'steps'; ms?: number; ts?: number };
export type Look = { skin: number; hair: number; hairColor: number; eyes: number };
export type Shadow = { id: string; from: string; name: string; stat: StatKey; born: string; lv: number; xp: number; loyal: number };
export type Zone = { day: string; need: number; state: 'pending' | 'active' | 'cleared' | 'failed'; start?: number; until?: number; base?: number; got?: number };
export type Boss = { wk: string; name: string; hp: number; max: number; dead: boolean };
export type EqPlan = { at: number; until: number; name: string; stat: StatKey };
export type Eq = EqPlan & { day: string; state: 'wait' | 'on' | 'done' | 'fail' };
export type Slot = 'weapon' | 'head' | 'back';
export type Item = { id: string; name: string; slot: Slot; rare: 'rare' | 'epic' | 'legend'; desc: string };
export type Gate = { wk: string; rank: string; tasks: { name: string; stat: StatKey; done: boolean; steps?: number }[]; until: number; state: 'open' | 'cleared' | 'failed'; drop?: string };
export type Place = { id: string; name: string; kind: string; lat: number; lon: number };
export type GeoGate = Place & { day: string; until: number; km: number; state: 'active' | 'done' | 'expired' | 'cancelled'; rerolls?: number };
export type LogLine = { t: string; c: '' | 'p' | 'n' | 'g' };
export type Msg = { title: string; body: string; red?: boolean; rank?: string; shadow?: boolean; item?: string; confirm?: string[] };

export type Game = {
  v: 7;
  zone: Zone | null; zones: number; perks: string[]; swWk: string; hist: Record<string, { q: number; p?: number }>;
  recent: number[]; flagAt: number;
  geo: GeoGate | null; geoDone: number;
  steps: Record<string, number>; stepsLinked: boolean;
  name: string; onboarded: boolean;
  gate: Gate | null; gates: number; inv: string[]; gear: Partial<Record<Slot, string>>;
  look: Look; shadows: Shadow[]; kills: number; eqDone: number; ach: string[];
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
    v: 7, zone: null, zones: 0, perks: [], swWk: '', hist: {}, recent: [], flagAt: 0, geo: null, geoDone: 0, steps: {}, stepsLinked: false, name: '', onboarded: false, gate: null, gates: 0, inv: [], gear: {},
    look: { skin: 1, hair: 0, hairColor: 0, eyes: 0 }, shadows: [], kills: 0, eqDone: 0, ach: [],
    lv: 1, xp: 0, hp: 100, gold: 0, streak: 0, pts: 0,
    st: { STR: 10, AGI: 10, VIT: 10, INT: 10, PER: 10 },
    day: ymd(now), penalty: false, bonus: false,
    quests: qs.map((q, i) => ({ id: 'q' + i, name: q[0], n: q[1], u: q[2], stat: q[3], c: 0 })), pq: null,
    boss: null, bossN: 0, eqPlan: {}, eq: null, log: [],
  };
}

/** Bring a save from an older version up to date. */
export function migrate(raw: any): Game | null {
  if (!raw || !Array.isArray(raw.quests) || !raw.st) return null;
  const g = raw as Game;
  if (raw.v === 1) {
    (g as any).v = 2; g.look = { skin: 1, hair: 0, hairColor: 0, eyes: 0 }; g.shadows = []; g.kills = 0; g.eqDone = 0; g.ach = [];
  }
  if ((g.v as number) === 2) {
    (g as any).v = 3; g.name = ''; g.onboarded = true; g.gate = null; g.gates = 0; g.inv = []; g.gear = {};
  }
  if ((g.v as number) === 3) { (g as any).v = 4; g.steps = {}; g.stepsLinked = false; }
  if ((g.v as number) === 4) { (g as any).v = 5; g.geo = null; g.geoDone = 0; }
  if ((g.v as number) === 5) { (g as any).v = 6; g.recent = []; g.flagAt = 0; }
  if ((g.v as number) === 6) {
    (g as any).v = 7; g.zone = null; g.zones = 0; g.perks = []; g.swWk = ''; g.hist = {};
    g.shadows = g.shadows.map(sh => ({ ...sh, lv: sh.lv || 1, xp: sh.xp || 0, loyal: sh.loyal ?? 7 }));
  }
  return (g.v as number) === 7 ? g : null;
}

export const SHADOW_BONUS = 0.05, SHADOW_DAYS = 7;
export const shadowDays = (g: Game) => (hasPerk(g, 'fastLearner') ? 5 : SHADOW_DAYS);
export const shadowMult = (g: Game) => 1 + Math.min(g.shadows.length, 10) * SHADOW_BONUS;

export const activeQuests = (g: Game): Quest[] => (g.penalty && g.pq ? [...g.quests, g.pq] : g.quests);

// ---------- Verification ----------
/** Quests measured in minutes can only be completed with the in-app timer. */
export const isTimer = (q: Quest) => !q.auto && /^(хв|хвилин|хвилини|хвилина|min)\.?$/i.test(q.u.trim());
export const VERIFY = { steps: 1.5, timer: 1.25 };
export const verifyMult = (q: Quest) => (q.auto === 'steps' ? VERIFY.steps : isTimer(q) ? VERIFY.timer : 1);

export function reward(g: Game, q: Quest): [number, number] {
  const base = Math.min(40, 8 + Math.round(Math.sqrt(q.n) * 3));
  const m = (1 + Math.min(g.streak, 10) / 10) * (g.penalty && !q.pen ? 0.5 : 1) * shadowMult(g) * verifyMult(q);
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
    if (r !== old) msgs.push({ title: 'ПРОБУДЖЕННЯ', body: `Ти досяг рангу ${r}.\nТвій вигляд змінився.\nРівень ${g.lv}, +3 очки характеристик.`, rank: r });
    else msgs.push({ title: 'РІВЕНЬ ПІДВИЩЕНО', body: `Рівень ${g.lv}. HP відновлено.\nОтримано 3 очки характеристик.` });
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
  if (hasPerk(g, 'breaker')) n = Math.round(n * 1.2);
  b.hp = Math.max(0, b.hp - n);
  if (!b.hp) {
    b.dead = true; g.gold += 100; g.pts += 3; g.kills++;
    log(g, 'Бос переможений: ' + b.name, 'g');
    msgs.push({ title: 'БОС ПЕРЕМОЖЕНИЙ', body: `${b.name} повержений.\nНагорода: +200 EXP, +100 ◆, +3 очки характеристик.` });
    gainXP(g, 200, msgs);
  }
}

/** Day change: penalties for unfinished quests, streak, reset counters. */
function rollover(g: Game, now: Date, msgs: Msg[]) {
  const t = ymd(now);
  if (g.day === t) return;
  if (g.zone && (g.zone.state === 'pending' || g.zone.state === 'active')) zoneFail(g, msgs);
  const days = Math.min(7, Math.max(1, dayDiff(g.day, t)));
  const missed = g.quests.filter(q => q.c < q.n);
  const penLeft = g.penalty && g.pq && g.pq.c < g.pq.n;
  const perfect = !missed.length && !penLeft && days === 1;
  if (g.hist?.[g.day] && perfect) g.hist[g.day].p = 1;
  if (!perfect && days === 1 && !penLeft && hasPerk(g, 'secondWind') && g.swWk !== weekKey(now)) {
    g.swWk = weekKey(now);
    log(g, 'Друге дихання: пропуск без штрафу', 'g');
    msgs.push({ title: 'ДРУГЕ ДИХАННЯ', body: `Щоденне завдання не виконано, але Витривалість тебе врятувала.\nБез штрафу і зі збереженою серією.\nНаступного разу — тільки через тиждень.` });
  } else if (!perfect) {
    const dmg = missed.length * 8 + (days - 1) * g.quests.length * 8 + (penLeft ? 15 : 0);
    if (dmg) hurt(g, dmg, 'невиконано: ' + (missed.length + (penLeft ? 1 : 0)), msgs);
    g.streak = 0; g.penalty = true;
    if (g.stepsLinked) {
      g.pq = null;
      g.zone = { day: t, need: ZONE_STEPS, state: 'pending' };
      msgs.push({ title: 'ШТРАФНА ЗОНА', body: `Щоденне завдання не виконано. −${dmg} HP. Серію скинуто.\n\nСьогодні відкриється штрафна зона: ${ZONE_STEPS / 1000} 000 кроків за 4 години.\nВона почнеться, коли ти відкриєш гру після 7:00, або сама о 12:00.\nНе встигнеш — втратиш рівень.`, red: true });
    } else {
      g.pq = { ...PENALTY };
      msgs.push({ title: 'ШТРАФНА ЗОНА', body: `Щоденне завдання не виконано.\n−${dmg} HP. Серію скинуто.\nEXP зменшено вдвічі, доки не виконаєш штрафне завдання.`, red: true });
    }
  } else {
    g.streak++;
    log(g, 'Ідеальний день. Серія: ' + g.streak, 'p');
  }
  shadowsAct(g, days, msgs);
  const need = shadowDays(g);
  for (const q of g.quests) {
    q.sk = q.c >= q.n && days === 1 ? (q.sk || 0) + 1 : 0;
    if (q.sk >= need && !g.shadows.some(sh => sh.from === q.id)) {
      g.shadows.push({ id: 'sh' + q.id + '-' + t, from: q.id, name: q.name, stat: q.stat, born: t, lv: 1, xp: 0, loyal: 7 });
      log(g, 'Пробуджено тінь: ' + q.name, 'g');
      msgs.push({ title: 'ТІНЬ ПРОБУДЖЕНА', body: `«${q.name}» ${need} днів поспіль.\nЗвичка стала твоєю тінню.\nВона росте, поки ти тримаєш звичку, і щодня б'є боса.\nЗакинеш звичку — тінь піде.`, shadow: true });
    }
  }
  g.quests.forEach(q => { q.c = 0; q.ms = 0; delete q.ts; });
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
  tickGate(g, now, msgs);
  tickGeo(g, now, msgs);
  tickTimers(g, now.getTime(), msgs);
  tickZone(g, now, msgs);
  checkPerks(g, msgs);
  checkAch(g, msgs);
}

export function step(g: Game, id: string, d: number | 'all', msgs: Msg[], src: 'manual' | 'auto' = 'manual', t: number = Date.now()) {
  const q = activeQuests(g).find(x => x.id === id);
  if (!q) return;
  if (src === 'manual' && (isTimer(q) || q.auto)) return; // minute quests: timer only; steps quests: phone only
  const was = q.c >= q.n;
  const inc = d === 'all' ? q.n - q.c : d;
  q.c = Math.max(0, Math.min(q.n, q.c + inc));
  const now = q.c >= q.n;
  const [x, gold] = reward(g, q);
  if (!was && now) {
    g.hist = g.hist || {};
    g.hist[g.day] = { ...(g.hist[g.day] || { q: 0 }), q: (g.hist[g.day]?.q || 0) + 1 };
    const keep = Object.keys(g.hist).sort().slice(-14);
    for (const k of Object.keys(g.hist)) if (!keep.includes(k)) delete g.hist[k];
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
    if (src === 'manual' && !q.pen) suspicionCheck(g, q, t, msgs);
    checkAch(g, msgs);
  } else if (was && !now) {
    g.gold = Math.max(0, g.gold - gold);
    g.xp = Math.max(0, g.xp - x);
    if (g.boss && !g.boss.dead) g.boss.hp = Math.min(g.boss.max, g.boss.hp + x);
  }
}

export function completeEq(g: Game, msgs: Msg[]) {
  const e = g.eq;
  if (!e || e.state !== 'on') return;
  e.state = 'done'; g.gold += 30; g.st[e.stat]++; g.eqDone++;
  log(g, `+60 EXP +30 ◆ +1 ${STATS[e.stat]} · ${e.name}`, 'g');
  gainXP(g, 60, msgs);
  hitBoss(g, 150, msgs);
  checkAch(g, msgs);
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

export type Ach = { id: string; name: string; desc: string; ok: (g: Game) => boolean };
export const ACHIEVEMENTS: Ach[] = [
  { id: 'first', name: 'Перший крок', desc: 'Виконати перше завдання', ok: g => g.log.some(l => l.c === 'p' && l.t.startsWith('+')) },
  { id: 'day', name: 'Ідеальний день', desc: 'Виконати все щоденне завдання', ok: g => g.bonus || g.streak > 0 },
  { id: 's3', name: 'Розгін', desc: 'Серія 3 дні', ok: g => g.streak >= 3 },
  { id: 's7', name: 'Тиждень заліза', desc: 'Серія 7 днів', ok: g => g.streak >= 7 },
  { id: 's30', name: 'Нова людина', desc: 'Серія 30 днів', ok: g => g.streak >= 30 },
  { id: 'eq', name: 'Завжди напоготові', desc: 'Виконати позачергове завдання', ok: g => g.eqDone >= 1 },
  { id: 'eq10', name: 'Рефлекси мисливця', desc: '10 позачергових завдань', ok: g => g.eqDone >= 10 },
  { id: 'boss', name: 'Перша кров', desc: 'Перемогти боса', ok: g => g.kills >= 1 },
  { id: 'boss5', name: 'Мисливець на демонів', desc: 'Перемогти 5 босів', ok: g => g.kills >= 5 },
  { id: 'shadow', name: 'Пробудження тіні', desc: 'Перетворити звичку на тінь', ok: g => g.shadows.length >= 1 },
  { id: 'army', name: 'Власна армія', desc: '5 тіней', ok: g => g.shadows.length >= 5 },
  { id: 'gate', name: 'Зачищувач брам', desc: 'Пройти браму підземелля', ok: g => g.gates >= 1 },
  { id: 'gate5', name: 'Володар підземель', desc: 'Пройти 5 брам', ok: g => g.gates >= 5 },
  { id: 'gear', name: 'Екіпірований', desc: 'Вдягнути предмет з брами', ok: g => Object.values(g.gear).some(Boolean) },
  { id: 'walk10k', name: 'Десять тисяч', desc: '10 000 кроків за день', ok: g => Object.values(g.steps).some(v => v >= 10000) },
  { id: 'geo', name: 'Мандрівник', desc: 'Дійти до брами на мапі', ok: g => g.geoDone >= 1 },
  { id: 'geo10', name: 'Дослідник світу', desc: '10 брам на мапі', ok: g => g.geoDone >= 10 },
  { id: 'survivor', name: 'Вижив', desc: 'Пройти штрафну зону', ok: g => g.zones >= 1 },
  { id: 'perk', name: 'Перша навичка', desc: 'Відкрити навичку', ok: g => g.perks.length >= 1 },
  { id: 'shadow5', name: 'Командир тіней', desc: 'Тінь 5 рівня', ok: g => g.shadows.some(sh => sh.lv >= 5) },
  { id: 'rD', name: 'Ранг D', desc: 'Досягти 10 рівня', ok: g => g.lv >= 10 },
  { id: 'rC', name: 'Ранг C', desc: 'Досягти 20 рівня', ok: g => g.lv >= 20 },
  { id: 'rS', name: 'Ранг S', desc: 'Досягти 60 рівня', ok: g => g.lv >= 60 },
];

function checkAch(g: Game, msgs: Msg[]) {
  for (const a of ACHIEVEMENTS) {
    if (g.ach.includes(a.id) || !a.ok(g)) continue;
    g.ach.push(a.id); g.gold += 25;
    log(g, 'Досягнення: ' + a.name + ' (+25 ◆)', 'g');
    msgs.push({ title: 'ДОСЯГНЕННЯ', body: `«${a.name}»\n${a.desc}.\n+25 ◆` });
  }
}

export const SKINS = ['#f6d7b8', '#e8b58f', '#c68a5e', '#8d5a3b', '#5c3a26'];
export const HAIR_COLORS = ['#15161c', '#4a2f1f', '#b5793d', '#e8d9b0', '#cfd8e6', '#7b5cff'];
export const HAIR_STYLES = ['Коротке', 'Довге', 'Їжак', 'Хвіст'];
export const EYE_COLORS = ['#4fd8ff', '#ffd166', '#7dff9a', '#ff5c8a'];
export function setLook(g: Game, look: Partial<Look>) { g.look = { ...g.look, ...look }; }

// ---------- Dungeon gates & gear ----------
export const GATE_MS = 48 * 3600e3;
export const GATE_POOL: [string, StatKey, number?][] = [
  ['100 віджимань за день', 'STR'], ['Тренування 45 хвилин', 'STR'], ['Пробігти або пройти 5 км', 'AGI'], ['10 000 кроків за день', 'AGI', 10000],
  ['Встати о 6:00 і не лягати знову', 'VIT'], ['Цілий день без солодкого', 'VIT'], ['Холодний душ 3 хвилини', 'VIT'],
  ['Прочитати 50 сторінок', 'INT'], ['2 години глибокої роботи без телефону', 'INT'], ['Вивчити 30 нових слів', 'INT'],
  ['Цілий день без соцмереж', 'PER'], ['Медитація 20 хвилин', 'PER'], ['Зробити справу, яку відкладав тиждень', 'PER'], ['Прибрати всю кімнату до блиску', 'VIT'],
];
export const ITEMS: Item[] = [
  { id: 'dagger', name: 'Кинджал тіні', slot: 'weapon', rare: 'rare', desc: 'Короткий клинок, що поглинає світло.' },
  { id: 'sword', name: 'Клинок світанку', slot: 'weapon', rare: 'epic', desc: 'Світиться тим яскравіше, чим довша серія.' },
  { id: 'staff', name: 'Посох мудреця', slot: 'weapon', rare: 'epic', desc: 'Зброя тих, хто качає Інтелект.' },
  { id: 'scythe', name: 'Коса жнеця відмовок', slot: 'weapon', rare: 'legend', desc: 'Зрізає будь-яке «завтра почну».' },
  { id: 'mask', name: 'Маска мисливця', slot: 'head', rare: 'rare', desc: 'Ховає обличчя, лишає тільки погляд.' },
  { id: 'band', name: 'Пов\'язка воїна', slot: 'head', rare: 'rare', desc: 'Носять ті, хто не зупиняється.' },
  { id: 'horns', name: 'Роги демона', slot: 'head', rare: 'epic', desc: 'Трофей з переможеного боса.' },
  { id: 'halo', name: 'Німб пробудження', slot: 'head', rare: 'legend', desc: 'Рідкісний знак повної дисципліни.' },
  { id: 'cloak', name: 'Плащ ночі', slot: 'back', rare: 'rare', desc: 'Тінь, що завжди за спиною.' },
  { id: 'wings', name: 'Крила світла', slot: 'back', rare: 'epic', desc: 'Ширшають з кожним рангом.' },
  { id: 'dwings', name: 'Крила демона', slot: 'back', rare: 'epic', desc: 'Для тих, хто перемагав у темряві.' },
  { id: 'blades', name: 'Кільце клинків', slot: 'back', rare: 'legend', desc: 'Шість мечів ширяють за спиною.' },
];
export const RARE_NAME = { rare: 'Рідкісний', epic: 'Епічний', legend: 'Легендарний' } as const;
export const RARE_COLOR = { rare: '#4fd8ff', epic: '#b388ff', legend: '#ffd166' } as const;
export const itemById = (id?: string) => ITEMS.find(i => i.id === id);
export const canOpenGate = (g: Game, now: Date) => !g.gate || (g.gate.wk !== weekKey(now) && g.gate.state !== 'open');

export function openGate(g: Game, now: Date, msgs: Msg[], rnd: () => number = Math.random) {
  if (!canOpenGate(g, now)) return;
  const pool = [...GATE_POOL], tasks: Gate['tasks'] = [];
  while (tasks.length < 3) { const [name, stat, steps] = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; tasks.push(steps ? { name, stat, done: false, steps } : { name, stat, done: false }); }
  const rank = rankOf(g.lv)[1];
  g.gate = { wk: weekKey(now), rank, tasks, until: now.getTime() + GATE_MS, state: 'open' };
  log(g, `Відкрито браму рангу ${rank}`, 'n');
  msgs.push({ title: `БРАМА РАНГУ ${rank}`, body: `Брама відкрита. У тебе 48 годин.\n\n${tasks.map(t => '• ' + t.name).join('\n')}\n\nНагорода: рідкісний предмет.\nПровал: −20 HP.` });
}

export function toggleGateTask(g: Game, i: number, msgs: Msg[], rnd: () => number = Math.random) {
  const gate = g.gate;
  if (!gate || gate.state !== 'open' || !gate.tasks[i]) return;
  gate.tasks[i].done = !gate.tasks[i].done;
  if (!gate.tasks.every(t => t.done)) return;
  gate.state = 'cleared'; g.gates++;
  const left = ITEMS.filter(it => !g.inv.includes(it.id));
  const weights = left.map(it => (it.rare === 'legend' ? 1 : it.rare === 'epic' ? 3 : 6));
  let pick: Item | undefined, roll = rnd() * weights.reduce((a, b) => a + b, 0);
  for (let k = 0; k < left.length; k++) { roll -= weights[k]; if (roll <= 0) { pick = left[k]; break; } }
  pick = pick ?? left[0];
  const xp = 120 + g.lv * 4;
  g.gold += 60;
  if (pick) { g.inv.push(pick.id); gate.drop = pick.id; }
  log(g, `Брама зачищена: +${xp} EXP +60 ◆` + (pick ? ` · ${pick.name}` : ''), 'g');
  msgs.push({ title: 'БРАМУ ЗАЧИЩЕНО', body: `+${xp} EXP, +60 ◆` + (pick ? `\n\nЗдобуто: ${pick.name}\n${RARE_NAME[pick.rare]} · ${pick.desc}` : '\n\nУсі предмети вже зібрано.'), item: pick?.id });
  gainXP(g, xp, msgs);
  hitBoss(g, 200, msgs);
  checkAch(g, msgs);
}

function tickGate(g: Game, now: Date, msgs: Msg[]) {
  const gate = g.gate;
  if (gate && gate.state === 'open' && now.getTime() > gate.until) {
    gate.state = 'failed';
    hurt(g, 20, 'брама не зачищена', msgs);
    msgs.push({ title: 'БРАМА ЗАКРИЛАСЯ', body: 'Час вийшов. Монстри вирвалися назовні.\n−20 HP.', red: true });
  }
}

export function equip(g: Game, id: string) {
  const it = itemById(id);
  if (!it || !g.inv.includes(id)) return;
  g.gear[it.slot] = g.gear[it.slot] === id ? undefined : id;
}

// ---------- Onboarding ----------
export const PRESETS: { name: string; n: number; u: string; stat: StatKey; auto?: 'steps' }[] = [
  { name: 'Кроки', n: 8000, u: 'кроків', stat: 'AGI', auto: 'steps' },
  { name: 'Віджимання', n: 30, u: 'разів', stat: 'STR' }, { name: 'Присідання', n: 40, u: 'разів', stat: 'STR' },
  { name: 'Прогулянка або біг', n: 30, u: 'хв', stat: 'AGI' }, { name: 'Розтяжка', n: 10, u: 'хв', stat: 'AGI' },
  { name: 'Випити воду', n: 8, u: 'склянок', stat: 'VIT' }, { name: 'Сон до 23:30', n: 1, u: '', stat: 'VIT' },
  { name: 'Читання', n: 20, u: 'сторінок', stat: 'INT' }, { name: 'Навчання / курс', n: 30, u: 'хв', stat: 'INT' },
  { name: 'Без телефону годину перед сном', n: 1, u: '', stat: 'PER' }, { name: 'Медитація', n: 10, u: 'хв', stat: 'PER' },
  { name: 'Щоденник: 3 речі за день', n: 1, u: '', stat: 'PER' }, { name: 'Прибрати 10 хвилин', n: 10, u: 'хв', stat: 'VIT' },
];

export function finishOnboarding(g: Game, name: string, look: Look, picks: number[]) {
  g.name = name.trim().slice(0, 20);
  g.look = look;
  const chosen = picks.map(i => PRESETS[i]).filter(Boolean);
  if (chosen.length) g.quests = chosen.map((p, i) => ({ id: 'q' + i, name: p.name, n: p.n, u: p.u, stat: p.stat, c: 0, ...(p.auto ? { auto: p.auto } : {}) }));
  if (chosen.some(p => p.auto === 'steps')) g.stepsLinked = true;
  g.onboarded = true;
  log(g, `Гравця зареєстровано: ${g.name || 'Безіменний'}`, 'p');
}

// ---------- Steps (phone pedometer) ----------
export const STEP_GOAL = 10000;

/** Record a day's step count; for today also advance auto quests and gate trials. */
export function syncSteps(g: Game, day: string, count: number, msgs: Msg[], rnd: () => number = Math.random) {
  const v = Math.max(0, Math.round(count));
  g.steps[day] = Math.max(g.steps[day] || 0, v);
  const keep = Object.keys(g.steps).sort().slice(-8);
  for (const k of Object.keys(g.steps)) if (!keep.includes(k)) delete g.steps[k];
  if (day !== g.day) return;
  const today = g.steps[day];
  if (g.zone?.state === 'active') syncZone(g, today - (g.zone.base || 0), msgs);
  for (const q of g.quests) {
    if (q.auto !== 'steps') continue;
    const diff = Math.min(q.n, today) - q.c;
    if (diff > 0) step(g, q.id, diff, msgs, 'auto');
  }
  const gate = g.gate;
  if (gate && gate.state === 'open') gate.tasks.forEach((t, i) => { if (t.steps && !t.done && today >= t.steps) toggleGateTask(g, i, msgs, rnd); });
}

export function addStepsQuest(g: Game, goal: number) {
  if (g.quests.some(q => q.auto === 'steps')) return;
  g.quests.push({ id: 'q' + Date.now(), name: 'Кроки', n: Math.max(1000, Math.min(50000, Math.round(goal))), u: 'кроків', stat: 'AGI', c: 0, auto: 'steps' });
  g.stepsLinked = true;
}

// ---------- Map gates: real places nearby ----------
export type LatLon = { lat: number; lon: number };
export const GEO_RADIUS_M = 80;
export const GEO_HOURS: [number, number] = [7, 20]; // a new map gate can be opened only in daylight-ish hours
export const GEO_KM = [1, 3, 5];

const rad = (d: number) => (d * Math.PI) / 180;
/** Great-circle distance in metres. */
export function distanceM(a: LatLon, b: LatLon) {
  const R = 6371e3, dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** Compass bearing from a to b, degrees 0..360 (0 = north). */
export function bearing(a: LatLon, b: LatLon) {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** Pick a place roughly `km` away (straight line), randomly among the best few. */
export function pickPlace(places: Place[], here: LatLon, km: number, rnd: () => number = Math.random, exclude: string[] = []): Place | null {
  const t = km * 1000;
  const scored = places
    .map(p => ({ p, d: distanceM(here, p) }))
    .filter(x => !exclude.includes(x.p.id) && x.d >= Math.max(300, t * 0.5) && x.d <= t * 1.4)
    .sort((a, b) => Math.abs(a.d - t) - Math.abs(b.d - t))
    .slice(0, 6);
  return scored.length ? scored[Math.floor(rnd() * scored.length)].p : null;
}

export const canOpenGeo = (g: Game, now: Date) => {
  const h = now.getHours();
  if (g.geo && g.geo.state === 'active') return false;
  if (g.geo && g.geo.day === ymd(now)) return false;
  return h >= GEO_HOURS[0] && h < GEO_HOURS[1];
};

export function startGeo(g: Game, place: Place, here: LatLon, now: Date, msgs: Msg[]) {
  if (!canOpenGeo(g, now)) return;
  const km = Math.round(distanceM(here, place) / 100) / 10;
  const end = new Date(now); end.setHours(21, 0, 0, 0);
  g.geo = { ...place, day: ymd(now), until: Math.min(end.getTime(), now.getTime() + 6 * 3600e3), km, state: 'active' };
  log(g, `Брама на мапі: ${place.name} (${km} км)`, 'n');
  msgs.push({ title: 'БРАМА НА МАПІ', body: `Брама відкрилася біля місця:\n«${place.name}»\n${km} км по прямій.\n\nДійди туди до ${hhmm(g.geo.until)}.\nНагорода: EXP, золото, +1 Спритність і +1 Сприйняття.` });
}

export const geoReward = (km: number) => [Math.round(60 + km * 30), Math.round(30 + km * 10)] as const;

/** Call with the player's position; completes the gate when they are close enough. */
export function checkGeo(g: Game, here: LatLon, accuracyM: number, msgs: Msg[], rnd: () => number = Math.random) {
  const gt = g.geo;
  if (!gt || gt.state !== 'active') return false;
  if (distanceM(here, gt) > Math.max(geoRadius(g), Math.min(accuracyM || 0, 150))) return false;
  gt.state = 'done'; g.geoDone++;
  const [xp, gold] = geoReward(gt.km);
  g.gold += gold; g.st.AGI++; g.st.PER++;
  let drop: Item | undefined;
  const left = ITEMS.filter(it => !g.inv.includes(it.id));
  if (left.length && rnd() < 0.25) { drop = left[Math.floor(rnd() * left.length)]; g.inv.push(drop.id); }
  log(g, `Дійшов до брами: ${gt.name} · +${xp} EXP +${gold} ◆` + (drop ? ` · ${drop.name}` : ''), 'g');
  msgs.push({ title: 'БРАМУ НА МАПІ ЗАКРИТО', body: `Ти дійшов до «${gt.name}».\n+${xp} EXP, +${gold} ◆\n+1 Спритність, +1 Сприйняття` + (drop ? `\n\nЗнахідка: ${drop.name}\n${RARE_NAME[drop.rare]} · ${drop.desc}` : ''), item: drop?.id });
  gainXP(g, xp, msgs);
  hitBoss(g, 150, msgs);
  checkAch(g, msgs);
  return true;
}

export const GEO_REROLLS = 2;
export const geoRadius = (g: Game) => (hasPerk(g, 'lightFeet') ? 150 : GEO_RADIUS_M);
export const geoRerolls = (g: Game) => GEO_REROLLS + (hasPerk(g, 'lightFeet') ? 1 : 0);
/** Swap the target of the active map gate for another place (limited per day). */
export function rerollGeo(g: Game, place: Place, here: LatLon, msgs: Msg[]) {
  const gt = g.geo;
  if (!gt || gt.state !== 'active' || (gt.rerolls || 0) >= geoRerolls(g)) return;
  const km = Math.round(distanceM(here, place) / 100) / 10;
  g.geo = { ...gt, ...place, km, rerolls: (gt.rerolls || 0) + 1 };
  log(g, `Брама на мапі перенесена: ${place.name} (${km} км)`, '');
  msgs.push({ title: 'БРАМУ ПЕРЕНЕСЕНО', body: `Нова ціль:\n«${place.name}»\n${km} км по прямій.\nЗалишилось замін: ${geoRerolls(g) - (gt.rerolls || 0) - 1}.` });
}

// ---------- Test tools (only shown in development builds) ----------
export const devTools = {
  newGeo(g: Game) { g.geo = null; },
  arriveGeo(g: Game, msgs: Msg[]) { if (g.geo?.state === 'active') checkGeo(g, { lat: g.geo.lat, lon: g.geo.lon }, 10, msgs); },
  newGate(g: Game) { g.gate = null; },
  emergencyNow(g: Game, now: Date) {
    const day = ymd(now);
    g.eq = null;
    const [name, stat] = EQS[Math.floor(Math.random() * EQS.length)];
    g.eqPlan[day] = { at: now.getTime() - 1000, until: now.getTime() + EQ_MS, name, stat };
  },
  nextDay(g: Game) { const d = new Date(g.day + 'T12:00'); d.setDate(d.getDate() - 1); g.day = ymd(d); },
  xp(g: Game, msgs: Msg[]) { gainXP(g, 100, msgs); },
  zoneNow(g: Game) { g.penalty = true; g.pq = null; g.zone = { day: g.day, need: ZONE_STEPS, state: 'pending' }; },
  zoneSteps(g: Game, msgs: Msg[]) { if (g.zone?.state === 'active') syncZone(g, (g.zone.got || 0) + 1000, msgs); },
  stats5(g: Game) { for (const k of STAT_KEYS) g.st[k] += 5; },
  testShadow(g: Game) { const q = g.quests[0]; if (q) g.shadows.push({ id: 'sh-test-' + Date.now(), from: q.id, name: q.name, stat: q.stat, born: g.day, lv: 3, xp: 2, loyal: 5 }); },
};

export function cancelGeo(g: Game) { if (g.geo && g.geo.state === 'active') { g.geo.state = 'cancelled'; log(g, 'Брама на мапі: відмова', ''); } }

function tickGeo(g: Game, now: Date, msgs: Msg[]) {
  const gt = g.geo;
  if (gt && gt.state === 'active' && now.getTime() > gt.until) {
    gt.state = 'expired';
    log(g, 'Брама на мапі закрилася', 'n');
    msgs.push({ title: 'БРАМА НА МАПІ ЗАКРИЛАСЯ', body: `Брама біля «${gt.name}» зникла.\nШтрафу немає: Система розуміє, що погода буває різна. Спробуй завтра.` });
  }
}

/** Turn an OpenStreetMap Overpass JSON answer into places. */
export function parseOverpass(json: any): Place[] {
  const kinds: [string, string, string][] = [
    ['leisure', 'park', 'Парк'], ['leisure', 'garden', 'Сад'], ['leisure', 'nature_reserve', 'Заповідник'],
    ['tourism', 'viewpoint', 'Оглядовий майданчик'], ['tourism', 'attraction', 'Пам’ятка'], ['tourism', 'artwork', 'Мистецтво'], ['tourism', 'museum', 'Музей'],
    ['historic', 'monument', 'Пам’ятник'], ['historic', 'memorial', 'Меморіал'], ['historic', 'castle', 'Замок'], ['historic', 'ruins', 'Руїни'],
    ['amenity', 'fountain', 'Фонтан'], ['natural', 'beach', 'Пляж'], ['natural', 'peak', 'Вершина'],
  ];
  const out: Place[] = [], seen = new Set<string>();
  for (const el of json?.elements ?? []) {
    const t = el.tags ?? {};
    const name = t['name:uk'] || t.name;
    const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
    if (!name || typeof lat !== 'number' || typeof lon !== 'number') continue;
    if (t.access === 'private' || t.access === 'no') continue;
    const k = kinds.find(([key, val]) => t[key] === val);
    const id = `${el.type}/${el.id}`;
    if (!k || seen.has(name)) continue;
    seen.add(name);
    out.push({ id, name: String(name).slice(0, 60), kind: k[2], lat, lon });
  }
  return out;
}

// ---------- Timers ----------
const MIN = 60e3;
export const timerElapsed = (q: Quest, t: number) => (q.ms || 0) + (q.ts ? t - q.ts : 0);

export function startTimer(g: Game, id: string, t: number) {
  const q = activeQuests(g).find(x => x.id === id);
  if (!q || !isTimer(q) || q.c >= q.n || q.ts) return;
  q.ts = t;
}

/** Bank the elapsed time; whole minutes count towards the quest. */
export function pauseTimer(g: Game, id: string, t: number, msgs: Msg[]) {
  const q = activeQuests(g).find(x => x.id === id);
  if (!q || !q.ts) return;
  q.ms = Math.min(q.n * MIN, timerElapsed(q, t));
  delete q.ts;
  const c = Math.min(q.n, Math.floor(q.ms / MIN));
  if (c > q.c) step(g, q.id, c - q.c, msgs, 'auto', t);
}

function tickTimers(g: Game, t: number, msgs: Msg[]) {
  for (const q of activeQuests(g)) {
    if (!q.ts) continue;
    if (timerElapsed(q, t) >= q.n * MIN) {
      q.ms = q.n * MIN; delete q.ts;
      step(g, q.id, q.n - q.c, msgs, 'auto', t);
    }
  }
}

// ---------- Plausibility ----------
const DISTANCE_RE = /(біг|бiг|пробіж|прогулян|ходьб|пройти|пройди|крок)/i;
const BURST_WINDOW = 60e3, BURST_COUNT = 4, FLAG_COOLDOWN = 10 * 60e3;
const STEPS_PER_KM = 1000; // conservative: running is ~1000 steps/km, walking ~1300

/** After a manual completion: ask the player if it looks impossible. Rewards stay unless they cancel. */
function suspicionCheck(g: Game, q: Quest, t: number, msgs: Msg[]) {
  g.recent = [...(g.recent || []).filter(x => t - x < BURST_WINDOW), t];
  if (t - (g.flagAt || 0) < FLAG_COOLDOWN) return;
  const today = g.steps?.[g.day];
  if (g.stepsLinked && today !== undefined && /^км\.?$/i.test(q.u.trim()) && DISTANCE_RE.test(q.name) && today < q.n * STEPS_PER_KM * 0.8) {
    g.flagAt = t;
    msgs.push({ title: 'ПІДОЗРІЛА АКТИВНІСТЬ', body: `«${q.name}: ${q.n} ${q.u}».\nАле телефон бачив сьогодні лише ${today} кроків.\n\nТи справді це зробив?`, red: true, confirm: [q.id] });
    return;
  }
  if (g.recent.length >= BURST_COUNT) {
    g.flagAt = t;
    const ids = g.quests.filter(z => !isTimer(z) && !z.auto && z.c >= z.n).map(z => z.id);
    msgs.push({ title: 'ПІДОЗРІЛА АКТИВНІСТЬ', body: `${g.recent.length} завдань закрито менш ніж за хвилину.\n\nСистема не бачить, що ти робиш. Але ти бачиш.\nТи справді все це зробив?`, red: true, confirm: ids });
  }
}

/** The player admits a completion was not real: take the quests (and their rewards) back. */
export function undoQuests(g: Game, ids: string[], msgs: Msg[]) {
  for (const id of ids) {
    const q = g.quests.find(x => x.id === id);
    if (q && q.c > 0) step(g, id, -q.c, msgs, 'auto');
  }
  if (g.bonus && !g.quests.every(z => z.c >= z.n)) {
    g.bonus = false; g.gold = Math.max(0, g.gold - 20); g.xp = Math.max(0, g.xp - 50);
  }
  log(g, 'Чесно скасовано: ' + ids.length, '');
}

// ---------- Penalty zone (verified by steps) ----------
export const ZONE_STEPS = 3000, ZONE_MS = 4 * 3600e3, ZONE_FROM = 7, ZONE_AUTO = 12;

function tickZone(g: Game, now: Date, msgs: Msg[]) {
  const z = g.zone;
  if (!z) return;
  if (z.state === 'pending' && z.day === ymd(now) && now.getHours() >= ZONE_FROM) {
    const noon = new Date(now); noon.setHours(ZONE_AUTO, 0, 0, 0);
    z.start = Math.min(now.getTime(), noon.getTime());
    z.until = z.start + ZONE_MS;
    z.base = g.steps[ymd(now)] || 0;
    z.got = 0; z.state = 'active';
    log(g, 'Штрафна зона відкрита', 'n');
    if (now.getTime() <= z.until) msgs.push({ title: 'ШТРАФНА ЗОНА ВІДКРИТА', body: `${z.need} кроків до ${hhmm(z.until)}.\nКроки рахує телефон, обдурити неможливо.\nНе встигнеш — втратиш рівень.`, red: true });
  }
  if (z.state === 'active' && z.until && now.getTime() > z.until && (z.got || 0) < z.need) zoneFail(g, msgs);
}

/** Steps walked since the zone opened (exact range on iOS, today's delta elsewhere). */
export function syncZone(g: Game, inWindow: number, msgs: Msg[]) {
  const z = g.zone;
  if (!z || z.state !== 'active') return;
  z.got = Math.max(z.got || 0, Math.max(0, Math.round(inWindow)));
  if (z.got < z.need) return;
  z.state = 'cleared'; g.zones++; g.penalty = false; g.pq = null;
  log(g, 'Штрафну зону пройдено', 'g');
  msgs.push({ title: 'ТИ ВИЖИВ', body: `Штрафну зону пройдено: ${z.got} кроків.\nEXP знову повний.\n+40 EXP` });
  gainXP(g, 40, msgs);
  checkAch(g, msgs);
}

function zoneFail(g: Game, msgs: Msg[]) {
  const z = g.zone!;
  z.state = 'failed'; g.penalty = false; g.pq = null;
  const lost = g.lv > 1;
  if (lost) { g.lv--; g.xp = 0; }
  log(g, 'Штрафну зону провалено' + (lost ? ': −1 рівень' : ''), 'n');
  msgs.push({ title: 'ШТРАФНУ ЗОНУ ПРОВАЛЕНО', body: `Пройдено ${z.got || 0} з ${z.need} кроків.\n${lost ? 'Рівень знижено на 1.' : 'Нижче рівня 1 падати нікуди.'}\nСистема чекає кращого завтра.`, red: true });
}

// ---------- Skills (unlocked by stats) ----------
export type PerkId = 'secondWind' | 'hunterSense' | 'lightFeet' | 'breaker' | 'fastLearner';
export const PERKS: { id: PerkId; stat: StatKey; need: number; name: string; desc: string }[] = [
  { id: 'secondWind', stat: 'VIT', need: 20, name: 'Друге дихання', desc: 'Раз на тиждень пропущений день не відкриває штрафну зону і не скидає серію.' },
  { id: 'hunterSense', stat: 'PER', need: 20, name: 'Чуття мисливця', desc: 'Бачиш час позачергового завдання заздалегідь, Система попереджає за 30 хвилин.' },
  { id: 'lightFeet', stat: 'AGI', need: 20, name: 'Легкі ноги', desc: 'Брама на мапі зараховується з 150 м і дає ще одну заміну місця.' },
  { id: 'breaker', stat: 'STR', need: 25, name: 'Руйнівник', desc: 'Усі удари по босу сильніші на 20%.' },
  { id: 'fastLearner', stat: 'INT', need: 25, name: 'Швидке навчання', desc: 'Звички стають тінями за 5 днів замість 7.' },
];
export const hasPerk = (g: Game, id: PerkId) => { const p = PERKS.find(x => x.id === id)!; return (g.st?.[p.stat] ?? 0) >= p.need; };

function checkPerks(g: Game, msgs: Msg[]) {
  g.perks = g.perks || [];
  for (const p of PERKS) {
    if (g.perks.includes(p.id) || !hasPerk(g, p.id)) continue;
    g.perks.push(p.id);
    log(g, 'Нова навичка: ' + p.name, 'g');
    msgs.push({ title: 'НОВА НАВИЧКА', body: `«${p.name}»\n${STATS[p.stat]} ${p.need}\n\n${p.desc}` });
  }
}

// ---------- Living shadows ----------
export const SHADOW_MAX_LV = 10, SHADOW_XP_PER_LV = 5;
export const shadowDmg = (sh: Shadow) => 20 + 10 * sh.lv;

/** At midnight: shadows whose habit was kept grow and strike the boss; neglected ones lose loyalty and leave at 0. */
function shadowsAct(g: Game, days: number, msgs: Msg[]) {
  let dmg = 0;
  const gone: string[] = [];
  for (const sh of g.shadows) {
    const q = g.quests.find(x => x.id === sh.from);
    if (q && q.c >= q.n && days === 1) {
      sh.loyal = Math.min(7, sh.loyal + 1);
      sh.xp++;
      if (sh.xp >= SHADOW_XP_PER_LV && sh.lv < SHADOW_MAX_LV) { sh.lv++; sh.xp = 0; log(g, `Тінь «${sh.name}» досягла ${sh.lv} рівня`, 'g'); }
      dmg += shadowDmg(sh);
    } else {
      sh.loyal -= days;
      if (sh.loyal <= 0) gone.push(sh.id);
    }
  }
  if (dmg) { log(g, `Тіні завдали босу ${dmg} шкоди`, 'p'); hitBoss(g, dmg, msgs); }
  for (const id of gone) {
    const sh = g.shadows.find(x => x.id === id)!;
    g.shadows = g.shadows.filter(x => x.id !== id);
    log(g, 'Тінь покинула тебе: ' + sh.name, 'n');
    msgs.push({ title: 'ТІНЬ ПОКИНУЛА ТЕБЕ', body: `«${sh.name}» занадто довго без тебе.\nТінь розчинилася.\nПоверни звичку, і вона зможе пробудитися знову.`, red: true });
  }
}

// ---------- Weekly share card ----------
export function weekSummary(g: Game, now: Date) {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() - (6 - i)); return ymd(d); });
  const quests = days.reduce((a, d) => a + (g.hist?.[d]?.q || 0), 0);
  const perfect = days.filter(d => g.hist?.[d]?.p).length;
  const steps = days.reduce((a, d) => a + (g.steps?.[d] || 0), 0);
  const stepDays = days.filter(d => g.steps?.[d]).length;
  return { quests, perfect, steps, avgSteps: stepDays ? Math.round(steps / stepDays) : 0, streak: g.streak, shadows: g.shadows.length, kills: g.kills, gates: g.gates, geo: g.geoDone };
}
