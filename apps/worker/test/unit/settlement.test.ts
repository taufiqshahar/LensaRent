import { describe, expect, it } from "vitest";
import { addOnEntries } from "../../src/lib/settlement";

const line = (code: string, totalSen: number, options: string[] = []) => ({
  code,
  name: code,
  options: options.map((option) => ({ code: option, name: option })),
  perDaySen: totalSen / 2,
  days: 2,
  totalSen,
});

describe("addOnEntries", () => {
  it("writes one entry per add-on, naming its options and days", () => {
    const add_ons = JSON.stringify({
      lines: [line("VLOG_COMBO", 2000), line("LENS_FILTER", 1000, ["CPL"])],
    });
    expect(addOnEntries({ add_ons, add_ons_sen: 3000 })).toEqual([
      { amountSen: 2000, note: "VLOG_COMBO, 2 hari" },
      { amountSen: 1000, note: "LENS_FILTER CPL, 2 hari" },
    ]);
  });

  it("writes nothing when there are no add-ons", () => {
    expect(addOnEntries({ add_ons: "[]", add_ons_sen: 0 })).toEqual([]);
  });

  it("falls back to one entry for the total when the snapshot does not add up", () => {
    expect(addOnEntries({ add_ons: "[]", add_ons_sen: 500 })).toEqual([
      { amountSen: 500, note: "" },
    ]);
    const add_ons = JSON.stringify({ lines: [line("VLOG_COMBO", 2000)] });
    expect(addOnEntries({ add_ons, add_ons_sen: 2500 })).toEqual([{ amountSen: 2500, note: "" }]);
  });
});
