import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MatchWithTeams, Team } from './supabase';

vi.mock('./supabase-data', () => ({
  getTeamsByRegion: vi.fn(),
  getMatchesByRegion: vi.fn(),
}));

import { getMatchesByRegion, getTeamsByRegion } from './supabase-data';
import { clearRegionCache, getCachedRegion, loadRegion, needsRefresh, REFRESH_AFTER_MS } from './region-data';

const teams = [{ id: 1, name: 'Sentinels' }] as Team[];
const matches = [{ id: 10 }] as MatchWithTeams[];

beforeEach(() => {
  clearRegionCache();
  vi.mocked(getTeamsByRegion).mockReset().mockResolvedValue(teams);
  vi.mocked(getMatchesByRegion).mockReset().mockResolvedValue(matches);
});
afterEach(() => vi.useRealTimers());

describe('loadRegion', () => {
  it('fetches teams and matches and caches them', async () => {
    expect(getCachedRegion('emea')).toBeUndefined();

    await expect(loadRegion('emea')).resolves.toEqual({ teams, matches });

    expect(getCachedRegion('emea')).toEqual({ teams, matches });
    expect(needsRefresh('emea')).toBe(false);
  });

  it('shares one request between concurrent calls for the same region', async () => {
    await Promise.all([loadRegion('emea'), loadRegion('emea'), loadRegion('emea')]);

    expect(getTeamsByRegion).toHaveBeenCalledTimes(1);
    expect(getMatchesByRegion).toHaveBeenCalledTimes(1);
  });

  it('starts a new request once the previous one has finished', async () => {
    await loadRegion('emea');
    await loadRegion('emea');

    expect(getTeamsByRegion).toHaveBeenCalledTimes(2);
  });

  it('does not cache an empty (failed) load, so it is retried', async () => {
    vi.mocked(getTeamsByRegion).mockResolvedValueOnce([]);

    await loadRegion('emea');

    expect(getCachedRegion('emea')).toBeUndefined();
    expect(needsRefresh('emea')).toBe(true);
  });

  it('keeps serving cached data after it goes stale', async () => {
    vi.useFakeTimers();
    await loadRegion('emea');

    vi.advanceTimersByTime(REFRESH_AFTER_MS);

    expect(needsRefresh('emea')).toBe(true);
    expect(getCachedRegion('emea')).toEqual({ teams, matches });
  });
});
