import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "./defaultSettings";
import type { QuoteInput, QuoteSettings } from "./pricing";
import { dailyChargeSen, quote, rentalPriceSen } from "./pricing";

const settings: QuoteSettings = DEFAULT_SETTINGS;

const baseInput: QuoteInput = {
  rentalDays: 1,
  addOns: [],
  pickupLocationId: "parit-buntar",
  returnLocationId: "parit-buntar",
  customerTier: "new",
};

describe("rentalPriceSen", () => {
  it.each([
    [1, 4900],
    [2, 8000],
    [3, 11000],
    [4, 14000],
    [5, 17500],
    [6, 21000],
    [7, 24500],
  ])("%d day(s) costs %d sen", (days, expected) => {
    expect(rentalPriceSen(days, settings.pricing, 7)).toBe(expected);
  });

  it.each([0, -1, 1.5, NaN])("rejects %d days", (days) => {
    expect(() => rentalPriceSen(days, settings.pricing, 7)).toThrow(
      expect.objectContaining({ code: "INVALID_RENTAL_DAYS" }),
    );
  });

  it("rejects rentals longer than the maximum", () => {
    expect(() => rentalPriceSen(8, settings.pricing, 7)).toThrow(
      expect.objectContaining({ code: "EXCEEDS_MAX_RENTAL_DAYS" }),
    );
  });
});

