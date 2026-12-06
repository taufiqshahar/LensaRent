/**
 * Reads the add-on checkboxes rendered by render/addOnInputs.ts into the API's shape:
 * `[{ code }, { code, options: [...] }]`. Browser code; no dependencies.
 */
export interface ChosenAddOn {
  code: string;
  options: string[];
}

export function readAddOns(data: FormData): ChosenAddOn[] {
  const chosen: ChosenAddOn[] = [];
  for (const value of data.getAll("addon")) {
    if (typeof value === "string") chosen.push({ code: value, options: [] });
  }
  for (const value of data.getAll("addon-option")) {
    if (typeof value !== "string") continue;
    const [code = "", option = ""] = value.split(":");
    const existing = chosen.find((item) => item.code === code);
    if (existing) existing.options.push(option);
    else chosen.push({ code, options: [option] });
  }
  return chosen;
}

/**
 * Shows only the add-ons that fit the chosen camera (ADR-033). Hidden ones are unticked and
 * disabled, so they are never sent. Returns how many add-ons remain offered.
 */
export function offerAddOnsFor(root: ParentNode, codes: readonly string[]): number {
  let offered = 0;
  for (const wrapper of root.querySelectorAll<HTMLElement>("[data-addon]")) {
    const fits = codes.includes(wrapper.dataset.addon ?? "");
    wrapper.hidden = !fits;
    for (const input of wrapper.querySelectorAll<HTMLInputElement>("input")) {
      input.disabled = !fits;
      if (!fits) input.checked = false;
    }
    if (fits) offered += 1;
  }
  return offered;
}
