import { DEFAULT_SETTINGS } from "../render/shared.ts";
import { formatRM } from "../render/shared.ts";
import { formatMyMobile, whatsappUrl } from "../render/shared.ts";

/**
 * Every number shown on the site comes from the settings, through here, so the pages say
 * exactly what the pricing code charges (docs/DECISIONS.md, ADR-015).
 */
export const settings = DEFAULT_SETTINGS;

/** "RM49" for whole ringgit, "RM12.50" otherwise. */
export function rm(sen: number): string {
  return formatRM(sen).replace(/\.00$/, "");
}

export const brand = settings.businessInfo.brandName;
export const phoneDisplay = formatMyMobile(settings.businessInfo.phoneE164);

export const deposit = rm(settings.depositTiers.new);
export const maxDays = settings.maxRentalDays.days;
export const minLeadHours = settings.minLeadHours.hours;

/** One camera for rent (ADR-033), with its prices as the site shows them. */
export interface CameraFacts {
  id: string;
  name: string;
  fromPrice: string;
  fromPriceSen: number;
  dailyRate: string;
  priceRows: { label: string; price: string }[];
  addOnCodes: readonly string[];
}

function cameraFacts(product: (typeof settings.products.items)[number]): CameraFacts {
  const { fixedPrices, dailyRateSen } = product.pricing;
  const longFrom = fixedPrices.length + 1;
  const dailyRate = rm(dailyRateSen);
  return {
    id: product.id,
    name: product.name,
    fromPrice: rm(fixedPrices[0]?.priceSen ?? 0),
    fromPriceSen: fixedPrices[0]?.priceSen ?? 0,
    dailyRate,
    priceRows: [
      ...fixedPrices.map((entry) => ({
        label: `${entry.days.toString()} hari`,
        price: rm(entry.priceSen),
      })),
      { label: `${longFrom.toString()}–${maxDays.toString()} hari`, price: `${dailyRate} sehari` },
    ],
    addOnCodes: product.addOnCodes,
  };
}

export const cameras = settings.products.items.filter((item) => item.active).map(cameraFacts);

function camera(id: string): CameraFacts {
  const found = cameras.find((item) => item.id === id);
  if (!found) throw new Error(`camera ${id} is not in the settings`);
  return found;
}
export const pocket = camera("pocket-4p");
export const nikon = camera("nikon-z50ii");

/** The lowest one-day price of any camera: "mula RM49 sehari". */
export const fromPrice = rm(Math.min(...cameras.map((item) => item.fromPriceSen)));

/** v2.1: what the base price includes. */
export const basePackage = "Pakej Standard Combo + hard case";

/** v2.1: add-ons are charged per rental day. */
export const addOns = settings.addOns.items.filter((item) => item.active);
export function addOnPrice(item: { perDaySen: number }): string {
  return `${rm(item.perDaySen)}/hari`;
}
/** Items given free with an add-on, e.g. the magnetic filter base with a lens filter. */
export const filterBase =
  addOns.flatMap((item) => item.included).find((item) => item.code === "MAGNETIC_FILTER_BASE")
    ?.name ?? "";

export const locations = settings.meetupLocations.locations.filter((location) => location.active);
/** ADR-034: where the customer collects for free (our home) — only the town is published. */
export const selfLocation = locations.find((location) => location.kind === "self");
/** ADR-034: delivery to the customer's home, charged per trip. */
export const deliveryLocations = locations.filter((location) => location.kind === "delivery");
/** The towns we serve, without repeats: "Parit Buntar", "Nibong Tebal", … */
export const areas = [...new Set(locations.map((location) => location.area))];

export const cancellation = {
  fullAbove: settings.cancellation.fullRefundAboveHours,
  feeFrom: settings.cancellation.feeWindowFromHours,
  fee: rm(settings.cancellation.feeSen),
};

export const lateFee = {
  grace: settings.lateFee.graceMinutes,
  blockHours: settings.lateFee.blockHours,
  perBlock: rm(settings.lateFee.perBlockSen),
  /**
   * v2.1 §4, confirmed (ADR-032): capped per 24 hours at the one-day price of the booked
   * camera only, add-ons not included (ADR-033 for the Nikon).
   */
  cap: `kadar sewa sehari kamera yang disewa (${listBm(cameras.map((item) => `${item.name} ${item.fromPrice}`))})`,
};

export const policyVersions = settings.policyVersions;

export function whatsapp(message: string): string {
  return whatsappUrl(settings.businessInfo.whatsappE164, message);
}

export const whatsappGeneral = whatsapp(
  `Hai ${brand}, saya berminat untuk menyewa kamera. Boleh saya tahu tarikh yang masih kosong?`,
);

/** "Parit Buntar, Bandar Baharu dan Nibong Tebal" */
export function listBm(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} dan ${items.at(-1) ?? ""}`;
}

const DAY_NAMES = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];

/** "setiap hari, 21:00–22:00" — the handover slots, as configured. */
export const slotTimes = listBm(
  settings.handoverSlots.slots
    .filter((slot) => slot.active)
    .map((slot) => {
      const days =
        slot.daysOfWeek.length === 7
          ? "setiap hari"
          : [...slot.daysOfWeek]
              .sort()
              .map((day) => DAY_NAMES[day] ?? "")
              .join(", ");
      return `${days}, ${slot.startTime}–${slot.endTime}`;
    }),
);

/** The first active handover slot as "21:00–22:00", and whether it runs every day. */
const firstSlot = settings.handoverSlots.slots.find((slot) => slot.active);
export const handoverWindow = firstSlot ? `${firstSlot.startTime}–${firstSlot.endTime}` : "";
export const handoverEveryDay = firstSlot?.daysOfWeek.length === 7;