describe("quote", () => {
  it("prices a plain one-day rental and reports the deposit separately", () => {
    expect(quote(baseInput, settings)).toEqual({
      rentalDays: 1,
      addOnLines: [],
      includedItems: [],
      breakdown: {
        rentalSen: 4900,
        addOnsSen: 0,
        meetupSen: 0,
        discountSen: 0,
        depositSen: 10000,
        totalPayableSen: 14900,
      },
    });
  });

  // Business update v2.1 §10: every length × every add-on combination.
  const VLOG = { code: "VLOG_COMBO" };
  const CPL = { code: "LENS_FILTER", options: ["CPL"] };
  const VND = { code: "LENS_FILTER", options: ["VND"] };
  const BOTH = { code: "LENS_FILTER", options: ["CPL", "VND"] };
  const RENTAL: Record<number, number> = {
    1: 4900,
    2: 8000,
    3: 11000,
    4: 14000,
    5: 17500,
    7: 24500,
  };

  describe.each([1, 2, 3, 4, 5, 7])("%d day(s)", (days) => {
    const rental = RENTAL[days] ?? 0;
    it.each([
      ["no add-on", [], 0],
      ["Vlog Combo", [VLOG], 1000],
      ["lens filter CPL", [CPL], 500],
      ["lens filter VND", [VND], 500],
      ["lens filter CPL + VND", [BOTH], 500],
      ["Vlog Combo + lens filter", [VLOG, BOTH], 1500],
    ])("%s", (_label, addOns, perDay) => {
      const result = quote({ ...baseInput, rentalDays: days, addOns }, settings);
      expect(result.breakdown).toMatchObject({
        rentalSen: rental,
        addOnsSen: perDay * days,
        depositSen: 10000,
        totalPayableSen: rental + perDay * days + 10000,
      });
    });
  });

  it("prices the owner's worked example: 2 days + Vlog Combo + lens = RM110 + deposit", () => {
    const result = quote({ ...baseInput, rentalDays: 2, addOns: [VLOG, CPL] }, settings);
    expect(result.breakdown.rentalSen + result.breakdown.addOnsSen).toBe(11000);
    expect(result.breakdown.totalPayableSen).toBe(21000);
  });

  it("charges one lens-filter price for both lenses and includes the filter base free", () => {
    const one = quote({ ...baseInput, rentalDays: 3, addOns: [CPL] }, settings);
    const both = quote({ ...baseInput, rentalDays: 3, addOns: [BOTH] }, settings);
    expect(both.breakdown.addOnsSen).toBe(one.breakdown.addOnsSen);
    expect(both.addOnLines).toEqual([
      {
        code: "LENS_FILTER",
        name: "Lens filter",
        options: [
          { code: "CPL", name: "CPL" },
          { code: "VND", name: "VND 2-32" },
        ],
        perDaySen: 500,
        days: 3,
        totalSen: 1500,
      },
    ]);
    expect(both.includedItems).toEqual([
      { code: "MAGNETIC_FILTER_BASE", name: "Magnetic Filter Base" },
    ]);
    expect(quote({ ...baseInput, addOns: [VLOG] }, settings).includedItems).toEqual([]);
  });

  it.each([
    ["an unknown add-on", [{ code: "DRONE" }], "UNKNOWN_ADD_ON"],
    ["a lens filter with no lens", [{ code: "LENS_FILTER" }], "INVALID_ADD_ON_OPTION"],
    [
      "a lens that is not offered",
      [{ code: "LENS_FILTER", options: ["UV"] }],
      "INVALID_ADD_ON_OPTION",
    ],
    [
      "the same lens twice",
      [{ code: "LENS_FILTER", options: ["CPL", "CPL"] }],
      "INVALID_ADD_ON_OPTION",
    ],
    [
      "options on an add-on without any",
      [{ code: "VLOG_COMBO", options: ["CPL"] }],
      "INVALID_ADD_ON_OPTION",
    ],
    ["a duplicated add-on", [VLOG, VLOG], "DUPLICATE_ADD_ON"],
  ])("rejects %s", (_label, addOns, code) => {
    expect(() => quote({ ...baseInput, addOns }, settings)).toThrow(
      expect.objectContaining({ code }),
    );
  });

  it("lists an included item once even when two add-ons include it", () => {
    const base = { code: "MAGNETIC_FILTER_BASE", name: "Magnetic Filter Base" };
    const custom: QuoteSettings = {
      ...settings,
      addOns: {
        items: settings.addOns.items.map((item) => ({ ...item, included: [base] })),
      },
    };
    expect(quote({ ...baseInput, addOns: [VLOG, CPL] }, custom).includedItems).toEqual([base]);
  });

  it("rejects an inactive add-on", () => {
    const custom: QuoteSettings = {
      ...settings,
      addOns: { items: settings.addOns.items.map((item) => ({ ...item, active: false })) },
    };
    expect(() => quote({ ...baseInput, addOns: [VLOG] }, custom)).toThrow(
      expect.objectContaining({ code: "UNKNOWN_ADD_ON" }),
    );
  });

  describe("dailyChargeSen (late-fee cap)", () => {
    it("is the one-day price plus the booking's add-ons per day", () => {
      const lines = quote(
        { ...baseInput, rentalDays: 2, addOns: [VLOG, BOTH] },
        settings,
      ).addOnLines;
      expect(dailyChargeSen(settings.pricing, [])).toBe(4900);
      expect(dailyChargeSen(settings.pricing, lines)).toBe(4900 + 1000 + 500);
    });

    it("needs a one-day price", () => {
      expect(() => dailyChargeSen({ fixedPrices: [], dailyRateSen: 1 }, [])).toThrow(
        expect.objectContaining({ code: "INVALID_SETTINGS" }),
      );
    });
  });

  describe("meetup fees", () => {
    const withFees: QuoteSettings = {
      ...settings,
      meetupLocations: {
        locations: [
          { id: "parit-buntar", name: "Parit Buntar", feeSen: 0, active: true },
          { id: "nibong-tebal", name: "Nibong Tebal", feeSen: 1000, active: true },
          { id: "closed", name: "Tutup", feeSen: 0, active: false },
        ],
      },
    };

    it("charges each trip's location fee", () => {
      const oneWay = quote({ ...baseInput, returnLocationId: "nibong-tebal" }, withFees);
      expect(oneWay.breakdown.meetupSen).toBe(1000);
      const both = quote(
        { ...baseInput, pickupLocationId: "nibong-tebal", returnLocationId: "nibong-tebal" },
        withFees,
      );
      expect(both.breakdown.meetupSen).toBe(2000);
      expect(both.breakdown.totalPayableSen).toBe(4900 + 2000 + 10000);
    });

    it.each(["nowhere", "closed"])("rejects location %s", (locationId) => {
      expect(() => quote({ ...baseInput, pickupLocationId: locationId }, withFees)).toThrow(
        expect.objectContaining({ code: "UNKNOWN_LOCATION" }),
      );
      expect(() => quote({ ...baseInput, returnLocationId: locationId }, withFees)).toThrow(
        expect.objectContaining({ code: "UNKNOWN_LOCATION" }),
      );
    });
  });

  describe("discount", () => {
    it("reduces the charges but never the deposit", () => {
      expect(quote({ ...baseInput, discountSen: 1000 }, settings).breakdown).toMatchObject({
        discountSen: 1000,
        totalPayableSen: 13900,
      });
      expect(quote({ ...baseInput, discountSen: 4900 }, settings).breakdown.totalPayableSen).toBe(
        10000,
      );
    });

    it.each([
      [4901, "INVALID_DISCOUNT"],
      [-1, "INVALID_DISCOUNT"],
      [10.5, "INVALID_AMOUNT"],
    ])("rejects a discount of %d", (discountSen, code) => {
      expect(() => quote({ ...baseInput, discountSen }, settings)).toThrow(
        expect.objectContaining({ code }),
      );
    });
  });

  describe("deposit", () => {
    it("is flat RM100 for every tier by default", () => {
      for (const customerTier of ["new", "verified", "returning"] as const) {
        expect(quote({ ...baseInput, customerTier }, settings).breakdown.depositSen).toBe(10000);
      }
    });

    it("follows the tier table when it is changed in settings", () => {
      const custom: QuoteSettings = {
        ...settings,
        depositTiers: { new: 20000, verified: 10000, returning: 5000 },
      };
      expect(quote({ ...baseInput, customerTier: "returning" }, custom).breakdown).toMatchObject({
        depositSen: 5000,
        totalPayableSen: 9900,
      });
    });
  });
});
