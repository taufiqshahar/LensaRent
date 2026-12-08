import { addDays, holdRequestSchema, planBooking } from "@lensarent/shared";
import { beforeEach, describe, expect, it } from "vitest";
import { createHold, startPayment, upsertCustomer } from "../../src/lib/holds";
import {
  InvalidTransitionError,
  StaleBookingError,
  getBooking,
  prepareTransition,
  runTransition,
} from "../../src/lib/bookings";
import { createChipProvider } from "../../src/lib/chip";
import { createHasher } from "../../src/lib/crypto";
import { renderEmail } from "../../src/lib/emails";
import { createLogger } from "../../src/lib/logger";
import { TEST_ENV, testDb } from "../helpers";
import type { FakeChip } from "../support/fakeChip";
import { createFakeChip } from "../support/fakeChip";
import type { BookingWorld } from "../support/booking";
import { TEST_SETTINGS, bookingWorld, holdBody, period } from "../support/booking";
import { call, jsonInit, randomIp } from "./app";

const db = testDb();
const logger = createLogger({ environment: "test" });

interface HoldResponse {
  refCode: string;
  lookupToken: string;
  checkoutUrl: string;
  holdExpiresAt: string;
  breakdown: { totalPayableSen: number; depositSen: number };
}

let chip: FakeChip;
let world: BookingWorld;

beforeEach(async () => {
  chip = await createFakeChip();
  world = bookingWorld(chip);
});

function post(path: string, body: unknown, w: BookingWorld = world) {
  return call(w.app, path, jsonInit("POST", body, { "cf-connecting-ip": randomIp() }));
}

async function hold(overrides: Record<string, unknown> = {}, w: BookingWorld = world) {
  return post("/api/bookings/hold", holdBody(w.today, overrides), w);
}

async function heldBooking(overrides: Record<string, unknown> = {}) {
  const response = await hold(overrides);
  expect(response.status).toBe(201);
  const body: HoldResponse = await response.json();
  const row = await db
    .prepare("SELECT * FROM bookings WHERE ref_code = ?")
    .bind(body.refCode)
    .first<
      Record<string, unknown> & {
        id: string;
        status: string;
        customer_id: string;
        customer_phone_e164: string;
        unit_id: string;
        lookup_token_hash: string;
      }
    >();
  if (!row) throw new Error("booking row missing");
  return { body, row, purchase: chip.byReference(body.refCode) };
}

async function deliver(id: string, eventType?: string, signature?: string) {
  return world.app.fetch(await chip.callback(id, eventType, signature), TEST_ENV);
}

async function locksOf(bookingId: string) {
  const { results } = await db
    .prepare(
      "SELECT unit_id, date, kind, hold_expires_at FROM availability_locks WHERE booking_id = ? ORDER BY date",
    )
    .bind(bookingId)
    .all<{ unit_id: string; date: string; kind: string; hold_expires_at: string | null }>();
  return results;
}

async function ledgerOf(bookingId: string) {
  const { results } = await db
    .prepare("SELECT type, amount_sen FROM ledger_entries WHERE booking_id = ? ORDER BY type")
    .bind(bookingId)
    .all<{ type: string; amount_sen: number }>();
  return results;
}

describe("GET /api/config", () => {
  it("publishes what the wizard needs and says booking is open", async () => {
    const response = await call(world.app, "/api/config");
    expect(response.status).toBe(200);
    const body: Record<string, unknown> = await response.json();
    expect(body).toMatchObject({
      bookingOpen: true,
      today: world.today,
      depositSen: 10000,
      minLeadHours: 24,
      maxRentalDays: 7,
    });
    expect((body.slots as unknown[]).length).toBe(2);
  });

  it("lists each active camera with its prices, add-ons and whether it has a unit", async () => {
    const body: {
      products: { id: string; bookable: boolean; addOnCodes: string[]; pricing: unknown }[];
      pricing?: unknown;
    } = await (await call(world.app, "/api/config")).json();
    expect(body.pricing).toBeUndefined();
    expect(body.products.map((product) => [product.id, product.bookable])).toEqual([
      ["pocket-4p", true],
      ["nikon-z50ii", true],
    ]);
    expect(body.products[1]).toMatchObject({
      addOnCodes: [],
      pricing: { fixedPrices: [{ days: 1, priceSen: 5900 }, {}, {}], dailyRateSen: 4500 },
    });
  });

  it("says booking is closed without a payment provider", async () => {
    const closed = bookingWorld(null);
    const body: { bookingOpen: boolean } = await (await call(closed.app, "/api/config")).json();
    expect(body.bookingOpen).toBe(false);
  });
});

