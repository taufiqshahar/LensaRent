import type { AllSettings } from "./schemas";

/**
 * Initial `settings/*` values (master prompt §5). These seed a new environment and back the
 * tests; the live values are the `settings` rows, which an admin can change without a
 * deploy. Items marked TO CONFIRM are placeholders awaiting the business owner's decision.
 */
export const DEFAULT_SETTINGS: AllSettings = {
  pricing: {
    fixedPrices: [
      { days: 1, priceSen: 6900 },
      { days: 2, priceSen: 12000 },
      { days: 3, priceSen: 17000 },
    ],
    // 4 days and longer: 5000 × days.
    dailyRateSen: 5000,
  },
  addOns: {
    items: [
      // TO CONFIRM: RM5 is charged once per booking (not per day), one of each filter.
      {
        code: "CPL",
        name: "Penapis CPL",
        priceSen: 500,
        maxQty: 1,
        active: true,
        lensFilter: true,
      },
      {
        code: "VND_2_32",
        name: "Penapis VND 2-32",
        priceSen: 500,
        maxQty: 1,
        active: true,
        lensFilter: true,
      },
    ],
    lensFilterBase: { code: "MAGNETIC_FILTER_BASE", name: "Magnetic Filter Base" },
  },
  meetupLocations: {
    locations: [
      { id: "parit-buntar", name: "Parit Buntar", feeSen: 0, active: true },
      { id: "bandar-baharu", name: "Bandar Baharu", feeSen: 0, active: true },
      { id: "nibong-tebal", name: "Nibong Tebal", feeSen: 0, active: true },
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
        locationIds: ["parit-buntar", "bandar-baharu", "nibong-tebal"],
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
  // TO CONFIRM: the 24-hour cap is set to the one-day rental price.
  lateFee: { graceMinutes: 30, blockHours: 6, perBlockSen: 1500, capPer24hSen: 6900 },
  cancellation: { fullRefundAboveHours: 72, feeWindowFromHours: 24, feeSen: 3000 },
  policyVersions: { terms: "draf-0", privacy: "draf-0", rentalPolicy: "draf-0" },
  businessInfo: {
    brandName: "LensaRent",
    legalName: "",
    ssmNumber: "",
    address: "",
    phoneE164: "+60174913169",
    whatsappE164: "+60174913169",
    email: "",
  },
  retention: { photoDays: 30 },
};
