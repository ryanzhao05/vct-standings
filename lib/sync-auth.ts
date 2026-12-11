import { createHash, timingSafeEqual } from 'node:crypto';

export type SyncAuthResult = 'ok' | 'unauthorized' | 'not-configured';

/**
 * Checks the `Authorization: Bearer <token>` header against SYNC_SECRET.
 * Fails closed: if SYNC_SECRET isn't set, no request is allowed.
 */
export function checkSyncAuth(authorizationHeader: string | null, secret = process.env.SYNC_SECRET): SyncAuthResult {
  if (!secret) return 'not-configured';

  const match = authorizationHeader?.match(/^Bearer (.+)$/);
  if (!match) return 'unauthorized';

  // Hash both sides so timingSafeEqual gets equal-length buffers and the comparison
  // doesn't leak how many leading characters were correct.
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(match[1]), digest(secret)) ? 'ok' : 'unauthorized';
}