describe("POST /api/quote", () => {
  it("prices the period on the server and says it is free", async () => {
    const response = await post("/api/quote", period(world.today));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      rentalDays: 2,
      available: true,
      breakdown: { rentalSen: 8000, addOnsSen: 1000, depositSen: 10000, totalPayableSen: 19000 },
      includedItems: [{ code: "MAGNETIC_FILTER_BASE" }],
    });
  });

  it("refuses a phone number and client-sent prices", async () => {
    for (const extra of [{ phone: "0123456789" }, { totalSen: 1 }]) {
      const response = await post("/api/quote", { ...period(world.today), ...extra });
      expect(response.status).toBe(400);
    }
  });

  it("names the field to fix, in Bahasa Melayu", async () => {
    const response = await post("/api/quote", {
      ...period(world.today),
      pickupSlotId: "tengah-malam",
    });
    expect(response.status).toBe(400);
    const body: { error: { fields: Record<string, string> } } = await response.json();
    expect(body.error.fields.pickupSlotId).toMatch(/slot ambil/);
  });

  it("refuses a pickup inside the lead time", async () => {
    const response = await post("/api/quote", period(world.today, 0, 1));
    const body: { error: { fields: Record<string, string> } } = await response.json();
    expect(body.error.fields.pickupDate).toMatch(/lebih awal/);
  });

  it("reports unavailable once every unit is held", async () => {
    await heldBooking();
    await heldBooking();
    const body: { available: boolean } = await (
      await post("/api/quote", period(world.today))
    ).json();
    expect(body.available).toBe(false);
  });
});

describe("GET /api/availability", () => {
  it("lists days with no free unit, and nothing about how many units exist", async () => {
    await heldBooking();
    const from = world.today;
    const to = addDays(world.today, 10);
    let body: { unavailable: string[] } = await (
      await call(world.app, `/api/availability?product=pocket-4p&from=${from}&to=${to}`)
    ).json();
    expect(body.unavailable).toEqual([]);

    await heldBooking();
    body = await (
      await call(world.app, `/api/availability?product=pocket-4p&from=${from}&to=${to}`)
    ).json();
    expect(body.unavailable).toEqual([2, 3, 4].map((offset) => addDays(world.today, offset)));
  });

  it.each([
    ["a reversed range", (t: string) => `from=${addDays(t, 5)}&to=${t}`],
    ["a range that is too long", (t: string) => `from=${t}&to=${addDays(t, 80)}`],
    ["a bad date", () => "from=2026-02-30&to=2026-03-01"],
  ])("rejects %s", async (_label, query) => {
    expect(
      (await call(world.app, `/api/availability?product=pocket-4p&${query(world.today)}`)).status,
    ).toBe(400);
  });

  it.each([
    ["no camera", ""],
    ["an unknown camera", "product=gopro&"],
  ])("refuses %s", async (_label, product) => {
    const from = addDays(world.today, 2);
    const response = await call(
      world.app,
      `/api/availability?${product}from=${from}&to=${addDays(from, 3)}`,
    );
    expect(response.status).toBe(400);
  });

  it("counts each camera's own units (ADR-033)", async () => {
    const from = addDays(world.today, 2);
    await heldBooking();
    await heldBooking();
    const query = (product: string) =>
      `/api/availability?product=${product}&from=${from}&to=${addDays(from, 3)}`;
    const pocket: { unavailable: string[] } = await (
      await call(world.app, query("pocket-4p"))
    ).json();
    const nikon: { unavailable: string[] } = await (
      await call(world.app, query("nikon-z50ii"))
    ).json();
    expect(pocket.unavailable.length).toBeGreaterThan(0);
    expect(nikon.unavailable).toEqual([]);
  });

  it("clips the range to today", async () => {
    const body: { from: string } = await (
      await call(
        world.app,
        `/api/availability?product=pocket-4p&from=${addDays(world.today, -3)}&to=${world.today}`,
      )
    ).json();
    expect(body.from).toBe(world.today);
  });
});

