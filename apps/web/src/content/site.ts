import {
  addOnPrice,
  addOns,
  brand,
  phoneDisplay,
  cancellation,
  deposit,
  lateFee,
  listBm,
  locationNames,
  maxDays,
  meetupFree,
  minLeadHours,
  slotTimes,
} from "./facts";

/**
 * Long-form site content in Bahasa Melayu. Anything the owner has not confirmed is wrapped
 * in `draft()` and blocks a production build until it is (see render/drafts.ts).
 */

export const areaLine = listBm(locationNames);

/**
 * Checked on 29 Nov 2026 against DJI's official spec sheet and FAQ
 * (https://www.dji.com/uk/osmo-pocket-4p/specs and /faq; the /my pages redirect away):
 * wide 1-inch CMOS, 20 mm, f/2.0; med-tele 1/1.28-inch CMOS, 60 mm, f/1.8 (1x/3x optical);
 * slow motion 4K@240fps on the wide lens (200fps on the tele); pan/tilt/roll gimbal;
 * D-Log 2 up to 17 stops of dynamic range (10-bit D-Log 2 at 1x only).
 */
export const specs = [
  {
    title: "Dua kamera",
    text: "Kamera utama sensor 1 inci (20 mm, f/2.0) dan kamera tele 1/1.28 inci (60 mm, f/1.8) dengan zum optik 3x.",
  },
  {
    title: "Video 4K yang lancar",
    text: "Rakaman sehingga 4K, dengan gerak perlahan sehingga 4K/240fps pada kamera utama.",
  },
  {
    title: "Gimbal 3 paksi",
    text: "Gambar kekal stabil walaupun anda berjalan, menaiki kenderaan atau merakam sambil bercakap.",
  },
  {
    title: "Warna untuk editing",
    text: "Profil warna D-Log 2 dengan julat dinamik sehingga 17 stop, sesuai jika anda mahu mewarna semula video.",
  },
];

/**
 * Headline figures for the hero call-outs and the product panel. Same source as `specs`
 * (DJI's official sheet, checked 29 Nov 2026): 1-inch main sensor, 3x optical tele,
 * 4K/240fps slow motion on the wide lens, D-Log 2 up to 17 stops.
 */
export const highlights = [
  { figure: "1″", label: "sensor kamera utama" },
  { figure: "3×", label: "zum optik, kamera tele" },
  { figure: "4K/240", label: "gerak perlahan" },
  { figure: "17 stop", label: "julat dinamik, D-Log 2" },
] as const;

/** v2.1 §1 (confirmed by the owner): the base set is 10 pieces. */
export const kitPieces = 10;

/** v2.1 §2: the Vlog Combo add-on is 14 pieces. */
export const vlogComboPieces = 14;

/** v2.1 §1 (confirmed by the owner): the base set, 10 pieces. */
export const kit = [
  "DJI Osmo Pocket 4P",
  'Osmo Pocket 4 Handle (1/4")',
  "Fill Light",
  "DJI Wrist Strap",
  "Kabel USB-C to USB-C PD",
  "Portable Carrying Pouch",
  "LionShield Hard Case, bersama Crossbody Strap 70cm, Wrist Strap 18cm dan Retractable Lanyard Hook",
];

/**
 * ADR-033: the Nikon Z50 II set, as bought (16-50mm kit bundle). Confirmed by the owner on
 * 6 Dec 2026 ("takda apa yg ditambah"); re-check against the box when the unit arrives.
 * Nikon supplies the battery, strap and USB cable; the camera charges over USB.
 */
export const nikonKit = [
  "Nikon Z50 II",
  "Kanta NIKKOR Z DX 16-50mm f/3.5-6.3 VR",
  "2 bateri boleh cas semula",
  "Kad memori 64GB",
  "Beg bahu kecil",
  "Strap kamera, kabel USB dan penutup kanta",
];

/**
 * Checked on 6 Dec 2026 against Nikon's official page
 * (https://imaging.nikon.com/imaging/lineup/mirrorless/z50_2/): 20.9 MP DX (APS-C) CMOS,
 * EXPEED 7; subject detection for 9 subject types; up to 30 fps with Pre-Release Capture;
 * 4K UHD/60p (crop) and Full HD/120p; 3.2-in. vari-angle touch LCD; 2360k-dot OLED EVF;
 * dedicated Picture Control button; 3.5 mm mic input and headphone jack; ~550 g with
 * battery and card.
 */
export const nikonHighlights = [
  { figure: "20.9 MP", label: "Sensor APS-C" },
  { figure: "4K/60p", label: "Video" },
  { figure: "30 fps", label: "Tangkapan pantas" },
  { figure: "9", label: "Jenis subjek dikesan AF" },
];

