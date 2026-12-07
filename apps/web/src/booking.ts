import { formatRM } from "@lensarent/shared/money";
import type { HandoverSlot } from "@lensarent/shared/slots";
import { slotsOn } from "@lensarent/shared/slots";
import { addDays, formatMytDate } from "@lensarent/shared/time";
import type { ApiError } from "./dom";
import { NETWORK_ERROR, apiError, byId, el } from "./dom";
import { offerAddOnsFor, readAddOns } from "./addOnForm";
import { rememberBooking } from "./bookingStore";
import { createCalendar } from "./calendar";
import { turnstileWidget } from "./turnstile";

/**
 * /tempah — the booking form. The server decides everything that matters (slots, price,
 * availability); this script only collects choices, shows the server's quote, and hands
 * the customer to CHIP's checkout.
 */
interface Config {
  bookingOpen: boolean;
  today: string;
  maxDaysAhead: number;
  minLeadHours: number;
  maxRentalDays: number;
  holdMinutes: number;
  slots: HandoverSlot[];
  products: { id: string; name: string; addOnCodes: string[]; bookable: boolean }[];
}

interface Quote {
  available: boolean;
  rentalDays: number;
  breakdown: {
    rentalSen: number;
    addOnsSen: number;
    meetupSen: number;
    depositSen: number;
    totalPayableSen: number;
  };
}

const FIELDS = [
  "productId",
  "pickupDate",
  "pickupSlotId",
  "pickupLocationId",
  "returnDate",
  "returnSlotId",
  "returnLocationId",
  "addOns",
  "name",
  "phone",
  "email",
  "consent",
  "turnstileToken",
] as const;

function rm(sen: number): string {
  return formatRM(sen).replace(/\.00$/, "");
}

function value(form: HTMLFormElement, name: string): string {
  const field = new FormData(form).get(name);
  return typeof field === "string" ? field : "";
}

async function postJson(path: string, body: unknown): Promise<Response | null> {
  try {
    return await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return null;
  }
}

