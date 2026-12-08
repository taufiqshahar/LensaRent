import {
  brand,
  cameras,
  cancellation,
  deposit,
  fromPrice,
  listBm,
  locations,
  maxDays,
  minLeadHours,
  rm,
  whatsappGeneral,
} from "../content/facts";
import { handoverHelp } from "../content/site";
import { addOnInputs } from "../render/addOnInputs";
import type { SafeHtml } from "../render/html";
import { html } from "../render/html";
import type { BuildContext, Page } from "../render/layout";

/**
 * /tempah (the booking form) and /tempahan (a booking's status). Both pages are static
 * shells; src/booking.ts and src/status.ts fill them from the API. Locations and add-ons
 * come from the settings at build time; handover slots are fetched at run time because
 * the admin can change them without a deploy.
 */

function error(id: string): SafeHtml {
  return html`<p class="field__error" id="${id}-error" hidden></p>`;
}

function locationSelect(id: string, label: string): SafeHtml {
  return html`<div class="field">
    <label for="${id}">${label}</label>
    <select id="${id}" name="${id}" required aria-describedby="${id}-error">
      ${locations.map(
        (location) =>
          html`<option value="${location.id}">
            ${location.name} (${location.feeSen > 0 ? `+${rm(location.feeSen)}` : "percuma"})
          </option>`,
      )}
    </select>
    ${error(id)}
  </div>`;
}

function slotSelect(kind: "pickup" | "return", label: string): SafeHtml {
  return html`<div class="field">
    <label for="${kind}SlotId">${label}</label>
    <select id="${kind}SlotId" name="${kind}SlotId" required aria-describedby="${kind}SlotId-error">
      <option value="">Pilih tarikh dahulu</option>
    </select>
    ${error(`${kind}SlotId`)}
  </div>`;
}

function step(index: string, title: string, children: SafeHtml): SafeHtml {
  return html`<fieldset class="booking__step">
    <legend><span class="booking__step-index">${index}</span> ${title}</legend>
    ${children}
  </fieldset>`;
}

