import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";

// Idempotent: applied migrations are recorded in the d1_migrations table.
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

// The fixture fleet, shared by every test file: two active Pocket 4P units and one active
// Nikon Z50 II (ADR-033). Holds pick from the active units of the booked product, so tests
// must never create another ACTIVE unit (use 'maintenance' or 'retired'), or the "exactly N
// winners" race tests would break.
const at = "2026-01-01T00:00:00.000Z";
const fleet = [
  ["fixture-unit-a", "pocket-4p", "Unit 1", "DJI Osmo Pocket 4P"],
  ["fixture-unit-b", "pocket-4p", "Unit 2", "DJI Osmo Pocket 4P"],
  ["fixture-nikon-a", "nikon-z50ii", "Nikon 1", "Nikon Z50 II"],
] as const;
await env.DB.batch(
  fleet.map(([id, productId, name, model], index) =>
    env.DB.prepare(
      `INSERT INTO units (id, product_id, name, model, status, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'active', ?, ?, ?) ON CONFLICT (id) DO NOTHING`,
    ).bind(id, productId, name, model, index, at, at),
  ),
);
