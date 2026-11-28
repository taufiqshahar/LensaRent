import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { draft } from "../render/drafts";
import type { SafeHtml } from "../render/html";
import { html } from "../render/html";

/**
 * Photography. Product images must be REAL photos of LensaRent's own kit: a picture is a
 * promise about what the customer receives. Each slot below says what to shoot. Until the
 * owner supplies a slot's photo, the page shows a labelled frame and the slot counts as a
 * draft, so a production build is refused (see render/drafts.ts).
 *
 * To add photos: name the originals after their slot (e.g. `hero-pocket4p.jpg`), then run
 * `python3 scripts/optimize-photos.py <folder>`. It writes resized WebP files without
 * EXIF/GPS metadata into public/images and records their sizes in manifest.json.
 */
export interface PhotoSlot {
  /** Alt text in Bahasa Melayu: what the photo shows. */
  alt: string;
  /** For the owner: what to photograph. */
  brief: string;
  /** Width / height, used for the frame until the real photo sets its own. */
  ratio: readonly [number, number];
}

export const PHOTO_SLOTS = {
  "hero-pocket4p": {
    alt: "DJI Osmo Pocket 4P milik LensaRent, berdiri di atas permukaan gelap",
    brief: "Kamera Pocket 4P sebenar, latar gelap, cahaya sisi lembut (potret).",
    ratio: [4, 5],
  },
  "kit-standard": {
    alt: "Set asas Standard Combo LensaRent disusun rata: kamera, handle, fill light, strap, kabel, pouch dan hard case",
    brief: "Flat lay kesemua 10 keping set asas di atas permukaan neutral (landskap).",
    ratio: [3, 2],
  },
  "addon-vlog-combo": {
    alt: "Isi add-on Vlog Combo: Osmo FrameTap, DJI Mic Mini 2, mini tripod dan battery handle",
    brief: "Flat lay 14 keping Vlog Combo (segi empat sama).",
    ratio: [1, 1],
  },
  "addon-lens-filter": {
    alt: "Penapis CPL dan VND 2-32 bersama Magnetic Filter Base",
    brief: "Dua penapis lens dan magnetic base, dekat (segi empat sama).",
    ratio: [1, 1],
  },
  "detail-gimbal": {
    alt: "Pandangan dekat gimbal dan skrin DJI Osmo Pocket 4P",
    brief: "Close-up gimbal/skrin unit sebenar (potret).",
    ratio: [4, 5],
  },
  "detail-hardcase": {
    alt: "Hard case LionShield terbuka dengan kamera di dalamnya",
    brief: "Hard case terbuka, kamera di dalam, strap kelihatan (potret).",
    ratio: [4, 5],
  },
} as const satisfies Record<string, PhotoSlot>;

export type PhotoSlotId = keyof typeof PHOTO_SLOTS;

interface ManifestEntry {
  widths: number[];
  ratio: [number, number];
}

const IMAGES = resolve(process.cwd(), "public/images");

function manifest(): Readonly<Record<string, ManifestEntry | undefined>> {
  const path = resolve(IMAGES, "manifest.json");
  if (!existsSync(path)) return {};
  return JSON.parse(readFileSync(path, "utf8")) as Record<string, ManifestEntry>;
}

export interface PhotoOptions {
  /** The `sizes` attribute: how wide the image is drawn at each breakpoint. */
  sizes: string;
  /** Above the fold: load immediately. Everything else is lazy. */
  eager?: boolean;
  className?: string;
}

/** A real photo if the owner has supplied it; otherwise a labelled frame (a draft). */
export function photo(id: PhotoSlotId, options: PhotoOptions): SafeHtml {
  const slot: PhotoSlot = PHOTO_SLOTS[id];
  const entry = manifest()[id];
  const className = `photo ${options.className ?? ""}`.trim();
  if (entry && entry.widths.length > 0) {
    const [w, h] = entry.ratio;
    const largest = entry.widths.at(-1) ?? 0;
    const srcset = entry.widths
      .map((width) => `/images/${id}-${width.toString()}.webp ${width.toString()}w`)
      .join(", ");
    return html`<img
      class="${className}"
      src="/images/${id}-${largest.toString()}.webp"
      srcset="${srcset}"
      sizes="${options.sizes}"
      width="${w}"
      height="${h}"
      alt="${slot.alt}"
      loading="${options.eager ? "eager" : "lazy"}"
      decoding="async"
      ${options.eager ? html`fetchpriority="high"` : null}
    />`;
  }
  draft(`Foto produk sebenar: ${id} — ${slot.brief}`, null);
  // A class, not a style attribute: the site's CSP allows no inline styles.
  const [w, h] = slot.ratio;
  return html`<div
    class="${className} photo--pending ratio-${w}-${h}"
    role="img"
    aria-label="${slot.alt}"
  >
    <span class="photo__label">Foto sebenar akan datang</span>
    <span class="photo__brief">${slot.brief}</span>
  </div>`;
}

/**
 * Atmosphere, not product: a generated night-street image (no people, no camera, no
 * text — the generated lettering was cropped out). It sets the evening mood of the
 * 9–10 pm handover and is decorative, so it has empty alt text.
 */
export function moodImage(className = "hero__mood"): SafeHtml {
  return html`<img
    class="${className}"
    src="/images/mood-night-1100.webp"
    srcset="/images/mood-night-640.webp 640w, /images/mood-night-1100.webp 1100w"
    sizes="(min-width: 60rem) 58vw, 100vw"
    width="1100"
    height="1104"
    alt=""
    aria-hidden="true"
    decoding="async"
  />`;
}

/**
 * Screenshots of the real booking pages (public/images/screens), taken from the running
 * site with sample data. Returns their heights at 720 px wide, or null if not captured.
 */
export function screenshots(): { calendar: number; summary: number; status: number } | null {
  const path = resolve(IMAGES, "screens/manifest.json");
  if (!existsSync(path)) return null;
  const sizes = JSON.parse(readFileSync(path, "utf8")) as Record<string, number | undefined>;
  const { calendar, summary, status } = sizes;
  return calendar && summary && status ? { calendar, summary, status } : null;
}
