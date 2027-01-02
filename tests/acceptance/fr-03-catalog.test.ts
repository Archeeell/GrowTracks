import { describe, test, expect } from 'vitest';

/**
 * FR-03: Catalog
 * Tests item picker search, filtering, and deactivated item handling.
 */

describe('FR-03: Catalog', () => {
  describe('AC1: Item picker search and filtering', () => {
    test('Given the item picker, when the user searches by name, then matching active items appear with default durations', () => {
      // TODO: Phase 2 Backend
      // 1. Seed catalog with:
      //    - "Dirt Seed" (farmable, active, 31s)
      //    - "Cave Background" (farmable, active, 61s)
      //    - "Science Station" (provider, active, 43200s)
      // 2. Call GET /api/v1/catalog/items?search=dirt&kind=farmable
      // 3. Assert: response contains 1 item ("Dirt Seed")
      // 4. Assert: item has id, name, kind, default_duration_seconds
      // 5. Call GET /api/v1/catalog/items?search=cave
      // 6. Assert: response contains 1 item ("Cave Background")
      expect.fail('Not implemented');
    });

    test('Given the item picker, when the user switches between Farmable and Provider, then matching active items appear', () => {
      // TODO: Phase 2 Backend
      // 1. Seed catalog with 2 farmables and 1 provider (all active)
      // 2. Call GET /api/v1/catalog/items?kind=farmable
      // 3. Assert: response contains only farmables (2 items)
      // 4. Call GET /api/v1/catalog/items?kind=provider
      // 5. Assert: response contains only providers (1 item)
      // 6. Call GET /api/v1/catalog/items (no kind filter)
      // 7. Assert: response contains all active items (3 items)
      expect.fail('Not implemented');
    });
  });

  describe('AC2: Deactivated items absent from picker', () => {
    test('Given an item deactivated by admin, then it is absent from the picker but existing trackers still show its name', () => {
      // TODO: Phase 2 Backend + Phase 3 Frontend verification
      // 1. Create test user and session
      // 2. Seed catalog with "Dirt Seed" (active)
      // 3. Create world and tracker using "Dirt Seed"
      // 4. Admin deactivates "Dirt Seed" via PATCH /api/v1/admin/catalog/items/{id}
      // 5. Call GET /api/v1/catalog/items
      // 6. Assert: "Dirt Seed" absent from response
      // 7. Call GET /api/v1/trackers
      // 8. Assert: existing tracker still has catalog_item.name = "Dirt Seed"
      // 9. Assert: tracker is functional (can harvest, edit duration, etc.)
      expect.fail('Not implemented');
    });
  });
});
