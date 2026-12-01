import { parseOverpass, type LatLon, type Place } from '../game/logic';

// Public OpenStreetMap Overpass servers, tried in order until one answers.
const SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

export class PlacesError extends Error {
  constructor(public details: string[]) { super(details.join('; ')); }
}

export function buildQuery(here: LatLon, km: number) {
  const lat = here.lat.toFixed(3), lon = here.lon.toFixed(3), r = Math.round(km * 1400);
  const a = `(around:${r},${lat},${lon})`;
  return `[out:json][timeout:25];(nwr${a}[leisure~"^(park|garden|nature_reserve)$"][name];nwr${a}[tourism~"^(viewpoint|attraction|artwork|museum)$"][name];nwr${a}[historic~"^(monument|memorial|castle|ruins)$"][name];nwr${a}[amenity=fountain][name];nwr${a}[natural~"^(beach|peak)$"][name];);out center 300;`;
}

/** Named public places (parks, viewpoints, monuments…) around a point. Coordinates are rounded to ~100 m. */
export async function fetchPlaces(here: LatLon, km: number): Promise<Place[]> {
  const q = buildQuery(here, km);
  const details: string[] = [];
  for (const url of SERVERS) {
    const host = url.split('/')[2];
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 25000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          Accept: 'application/json',
          'User-Agent': 'SystemHabitGame/1.0 (Expo app)',
        },
        body: 'data=' + encodeURIComponent(q),
        signal: ctrl.signal,
      });
      const text = await res.text();
      if (!res.ok) { details.push(`${host}: HTTP ${res.status}`); continue; }
      try {
        return parseOverpass(JSON.parse(text));
      } catch {
        details.push(`${host}: не JSON (${text.slice(0, 40).replace(/\s+/g, ' ')})`);
      }
    } catch (e: any) {
      details.push(`${host}: ${e?.name === 'AbortError' ? 'таймаут' : (e?.message || 'мережа')}`);
    } finally {
      clearTimeout(t);
    }
  }
  throw new PlacesError(details);
}