export const nikonSpecs = [
  {
    title: "Sensor APS-C 20.9 MP",
    text: "Sensor format DX dengan pemproses EXPEED 7 — gambar tajam dan bersih, termasuk dalam cahaya malap.",
  },
  {
    title: "Autofokus pintar",
    text: "Mengesan 9 jenis subjek (seperti orang, haiwan dan kenderaan) supaya fokus kekal pada subjek yang bergerak.",
  },
  {
    title: "Video 4K/60p",
    text: "Rakaman 4K/60p (crop) dan Full HD/120p untuk gerak perlahan, dengan input mikrofon 3.5 mm dan bicu fon kepala.",
  },
  {
    title: "Mudah untuk vlog dan selfie",
    text: "Skrin sentuh vari-angle 3.2 inci boleh dipusing ke hadapan, serta jejari elektronik (EVF) OLED untuk hari yang terik.",
  },
];

/**
 * ADR-033: how the landing page helps a customer choose. Every comparison figure comes
 * from `specs` (DJI, checked 29 Nov 2026) or `nikonSpecs` (Nikon, checked 6 Dec 2026).
 */
export const cameraGuide: Readonly<
  Record<string, { type: string; tagline: string; pickIf: readonly string[] }>
> = {
  "pocket-4p": {
    type: "Kamera poket bergimbal",
    tagline: "Untuk vlog, percutian dan rakaman sambil bergerak.",
    pickIf: [
      "Anda mahu video kekal stabil sambil berjalan",
      "Anda mahu kamera kecil yang muat dalam poket",
      "Anda banyak merakam diri sendiri atau vlog",
    ],
  },
  "nikon-z50ii": {
    type: "Kamera mirrorless",
    tagline: "Untuk potret, majlis, produk dan video yang lebih serius.",
    pickIf: [
      "Anda mahu gambar dengan rupa kamera sebenar",
      "Anda merakam orang, majlis atau produk",
      "Anda selesa dengan jejari (EVF) dan pegangan kamera penuh",
    ],
  },
};

/** The comparison table, row by row: [label, Pocket 4P, Nikon Z50 II]. */
export const cameraComparison: readonly (readonly [string, string, string])[] = [
  ["Jenis", "Kamera poket dengan gimbal 3 paksi", "Mirrorless, kanta boleh tukar"],
  ["Sensor", "1 inci + kamera tele 1/1.28 inci (3x)", "APS-C 20.9 MP"],
  ["Video", "Sehingga 4K, gerak perlahan 4K/240fps", "4K/60p (crop), Full HD/120p"],
  ["Kestabilan", "Gimbal 3 paksi", "Kanta VR (Vibration Reduction)"],
  ["Saiz", "Muat dalam poket", "Sekitar 550 g dengan bateri dan kad"],
  [
    "Dalam set",
    `${kitPieces.toString()} item termasuk hard case`,
    "Kanta 16-50mm, 2 bateri, kad 64GB, beg",
  ],
  ["Add-on", "Vlog Combo, lens filter", "Tiada buat masa ini"],
];

/** What each add-on contains (v2.1 §2). Keyed by add-on code. */
export const addOnDetails: Readonly<Record<string, string>> = {
  VLOG_COMBO: `Osmo FrameTap dengan holder strap, DJI Mic Mini 2 Transmitter dan aksesori mic, mini tripod, wrist strap tambahan, kabel FrameTap & mic, carrying bag, dan LionShield 5000mAh Battery Handle (powerbank). ${vlogComboPieces.toString()} item.`,
  LENS_FILTER:
    "Pilih CPL, VND 2-32 atau kedua-duanya — harga sama. Magnetic Filter Base disertakan tanpa caj.",
};

export const optionalKit = addOns.map((item) => item.name);

/** How renting works: the real online flow, step by step. */
export const steps = [
  {
    title: "Pilih kamera",
    text: "DJI Osmo Pocket 4P atau Nikon Z50 II — setiap satu datang sebagai set lengkap. Untuk Pocket 4P, tambah Vlog Combo atau lens filter jika perlu.",
  },
  {
    title: "Pilih tarikh",
    text: `Kalendar hanya membenarkan tarikh yang masih kosong. Tempah sekurang-kurangnya ${minLeadHours.toString()} jam lebih awal, sehingga ${maxDays.toString()} hari.`,
  },
  {
    title: "Bayar dalam talian",
    text: "Sewa, add-on dan deposit dalam satu bayaran melalui CHIP (FPX, kad atau e-dompet). Tarikh anda ditahan sementara anda membayar.",
  },
  {
    title: "Ambil kamera",
    text: `Jumpa kami di ${areaLine}. Bawa MyKad: kami ambil gambarnya di hadapan anda dan terus memulangkannya. Kita semak kit bersama-sama.`,
  },
  {
    title: "Pulangkan",
    text: `Pulangkan pada slot yang dipilih. Selepas unit diperiksa, deposit ${deposit} dipulangkan melalui DuitNow.`,
  },
];

