import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PHOTO_SLOTS } from "../src/content/media.ts";
import { pages } from "../src/pages/index.ts";
import { collectedDrafts } from "../src/render/drafts.ts";
import { escapeHtml, html, trusted } from "../src/render/html.ts";

// Prettier reformats templates tagged `html`; an alias keeps the expected markup exact.
const h = html;
import type { BuildContext } from "../src/render/layout.ts";
import { renderDocument } from "../src/render/layout.ts";

const staging: BuildContext = {
  mode: "staging",
  siteOrigin: undefined,
  turnstileSiteKey: "1x00000000000000000000AA",
};
const production: BuildContext = {
  mode: "production",
  siteOrigin: "https://lensarent.example",
  turnstileSiteKey: "0x4AAAAAAAreal",
};

describe("html templates", () => {
  it("escape every interpolated value", () => {
    const name = `<img src=x onerror="alert('x')">&`;
    expect(html`<p title="${name}">${name}</p>`.value).toBe(
      '<p title="&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;">&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;&amp;</p>',
    );
  });

  it("nest templates and lists without double escaping", () => {
    const items = ["a<b", "c"];
    expect(h`<ul>${items.map((item) => h`<li>${item}</li>`)}</ul>`.value).toBe(
      "<ul><li>a&lt;b</li><li>c</li></ul>",
    );
  });

  it("drop null, undefined and booleans", () => {
    expect(html`[${null}${undefined}${false}${true}${0}]`.value).toBe("[0]");
  });

  it("pass trusted markup through untouched", () => {
    expect(html`${trusted("<b>x</b>")}`.value).toBe("<b>x</b>");
    expect(escapeHtml("\"'")).toBe("&quot;&#39;");
  });
});

describe("pages", () => {
  const byEntry = (entry: string) => {
    const page = pages.find((candidate) => candidate.entry === entry);
    if (!page) throw new Error(entry);
    return page;
  };

  it("render every page as a complete Malay document", () => {
    for (const page of pages) {
      const doc = renderDocument(page, staging, () => true);
      expect(doc.startsWith("<!doctype html>"), page.entry).toBe(true);
      expect(doc).toContain('<html lang="ms">');
      expect(doc).toContain("<title>");
      expect(doc).toContain('<main id="kandungan">');
    }
  });

  it("render the booking form with every API field, consent links and the site key", () => {
    const doc = renderDocument(byEntry("tempah"), staging, () => false);
    for (const id of [
      "productId",
      "pickupDate",
      "pickupSlotId",
      "pickupLocationId",
      "returnDate",
      "returnSlotId",
      "returnLocationId",
      "name",
      "phone",
      "email",
      "consent",
    ]) {
      expect(doc, id).toContain(`id="${id}"`);
      expect(doc, id).toContain(`id="${id}-error"`);
    }
    expect(doc).toContain('href="/terma"');
    expect(doc).toContain('href="/privasi"');
    expect(doc).toContain('data-sitekey="1x00000000000000000000AA"');
    expect(doc).toContain('<script type="module" src="/src/booking.ts"></script>');
  });

  it("keep the status page out of search engines and the sitemap", () => {
    const page = byEntry("tempahan");
    expect(page.hidden).toBe(true);
    expect(renderDocument(page, production, () => false)).toContain(
      '<meta name="robots" content="noindex" />',
    );
  });

  it("keep staging out of search engines and mark it as a draft", () => {
    const doc = renderDocument(byEntry("index"), staging, () => true);
    expect(doc).toContain('<meta name="robots" content="noindex" />');
    expect(doc).toContain("DRAF — sebahagian kandungan");
    expect(doc).not.toContain('rel="canonical"');
  });

  it("let production pages be indexed, with canonical URLs", () => {
    const doc = renderDocument(byEntry("terma"), production, () => false);
    expect(doc).not.toContain('name="robots"');
    expect(doc).toContain('<link rel="canonical" href="https://lensarent.example/terma" />');
    expect(doc).not.toContain("DRAF — sebahagian kandungan");
  });

  it("never index the admin or 404 pages, even in production", () => {
    for (const entry of ["admin/index", "404"]) {
      expect(renderDocument(byEntry(entry), production, () => false)).toContain(
        '<meta name="robots" content="noindex" />',
      );
    }
  });

  it("carry the Turnstile site key and the settings' prices", () => {
    const doc = renderDocument(byEntry("index"), staging, () => true);
    expect(doc).toContain('data-sitekey="1x00000000000000000000AA"');
    expect(doc).toContain("RM49");
    expect(doc).toContain("Deposit RM100");
  });

  it("list what still needs confirming", () => {
    for (const page of pages) renderDocument(page, staging, () => true);
    expect(collectedDrafts()).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Maklumat perniagaan"),
        expect.stringContaining("Notis privasi"),
        expect.stringContaining("Terma"),
      ]),
    );
  });
});

