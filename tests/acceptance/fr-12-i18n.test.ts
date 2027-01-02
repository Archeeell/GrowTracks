import { describe, test, expect } from 'vitest';

/**
 * FR-12: Internationalization
 * Tests EN/ID key set parity.
 * AC1 is a manual check (UI strings display).
 */

describe('FR-12: Internationalization', () => {
  describe('AC2: EN/ID key set parity', () => {
    test('Given EN and ID translation files, when keys are compared, then they must match exactly', () => {
      // TODO: Phase 3 Frontend
      // 1. Load EN translation file (e.g., apps/web/src/locales/en.json)
      // 2. Load ID translation file (e.g., apps/web/src/locales/id.json)
      // 3. Extract all keys from EN (flatten nested objects to dot notation)
      // 4. Extract all keys from ID
      // 5. Assert: EN keys === ID keys (no missing, no extra)
      // 6. If mismatch:
      //    - Report keys in EN but not ID
      //    - Report keys in ID but not EN
      // 7. Assert: test fails if any key mismatch found
      expect.fail('Not implemented');
    });

    test('Given new translation keys added, when PR is opened, then this test catches missing translations', () => {
      // TODO: Phase 3 Frontend
      // This is the same test as above, but documenting its purpose:
      // - Developer adds "dashboard.newFeature" to en.json
      // - Forgets to add to id.json
      // - CI runs this test
      // - Test fails, blocking PR merge
      // - Developer adds missing key to id.json
      // - Test passes
      expect.fail('Not implemented');
    });
  });
});
