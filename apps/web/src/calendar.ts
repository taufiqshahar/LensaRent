import { addDays, dayOfWeek, mytDateTime } from "@lensarent/shared/time";
import { el } from "./dom";

/**
 * Date-range calendar for /tempah. Native date inputs cannot disable individual days, so
 * this shows only what can really be booked: days with a handover slot, far enough ahead,
 * inside the booking horizon, and not already full. The server re-checks everything.
 *
 * Accessible by design: every day is a <button> with a full spoken label; unavailable days
 * are disabled; the chosen days carry aria-pressed. Browser code; no dependencies.
 */
const MONTHS = [
  "Januari",
  "Februari",
  "Mac",
  "April",
  "Mei",
  "Jun",
  "Julai",
  "Ogos",
  "September",
  "Oktober",
  "November",
  "Disember",
];
const WEEKDAYS = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
/** Columns start on Monday. */
const COLUMNS = [1, 2, 3, 4, 5, 6, 0];

export interface CalendarOptions {
  today: string;
  /** Last day a rental may start. */
  lastPickup: string;
  maxRentalDays: number;
  minLeadHours: number;
  /** Earliest slot start ("21:00") offered for pickup / return on a date, or null if none. */
  pickupStart(date: string): string | null;
  returnOffered(date: string): boolean;
  /** Fetches the days with no free unit between two dates (inclusive). */
  loadUnavailable(from: string, to: string): Promise<readonly string[]>;
  onChange(range: { pickup: string | null; ret: string | null }): void;
}

export interface Calendar {
  element: HTMLElement;
  /** Re-fetches availability (e.g. after the server said a day was just taken). */
  refresh(): void;
}

function monthOf(date: string): string {
  return date.slice(0, 7);
}

function shiftMonth(month: string, by: number): string {
  const [y = 0, m = 1] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + by;
  return `${Math.floor(index / 12).toString()}-${((index % 12) + 1).toString().padStart(2, "0")}`;
}

function spoken(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${WEEKDAYS[dayOfWeek(date)] ?? ""} ${String(d)} ${MONTHS[(m ?? 1) - 1] ?? ""} ${String(y)}`;
}

export function createCalendar(options: CalendarOptions): Calendar {
  const unavailable = new Set<string>();
  const loadedMonths = new Set<string>();
  let month = monthOf(options.today);
  let pickup: string | null = null;
  let ret: string | null = null;

  const title = el("p", { class: "calendar__title", "aria-live": "polite" });
  const prev = el(
    "button",
    { type: "button", class: "calendar__nav", "aria-label": "Bulan sebelumnya" },
    "‹",
  );
  const next = el(
    "button",
    { type: "button", class: "calendar__nav", "aria-label": "Bulan seterusnya" },
    "›",
  );
  const grid = el("div", { class: "calendar__grid", role: "group", "aria-label": "Tarikh" });
  const element = el(
    "div",
    { class: "calendar" },
    el("div", { class: "calendar__head" }, prev, title, next),
    el(
      "div",
      { class: "calendar__weekdays", "aria-hidden": "true" },
      ...COLUMNS.map((day) => el("span", {}, (WEEKDAYS[day] ?? "").slice(0, 2))),
    ),
    grid,
  );

  const earliestPickup = (): string => {
    const now = Date.now();
    for (let day = options.today; day <= options.lastPickup; day = addDays(day, 1)) {
      const start = options.pickupStart(day);
      if (start && mytDateTime(day, start).getTime() - now >= options.minLeadHours * 3_600_000) {
        return day;
      }
    }
    return addDays(options.lastPickup, 1);
  };

  /** Can the rental run from `from` to `to` without crossing a full day? */
  const rangeFree = (from: string, to: string): boolean => {
    for (let day = from; day <= to; day = addDays(day, 1)) if (unavailable.has(day)) return false;
    return true;
  };

  const state = (date: string, earliest: string): { enabled: boolean; note: string } => {
    if (unavailable.has(date)) return { enabled: false, note: "penuh" };
    if (pickup && !ret && date > pickup) {
      const ok =
        date <= addDays(pickup, options.maxRentalDays) &&
        options.returnOffered(date) &&
        rangeFree(pickup, date);
      return {
        enabled: ok,
        note: ok ? "boleh dipilih sebagai tarikh pulang" : "tidak boleh dipilih",
      };
    }
    const ok = date >= earliest && date <= options.lastPickup && options.pickupStart(date) !== null;
    return { enabled: ok, note: ok ? "kosong" : "tidak tersedia" };
  };

  const render = () => {
    const [y = 0, m = 1] = month.split("-").map(Number);
    title.textContent = `${MONTHS[m - 1] ?? ""} ${String(y)}`;
    prev.disabled = month <= monthOf(options.today);
    next.disabled = month >= monthOf(addDays(options.lastPickup, options.maxRentalDays));
    const first = `${month}-01`;
    const lead = COLUMNS.indexOf(dayOfWeek(first));
    const earliest = earliestPickup();
    const cells: HTMLElement[] = Array.from({ length: lead }, () =>
      el("span", { class: "calendar__blank", "aria-hidden": "true" }),
    );
    for (let day = first; monthOf(day) === month; day = addDays(day, 1)) {
      const { enabled, note } = state(day, earliest);
      const chosen = day === pickup || day === ret;
      const inRange = pickup !== null && ret !== null && day > pickup && day < ret;
      const role = day === pickup ? ", tarikh ambil" : day === ret ? ", tarikh pulang" : "";
      const button = el(
        "button",
        {
          type: "button",
          class: `calendar__day${inRange ? " is-range" : ""}${unavailable.has(day) ? " is-full" : ""}`,
          "data-date": day,
          "aria-pressed": chosen ? "true" : "false",
          "aria-label": `${spoken(day)}, ${note}${role}`,
          disabled: !enabled && !chosen,
        },
        String(Number(day.slice(8))),
      );
      cells.push(button);
    }
    grid.replaceChildren(...cells);
  };

  const load = (target: string) => {
    if (loadedMonths.has(target)) return;
    loadedMonths.add(target);
    const from = `${target}-01`;
    const to = addDays(`${shiftMonth(target, 1)}-01`, -1);
    void options.loadUnavailable(from, to).then((days) => {
      for (const day of days) unavailable.add(day);
      // A chosen range that just became impossible is cleared rather than kept silently.
      if (pickup && ret && !rangeFree(pickup, ret)) {
        ret = null;
        options.onChange({ pickup, ret });
      }
      render();
    });
  };

  const go = (by: number) => {
    month = shiftMonth(month, by);
    load(month);
    load(shiftMonth(month, 1));
    render();
  };

  prev.addEventListener("click", () => {
    go(-1);
  });
  next.addEventListener("click", () => {
    go(1);
  });
  grid.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement) || target.disabled) return;
    const date = target.dataset.date ?? "";
    if (pickup && !ret && date > pickup) ret = date;
    else {
      pickup = date;
      ret = null;
    }
    options.onChange({ pickup, ret });
    render();
    grid.querySelector<HTMLButtonElement>(`[data-date="${date}"]`)?.focus();
  });

  load(month);
  load(shiftMonth(month, 1));
  render();
  return {
    element,
    refresh() {
      unavailable.clear();
      loadedMonths.clear();
      load(month);
      load(shiftMonth(month, 1));
    },
  };
}
