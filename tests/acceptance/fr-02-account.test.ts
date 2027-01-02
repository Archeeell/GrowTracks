import { describe, test, expect } from 'vitest';

/**
 * FR-02: Account
 * Tests account settings and deletion.
 * AC1 is a manual check (Settings UI display).
 */

describe('FR-02: Account', () => {
  describe('AC2: Account deletion cascade', () => {
    test('Given a signed-in user, when they confirm "Delete my account", then all their data is permanently deleted and they are signed out', () => {
      // TODO: Phase 2 Backend
      // 1. Create test user with:
      //    - 2 OAuth identities (e.g., test-discord, test-google)
      //    - 1 active session
      //    - 2 worlds with 3 trackers total
      //    - 1 push subscription
      //    - Records in notification_outbox (if applicable)
      // 2. Note user_id
      // 3. Call DELETE /api/v1/account with session cookie
      // 4. Assert: response success (200 or 204)
      // 5. Assert: session cookie cleared
      // 6. Assert: database verification via user_id:
      //    - 0 rows in users
      //    - 0 rows in oauth_identities
      //    - 0 rows in sessions
      //    - 0 rows in worlds
      //    - 0 rows in trackers
      //    - 0 rows in push_subscriptions
      //    - 0 rows in notification_outbox (or subscription_id = NULL for orphaned entries)
      // 7. Assert: other test users' data intact
      // 8. Call GET /api/v1/trackers with old session cookie
      // 9. Assert: returns 401 Unauthorized
      expect.fail('Not implemented');
    });
  });
});
