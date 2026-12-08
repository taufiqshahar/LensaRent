import { DomainError } from "./errors";
import type { Sen } from "./money";
import { assertSen, multiplySen, sumSen } from "./money";

/**
 * Pricing is computed on the server from `settings/*` values only. Nothing here is
 * hard-coded business data, and prices sent by a client are never trusted.
 */
export interface PricingSettings {
  /** Package prices for short rentals, contiguous from 1 day (e.g. 1, 2, 3 days). */
  fixedPrices: readonly { days: number; priceSen: Sen }[];
  /** Per-day rate for rentals longer than the last fixed price: `dailyRateSen × days`. */
  dailyRateSen: Sen;
}

/** A choice inside an add-on, e.g. which lens filter(s). */
export interface AddOnOption {
  code: string;
  name: string;
}

export interface IncludedItem {
  code: string;
  name: string;
}

export interface AddOnDefinition {
  code: string;
  name: string;
  /** Charged for every rental day (business update v2.1). */
  perDaySen: Sen;
  active: boolean;
  /**
   * If not empty, the customer must pick at least one option, and the price is the same
   * whichever (or however many) they pick — e.g. lens filter: CPL, VND or both.
   */
  options: readonly AddOnOption[];
  /** Given free whenever this add-on is chosen, e.g. the magnetic filter base. */
  included: readonly IncludedItem[];
}

export interface AddOnsSettings {
  items: readonly AddOnDefinition[];
}

/** A camera for rent (ADR-033): its own prices and the add-ons that fit it. */
export interface ProductDefinition {
  id: string;
  name: string;
  active: boolean;
  pricing: PricingSettings;
  addOnCodes: readonly string[];
}

export interface ProductsSettings {
  items: readonly ProductDefinition[];
}

/** An active product by id, or undefined. */
export function findProduct(products: ProductsSettings, id: string): ProductDefinition | undefined {
  return products.items.find((item) => item.id === id && item.active);
}

/** A product by id, active or not — for pricing bookings that already exist. */
export function productById(products: ProductsSettings, id: string): ProductDefinition | undefined {
  return products.items.find((item) => item.id === id);
}

/** The add-ons offered with a product: active and listed in its `addOnCodes`. */
export function addOnsForProduct(
  addOns: AddOnsSettings,
  product: ProductDefinition,
): AddOnsSettings {
  return {
    items: addOns.items.filter((item) => item.active && product.addOnCodes.includes(item.code)),
  };
}

/**
 * Where a camera changes hands (ADR-034). `self`: the customer comes to us (free).
 * `delivery`: we go to the customer's home in `area`; the fee is charged per trip, so
 * the pickup leg and the return leg are each charged on their own.
 */
export const LOCATION_KINDS = ["self", "delivery"] as const;
export type LocationKind = (typeof LOCATION_KINDS)[number];

export interface MeetupLocation {
  id: string;
  name: string;
  kind: LocationKind;
  /** The town, for the service-area line on the site ("Parit Buntar"). */
  area: string;
  feeSen: Sen;
  active: boolean;
}

export const CUSTOMER_TIERS = ["new", "verified", "returning"] as const;
export type CustomerTier = (typeof CUSTOMER_TIERS)[number];
export type DepositTiers = Record<CustomerTier, Sen>;

export interface QuoteSettings {
  pricing: PricingSettings;
  addOns: AddOnsSettings;
  meetupLocations: { locations: readonly MeetupLocation[] };
  depositTiers: DepositTiers;
  maxRentalDays: { days: number };
}

export interface SelectedAddOn {
  code: string;
  /** Option codes, for add-ons that have options. */
  options?: readonly string[] | undefined;
}

export interface QuoteInput {
  rentalDays: number;
  addOns: readonly SelectedAddOn[];
  pickupLocationId: string;
  returnLocationId: string;
  customerTier: CustomerTier;
  /** Discount on the rental charges (never on the deposit). Defaults to 0. */
  discountSen?: Sen | undefined;
}

export interface AddOnLine {
  code: string;
  name: string;
  options: AddOnOption[];
  perDaySen: Sen;
  days: number;
  totalSen: Sen;
}

export interface PriceBreakdown {
  rentalSen: Sen;
  addOnsSen: Sen;
  meetupSen: Sen;
  discountSen: Sen;
  /** Security deposit: a refundable liability, never revenue. Always shown separately. */
  depositSen: Sen;
  totalPayableSen: Sen;
}

export interface Quote {
  rentalDays: number;
  addOnLines: AddOnLine[];
  includedItems: IncludedItem[];
  breakdown: PriceBreakdown;
}