function setup(config: Config): void {
  const form = byId("booking-form", HTMLFormElement);
  const status = byId("booking-status", HTMLElement);
  const container = byId("turnstile", HTMLElement);
  const quoteStatus = byId("quote-status", HTMLElement);
  const quoteLines = byId("quote-lines", HTMLElement);
  if (!form || !status || !container || !quoteStatus || !quoteLines) return;
  form.hidden = false;
  const note = byId("payment-note", HTMLElement);
  if (note) {
    note.textContent = `Selepas anda tekan butang ini, tarikh dikunci untuk anda selama ${config.holdMinutes.toString()} minit dan anda dibawa ke halaman bayaran CHIP (FPX, kad atau e-dompet). Jika bayaran tidak selesai, tarikh dilepaskan secara automatik.`;
  }
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');

  const setStatus = (message: string, kind: "ok" | "error" | "") => {
    status.textContent = message;
    status.dataset.kind = kind;
  };
  const showErrors = (fields: Record<string, string>) => {
    let first: HTMLElement | null = null;
    for (const field of FIELDS) {
      const message = fields[field];
      const node = byId(`${field}-error`, HTMLElement);
      if (node) {
        node.textContent = message ?? "";
        node.hidden = !message;
      }
      const input = byId(field, HTMLElement);
      input?.setAttribute("aria-invalid", message ? "true" : "false");
      if (message && !first) first = input;
    }
    if (fields._form) setStatus(fields._form, "error");
    first?.focus();
  };

  // Slots depend on the day of the week; refill the list whenever a date changes. With a
  // single slot that day (the usual case) it is chosen for the customer.
  const fillSlots = (kind: "pickup" | "return", date: string) => {
    const select = byId(`${kind}SlotId`, HTMLSelectElement);
    if (!select) return;
    const previous = select.value;
    const offered = date === "" ? [] : slotsOn(config.slots, date, kind);
    const only = offered.length === 1 ? offered[0]?.id : undefined;
    select.replaceChildren(
      el(
        "option",
        { value: "" },
        date === "" ? "Pilih tarikh dahulu" : offered.length === 0 ? "Tiada slot" : "Pilih masa",
      ),
      ...offered.map((slot) =>
        el(
          "option",
          { value: slot.id, selected: slot.id === previous || slot.id === only },
          `${slot.label} (${slot.startTime}–${slot.endTime})`,
        ),
      ),
    );
  };

  const summary = (name: string, text: string) => {
    const node = form.querySelector<HTMLElement>(`[data-out="${name}"]`);
    if (node) node.textContent = text;
  };
  const hint = byId("calendar-hint", HTMLElement);
  const pickupInput = byId("pickupDate", HTMLInputElement);
  const returnInput = byId("returnDate", HTMLInputElement);

  // ADR-033: one camera per booking. Availability, add-ons and price follow the choice.
  const params = new URLSearchParams(window.location.search);
  const radios = [...form.querySelectorAll<HTMLInputElement>('input[name="productId"]')];
  for (const radio of radios) {
    const product = config.products.find((item) => item.id === radio.value);
    // A camera with no unit ready yet cannot be booked online.
    radio.disabled = !product?.bookable;
    radio.closest("label")?.classList.toggle("is-unavailable", !product?.bookable);
  }
  const wantedCamera = radios.find(
    (radio) => radio.value === params.get("kamera") && !radio.disabled,
  );
  const initial =
    wantedCamera ??
    radios.find((radio) => radio.checked && !radio.disabled) ??
    radios.find((radio) => !radio.disabled);
  if (initial) initial.checked = true;
  const productId = () => value(form, "productId");
  const applyProduct = () => {
    const product = config.products.find((item) => item.id === productId());
    const offered = offerAddOnsFor(form, product?.addOnCodes ?? []);
    const none = byId("addons-none", HTMLElement);
    if (none) none.hidden = offered > 0;
    summary("camera", product?.name ?? "—");
  };
  applyProduct();

  const calendarHost = byId("calendar", HTMLElement);
  const calendar = calendarHost
    ? createCalendar({
        today: config.today,
        lastPickup: addDays(config.today, config.maxDaysAhead),
        maxRentalDays: config.maxRentalDays,
        minLeadHours: config.minLeadHours,
        pickupStart: (date) => slotsOn(config.slots, date, "pickup")[0]?.startTime ?? null,
        returnOffered: (date) => slotsOn(config.slots, date, "return").length > 0,
        loadUnavailable: async (from, to) => {
          try {
            const query = new URLSearchParams({ product: productId(), from, to });
            const response = await fetch(`/api/availability?${query.toString()}`);
            if (!response.ok) return [];
            const body = (await response.json()) as { unavailable: string[] };
            return body.unavailable;
          } catch {
            return [];
          }
        },
        onChange: ({ pickup, ret }) => {
          if (pickupInput) pickupInput.value = pickup ?? "";
          if (returnInput) returnInput.value = ret ?? "";
          fillSlots("pickup", pickup ?? "");
          fillSlots("return", ret ?? "");
          summary("pickup", pickup ? formatMytDate(pickup) : "—");
          summary("return", ret ? formatMytDate(ret) : "—");
          if (hint) {
            hint.textContent = !pickup
              ? "Pilih tarikh ambil, kemudian tarikh pulang. Tarikh yang penuh dikelabukan."
              : !ret
                ? `Ambil ${formatMytDate(pickup)}. Sekarang pilih tarikh pulang (sehingga ${config.maxRentalDays.toString()} hari).`
                : `Ambil ${formatMytDate(pickup)}, pulang ${formatMytDate(ret)}. Tekan tarikh lain untuk menukar.`;
          }
          refreshQuote();
        },
      })
    : null;
  if (calendarHost && calendar) calendarHost.replaceChildren(calendar.element);

  // Arriving from a package on the landing page: ?addon=VLOG_COMBO or ?addon=LENS_FILTER.
  const wanted = params.get("addon");
  if (wanted) {
    const box = form.querySelector<HTMLInputElement>(
      `input[name="addon"][value="${CSS.escape(wanted)}"]:not(:disabled)`,
    );
    if (box) box.checked = true;
    const group = form.querySelector<HTMLElement>(`.addon__group[aria-label]`);
    if (!box && group && wanted === "LENS_FILTER") group.classList.add("is-wanted");
  }

  const period = () => ({
    productId: productId(),
    pickupDate: value(form, "pickupDate"),
    pickupSlotId: value(form, "pickupSlotId"),
    pickupLocationId: value(form, "pickupLocationId"),
    returnDate: value(form, "returnDate"),
    returnSlotId: value(form, "returnSlotId"),
    returnLocationId: value(form, "returnLocationId"),
    addOns: readAddOns(new FormData(form)),
  });

  // Ask the server for the price whenever the period changes; ignore stale answers.
  let quoteSeq = 0;
  const refreshQuote = () => {
    const current = period();
    if (!current.pickupSlotId || !current.returnSlotId) {
      quoteLines.hidden = true;
      quoteStatus.textContent = "Pilih tarikh untuk melihat harga.";
      return;
    }
    const seq = ++quoteSeq;
    quoteStatus.textContent = "Mengira…";
    void postJson("/api/quote", current).then(async (response) => {
      if (seq !== quoteSeq) return;
      if (!response?.ok) {
        const error = response ? await apiError(response) : NETWORK_ERROR;
        quoteLines.hidden = true;
        quoteStatus.textContent = Object.values(error.fields ?? {})[0] ?? error.message;
        return;
      }
      const quote = (await response.json()) as Quote;
      if (seq !== quoteSeq) return;
      const set = (name: string, sen: number) => {
        const node = quoteLines.querySelector<HTMLElement>(`[data-out="${name}"]`);
        if (node) node.textContent = rm(sen);
      };
      set("rental", quote.breakdown.rentalSen);
      summary("days", `(${quote.rentalDays.toString()} hari)`);
      set("addons", quote.breakdown.addOnsSen);
      set("meetup", quote.breakdown.meetupSen);
      set("deposit", quote.breakdown.depositSen);
      set("total", quote.breakdown.totalPayableSen);
      quoteLines.hidden = false;
      quoteStatus.textContent = quote.available
        ? `${quote.rentalDays.toString()} hari sewaan. Tarikh ini masih kosong.`
        : "Maaf, tarikh ini baru sahaja penuh. Sila pilih tarikh lain.";
      if (!quote.available) calendar?.refresh();
      quoteStatus.dataset.kind = quote.available ? "ok" : "error";
    });
  };

  form.addEventListener("change", (event) => {
    const target = event.target;
    // Dates come from the calendar; everything else (slot, location, add-ons) re-prices.
    if (target instanceof HTMLInputElement && target.type === "hidden") return;
    if (target instanceof HTMLInputElement && target.name === "productId") {
      applyProduct();
      calendar?.refresh();
    }
    refreshQuote();
  });

  const turnstile = turnstileWidget(container, form.dataset.sitekey ?? "", "booking", () => {
    setStatus("Pengesahan keselamatan tidak dapat dimuatkan. Sila muat semula halaman.", "error");
  });
  form.addEventListener(
    "focusin",
    () => {
      turnstile.start();
    },
    { once: true },
  );

  let submitting = false;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (submitting) return;
    if (!value(form, "pickupDate") || !value(form, "returnDate")) {
      showErrors({ pickupDate: "Sila pilih tarikh ambil dan tarikh pulang dalam kalendar." });
      byId("calendar", HTMLElement)?.scrollIntoView({ block: "center" });
      return;
    }
    turnstile.start();
    const token = turnstile.token();
    if (!token) {
      showErrors({ turnstileToken: "Sila tunggu pengesahan keselamatan selesai." });
      return;
    }
    const consent = byId("consent", HTMLInputElement)?.checked === true;
    const body = {
      ...period(),
      name: value(form, "name"),
      phone: value(form, "phone"),
      email: value(form, "email"),
      consent: { terms: consent, privacy: consent },
      turnstileToken: token,
    };
    submitting = true;
    if (submit) submit.disabled = true;
    setStatus("Menahan tarikh anda…", "");
    void postJson("/api/bookings/hold", body).then(async (response) => {
      turnstile.reset();
      if (response?.ok) {
        const hold = (await response.json()) as {
          refCode: string;
          lookupToken: string;
          checkoutUrl: string;
        };
        rememberBooking(hold.refCode, hold.lookupToken);
        setStatus(
          `Tarikh dikunci untuk anda (${hold.refCode}). Membawa anda ke halaman bayaran…`,
          "ok",
        );
        window.location.assign(hold.checkoutUrl);
        return;
      }
      submitting = false;
      if (submit) submit.disabled = false;
      const error: ApiError = response ? await apiError(response) : NETWORK_ERROR;
      showErrors(error.fields ?? {});
      setStatus(error.message, "error");
      if (error.code === "SLOT_UNAVAILABLE") {
        calendar?.refresh();
        refreshQuote();
      }
    });
  });
}

void fetch("/api/config")
  .then(async (response) => (response.ok ? ((await response.json()) as Config) : null))
  .catch(() => null)
  .then((config) => {
    if (config?.bookingOpen) setup(config);
    else {
      const closed = byId("booking-closed", HTMLElement);
      if (closed) closed.hidden = false;
    }
  });