describe("POST /api/bookings/hold", () => {
  it("locks the days, records the booking and returns a CHIP checkout", async () => {
    const { body, row, purchase } = await heldBooking();
    expect(body.refCode).toMatch(/^PK-[2-9A-HJKMNP-Z]{6}$/);
    expect(body.lookupToken.length).toBeGreaterThanOrEqual(30);
    expect(body.checkoutUrl).toBe(purchase.checkout_url);
    expect(body.breakdown.totalPayableSen).toBe(19000);

    expect(row).toMatchObject({
      status: "pending_payment",
      customer_name: "Nur Aisyah",
      rental_days: 2,
      total_payable_sen: 19000,
      unit_id: "fixture-unit-a",
    });
    // The token itself is never stored.
    expect(row.lookup_token_hash).not.toBe(body.lookupToken);
    expect(row.hold_expires_at).toBe(body.holdExpiresAt);

    const locks = await locksOf(row.id);
    expect(locks.map((lock) => lock.date)).toEqual([2, 3, 4].map((d) => addDays(world.today, d)));
    expect(
      locks.every((lock) => lock.kind === "hold" && lock.hold_expires_at === body.holdExpiresAt),
    ).toBe(true);

    // CHIP is told the server's price, due at the end of the hold.
    expect(purchase.purchase.total).toBe(19000);
    expect(purchase.due).toBe(Math.floor(Date.parse(body.holdExpiresAt) / 1000));
    const create = chip.requests.find((r) => r.path === "/purchases/");
    expect(create?.authorization).toBe("Bearer test-chip-key");
    expect(create?.body).toMatchObject({
      brand_id: "test-brand",
      reference: body.refCode,
      client: { email: "aisyah@example.com", full_name: "Nur Aisyah" },
      purchase: { currency: "MYR", due_strict: true },
      success_callback: "https://lensarent.test/api/webhooks/chip",
    });
  });

  it("gives the second hold on the same days the second unit, then refuses", async () => {
    const first = await heldBooking();
    const second = await heldBooking();
    expect(first.row.unit_id).not.toBe(second.row.unit_id);
    const third = await hold();
    expect(third.status).toBe(409);
    expect(await third.json()).toMatchObject({ error: { code: "SLOT_UNAVAILABLE" } });
  });

  it("holds a Nikon on its own unit and prices it with its own rates (ADR-033)", async () => {
    // Both Pocket units are taken; the Nikon is still free on the same days.
    await heldBooking();
    await heldBooking();
    const nikon = { productId: "nikon-z50ii", addOns: [] };
    const { body, row } = await heldBooking(nikon);
    expect(row).toMatchObject({ unit_id: "fixture-nikon-a", product_id: "nikon-z50ii" });
    // RM110 for 2 days + the RM100 deposit.
    expect(body.breakdown.totalPayableSen).toBe(21000);
    expect(JSON.parse(row.add_ons as string)).toMatchObject({ lateFeeCapSen: 5900 });
    expect((await hold(nikon)).status).toBe(409);
  });

  it("refuses an add-on that does not fit the camera", async () => {
    const response = await hold({
      productId: "nikon-z50ii",
      addOns: [{ code: "VLOG_COMBO", options: [] }],
    });
    expect(response.status).toBe(400);
  });

  it("lets exactly one request per unit win a race for the same days", async () => {
    const { results } = await db
      .prepare(
        "SELECT COUNT(*) AS n FROM units WHERE status = 'active' AND product_id = 'pocket-4p'",
      )
      .all<{ n: number }>();
    const units = results[0]?.n ?? 0;

    const responses = await Promise.all(Array.from({ length: 20 }, () => hold()));
    const statuses = responses.map((response) => response.status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(units);
    expect(statuses.filter((status) => status === 409)).toHaveLength(20 - units);

    const { results: locks } = await db
      .prepare(
        `SELECT unit_id, COUNT(*) AS days, COUNT(DISTINCT booking_id) AS owners
         FROM availability_locks WHERE date IN (?, ?, ?) GROUP BY unit_id`,
      )
      .bind(...[2, 3, 4].map((d) => addDays(world.today, d)))
      .all<{ unit_id: string; days: number; owners: number }>();
    expect(locks).toHaveLength(units);
    expect(locks.every((lock) => lock.days === 3 && lock.owners === 1)).toBe(true);
  });

  it("frees the days and cancels the booking when CHIP refuses the purchase", async () => {
    chip.failNextCreate = 500;
    const response = await hold();
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ error: { code: "PAYMENT_UNAVAILABLE" } });

    const { results } = await db
      .prepare(
        "SELECT id, status, status_reason, hold_expires_at FROM bookings WHERE pickup_at = ?",
      )
      .bind(new Date(Date.parse(`${addDays(world.today, 2)}T02:00:00.000Z`)).toISOString())
      .all<{ id: string; status: string; status_reason: string; hold_expires_at: string | null }>();
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      status: "cancelled",
      status_reason: "checkout_failed",
      hold_expires_at: null,
    });
    expect(await locksOf(results[0]?.id ?? "")).toEqual([]);

    // The days are free again.
    await heldBooking();
    await heldBooking();
  });

  it("is closed without a payment provider", async () => {
    const closed = bookingWorld(null);
    const response = await hold({}, closed);
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: { code: "BOOKING_CLOSED" } });
  });

  it("refuses a failed Turnstile check before writing anything", async () => {
    const response = await hold({ turnstileToken: "bot" });
    expect(response.status).toBe(403);
    expect(chip.requests).toEqual([]);
  });

  it("validates the form with a message per field", async () => {
    const response = await hold({ email: "bukan-emel", consent: { terms: true, privacy: false } });
    expect(response.status).toBe(400);
    const body: { error: { fields: Record<string, string> } } = await response.json();
    expect(Object.keys(body.error.fields).sort()).toEqual(["consent", "email"]);
  });

  it("refuses a blocked customer with a generic message", async () => {
    const { row } = await heldBooking();
    await db.prepare("UPDATE customers SET blocked = 1 WHERE id = ?").bind(row.customer_id).run();
    const response = await hold({ phone: row.customer_phone_e164, ...period(world.today, 10) });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: { code: "BOOKING_NOT_ALLOWED" } });
  });

  it("limits how many unpaid holds one phone can keep open", async () => {
    const { row } = await heldBooking();
    const phone = row.customer_phone_e164;
    expect((await hold({ phone, ...period(world.today, 10) })).status).toBe(201);
    const third = await hold({ phone, ...period(world.today, 20) });
    expect(third.status).toBe(409);
    expect(await third.json()).toMatchObject({ error: { code: "TOO_MANY_HOLDS" } });
  });

  it("does not overwrite an existing customer's name or email", async () => {
    const { row } = await heldBooking();
    await hold({
      phone: row.customer_phone_e164,
      name: "Orang Lain",
      email: "lain@example.com",
      ...period(world.today, 10),
    });
    const customer = await db
      .prepare("SELECT name, email FROM customers WHERE id = ?")
      .bind(row.customer_id)
      .first();
    expect(customer).toEqual({ name: "Nur Aisyah", email: "aisyah@example.com" });
  });

  it("refuses a test-mode purchase in production and cancels it", async () => {
    const request = holdRequestSchema.parse(holdBody(world.today));
    const plan = planBooking(request, TEST_SETTINGS, "new", world.now);
    if (!plan.ok) throw new Error("plan failed");
    const customer = await upsertCustomer(db, {
      phoneHash: `h-${crypto.randomUUID()}`,
      name: request.name,
      phoneE164: request.phone,
      email: request.email,
      now: world.now,
    });
    const created = await createHold(db, createHasher("test-pepper-test-pepper-test-pepper"), {
      request,
      plan: plan.value,
      customer,
      consentIpHash: "ip",
      settings: TEST_SETTINGS,
      now: world.now,
    });
    if (!created) throw new Error("hold failed");
    const provider = createChipProvider({
      secretKey: "k",
      brandId: "b",
      publicKeyPem: chip.publicKeyPem,
      fetch: chip.fetch,
    });
    const result = await startPayment(db, provider, logger, {
      hold: created,
      request,
      plan: plan.value,
      origin: "https://lensarent.test",
      production: true,
      now: world.now,
    });
    expect(result).toBeNull();
    expect(chip.byReference(created.refCode).status).toBe("cancelled");
    expect((await getBooking(db, created.bookingId))?.status).toBe("cancelled");
  });
});

