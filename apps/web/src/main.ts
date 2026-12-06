import { DEFAULT_SETTINGS } from "@lensarent/shared/defaultSettings";
import { formatRM } from "@lensarent/shared/money";
import { addOnsForProduct, findProduct, quote } from "@lensarent/shared/pricing";
import { mytDateString } from "@lensarent/shared/time";
import { offerAddOnsFor, readAddOns } from "./addOnForm";
import type { ApiError } from "./dom";
import { NETWORK_ERROR, apiError, byId } from "./dom";
import { loadTurnstile } from "./turnstile";

/**
 * Landing page behaviour: the price calculator and the interest form. The page is fully
 * readable without this script; only the two interactive pieces need it.
 */

function rm(sen: number): string {
  return formatRM(sen).replace(/\.00$/, "");
}

// ── Price calculator ─────────────────────────────────────────────────────────────────────
// Uses the same quote() and the same settings as the server, so the estimate matches.

function setupCalculator(): void {
  const form = byId("kalkulator", HTMLFormElement);
  if (!form) return;
  const out = (name: string) => form.querySelector<HTMLElement>(`[data-out="${name}"]`);

  const addOnFieldset = form.querySelector<HTMLFieldSetElement>("fieldset");
  const book = form.querySelector<HTMLAnchorElement>('[data-out="book"]');

  const update = () => {
    const data = new FormData(form);
    const product =
      findProduct(DEFAULT_SETTINGS.products, text(data, "product")) ??
      DEFAULT_SETTINGS.products.items[0];
    if (!product) return;
    const addOns = addOnsForProduct(DEFAULT_SETTINGS.addOns, product);
    if (addOnFieldset) addOnFieldset.hidden = offerAddOnsFor(form, product.addOnCodes) === 0;
    if (book) book.href = `/tempah?kamera=${encodeURIComponent(product.id)}`;
    const result = quote(
      {
        rentalDays: Number(data.get("days")),
        // A lens filter ticked without a lens is ignored until a lens is chosen.
        addOns: readAddOns(new FormData(form)).filter((item) => {
          const definition = addOns.items.find((addOn) => addOn.code === item.code);
          return (
            definition !== undefined && (definition.options.length === 0 || item.options.length > 0)
          );
        }),
        pickupLocationId: DEFAULT_SETTINGS.meetupLocations.locations[0]?.id ?? "",
        returnLocationId: DEFAULT_SETTINGS.meetupLocations.locations[0]?.id ?? "",
        customerTier: "new",
      },
      { ...DEFAULT_SETTINGS, pricing: product.pricing, addOns },
    );
    const { rentalSen, addOnsSen, meetupSen, depositSen, totalPayableSen } = result.breakdown;
    const set = (name: string, sen: number) => {
      const node = out(name);
      if (node) node.textContent = rm(sen);
    };
    set("rental", rentalSen);
    set("addons", addOnsSen);
    set("charges", rentalSen + addOnsSen + meetupSen);
    set("deposit", depositSen);
    set("total", totalPayableSen);
  };

  form.addEventListener("change", update);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
  });
  update();
}

// ── Interest form ────────────────────────────────────────────────────────────────────────

function text(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

const FIELDS = ["name", "phone", "desiredDate", "usage", "source", "consent", "turnstileToken"];

function setupLeadForm(): void {
  const form = byId("lead-form", HTMLFormElement);
  const status = byId("lead-status", HTMLElement);
  const container = byId("turnstile", HTMLElement);
  if (!form || !status || !container) return;
  const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');

  const date = byId("desiredDate", HTMLInputElement);
  if (date) date.min = mytDateString(new Date());

  let token = "";
  let widgetId: string | undefined;

  const showErrors = (fields: Record<string, string>) => {
    let first: HTMLElement | null = null;
    for (const field of FIELDS) {
      const message = fields[field];
      const node = byId(`${field}-error`, HTMLElement);
      const input = byId(field, HTMLElement);
      if (node) {
        node.textContent = message ?? "";
        node.hidden = !message;
      }
      input?.setAttribute("aria-invalid", message ? "true" : "false");
      if (message && !first) first = input;
    }
    first?.focus();
  };

  const setStatus = (message: string, kind: "ok" | "error" | "") => {
    status.textContent = message;
    status.dataset.kind = kind;
  };

  const startTurnstile = () => {
    if (widgetId !== undefined) return;
    widgetId = "pending";
    loadTurnstile()
      .then((turnstile) => {
        widgetId = turnstile.render(container, {
          sitekey: form.dataset.sitekey,
          action: "lead",
          language: "ms",
          callback: (value: string) => {
            token = value;
          },
          "expired-callback": () => {
            token = "";
          },
          "error-callback": () => {
            token = "";
          },
        });
      })
      .catch(() => {
        widgetId = undefined;
        setStatus(
          "Pengesahan keselamatan tidak dapat dimuatkan. Sila muat semula halaman.",
          "error",
        );
      });
  };
  form.addEventListener("focusin", startTurnstile, { once: true });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    startTurnstile();
    const data = new FormData(form);
    const body = {
      name: text(data, "name"),
      phone: text(data, "phone"),
      desiredDate: text(data, "desiredDate"),
      usage: text(data, "usage"),
      source: text(data, "source"),
      consent: data.get("consent") === "on",
      turnstileToken: token,
    };
    if (!token) {
      showErrors({ turnstileToken: "Sila tunggu pengesahan keselamatan selesai." });
      return;
    }

    if (submit) submit.disabled = true;
    setStatus("Menghantar…", "");
    void fetch("/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
      .then(async (response): Promise<ApiError | null> => (response.ok ? null : apiError(response)))
      .catch((): ApiError => NETWORK_ERROR)
      .then((error) => {
        if (submit) submit.disabled = false;
        if (!error) {
          form.reset();
          showErrors({});
          setStatus(
            "Terima kasih! Kami akan menghubungi anda melalui WhatsApp secepat mungkin.",
            "ok",
          );
        } else {
          showErrors(error.fields ?? {});
          setStatus(error.message, "error");
        }
        // Tokens are single-use: get a fresh one for the next attempt.
        token = "";
        if (widgetId && widgetId !== "pending") window.turnstile?.reset(widgetId);
      });
  });
}

// ── Phone booking bar ────────────────────────────────────────────────────────────────────
// Shown once the hero's own buttons have scrolled away; hidden again over the final call to
// action and the interest form, where it would only cover what the visitor is reading.

function setupStickyCta(): void {
  const bar = byId("sticky-cta", HTMLElement);
  const hero = document.querySelector(".hero");
  if (!bar || !hero || !("IntersectionObserver" in window)) return;
  const covering = new Set<Element>();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) covering.add(entry.target);
      else covering.delete(entry.target);
    }
    bar.dataset.hidden = covering.size > 0 ? "true" : "false";
  });
  for (const element of [hero, document.querySelector(".finale"), byId("semak", HTMLElement)]) {
    if (element) observer.observe(element);
  }
}

setupCalculator();
setupLeadForm();
setupStickyCta();
