import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { hasPerk, activeQuests, daysLeftInWeek, hhmm, STATS, ymd, type Game } from './game/logic';

const CHANNEL = 'system';
const native = Platform.OS !== 'web';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function setupNotifications(): Promise<boolean> {
  if (!native) return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Система',
        importance: AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 120, 200],
        lightColor: '#4FD8FF',
      });
    }
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

type Plan = { at: number; title: string; body: string };

/** Everything the phone should say over the next week, given the current state. */
export function planNotifications(g: Game, now: Date): Plan[] {
  const out: Plan[] = [];
  const t = now.getTime();
  const at = (day: Date, h: number, m = 0) => { const d = new Date(day); d.setHours(h, m, 0, 0); return d.getTime(); };
  const left = activeQuests(g).filter(q => q.c < q.n).length;

  for (let i = 0; i < 7; i++) {
    const day = new Date(now); day.setDate(day.getDate() + i);
    const key = ymd(day);
    const leftThatDay = i === 0 ? left : g.quests.length;
    if (leftThatDay > 0) {
      out.push({ at: at(day, 20), title: '[СИСТЕМА] Щоденне завдання', body: `Невиконано: ${leftThatDay}. Опівночі — штрафна зона.` });
      out.push({ at: at(day, 23), title: '[СИСТЕМА] Залишилась 1 година', body: 'Виконай щоденне завдання, або отримаєш штраф.' });
    }
    const p = g.eqPlan[key];
    if (p) {
      out.push({ at: p.at, title: '[СИСТЕМА] Позачергове завдання!', body: `«${p.name}». Час: до ${hhmm(p.until)}. Нагорода: +60 EXP, +1 ${STATS[p.stat]}.` });
      out.push({ at: p.until - 30 * 60e3, title: '[СИСТЕМА] 30 хвилин', body: `Позачергове завдання «${p.name}» ще не виконано.` });
    }
  }
  const e = g.eq;
  if (e && e.state === 'on') out.push({ at: e.until - 30 * 60e3, title: '[СИСТЕМА] 30 хвилин', body: `Позачергове завдання «${e.name}» ще не виконано.` });

  const gt = g.gate;
  if (gt && gt.state === 'open') {
    const left = gt.tasks.filter(x => !x.done).length;
    out.push({ at: gt.until - 6 * 3600e3, title: '[СИСТЕМА] Брама закривається', body: `Залишилось 6 годин. Не зачищено випробувань: ${left}. Провал — −20 HP.` });
  }

  const geo = g.geo;
  if (geo && geo.state === 'active') out.push({ at: geo.until - 3600e3, title: '[СИСТЕМА] Брама на мапі зникає', body: `Залишилась година, щоб дійти до «${geo.name}».` });

  for (const q of activeQuests(g)) {
    if (q.ts) out.push({ at: q.ts + q.n * 60e3 - (q.ms || 0), title: '[СИСТЕМА] Таймер завершено', body: `«${q.name}» — ${q.n} хв виконано. Нагорода зарахована.` });
  }

  const z = g.zone;
  if (z && z.state === 'pending') {
    const noon = new Date(z.day + 'T12:00').getTime();
    out.push({ at: noon, title: '[СИСТЕМА] ШТРАФНА ЗОНА ВІДКРИТА', body: `${z.need} кроків за 4 години. Не встигнеш — втратиш рівень.` });
  }
  if (z && z.state === 'active' && z.until) {
    out.push({ at: z.until - 3600e3, title: '[СИСТЕМА] Штрафна зона: 1 година', body: `Пройдено ${z.got || 0} з ${z.need} кроків. Рухайся.` });
  }
  if (hasPerk(g, 'hunterSense')) {
    for (const p of Object.values(g.eqPlan)) out.push({ at: p.at - 30 * 60e3, title: '[СИСТЕМА] Чуття мисливця', body: `За 30 хвилин з'явиться позачергове завдання: «${p.name}».` });
  }

  const b = g.boss;
  if (b && !b.dead) {
    const sun = new Date(now); sun.setDate(sun.getDate() + daysLeftInWeek(now) - 1);
    out.push({ at: at(sun, 12), title: '[СИСТЕМА] Бос тікає сьогодні', body: `${b.name}: ${b.hp} HP. Не встигнеш до півночі — −25 HP.` });
  }
  return out.filter(p => p.at > t + 5e3).sort((a, b) => a.at - b.at).slice(0, 60);
}

let pending: ReturnType<typeof setTimeout> | null = null;

/** Debounced: cancel everything and schedule the fresh plan. */
export function syncNotifications(g: Game) {
  if (!native) return;
  if (pending) clearTimeout(pending);
  const snapshot = JSON.parse(JSON.stringify(g)) as Game;
  pending = setTimeout(async () => {
    pending = null;
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      for (const p of planNotifications(snapshot, new Date())) {
        await Notifications.scheduleNotificationAsync({
          content: { title: p.title, body: p.body, sound: true },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at, channelId: CHANNEL },
        });
      }
    } catch {}
  }, 800);
}