describe("POST /api/webhooks/chip", () => {
  it("confirms a paid booking: locks, payment, ledger, receipt and emails in one go", async () => {
    const { row, purchase } = await heldBooking();
    chip.pay(purchase.id, { fee: 120 });
    const response = await deliver(purchase.id);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, result: "confirmed" });

    const booking = await getBooking(db, row.id);
    expect(booking).toMatchObject({
      status: "confirmed",
      hold_expires_at: null,
      status_reason: "paid",
    });
    expect(booking?.receipt_no).toMatch(/^R-\d{4}-\d{5}$/);

    const locks = await locksOf(row.id);
    expect(locks).toHaveLength(3);
    expect(locks.every((lock) => lock.kind === "booking" && lock.hold_expires_at === null)).toBe(
      true,
    );

    expect(await ledgerOf(row.id)).toEqual([
      { type: "ADD_ON", amount_sen: 1000 },
      { type: "DEPOSIT_IN", amount_sen: 10000 },
      { type: "GATEWAY_FEE", amount_sen: -120 },
      { type: "RENTAL", amount_sen: 8000 },
    ]);

    const payment = await db
      .prepare("SELECT status, paid_sen, fee_sen FROM payments WHERE provider_ref = ?")
      .bind(purchase.id)
      .first();
    expect(payment).toEqual({ status: "paid", paid_sen: 19000, fee_sen: 120 });

    const { results: outbox } = await db
      .prepare(
        "SELECT template, to_address FROM notifications_outbox WHERE payload = ? ORDER BY template",
      )
      .bind(JSON.stringify({ bookingId: row.id }))
      .all();
    expect(outbox).toEqual([
      { template: "admin_new_booking", to_address: "admin@lensarent.test" },
      { template: "booking_confirmed", to_address: "aisyah@example.com" },
    ]);

    const { results: events } = await db
      .prepare(
        "SELECT from_status, to_status, actor_type FROM booking_events WHERE booking_id = ? ORDER BY at, from_status",
      )
      .bind(row.id)
      .all();
    expect(events).toContainEqual({
      from_status: "pending_payment",
      to_status: "confirmed",
      actor_type: "webhook",
    });
  });

  it("charges add-ons per day, one ledger entry each (business update v2.1)", async () => {
    const { row, purchase } = await heldBooking({
      addOns: [{ code: "VLOG_COMBO" }, { code: "LENS_FILTER", options: ["CPL", "VND"] }],
    });
    // 2 days: rental RM80 + Vlog Combo RM10 × 2 + lens filter RM5 × 2 + deposit RM100.
    expect(row.total_payable_sen).toBe(8000 + 2000 + 1000 + 10000);
    expect(purchase.purchase.products.map((product) => product.name)).toEqual([
      "Sewa DJI Osmo Pocket 4P (2 hari)",
      "Vlog Combo + Powerbank, 2 hari",
      "Lens filter (CPL + VND 2-32), 2 hari",
      "Deposit keselamatan RM100.00 (dipulangkan)",
    ]);
    // ADR-032: the late-fee cap is the one-day base price only, add-ons not included.
    const snapshot = JSON.parse(String(row.add_ons)) as { lateFeeCapSen: number };
    expect(snapshot.lateFeeCapSen).toBe(4900);

    chip.pay(purchase.id);
    await deliver(purchase.id);
    const { results } = await db
      .prepare(
        "SELECT amount_sen, note FROM ledger_entries WHERE booking_id = ? AND type = 'ADD_ON' ORDER BY amount_sen",
      )
      .bind(row.id)
      .all();
    expect(results).toEqual([
      { amount_sen: 1000, note: "LENS_FILTER CPL+VND, 2 hari" },
      { amount_sen: 2000, note: "VLOG_COMBO, 2 hari" },
    ]);
  });

  it("charges home delivery per trip and asks for the address on WhatsApp (ADR-034)", async () => {
    const { row, purchase } = await heldBooking({
      addOns: [],
      pickupLocationId: "hantar-nibong-tebal",
      returnLocationId: "hantar-nibong-tebal",
    });
    // 2 days: rental RM80 + delivery RM10 + collection RM10 + deposit RM100.
    expect(row.total_payable_sen).toBe(8000 + 2000 + 10000);
    expect(purchase.purchase.products.map((product) => product.name)).toContain(
      "Caj hantar/ambil di rumah",
    );

    chip.pay(purchase.id);
    await deliver(purchase.id);
    const { results } = await db
      .prepare("SELECT amount_sen FROM ledger_entries WHERE booking_id = ? AND type = 'MEETUP_FEE'")
      .bind(row.id)
      .all();
    expect(results).toEqual([{ amount_sen: 2000 }]);

    const email = await renderEmail(
      {
        db,
        hasher: createHasher("test-pepper-test-pepper-test-pepper"),
        settings: TEST_SETTINGS,
        siteOrigin: undefined,
      },
      "booking_confirmed",
      { bookingId: String(row.id) },
    );
    expect(email?.text).toContain("Rumah anda di Nibong Tebal");
    expect(email?.text).toContain("WhatsApp alamat penuh atau pin lokasi");
    expect(email?.text).not.toContain("Alamat penuh rumah kami");
  });

  it("refuses a lens filter without a lens", async () => {
    const response = await hold({ addOns: [{ code: "LENS_FILTER", options: [] }] });
    expect(response.status).toBe(400);
    const body: { error: { fields: Record<string, string> } } = await response.json();
    expect(body.error.fields).toHaveProperty("addOns");
  });

  it("processes a repeated or concurrent delivery once", async () => {
    const { row, purchase } = await heldBooking();
    chip.pay(purchase.id);
    const results = await Promise.all(
      Array.from({ length: 5 }, async () =>
        (await deliver(purchase.id)).json<{ result: string }>(),
      ),
    );
    expect(results.filter((r) => r.result === "confirmed")).toHaveLength(1);
    expect((await deliver(purchase.id)).status).toBe(200);
    expect(await ledgerOf(row.id)).toHaveLength(3);
  });

  it("numbers receipts in sequence", async () => {
    const receipts: string[] = [];
    for (const offset of [2, 12]) {
      const { row, purchase } = await heldBooking(period(world.today, offset));
      chip.pay(purchase.id);
      await deliver(purchase.id);
      receipts.push((await getBooking(db, row.id))?.receipt_no ?? "");
    }
    const [first, second] = receipts.map((receipt) => Number(receipt.slice(-5)));
    expect(second).toBeGreaterThan(first ?? Infinity);
  });

  it("moves a wrong amount to refund_pending, frees the days and alerts the admin", async () => {
    const { row, purchase } = await heldBooking();
    chip.pay(purchase.id, { amount: 100 });
    const body: { result: string } = await (await deliver(purchase.id)).json();
    expect(body.result).toBe("mismatch");
    expect(await getBooking(db, row.id)).toMatchObject({
      status: "refund_pending",
      status_reason: "payment_amount",
    });
    expect(await locksOf(row.id)).toEqual([]);
    expect(await ledgerOf(row.id)).toEqual([]);
    const alert = await db
      .prepare("SELECT template FROM notifications_outbox WHERE dedupe_key = ?")
      .bind(`admin_payment_problem:${row.id}:admin@lensarent.test`)
      .first();
    expect(alert).toEqual({ template: "admin_payment_problem" });
  });

  it("rejects a bad signature without touching anything", async () => {
    const { row, purchase } = await heldBooking();
    chip.pay(purchase.id);
    const response = await deliver(purchase.id, "purchase.paid", btoa("forged"));
    expect(response.status).toBe(401);
    expect((await getBooking(db, row.id))?.status).toBe("pending_payment");
  });

  it("does not trust the callback body: an unpaid purchase stays pending", async () => {
    const { row, purchase } = await heldBooking();
    const body: { result: string } = await (await deliver(purchase.id)).json();
    expect(body.result).toBe("not_paid");
    expect((await getBooking(db, row.id))?.status).toBe("pending_payment");
    // Not recorded as processed: the real payment callback still counts.
    chip.pay(purchase.id);
    expect(await (await deliver(purchase.id)).json()).toMatchObject({ result: "confirmed" });
  });

  it("ignores other event types", async () => {
    const { purchase } = await heldBooking();
    const body: { result: string } = await (await deliver(purchase.id, "purchase.created")).json();
    expect(body.result).toBe("ignored");
  });

  it("answers 404 for a purchase it does not know, so CHIP retries", async () => {
    const { purchase } = await heldBooking();
    await db
      .prepare("UPDATE payments SET provider_ref = ? WHERE provider_ref = ?")
      .bind(`x-${purchase.id}`, purchase.id)
      .run();
    chip.pay(purchase.id);
    expect((await deliver(purchase.id)).status).toBe(404);
  });

  it("records a payment that lands on a closed booking and alerts the admin", async () => {
    const { row, purchase } = await heldBooking();
    const booking = await getBooking(db, row.id);
    if (!booking) throw new Error("missing");
    await runTransition(
      db,
      prepareTransition(db, booking, {
        to: "cancelled",
        actor: { type: "admin", id: "a", email: "admin@lensarent.test" },
        reason: "test",
        now: world.now,
      }),
    );
    chip.pay(purchase.id);
    expect(await (await deliver(purchase.id)).json()).toMatchObject({ result: "paid_after_close" });
    const payment = await db
      .prepare("SELECT status FROM payments WHERE provider_ref = ?")
      .bind(purchase.id)
      .first();
    expect(payment).toEqual({ status: "paid" });
  });
});

