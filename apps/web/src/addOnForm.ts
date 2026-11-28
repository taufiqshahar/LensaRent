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