/** Why rent here. Each point is something the business really does. */
export const reasons = [
  {
    title: "Lebih jimat daripada membeli",
    text: "Bayar hanya untuk hari anda guna. Sesuai untuk percutian, majlis atau projek sekali-sekala.",
  },
  {
    title: "Dua kamera, set lengkap",
    text: `Pocket 4P datang dengan ${kitPieces.toString()} item termasuk hard case; Nikon Z50 II dengan kanta 16-50mm, 2 bateri dan beg. Sedia guna sebaik diambil.`,
  },
  {
    title: "Harga telus",
    text: "Jumlah dikira serta-merta sebelum anda bayar. Tiada caj tersembunyi; caj lain ditulis dalam polisi.",
  },
  {
    title: "Tempah dalam talian",
    text: "Pilih tarikh kosong, bayar dengan FPX, kad atau e-dompet, dan terima pengesahan serta resit.",
  },
  {
    title: "Serahan dekat dengan anda",
    text: `Di ${areaLine}, dalam slot masa yang tetap setiap hari.`,
  },
  {
    title: "Bantuan melalui WhatsApp",
    text: "Tanya apa sahaja sebelum menempah, atau semasa anda menggunakan kamera.",
  },
];

/** Trust: what actually happens to protect both sides. No invented guarantees. */
export const trustPoints = [
  {
    title: "Setiap unit diperiksa",
    text: "Sebelum serahan dan selepas pemulangan, kami ikut senarai semak dan mengambil gambar keadaan unit sebagai rekod bersama.",
  },
  {
    title: "Deposit dipulangkan",
    text: `Deposit ${deposit} dipegang sepanjang sewaan dan dipulangkan melalui DuitNow selepas pemeriksaan. Potongan hanya untuk caj lewat, kerosakan atau kehilangan, mengikut polisi bertulis.`,
  },
  {
    title: "MyKad asal tidak ditahan",
    text: "Kami hanya melihat MyKad dan mengambil gambarnya di hadapan anda, bertanda “untuk sewaan LensaRent sahaja”. Gambar itu dimusnahkan sebaik deposit dipulangkan.",
  },
  {
    title: "Bayaran melalui CHIP",
    text: "Bayaran diproses oleh CHIP. Butiran kad atau akaun bank anda tidak sampai kepada kami.",
  },
  {
    title: "Polisi ditulis jelas",
    text: "Terma, pembatalan, lewat pulang dan kerosakan boleh dibaca sebelum anda membayar.",
  },
  {
    title: "Orang sebenar menjawab",
    text: `WhatsApp ${phoneDisplay}. Anda bercakap terus dengan pemilik ${brand}.`,
  },
];

export const slotsNote = slotTimes
  ? `Serahan dan pemulangan dibuat ${slotTimes} (waktu Malaysia).`
  : "Serahan dan pemulangan dibuat dalam slot masa tetap. Slot yang tersedia untuk tarikh anda akan dimaklumkan melalui WhatsApp.";

export const meetupNote = meetupFree
  ? `Serahan percuma di ${areaLine}.`
  : `Serahan di ${areaLine}. Caj lokasi dimaklumkan semasa pengesahan.`;

export interface Faq {
  question: string;
  answer: string;
}

