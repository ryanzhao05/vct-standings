import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@/lib/admin-sync', () => ({
  syncRegionData: vi.fn(async (region: string, seriesId: number) => ({ success: true, region, seriesId })),
  syncVCTTeams: vi.fn(async () => ({ success: true })),
  testPandaScoreConnection: vi.fn(async () => ({ success: true })),
  getSyncStatus: vi.fn(async () => ({ apiStatus: true, regions: {} })),
}));

import { POST } from './route';
import { syncRegionData, syncVCTTeams } from '@/lib/admin-sync';

const SECRET = 'test-secret';

function post(query: string, authorization?: string) {
  return POST(
    new NextRequest(`http://localhost/api/sync?${query}`, {
      method: 'POST',
      headers: authorization ? { authorization } : {},
    })
  );
}

beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.unstubAllEnvs());

describe('POST /api/sync', () => {
  it('is disabled when SYNC_SECRET is not set, even with a token', async () => {
    vi.stubEnv('SYNC_SECRET', '');
    const res = await post('action=sync-teams', `Bearer ${SECRET}`);

    expect(res.status).toBe(503);
    expect(syncVCTTeams).not.toHaveBeenCalled();
  });

  it.each([
    ['no header', undefined],
    ['wrong token', 'Bearer nope'],
    ['token without Bearer prefix', SECRET],
    ['token prefix only', `Bearer ${SECRET.slice(0, 4)}`],
  ])('rejects %s with 401', async (_label, authorization) => {
    vi.stubEnv('SYNC_SECRET', SECRET);
    const res = await post('action=sync-teams', authorization);

    expect(res.status).toBe(401);
    expect(syncVCTTeams).not.toHaveBeenCalled();
  });

  it('runs the action with the correct token', async () => {
    vi.stubEnv('SYNC_SECRET', SECRET);
    const res = await post('action=sync-teams', `Bearer ${SECRET}`);

    expect(res.status).toBe(200);
    expect(syncVCTTeams).toHaveBeenCalledOnce();
  });

  it('passes the series id for a known region', async () => {
    vi.stubEnv('SYNC_SECRET', SECRET);
    const res = await post('action=sync-region&region=emea', `Bearer ${SECRET}`);

    expect(res.status).toBe(200);
    expect(syncRegionData).toHaveBeenCalledWith('emea', 9441);
  });

  it.each(['', 'region=', 'region=antarctica'])('rejects sync-region with %j instead of defaulting to americas', async (params) => {
    vi.stubEnv('SYNC_SECRET', SECRET);
    const res = await post(`action=sync-region&${params}`, `Bearer ${SECRET}`);

    expect(res.status).toBe(400);
    expect(syncRegionData).not.toHaveBeenCalled();
  });

  it('rejects unknown actions', async () => {
    vi.stubEnv('SYNC_SECRET', SECRET);
    const res = await post('action=drop-tables', `Bearer ${SECRET}`);

    expect(res.status).toBe(400);
  });
});
