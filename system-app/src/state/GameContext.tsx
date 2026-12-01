import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { fresh, tick, undoQuests, type Game, type Msg } from '../game/logic';
import { loadGame, saveGame } from '../storage';
import { setupNotifications, syncNotifications } from '../notifications';
import { SystemModal } from '../components/modals';
import { initSound, play, soundFor } from '../sound';
import { askStepsPermission, refreshSteps, startSteps, type StepsStatus } from './steps';

type Ctx = {
  g: Game | null;
  now: number;
  /** Run a game action on a copy of the state, save it and show the System's messages. */
  apply: (fn: (d: Game, msgs: Msg[]) => void, feel?: 'tap' | 'none') => void;
  reset: () => void;
  enableNotifications: () => Promise<boolean>;
  steps: StepsStatus;
  linkSteps: () => Promise<StepsStatus>;
};

const GameCtx = createContext<Ctx | null>(null);
export const useGame = () => {
  const c = useContext(GameCtx);
  if (!c) throw new Error('useGame outside GameProvider');
  return c;
};

function feedback(msgs: Msg[], feel: 'tap' | 'none', questDone = false) {
  const sfx = soundFor(msgs, questDone, feel === 'tap');
  if (sfx) play(sfx);
  if (Platform.OS === 'web') return;
  try {
    if (msgs.some(m => m.red)) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else if (msgs.some(m => m.rank || m.item || m.shadow)) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    else if (msgs.length) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (feel === 'tap') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {}
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [g, setG] = useState<Game | null>(null);
  const [queue, setQueue] = useState<Msg[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const ref = useRef<Game | null>(null);

  const commit = useCallback((next: Game, msgs: Msg[], feel: 'tap' | 'none' = 'none', questDone = false) => {
    ref.current = next; setG(next);
    if (msgs.length) setQueue(q => [...q, ...msgs]);
    feedback(msgs, feel, questDone);
    saveGame(next);
    if (next.onboarded) syncNotifications(next);
  }, []);

  const apply = useCallback<Ctx['apply']>((fn, feel = 'tap') => {
    if (!ref.current) return;
    const d = JSON.parse(JSON.stringify(ref.current)) as Game, msgs: Msg[] = [];
    const before = d.hist?.[d.day]?.q || 0;
    fn(d, msgs);
    commit(d, msgs, feel, (d.hist?.[d.day]?.q || 0) > before);
  }, [commit]);

  const runTick = useCallback(() => {
    if (!ref.current || !ref.current.onboarded) return;
    const before = JSON.stringify(ref.current), d = JSON.parse(before) as Game, msgs: Msg[] = [];
    tick(d, new Date(), msgs);
    if (JSON.stringify(d) !== before) commit(d, msgs);
  }, [commit]);

  const enableNotifications = useCallback(async () => {
    const ok = await setupNotifications();
    if (ok && ref.current) syncNotifications(ref.current);
    return ok;
  }, []);

  useEffect(() => {
    initSound();
    loadGame().then(loaded => {
      const msgs: Msg[] = [];
      if (loaded.onboarded) tick(loaded, new Date(), msgs);
      commit(loaded, msgs);
      if (loaded.onboarded) enableNotifications();
    });
    const iv = setInterval(() => { setNow(Date.now()); runTick(); }, 1000);
    const sub = AppState.addEventListener('change', st => st === 'active' && runTick());
    return () => { clearInterval(iv); sub.remove(); };
  }, [commit, runTick, enableNotifications]);

  const [steps, setSteps] = useState<StepsStatus>('unknown');
  const linked = !!g?.onboarded && !!g?.stepsLinked;
  useEffect(() => {
    if (!linked) return;
    askStepsPermission().then(setSteps);
    const stop = startSteps(apply, () => ref.current);
    const sub = AppState.addEventListener('change', st => st === 'active' && refreshSteps(apply, () => ref.current));
    return () => { stop(); sub.remove(); };
  }, [linked, apply]);

  const linkSteps = useCallback(async () => {
    const st = await askStepsPermission();
    setSteps(st);
    if (st === 'ok') apply(d => { d.stepsLinked = true; }, 'none');
    return st;
  }, [apply]);

  const reset = useCallback(() => commit(fresh(), []), [commit]);

  return (
    <GameCtx.Provider value={{ g, now, apply, reset, enableNotifications, steps, linkSteps }}>
      {children}
      <SystemModal msg={queue[0]} g={g} onOk={() => setQueue(q => q.slice(1))}
        onCancel={() => { const ids = queue[0]?.confirm || []; setQueue(q => q.slice(1)); apply((d, m) => undoQuests(d, ids, m), 'none'); }} />
    </GameCtx.Provider>
  );
}
