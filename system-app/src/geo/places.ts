import { parseOverpass, type LatLon, type Place } from '../game/logic';

// Public OpenStreetMap Overpass servers; the second is a mirror used if the first is busy.
const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

/** Named public places (parks, viewpoints, monuments…) around a point. Coordinates are rounded to ~100 m. */
export async function fetchPlaces(here: LatLon, km: number): Promise<Place[]> {
  const lat = here.lat.toFixed(3), lon = here.lon.toFixed(3), r = Math.round(km * 1400);
  const a = `(around:${r},${lat},${lon})`;
  const q = `[out:json][timeout:25];(
nwr${a}[leisure~"^(park|garden|nature_reserve)$"][name];
nwr${a}[tourism~"^(viewpoint|attraction|artwork|museum)$"][name];
nwr${a}[historic~"^(monument|memorial|castle|ruins)$"][name];
nwr${a}[amenity=fountain][name];
nwr${a}[natural~"^(beach|peak)$"][name];
);out center 300;`;
  let lastErr: unknown;
  for (const url of SERVERS) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 30000);
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(q),
        signal: ctrl.signal,
      });
      clearTimeout(t);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return parseOverpass(await res.json());
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}
