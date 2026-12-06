import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../../../packages/shared/src/index.ts";

/**
 * Business update v2.1 §10: the old prices and the old WhatsApp numbers must not come
 * back anywhere in the repository. The v2.1 document itself names them (it says what to
 * remove), so it is the one file excluded.
 */
const ROOT = resolve(import.meta.dirname, "../../..");
const EXCLUDED = new Set(["docs/BUSINESS_UPDATE_v2.1.md", "apps/web/test/legacyValues.test.ts"]);
const TEXT = /\.(ts|md|html|css|sql|toml|json|yml|yaml|svg|txt)$/;

function trackedTextFiles(): string[] {
  return execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" })
    .split("\n")
    .filter((file) => TEXT.test(file) && !EXCLUDED.has(file) && !file.endsWith("pnpm-lock.yaml"));
}

/** Old numbers in any spelling: 017-491 3169, +60174913169, 011-1449 4833… */
const OLD_PHONES = ["174913169", "1114494833"];
/** Old prices, in sen and in ringgit. 12000 and 5000 are left out: they are also real
 * values today (RM120 replacement value, 5000mAh), so the settings test below covers them. */
const OLD_PRICES = /\b(6900|17000)\b|\bRM(69|170)\b|RM50 ?(sehari|\/hari)/;

describe("no legacy business values (v2.1)", () => {
  const files = trackedTextFiles();

  it("finds the repository's files", () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it("has no old WhatsApp numbers", () => {
    const hits = files.filter((file) => {
      const digits = readFileSync(resolve(ROOT, file), "utf8").replace(/[\s\-().+]/g, "");
      return OLD_PHONES.some((phone) => digits.includes(phone));
    });
    expect(hits).toEqual([]);
  });

  it("has no old prices", () => {
    const hits = files.filter((file) => OLD_PRICES.test(readFileSync(resolve(ROOT, file), "utf8")));
    expect(hits).toEqual([]);
  });

  it("seeds the v2.1 prices, add-ons and WhatsApp number", () => {
    expect(DEFAULT_SETTINGS.products.items[0]?.pricing).toEqual({
      fixedPrices: [
        { days: 1, priceSen: 4900 },
        { days: 2, priceSen: 8000 },
        { days: 3, priceSen: 11000 },
      ],
      dailyRateSen: 3500,
    });
    expect(DEFAULT_SETTINGS.addOns.items.map((item) => [item.code, item.perDaySen])).toEqual([
      ["VLOG_COMBO", 1000],
      ["LENS_FILTER", 500],
    ]);
    expect(DEFAULT_SETTINGS.businessInfo.whatsappE164).toBe("+601113024833");
  });
});