describe("landing page (redesign)", () => {
  const landing = () => {
    const page = pages.find((candidate) => candidate.entry === "index");
    if (!page) throw new Error("no landing page");
    return renderDocument(page, staging, () => true);
  };

  it("offers both cameras with their own prices, image and specs (ADR-033)", () => {
    const doc = landing();
    expect(doc).toContain('id="kamera-pocket-4p"');
    expect(doc).toContain('id="kamera-nikon-z50ii"');
    expect(doc).toContain('href="/tempah?kamera=nikon-z50ii"');
    // Nikon rates: RM59 / RM110 / RM150, then RM45 a day.
    for (const price of ["RM59", "RM110", "RM150", "RM45 sehari"]) expect(doc).toContain(price);
    expect(doc).toContain('<option value="nikon-z50ii">Nikon Z50 II</option>');
    // Nikon's own image, labelled as theirs (ADR-029), and specs from nikon.com.
    expect(doc).toContain("Gambar: Nikon");
    expect(doc).toContain("20.9 MP");
  });

  it("has every section of the conversion journey, in order", () => {
    const doc = landing();
    const ids = [
      "kamera",
      "kamera-pocket-4p",
      "kamera-nikon-z50ii",
      "cara-sewa",
      "yakin",
      "harga",
      "soalan",
      "semak",
    ];
    const positions = ids.map((id) => doc.indexOf(`id="${id}"`));
    expect(positions.every((position) => position > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(doc).toContain('class="finale"');
    expect(doc).toContain('id="sticky-cta"');
  });

  it("labels each price with its set and keeps the deposit out of the hero (v2.1 §3)", () => {
    const doc = landing();
    const hero = doc.slice(doc.indexOf('class="hero"'), doc.indexOf('id="kamera"'));
    expect(hero).toContain("RM49");
    expect(hero).toContain("Pakej Standard Combo + hard case");
    expect(hero).toContain("RM59");
    expect(hero).toContain("Set dengan kanta 16-50mm");
    expect(hero.toLowerCase()).not.toContain("deposit");
  });

  it("helps the customer choose: a card and a comparison column per camera (ADR-033)", () => {
    const doc = landing();
    expect(doc.match(/<li class="choice">/g)).toHaveLength(2);
    expect(doc).toContain('<table class="compare">');
    expect(doc).toContain("Sesuai kalau anda:");
  });

  it("never invents reviews and says so honestly", () => {
    const doc = landing();
    expect(doc).toContain("belum ada ulasan");
    expect(doc).not.toMatch(/★|bintang 5|5\/5/);
  });

  it("treats missing product photos as drafts, so production cannot ship without them", () => {
    const manifestPath = resolve(process.cwd(), "public/images/manifest.json");
    const supplied = existsSync(manifestPath)
      ? Object.keys(JSON.parse(readFileSync(manifestPath, "utf8")) as object)
      : [];
    landing();
    const photoDrafts = collectedDrafts().filter((label) =>
      label.startsWith("Foto produk sebenar"),
    );
    for (const slot of Object.keys(PHOTO_SLOTS)) {
      const isDraft = photoDrafts.some((label) => label.includes(slot));
      expect(isDraft, slot).toBe(!supplied.includes(slot));
    }
  });

  it("labels other people's images and never calls them our own kit (ADR-029)", () => {
    const doc = landing();
    const credited = doc.match(/<div class="photo-credited">[\s\S]*?<\/div>/g) ?? [];
    for (const block of credited) expect(block).toMatch(/Gambar: \S+/);
    if (credited.length > 0) expect(doc).not.toContain("ialah kit sebenar kami");
  });

  it("carries the moss identity: no retired orange or WhatsApp green anywhere (ADR-031)", () => {
    const retired = /#(ff6b2c|e85a1e|b3420f|fff1ea|25d366|1ebe5a)\b/i;
    const files = ["src/styles.css", "public/favicon.svg"].map((file) =>
      readFileSync(resolve(process.cwd(), file), "utf8"),
    );
    for (const text of files) expect(text).not.toMatch(retired);
    for (const page of pages) {
      expect(
        renderDocument(page, staging, () => true),
        page.entry,
      ).not.toMatch(retired);
    }
    expect(readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8")).toContain(
      "--moss: #53634b",
    );
  });

  it("uses no inline style attributes anywhere (the CSP blocks them)", () => {
    for (const page of pages) {
      expect(
        renderDocument(page, staging, () => true),
        page.entry,
      ).not.toMatch(/\sstyle="/);
    }
  });

  it("gives every image alt text and lazy-loads everything below the hero", () => {
    const doc = landing();
    const images = doc.match(/<img[^>]*>/g) ?? [];
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) expect(image).toMatch(/\salt="/);
    const belowFold = images.filter(
      (image) => !image.includes("hero__mood") && !image.includes('fetchpriority="high"'),
    );
    for (const image of belowFold) {
      if (image.includes('class="hero__mood"')) continue;
      expect(image).toMatch(/loading="lazy"|aria-hidden="true"/);
    }
  });
});
