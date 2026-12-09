import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { draft } from "../render/drafts";
import type { SafeHtml } from "../render/html";
import { html } from "../render/html";

/**
 * Photography. A picture is a promise about what the customer receives. A slot holds the
 * owner's own photo of the kit or, by the owner's decision (ADR-029), the maker's official
 * image (DJI, LionShield) of the same item; those carry a visible "Gambar: <maker>" label and
 * the copy never calls them our own kit. One slot (addon-lens-filter) is an AI-retouched
 * image, labelled "Gambar: ilustrasi AI", by the owner's decision (ADR-030).
 * Until a slot has a photo, the page shows a labelled frame and the slot counts as a draft,
 * so a production build is refused (see render/drafts.ts).
 *
 * To add photos: name the originals after their slot (e.g. `hero-pocket4p.jpg`), then run
 * `python3 scripts/optimize-photos.py <folder>` (add `--credit DJI` for DJI's images). It
 * writes resized WebP files without EXIF/GPS metadata into public/images and records their
 * sizes (and credit) in manifest.json.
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
    alt: "DJI Osmo Pocket 4P dari hadapan: dua kamera pada gimbal, skrin dan butang kawalan",
    brief:
      "Kamera Pocket 4P berdiri, dari hadapan, latar putih kosong (dipotong dengan cutout.py).",
    ratio: [1, 3],
  },
  "kit-standard": {
    alt: "Set Standard Combo DJI Osmo Pocket 4P disusun rata: kamera, fill light, handle, kabel USB-C, wrist strap dan pouch",
    brief: "Flat lay kesemua 10 item set asas di atas permukaan neutral (landskap).",
    ratio: [3, 2],
  },
  "addon-vlog-combo": {
    alt: "Set Vlog Combo disusun rata: kamera, Osmo FrameTap, DJI Mic Mini 2, mini tripod, strap, kabel dan beg",
    brief: "Flat lay 14 item Vlog Combo (segi empat sama).",
    ratio: [1, 1],
  },
  "addon-powerbank": {
    alt: "LionShield Portable Battery Handle 5000mAh (powerbank) untuk Osmo Pocket 4P",
    brief: "Powerbank LionShield 5000mAh, latar kosong (potret).",
    ratio: [2, 5],
  },
  "addon-lens-filter": {
    alt: "Ilustrasi penapis VND dipasang pada kamera DJI Osmo Pocket 4P, dengan magnetic filter base di sebelahnya",
    brief: "Dua penapis lens dan magnetic base, dekat (segi empat sama).",
    ratio: [1, 1],
  },
  "camera-nikon-z50ii": {
    alt: "Nikon Z50 II dari hadapan, dengan kanta NIKKOR Z DX 16-50mm f/3.5-6.3 VR",
    brief: "Nikon Z50 II dengan kanta 16-50mm dari hadapan, latar kosong (landskap).",
    ratio: [3, 2],
  },
  "detail-nikon-back": {
    alt: "Bahagian belakang Nikon Z50 II: skrin sentuh vari-angle, jejari elektronik dan butang kawalan",
    brief: "Belakang Nikon Z50 II, skrin dan EVF kelihatan, latar kosong (landskap).",
    ratio: [3, 2],
  },
  "detail-nikon-lens": {
    alt: "Kanta NIKKOR Z DX 16-50mm f/3.5-6.3 VR, kanta zum kecil yang datang dengan set Nikon Z50 II",
    brief: "Kanta 16-50mm sahaja, serong dari hadapan, latar kosong (landskap).",
    ratio: [4, 3],
  },
  "detail-gimbal": {
    alt: "Pandangan dekat gimbal DJI Osmo Pocket 4P dengan kamera 1 inci dan kamera 3x",
    brief: "Close-up gimbal/skrin unit sebenar (potret).",
    ratio: [4, 5],
  },
  "detail-hardcase": {
    alt: "Hard case LionShield terbuka di tangan, dengan kamera dan dua slot kad SD di dalamnya",
    brief: "Hard case terbuka, kamera di dalam, strap kelihatan (potret).",
    ratio: [4, 5],
  },
} as const satisfies Record<string, PhotoSlot>;

export type PhotoSlotId = keyof typeof PHOTO_SLOTS;

interface ManifestEntry {
  widths: number[];
  ratio: [number, number];
  /** Whose image this is when it is not the owner's own photo (e.g. "DJI"). */
  credit?: string;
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
  /** A cut-out on a coloured section: no white card behind it, even if it is small. */
  bare?: boolean;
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
    const image = html`<img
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
    if (!entry.credit) return image;
    // Someone else's image: say so on the picture itself, not only in small print. Makers'
    // images taken from listings can be small; those sit on a white card instead of being
    // stretched (and blurred) to the full column width.
    const small = largest < 800 && !options.bare ? " photo-credited--small" : "";
    const bare = options.bare ? " photo-credited--bare" : "";
    return html`<div class="photo-credited${small}${bare}">
      ${image}<span class="photo__credit">Gambar: ${entry.credit}</span>
    </div>`;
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

/** Names of the image owners credited on the page (e.g. ["DJI"]); empty if all are ours. */
export function photoCredits(): string[] {
  const credits = Object.keys(PHOTO_SLOTS)
    .map((id) => manifest()[id]?.credit)
    .filter((credit): credit is string => Boolean(credit));
  return [...new Set(credits)];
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