export function rentalPriceSen(days: number, pricing: PricingSettings, maxRentalDays: number): Sen {
  if (!Number.isSafeInteger(days) || days < 1) {
    throw new DomainError("INVALID_RENTAL_DAYS", "rental days must be a positive integer");
  }
  if (days > maxRentalDays) {
    throw new DomainError("EXCEEDS_MAX_RENTAL_DAYS", "rental is longer than the allowed maximum");
  }
  const fixed = pricing.fixedPrices.find((entry) => entry.days === days);
  return fixed ? fixed.priceSen : multiplySen(pricing.dailyRateSen, days);
}

function priceAddOns(
  selected: QuoteInput["addOns"],
  settings: AddOnsSettings,
  days: number,
): { lines: AddOnLine[]; includedItems: IncludedItem[] } {
  const seen = new Set<string>();
  const lines: AddOnLine[] = [];
  const includedItems: IncludedItem[] = [];

  for (const { code, options = [] } of selected) {
    if (seen.has(code)) {
      throw new DomainError("DUPLICATE_ADD_ON", "an add-on was listed more than once");
    }
    seen.add(code);

    const definition = settings.items.find((item) => item.code === code && item.active);
    if (!definition) throw new DomainError("UNKNOWN_ADD_ON", "add-on is not available");

    const chosen = definition.options.filter((option) => options.includes(option.code));
    const valid =
      definition.options.length === 0
        ? options.length === 0
        : chosen.length >= 1 &&
          chosen.length === options.length &&
          new Set(options).size === options.length;
    if (!valid) {
      throw new DomainError("INVALID_ADD_ON_OPTION", "add-on options are missing or not offered");
    }

    for (const item of definition.included) {
      if (!includedItems.some((included) => included.code === item.code)) {
        includedItems.push({ ...item });
      }
    }
    lines.push({
      code,
      name: definition.name,
      options: chosen.map((option) => ({ ...option })),
      perDaySen: definition.perDaySen,
      days,
      totalSen: multiplySen(definition.perDaySen, days),
    });
  }

  return { lines, includedItems };
}

/**
 * The most a late return can cost per 24 hours: the one-day rental price of the booked
 * camera's base set ("kadar sewa sehari", business update v2.1 §4). Confirmed by the owner
 * on 29 Nov 2026: the one-day price only, add-ons not added (ADR-032) — RM49 for the
 * Pocket 4P; by the same rule RM59 for the Nikon Z50 II (ADR-033).
 */
export function lateFeeCapSen(pricing: PricingSettings): Sen {
  const oneDay = pricing.fixedPrices[0]?.priceSen;
  if (oneDay === undefined) throw new DomainError("INVALID_SETTINGS", "no one-day price");
  return oneDay;
}

function meetupFeeSen(locationId: string, locations: readonly MeetupLocation[]): Sen {
  const location = locations.find((entry) => entry.id === locationId && entry.active);
  if (!location) throw new DomainError("UNKNOWN_LOCATION", "meetup location is not available");
  return location.feeSen;
}

/** Full price for a booking. The deposit is added on top and reported separately. */
export function quote(input: QuoteInput, settings: QuoteSettings): Quote {
  const rentalSen = rentalPriceSen(input.rentalDays, settings.pricing, settings.maxRentalDays.days);

  const { lines, includedItems } = priceAddOns(input.addOns, settings.addOns, input.rentalDays);
  const addOnsSen = sumSen(lines.map((line) => line.totalSen));

  // Pickup and return are separate trips, so each location's fee applies once.
  const meetupSen = sumSen([
    meetupFeeSen(input.pickupLocationId, settings.meetupLocations.locations),
    meetupFeeSen(input.returnLocationId, settings.meetupLocations.locations),
  ]);

  const chargesSen = sumSen([rentalSen, addOnsSen, meetupSen]);
  const discountSen = input.discountSen ?? 0;
  assertSen(discountSen, "discount");
  if (discountSen < 0 || discountSen > chargesSen) {
    throw new DomainError("INVALID_DISCOUNT", "discount must be between 0 and the rental charges");
  }

  const depositSen = settings.depositTiers[input.customerTier];
  assertSen(depositSen, "deposit");

  return {
    rentalDays: input.rentalDays,
    addOnLines: lines,
    includedItems,
    breakdown: {
      rentalSen,
      addOnsSen,
      meetupSen,
      discountSen,
      depositSen,
      totalPayableSen: chargesSen - discountSen + depositSen,
    },
  };
}
