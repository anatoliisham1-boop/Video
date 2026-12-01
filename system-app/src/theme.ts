import { rankOf } from './game/logic';

export const C = {
  bg: '#04060c', win: 'rgba(10,24,44,0.92)', field: '#02101d',
  cy: '#4fd8ff', ink: '#e6f6ff', mut: '#8fb3c9', red: '#ff3b5c', gold: '#ffd166', vio: '#b388ff',
};
export const F = { d: 'RussoOne_400Regular', r: 'Exo2_400Regular', m: 'Exo2_500Medium', b: 'Exo2_700Bold' };
export const TIERS = ['E', 'D', 'C', 'B', 'A', 'S'];
export const tierOf = (lv: number) => TIERS.indexOf(rankOf(lv)[1]);
export const RANK_COLOR: Record<string, string> = { E: '#8fb3c9', D: '#4fd8ff', C: '#7dff9a', B: '#ffd166', A: '#ff5c8a', S: '#b388ff' };