describe("GET /api/bookings/lookup", () => {
  function lookup(ref: string, token: string) {
    return call(world.app, `/api/bookings/lookup?ref=${encodeURIComponent(ref)}`, {
      headers: { "x-booking-token": token },
    });
  }

  it("shows the booking to the holder of its token", async () => {
    const { body } = await heldBooking();
    const response = await lookup(body.refCode, body.lookupToken);
    expect(response.status).toBe(200);
    const view: Record<string, unknown> = await response.json();
    expect(view).toMatchObject({
      refCode: body.refCode,
      status: "pending_payment",
      checkoutUrl: body.checkoutUrl,
    });
    // No personal data in the view.
    expect(JSON.stringify(view)).not.toMatch(/Aisyah|example\.com|\+601/);
  });

  it("shows the receipt once paid, and no checkout link", async () => {
    const { body, purchase } = await heldBooking();
    chip.pay(purchase.id);
    await deliver(purchase.id);
    const view: Record<string, unknown> = await (
      await lookup(body.refCode, body.lookupToken)
    ).json();
    expect(view).toMatchObject({ status: "confirmed", checkoutUrl: null });
    expect(view.receiptNo).toMatch(/^R-/);
  });

  it("gives the same 404 for a wrong token, an unknown reference and a malformed one", async () => {
    const { body } = await heldBooking();
    const wrong = `${body.lookupToken.slice(0, -1)}${body.lookupToken.endsWith("A") ? "B" : "A"}`;
    for (const [ref, token] of [
      [body.refCode, wrong],
      ["PK-222222", body.lookupToken],
      ["nonsense", body.lookupToken],
      [body.refCode, ""],
    ] as const) {
      const response = await lookup(ref, token);
      expect(response.status).toBe(404);
    }
  });
});

