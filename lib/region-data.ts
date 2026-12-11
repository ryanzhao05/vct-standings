import { getMatchesByRegion, getTeamsByRegion } from './supabase-data';
import type { MatchWithTeams, Team } from './supabase';

export interface RegionData {
  teams: Team[];
  matches: MatchWithTeams[];
}

// After this long, cached data is still shown but refreshed in the background.
export const REFRESH_AFTER_MS = 5 * 60 * 1000;

const cache = new Map<string, { data: RegionData; fetchedAt: number }>();
const inFlight = new Map<string, Promise<RegionData>>();

/** The last data loaded for a region, however old. Undefined if it has never loaded. */
export function getCachedRegion(region: string): RegionData | undefined {
  return cache.get(region)?.data;
}

export function needsRefresh(region: string, now = Date.now()): boolean {
  const entry = cache.get(region);
  return !entry || now - entry.fetchedAt >= REFRESH_AFTER_MS;
}

/**
 * Fetches a region's teams and matches. Concurrent calls for the same region share one
 * request. Empty results aren't cached (the data layer returns [] on errors), so a failed
 * load is retried next time instead of sticking.
 */
export function loadRegion(region: string): Promise<RegionData> {
  const pending = inFlight.get(region);
  if (pending) return pending;

  const request = Promise.all([getTeamsByRegion(region), getMatchesByRegion(region)])
    .then(([teams, matches]) => {
      const data = { teams, matches };
      if (teams.length > 0) {
        cache.set(region, { data, fetchedAt: Date.now() });
        preloadLogos(teams);
      }
      return data;
    })
    .finally(() => inFlight.delete(region));

  inFlight.set(region, request);
  return request;
}

// Warm the browser cache so logos are already there when the region is shown.
function preloadLogos(teams: Team[]) {
  if (typeof window === 'undefined') return;
  for (const team of teams) {
    if (team.logo_url) new Image().src = team.logo_url;
  }
}

/** Test helper. */
export function clearRegionCache() {
  cache.clear();
  inFlight.clear();
}
