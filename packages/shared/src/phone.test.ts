import { describe, expect, it } from "vitest";
import { e164Digits, formatMyMobile, normalizeMyMobile, whatsappUrl } from "./phone";

describe("normalizeMyMobile", () => {
  it.each([
    ["012-345 6789", "+60123456789"],
    ["0123456789", "+60123456789"],
    ["+60 12 345 6789", "+60123456789"],
    ["60123456789", "+60123456789"],
    ["(012) 345.6789", "+60123456789"],
    ["011-1234 5678", "+601112345678"],
    ["  +601112345678 ", "+601112345678"],
  ])("normalises %s", (input, expected) => {
    expect(normalizeMyMobile(input)).toBe(expected);
  });

  it.each([
    ["a landline", "04-5931234"],
    ["a landline in E.164", "+6045931234"],
    ["a Singapore number", "+6591234567"],
    ["too short", "012-345 678"],
    ["too long", "011-1234 56789"],
    ["letters", "017-ABC 3169"],
    ["a plus sign in the middle", "60+123456789"],
    ["no country or trunk prefix", "123456789"],
    ["empty", ""],
  ])("rejects %s", (_label, input) => {
    expect(normalizeMyMobile(input)).toBeNull();
  });
});

describe("formatting and links", () => {
  it("formats for display", () => {
    expect(formatMyMobile("+60123456789")).toBe("012-345 6789");
    expect(formatMyMobile("+601112345678")).toBe("011-1234 5678");
    expect(formatMyMobile("+6591234567")).toBe("+6591234567");
  });

  it("builds a wa.me link with an encoded message", () => {
    expect(e164Digits("+60123456789")).toBe("60123456789");
    expect(whatsappUrl("+60123456789", "Hai, saya nak sewa & tanya harga?")).toBe(
      "https://wa.me/60123456789?text=Hai%2C%20saya%20nak%20sewa%20%26%20tanya%20harga%3F",
    );
  });
});
