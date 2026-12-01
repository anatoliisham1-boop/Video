import { Platform } from 'react-native';
import { Pedometer } from 'expo-sensors';
import { syncSteps, syncZone, ymd, type Game, type Msg } from '../game/logic';

type Apply = (fn: (d: Game, msgs: Msg[]) => void, feel?: 'tap' | 'none') => void;
export type StepsStatus = 'unknown' | 'unavailable' | 'denied' | 'ok';

const dayStart = (offset: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - offset); return d; };

export async function stepsAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try { return await Pedometer.isAvailableAsync(); } catch { return false; }
}

export async function askStepsPermission(): Promise<StepsStatus> {
  if (!(await stepsAvailable())) return 'unavailable';
  try {
    const cur = await Pedometer.getPermissionsAsync();
    if (cur.granted) return 'ok';
    const req = await Pedometer.requestPermissionsAsync();
    return req.granted ? 'ok' : 'denied';
  } catch {
    return 'denied';
  }
}

/**
 * Keep step counts flowing into the game.
 * iOS keeps 7 days of history, so we read whole days; Android only reports steps
 * while the app is open, so we add live steps on top of what we already have for today.
 */
export function startSteps(apply: Apply, getGame: () => Game | null): () => void {
  let stopped = false;
  let sub: { remove: () => void } | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;

  const readToday = async () => {
    try {
      const r = await Pedometer.getStepCountAsync(dayStart(0), new Date());
      if (!stopped) apply((d, m) => syncSteps(d, ymd(new Date()), r.steps, m), 'none');
      await readZone(apply, getGame);
    } catch {}
  };

  (async () => {
    if ((await askStepsPermission()) !== 'ok' || stopped) return;
    if (Platform.OS === 'ios') {
      for (let i = 6; i >= 1; i--) {
        try {
          const r = await Pedometer.getStepCountAsync(dayStart(i), dayStart(i - 1));
          if (stopped) return;
          apply((d, m) => syncSteps(d, ymd(dayStart(i)), r.steps, m), 'none');
        } catch {}
      }
      await readToday();
      timer = setInterval(readToday, 60e3);
    } else {
      const day = ymd(new Date()), base = getGame()?.steps[day] || 0;
      let last = 0;
      sub = Pedometer.watchStepCount(r => {
        if (r.steps - last < 20) return; // batch small updates
        last = r.steps;
        apply((d, m) => syncSteps(d, day, base + r.steps, m), 'none');
      });
    }
  })();

  return () => { stopped = true; sub?.remove(); if (timer) clearInterval(timer); };
}

/** iOS: exact steps since the penalty zone opened. */
async function readZone(apply: Apply, getGame: () => Game | null) {
  const z = getGame()?.zone;
  if (Platform.OS !== 'ios' || !z || z.state !== 'active' || !z.start) return;
  try {
    const r = await Pedometer.getStepCountAsync(new Date(z.start), new Date());
    apply((d, m) => syncZone(d, r.steps, m), 'none');
  } catch {}
}

/** Called when the app returns to the foreground on iOS. */
export async function refreshSteps(apply: Apply, getGame: () => Game | null) {
  if (Platform.OS !== 'ios') return;
  try {
    const r = await Pedometer.getStepCountAsync(dayStart(0), new Date());
    apply((d, m) => syncSteps(d, ymd(new Date()), r.steps, m), 'none');
    await readZone(apply, getGame);
  } catch {}
}
