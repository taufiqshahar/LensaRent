import type { AllSettings } from "./schemas";

/**
 * Initial `settings/*` values (master prompt §5). These seed a new environment and back the
 * tests; the live values are the `settings` rows, which an admin can change without a
 * deploy. Items marked TO CONFIRM are placeholders awaiting the business owner's decision.
 */
export const DEFAULT_SETTINGS: AllSettings = {
  // ADR-033: one entry per camera. The deposit (depositTiers) is shared.
  products: {
    items: [
      {
        // Business update v2.1 (28 Nov 2026): Standard Combo + hard case.
        id: "pocket-4p",
        name: "DJI Osmo Pocket 4P",
        active: true,
        pricing: {
          fixedPrices: [
            { days: 1, priceSen: 4900 },
            { days: 2, priceSen: 8000 },
            { days: 3, priceSen: 11000 },
          ],
          // 4 days and longer: 3500 × days.
          dailyRateSen: 3500,
        },
        addOnCodes: ["VLOG_COMBO", "LENS_FILTER"],
      },
      {
        // Owner, 6 Dec 2026: Nikon Z50 II + 16-50mm; deposit RM100 like the Pocket.
        id: "nikon-z50ii",
        name: "Nikon Z50 II",
        active: true,
        pricing: {
          fixedPrices: [
            { days: 1, priceSen: 5900 },
            { days: 2, priceSen: 11000 },
            { days: 3, priceSen: 15000 },
          ],
          // 4 days and longer: 4500 × days.
          dailyRateSen: 4500,
        },
        addOnCodes: [],
      },
    ],
  },
  // v2.1: every add-on is charged per rental day.
  addOns: {
    items: [
      {
        code: "VLOG_COMBO",
        name: "Vlog Combo + Powerbank",
        perDaySen: 1000,
        active: true,
        options: [],
        included: [],
      },
      {
        // One price whether the customer takes CPL, VND or both.
        code: "LENS_FILTER",
        name: "Lens filter",
        perDaySen: 500,
        active: true,
        options: [
          { code: "CPL", name: "CPL" },
          { code: "VND", name: "VND 2-32" },
        ],
        included: [{ code: "MAGNETIC_FILTER_BASE", name: "Magnetic Filter Base" }],
      },
    ],
  },
  meetupLocations: {
    locations: [
      // Owner, 8 Dec 2026 (ADR-034): collecting at our home is free; delivery to the
      // customer's home is charged per trip. Only the town is published — the full address
      // goes to the customer on WhatsApp after payment, and theirs comes back the same way.
      {
        id: "rumah-lensarent",
        name: "Rumah LensaRent, Parit Buntar",
        kind: "self",
        area: "Parit Buntar",
        feeSen: 0,
        active: true,
      },
      {
        id: "hantar-parit-buntar",
        name: "Rumah anda di Parit Buntar",
        kind: "delivery",
        area: "Parit Buntar",
        feeSen: 500,
        active: true,
      },
      {
        id: "hantar-nibong-tebal",
        name: "Rumah anda di Nibong Tebal",
        kind: "delivery",
        area: "Nibong Tebal",
        feeSen: 1000,
        active: true,
      },
      {
        id: "hantar-bandar-baharu",
        name: "Rumah anda di Bandar Baharu",
        kind: "delivery",
        area: "Bandar Baharu",
        feeSen: 1000,
        active: true,
      },
    ],
  },
  // Confirmed by the owner (28 Nov 2026): one slot every day, 21:00–22:00 MYT, at every
  // location, for both pickup and return.
  handoverSlots: {
    slots: [
      {
        id: "malam",
        label: "Malam",
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        startTime: "21:00",
        endTime: "22:00",
        kinds: ["pickup", "return"],
        locationIds: [
          "rumah-lensarent",
          "hantar-parit-buntar",
          "hantar-nibong-tebal",
          "hantar-bandar-baharu",
        ],
        active: true,
      },
    ],
  },
  // Flat RM100 for every tier in the MVP; the tier is still recorded for risk and reports.
  depositTiers: { new: 10000, verified: 10000, returning: 10000 },
  // Confirmed by the owner (28 Nov 2026): 2 hours. A return ending 22:00 is clear by
  // midnight, so the next customer can collect the following night. 12 hours would have
  // locked that day too. The peak buffer is unchanged.
  buffer: { normalHours: 2, peakHours: 24 },
  peakPeriods: { periods: [] },
  // TO CONFIRM: how long an unpaid hold keeps its dates.
  holdMinutes: { minutes: 15 },
  minLeadHours: { hours: 24 },
  maxRentalDays: { days: 7 },
  // v2.1 §4, confirmed 29 Nov 2026: RM15 per started 6 hours, capped per 24 hours at the
  // one-day price of the base set (RM49), add-ons not included — see lateFeeCapSen.
  lateFee: { graceMinutes: 30, blockHours: 6, perBlockSen: 1500 },
  cancellation: { fullRefundAboveHours: 72, feeWindowFromHours: 24, feeSen: 3000 },
  policyVersions: { terms: "draf-0", privacy: "draf-0", rentalPolicy: "draf-0" },
  businessInfo: {
    brandName: "LensaRent",
    legalName: "",
    ssmNumber: "",
    address: "",
    phoneE164: "+601113024833",
    whatsappE164: "+601113024833",
    email: "",
  },
  // v2.1 §7: photos go 24 hours after the deposit is settled without a dispute.
  retention: { photoHours: 24 },
  // v2.1 §8 (contract Schedule 1). Values marked estimate are the owner's estimates.
  replacementValues: {
    items: [
      {
        code: "POCKET_4P",
        name: "Osmo Pocket 4P (kamera)",
        valueSen: 200000,
        group: "BASE",
        estimate: true,
      },
      {
        code: "BASE_ACCESSORIES",
        name: "Aksesori asas (handle, fill light, wrist strap)",
        valueSen: 12000,
        group: "BASE",
        estimate: true,
      },
      {
        code: "USB_C_CABLE",
        name: "Kabel USB-C to USB-C PD",
        valueSen: 1000,
        group: "BASE",
        estimate: true,
      },
      {
        code: "CARRYING_POUCH",
        name: "Portable Carrying Pouch",
        valueSen: 2000,
        group: "BASE",
        estimate: true,
      },
      {
        code: "HARD_CASE",
        name: "LionShield Hard Case (termasuk 3 strap/hook)",
        valueSen: 9100,
        group: "BASE",
        estimate: false,
      },
      {
        code: "FRAMETAP",
        name: "Osmo FrameTap",
        valueSen: 30000,
        group: "VLOG_COMBO",
        estimate: true,
      },
      {
        code: "VIEWFINDER_STRAP",
        name: "LionShield Magnetic Viewfinder Wrist Strap",
        valueSen: 2500,
        group: "VLOG_COMBO",
        estimate: false,
      },
      {
        code: "MIC_MINI_2_TX",
        name: "DJI Mic Mini 2 Transmitter",
        valueSen: 13900,
        group: "VLOG_COMBO",
        estimate: false,
      },
      {
        code: "MIC_ACCESSORIES",
        name: "Aksesori mic (5 item)",
        valueSen: 3000,
        group: "VLOG_COMBO",
        estimate: true,
      },
      {
        code: "MINI_TRIPOD_STRAP",
        name: "Mini tripod & wrist strap tambahan",
        valueSen: 3000,
        group: "VLOG_COMBO",
        estimate: true,
      },
      {
        code: "FRAMETAP_MIC_CABLES",
        name: "Kabel cas FrameTap & Mic Mini 2",
        valueSen: 2000,
        group: "VLOG_COMBO",
        estimate: true,
      },
      {
        code: "CARRYING_BAG",
        name: "Carrying Bag",
        valueSen: 2000,
        group: "VLOG_COMBO",
        estimate: true,
      },
      {
        code: "BATTERY_HANDLE",
        name: "LionShield 5000mAh Battery Handle (powerbank)",
        valueSen: 9590,
        group: "VLOG_COMBO",
        estimate: false,
      },
      {
        code: "VND_FILTER",
        name: "LionShield VND 2-32 Filter",
        valueSen: 6690,
        group: "LENS_FILTER",
        estimate: false,
      },
      {
        code: "CPL_FILTER",
        name: "LionShield CPL Filter",
        valueSen: 4790,
        group: "LENS_FILTER",
        estimate: false,
      },
      {
        code: "FILTER_BASE",
        name: "LionShield Magnetic Filter Base",
        valueSen: 2190,
        group: "LENS_FILTER",
        estimate: false,
      },
      {
        // ADR-033: the owner's values for the Nikon set (7 Dec 2026): body RM3,500, kit lens
        // RM899, battery RM299 each (the set has two), card RM40, bag RM50, strap + USB cable
        // + lens cap RM30 together.
        code: "NIKON_Z50II",
        name: "Nikon Z50 II (body kamera)",
        valueSen: 350000,
        group: "NIKON_Z50II",
        estimate: true,
      },
      {
        code: "NIKON_LENS_16_50",
        name: "Kanta NIKKOR Z DX 16-50mm f/3.5-6.3 VR",
        valueSen: 89900,
        group: "NIKON_Z50II",
        estimate: true,
      },
      {
        code: "NIKON_BATTERY",
        name: "Bateri Nikon (setiap satu; set ada 2)",
        valueSen: 29900,
        group: "NIKON_Z50II",
        estimate: true,
      },
      {
        code: "NIKON_SD_64GB",
        name: "Kad memori 64GB",
        valueSen: 4000,
        group: "NIKON_Z50II",
        estimate: true,
      },
      {
        code: "NIKON_BAG",
        name: "Beg bahu kecil",
        valueSen: 5000,
        group: "NIKON_Z50II",
        estimate: true,
      },
      {
        code: "NIKON_ACCESSORIES",
        name: "Strap kamera, kabel USB dan penutup kanta",
        valueSen: 3000,
        group: "NIKON_Z50II",
        estimate: true,
      },
    ],
  },
};
