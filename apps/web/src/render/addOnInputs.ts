import { addOnPrice, addOns } from "../content/facts";
import { addOnDetails } from "../content/site";
import type { SafeHtml } from "./html";
import { html } from "./html";

/**
 * Add-on checkboxes, shared by the landing-page calculator and the booking form
 * (business update v2.1: priced per day; lens filter = choose CPL, VND or both, one price).
 * An add-on without options is `name="addon" value="CODE"`; an option is
 * `name="addon-option" value="CODE:OPTION"`. src/addOnForm.ts reads them back. Each add-on
 * sits in a `[data-addon]` wrapper so scripts can hide those that do not fit the camera.
 */
export function addOnInputs(options: { details: boolean }): SafeHtml {
  return html`${addOns.map((item) => {
    const detail = options.details ? addOnDetails[item.code] : undefined;
    if (item.options.length === 0) {
      return html`<div class="addon" data-addon="${item.code}">
        <label class="check">
          <input type="checkbox" name="addon" value="${item.code}" />
          <span>${item.name} <strong>(+${addOnPrice(item)})</strong></span>
        </label>
        ${detail ? html`<p class="muted small addon__detail">${detail}</p>` : null}
      </div>`;
    }
    return html`<div
      class="addon addon__group"
      data-addon="${item.code}"
      role="group"
      aria-label="${item.name}"
    >
      <p class="addon__title">
        ${item.name} <strong>(+${addOnPrice(item)})</strong>
        <span class="muted small">— pilih satu atau kedua-dua, harga sama</span>
      </p>
      ${item.options.map(
        (option) =>
          html`<label class="check">
            <input type="checkbox" name="addon-option" value="${item.code}:${option.code}" />
            <span>${option.name}</span>
          </label>`,
      )}
      ${detail ? html`<p class="muted small addon__detail">${detail}</p>` : null}
    </div>`;
  })}`;
}