export const faqs: Faq[] = [
  {
    question: "Bagaimana cara menyewa?",
    answer: `Tekan "Tempah", pilih kamera (dan add-on untuk Pocket 4P), pilih tarikh yang masih kosong, isi nama, telefon dan emel, kemudian bayar dalam talian. Anda terima pengesahan dan resit melalui emel. Lebih suka bertanya dahulu? WhatsApp ${phoneDisplay}.`,
  },
  {
    question: "Kamera mana yang sesuai untuk saya?",
    answer: `Pilih DJI Osmo Pocket 4P jika anda banyak merakam video sambil bergerak — vlog, percutian, majlis — dan mahu sesuatu yang kecil dan stabil. Pilih Nikon Z50 II jika anda mahu gambar dan video dengan rupa kamera sebenar: potret, majlis, produk atau kandungan media sosial. Masih ragu? WhatsApp ${phoneDisplay} dan beritahu apa yang anda mahu rakam.`,
  },
  {
    question: "Apa yang termasuk dalam setiap set?",
    answer: `DJI Osmo Pocket 4P (Standard Combo + hard case, ${kitPieces.toString()} item): ${kit.join(", ")}. ${addOns.map((item) => `${item.name} (${addOnPrice(item)}): ${addOnDetails[item.code] ?? ""}`).join(" ")} Nikon Z50 II: ${nikonKit.join(", ")}.`,
  },
  {
    question: "Bagaimana cara cas bateri semasa sewaan?",
    // Nikon: the battery charges in the camera over USB; Nikon supplies no separate charger
    // (imaging.nikon.com spec page, "Power source"). Pocket: USB-C cable is in the base set.
    answer: `Kedua-dua kamera dicas melalui kabel USB yang disertakan — anda hanya perlukan pengecas telefon USB biasa (adapter dinding atau powerbank). DJI Osmo Pocket 4P dicas melalui kabel USB-C dalam set asas; add-on Vlog Combo turut menyertakan powerbank LionShield 5000mAh. Nikon Z50 II mengecas bateri di dalam kamera melalui kabel USB (tiada pengecas bateri berasingan), dan set Nikon datang dengan 2 bateri: bila satu habis, tukar ke bateri kedua, kemudian cas kedua-duanya di dalam kamera satu demi satu (contohnya semalaman).`,
  },
  {
    question: "Berapakah harga sewa?",
    answer: `Rujuk jadual harga. Harga dikira mengikut bilangan hari; setiap 24 jam yang dimulakan dikira satu hari, sehingga ${maxDays.toString()} hari. Add-on dicaj setiap hari sewa. Jumlah penuh dipaparkan sebelum anda membayar.`,
  },
  {
    question: "Perlukah deposit?",
    answer: `Ya, deposit ${deposit} dibayar bersama sewa. Ia bukan sebahagian daripada harga sewa dan dipulangkan melalui DuitNow selepas unit dipulangkan dan diperiksa, kecuali jika ada caj lewat, kerosakan atau item yang hilang.`,
  },
  {
    question: "Bagaimana saya semak tarikh kosong?",
    answer: `Buka halaman Tempah. Kalendar menunjukkan tarikh yang masih kosong; tarikh yang sudah ditempah tidak boleh dipilih. Tempah sekurang-kurangnya ${minLeadHours.toString()} jam sebelum masa ambil.`,
  },
  {
    question: "Bagaimana cara bayaran?",
    answer:
      "Dalam talian melalui CHIP: FPX, kad atau e-dompet. Sewa, add-on dan deposit dibayar sekali gus. Tarikh anda ditahan untuk beberapa minit sementara anda membayar; jika bayaran tidak selesai, tarikh dilepaskan secara automatik.",
  },
  {
    question: "Di mana saya ambil dan pulangkan kamera?",
    answer: `Di ${areaLine}. ${slotsNote} ${meetupNote}`,
  },
  {
    question: "Apakah dokumen yang perlu dibawa?",
    answer:
      "MyKad yang sah. Semasa serahan kami mengambil gambar MyKad (depan dan belakang, bertanda untuk sewaan ini sahaja) dan gambar anda memegang kamera. MyKad asal tidak ditahan, dan gambar itu dimusnahkan sebaik deposit dipulangkan tanpa pertikaian.",
  },
  {
    question: "Bagaimana jika kamera rosak atau item hilang?",
    answer:
      "Maklumkan kami secepat mungkin. Kerosakan (termasuk haus dan lusuh) dan item yang hilang boleh dicaj mengikut nilai ganti dalam perjanjian sewaan, dan ditolak daripada deposit. Gambar keadaan unit semasa serahan dan pemulangan menjadi rujukan bersama.",
  },
  {
    question: "Bagaimana jika saya lewat memulangkan kamera?",
    answer: `Ada tempoh ihsan ${lateFee.grace.toString()} minit. Selepas itu, caj ${lateFee.perBlock} dikenakan bagi setiap ${lateFee.blockHours.toString()} jam yang dimulakan, dihadkan kepada ${lateFee.cap} bagi setiap 24 jam.`,
  },
  {
    question: "Bagaimana jika saya perlu membatalkan tempahan?",
    answer: `Lebih ${cancellation.fullAbove.toString()} jam sebelum ambil: bayaran dipulangkan sepenuhnya (tolak caj gerbang pembayaran). Antara ${cancellation.feeFrom.toString()} hingga ${cancellation.fullAbove.toString()} jam: tukar tarikh sekali secara percuma, atau dapatkan bayaran balik tolak ${cancellation.fee}. Kurang ${cancellation.feeFrom.toString()} jam atau tidak hadir: ${cancellation.fee} dilucutkan, baki termasuk deposit dipulangkan.`,
  },
  {
    question: `Adakah ${brand} menghantar kamera?`,
    answer: `Buat masa ini tidak. Serahan dan pemulangan dibuat secara bersemuka di ${areaLine}.`,
  },
];