function bookingForm(context: BuildContext): SafeHtml {
  return html`<section class="section booking-page">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="kicker">Booking online</p>
          <h1>Pilih tarikh, <span class="display-italic">check total, bayar.</span></h1>
        </div>
        <p>
          ${listBm(cameras.map((item) => item.name))}, mula ${fromPrice}/hari. Satu tempahan, satu
          kamera. Book sekurang-kurangnya ${minLeadHours} jam awal, paling lama ${maxDays} hari.
          Total penuh ditunjuk sebelum anda bayar.
        </p>
      </div>
      <div class="card notice" id="booking-closed" hidden role="status">
        <p>
          Tempahan dalam talian belum dibuka. Sila
          <a href="${whatsappGeneral}">WhatsApp kami</a> untuk menempah.
        </p>
      </div>
      <form
        class="booking-layout"
        id="booking-form"
        novalidate
        hidden
        data-sitekey="${context.turnstileSiteKey}"
      >
        <div class="booking-main">
          ${step(
            "1",
            "Pilih kamera",
            html`<div class="camera-choice" id="productId">
                ${cameras.map(
                  (item, index) =>
                    html`<label class="camera-option">
                      <input
                        type="radio"
                        name="productId"
                        value="${item.id}"
                        ${index === 0 ? html`checked` : null}
                      />
                      <span class="camera-option__name">${item.name}</span>
                      <span class="camera-option__price">mula ${item.fromPrice}/hari</span>
                    </label>`,
                )}
              </div>
              ${error("productId")}`,
          )}
          ${step(
            "2",
            "Pilih tarikh",
            html`<div id="calendar"></div>
              <p class="muted small" id="calendar-hint" aria-live="polite">
                Pilih tarikh ambil, kemudian tarikh pulang. Tarikh yang penuh dikelabukan.
              </p>
              <input type="hidden" id="pickupDate" name="pickupDate" />
              ${error("pickupDate")}
              <input type="hidden" id="returnDate" name="returnDate" />
              ${error("returnDate")}`,
          )}
          ${step(
            "3",
            "Masa & lokasi serahan",
            html`<div class="booking__pair">
                <div>
                  ${slotSelect("pickup", "Masa ambil")}
                  ${locationSelect("pickupLocationId", "Ambil kamera di")}
                </div>
                <div>
                  ${slotSelect("return", "Masa pulang")}
                  ${locationSelect("returnLocationId", "Pulang kamera di")}
                </div>
              </div>
              <p class="muted small">${handoverHelp}</p>`,
          )}
          ${step(
            "4",
            "Add-on (dicaj setiap hari)",
            html`<p class="muted small" id="addons-none" hidden>
                Tiada add-on untuk kamera ini buat masa ini.
              </p>
              <div id="addons">${addOnInputs({ details: true })}</div>
              ${error("addOns")}`,
          )}
          ${step(
            "5",
            "Maklumat anda",
            html`<div class="field">
                <label for="name">Nama penuh</label>
                <input
                  id="name"
                  name="name"
                  autocomplete="name"
                  required
                  minlength="2"
                  maxlength="80"
                  aria-describedby="name-error"
                />
                ${error("name")}
              </div>
              <div class="booking__pair">
                <div class="field">
                  <label for="phone">No. telefon bimbit (WhatsApp)</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputmode="tel"
                    autocomplete="tel"
                    placeholder="012-345 6789"
                    required
                    maxlength="20"
                    aria-describedby="phone-error"
                  />
                  ${error("phone")}
                </div>
                <div class="field">
                  <label for="email">Emel (untuk resit)</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autocomplete="email"
                    required
                    maxlength="254"
                    aria-describedby="email-error"
                  />
                  ${error("email")}
                </div>
              </div>
              <div class="field">
                <label class="check">
                  <input
                    id="consent"
                    name="consent"
                    type="checkbox"
                    required
                    aria-describedby="consent-error"
                  />
                  <span
                    >Saya telah membaca dan bersetuju dengan
                    <a href="/terma" target="_blank">terma &amp; syarat</a>,
                    <a href="/polisi" target="_blank">polisi sewaan</a> (termasuk bayaran balik
                    penuh jika dibatalkan lebih ${cancellation.fullAbove} jam sebelum ambil) dan
                    <a href="/privasi" target="_blank">notis privasi</a> ${brand}.</span
                  >
                </label>
                ${error("consent")}
              </div>`,
          )}
        </div>

        <aside class="booking-summary card" aria-labelledby="summary-title">
          <h2 id="summary-title">Ringkasan</h2>
          <p class="booking-summary__package" data-out="camera">${cameras[0]?.name ?? ""}</p>
          <dl class="booking-summary__dates">
            <div>
              <dt>Ambil</dt>
              <dd data-out="pickup">—</dd>
            </div>
            <div>
              <dt>Pulang</dt>
              <dd data-out="return">—</dd>
            </div>
          </dl>
          <p class="muted small" id="quote-status" aria-live="polite">
            Pilih tarikh untuk melihat harga.
          </p>
          <dl class="calculator__result" id="quote-lines" hidden>
            <div>
              <dt>Sewa <span data-out="days"></span></dt>
              <dd data-out="rental"></dd>
            </div>
            <div>
              <dt>Add-on</dt>
              <dd data-out="addons"></dd>
            </div>
            <div>
              <dt>Caj hantar/ambil</dt>
              <dd data-out="meetup"></dd>
            </div>
            <div>
              <dt>Deposit (dipulangkan)</dt>
              <dd data-out="deposit"></dd>
            </div>
            <div class="calculator__total">
              <dt>Jumlah dibayar</dt>
              <dd data-out="total"></dd>
            </div>
          </dl>
          <div class="turnstile" id="turnstile"></div>
          ${error("turnstileToken")}
          <button class="button button--block button--large" type="submit">Book &amp; bayar</button>
          <p class="form-status" id="booking-status" role="status" aria-live="polite"></p>
          <p class="muted small" id="payment-note">
            Selepas anda tekan butang ini, tarikh dikunci untuk anda sementara dan anda dibawa ke
            halaman bayaran CHIP (FPX, kad atau e-dompet). Jika bayaran tidak selesai, tarikh
            dilepaskan secara automatik. Deposit ${deposit} dipulangkan selepas pemeriksaan.
          </p>
        </aside>
      </form>
      <noscript>
        <p>
          Borang tempahan memerlukan JavaScript. Anda juga boleh
          <a href="${whatsappGeneral}">WhatsApp kami</a>.
        </p>
      </noscript>
    </div>
  </section>`;
}

export const bookingPage: Page = {
  entry: "tempah",
  path: "/tempah",
  title: "Tempah",
  description: `Book DJI Osmo Pocket 4P atau Nikon Z50 II online dengan ${brand}: pilih kamera, tarikh, slot dan bayar.`,
  script: "/src/booking.ts",
  body: bookingForm,
};

export const statusPage: Page = {
  entry: "tempahan",
  path: "/tempahan",
  title: "Status tempahan",
  description: `Status tempahan ${brand} anda.`,
  noindex: true,
  hidden: true,
  script: "/src/status.ts",
  body: () =>
    html`<section class="section">
      <div class="container narrow">
        <h1>Status tempahan</h1>
        <div id="status-app" aria-live="polite">
          <p class="muted">Memuatkan…</p>
        </div>
        <noscript><p>Halaman ini memerlukan JavaScript.</p></noscript>
        <p class="muted small">Ada soalan? <a href="${whatsappGeneral}">WhatsApp kami</a>.</p>
      </div>
    </section>`,
};
