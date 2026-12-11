import { NextRequest, NextResponse } from 'next/server';
import { syncRegionData, syncVCTTeams, testPandaScoreConnection, getSyncStatus } from '@/lib/admin-sync';
import { checkSyncAuth } from '@/lib/sync-auth';

// PandaScore series IDs for the current stage.
const SERIES_IDS: Record<string, number> = {
  americas: 9442,
  emea: 9441,
  pacific: 9435,
  china: 9434,
};

export async function POST(request: NextRequest) {
  const auth = checkSyncAuth(request.headers.get('authorization'));
  if (auth === 'not-configured') {
    return NextResponse.json({ error: 'Sync is disabled: SYNC_SECRET is not set' }, { status: 503 });
  }
  if (auth === 'unauthorized') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    switch (action) {
      case 'test-connection':
        return NextResponse.json(await testPandaScoreConnection());

      case 'sync-teams':
        return NextResponse.json(await syncVCTTeams());

      case 'sync-region': {
        const region = searchParams.get('region');
        const seriesId = region ? SERIES_IDS[region] : undefined;
        if (!region || seriesId === undefined) {
          return NextResponse.json(
            { error: `region must be one of: ${Object.keys(SERIES_IDS).join(', ')}` },
            { status: 400 }
          );
        }
        return NextResponse.json(await syncRegionData(region, seriesId));
      }

      case 'status':
        return NextResponse.json(await getSyncStatus());

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Sync error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