describe("booking transitions", () => {
  it("refuse a change the state machine does not allow", async () => {
    const { row } = await heldBooking();
    expect(() =>
      prepareTransition(
        db,
        { id: row.id, status: "pending_payment" },
        {
          to: "completed",
          actor: { type: "admin", id: "a" },
          now: world.now,
        },
      ),
    ).toThrow(InvalidTransitionError);
  });

  it("apply nothing when the booking moved on first", async () => {
    const { row } = await heldBooking();
    const actor = { type: "admin" as const, id: "a", email: "admin@lensarent.test" };
    const first = prepareTransition(
      db,
      { id: row.id, status: "pending_payment" },
      { to: "cancelled", actor, now: world.now },
    );
    const second = prepareTransition(
      db,
      { id: row.id, status: "pending_payment" },
      { to: "cancelled", actor, now: world.now },
    );
    await runTransition(db, first);
    await expect(runTransition(db, second)).rejects.toThrow(StaleBookingError);
    const { results } = await db
      .prepare(
        "SELECT COUNT(*) AS n FROM booking_events WHERE booking_id = ? AND to_status = 'cancelled'",
      )
      .bind(row.id)
      .all<{ n: number }>();
    expect(results[0]?.n).toBe(1);
    const audits = await db
      .prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE target_id = ?")
      .bind(row.id)
      .first<{ n: number }>();
    expect(audits?.n).toBe(1);
  });

  it("refuse to set a column that is not on the allow-list", async () => {
    const { row } = await heldBooking();
    expect(() =>
      prepareTransition(
        db,
        { id: row.id, status: "pending_payment" },
        {
          to: "cancelled",
          actor: { type: "system", id: "s" },
          now: world.now,
          set: { total_payable_sen: 0 },
        },
      ),
    ).toThrow(/cannot be set/);
  });
});
