import {
  addOnPrice,
  addOns,
  brand,
  phoneDisplay,
  cancellation,
  deposit,
  lateFee,
  listBm,
  areas,
  deliveryLocations,
  maxDays,
  rm,
  selfLocation,
  minLeadHours,
  slotTimes,
} from "./facts";

/**
 * Long-form site content in Bahasa Melayu. Anything the owner has not confirmed is wrapped
 * in `draft()` and blocks a production build until it is (see render/drafts.ts).
 */

export const areaLine = listBm(areas);

/** ADR-034: "Parit Buntar RM5, Nibong Tebal RM10 dan Bandar Baharu RM10". */
const deliveryLine = listBm(
  deliveryLocations.map((location) => `${location.area} ${rm(location.feeSen)}`),
);
/** The cheapest delivery trip, "RM5" (empty when there is no delivery). */
export const deliveryFrom =
  deliveryLocations.length > 0
    ? rm(Math.min(...deliveryLocations.map((location) => location.feeSen)))
    : "";
const homeArea = selfLocation?.area ?? "";

/** The short handover fact for the hero strip. */
export const handoverFact = deliveryFrom
  ? {
      figure: `Hantar dari ${deliveryFrom}`,
      label: homeArea ? `atau ambil percuma di ${homeArea}` : areaLine,
    }
  : { figure: "Ambil percuma", label: homeArea };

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
    text: "Rakam sampai 4K, dan slow-mo sampai 4K/240fps guna kamera utama.",
  },
  {
    title: "Gimbal 3 paksi",
    text: "Video tetap stabil walaupun sambil berjalan, naik kenderaan atau rakam sambil bercakap.",
  },
  {
    title: "Warna untuk editing",
    text: "Profil warna D-Log 2 dengan julat dinamik sampai 17 stop — sesuai kalau nak buat color grading sendiri.",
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
  { figure: "30 fps", label: "Tangkapan pantas" },
  { figure: "9", label: "Jenis subjek dikesan AF" },
  { figure: "4K/60p", label: "Video" },
];

export const nikonSpecs = [
  {
    title: "Gambar tajam, sensor APS-C 20.9 MP",
    text: "Sensor DX yang jauh lebih besar daripada sensor telefon, dengan pemproses EXPEED 7 — gambar tajam dan bersih, dalam cahaya malap pun okay.",
  },
  {
    title: "Autofokus pintar",
    text: "Boleh kesan 9 jenis subjek (orang, haiwan, kenderaan dan lain-lain), jadi fokus tak lari walaupun subjek bergerak.",
  },
  {
    title: "Tak terlepas momen",
    text: "Snap sampai 30 gambar sesaat. Pre-Release Capture pula simpan gambar sejurus sebelum butang ditekan sepenuhnya — sesuai untuk anak-anak, haiwan atau aksi laju.",
  },
  {
    title: "Video pun boleh",
    text: "Rakam 4K/60p (crop) dan Full HD/120p untuk slow-mo. Ada input mic 3.5 mm dan bicu headphone.",
  },
  {
    title: "Senang snap dari mana-mana sudut",
    text: "Skrin sentuh 3.2 inci boleh dipusing ke depan, dan ada viewfinder elektronik (EVF) OLED untuk hari yang panas terik.",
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
    tagline: "Untuk vlog, bercuti dan rakam sambil jalan-jalan.",
    pickIf: [
      "Nak video stabil walaupun sambil berjalan",
      "Nak kamera kecil yang muat dalam poket",
      "Selalu rakam diri sendiri atau buat vlog",
    ],
  },
  "nikon-z50ii": {
    type: "Kamera mirrorless",
    tagline: "Untuk gambar yang tajam dan nampak pro — potret, majlis, produk — dan video 4K juga.",
    pickIf: [
      "Nak gambar yang tajam dan nampak pro",
      "Nak ambil gambar orang, majlis atau produk",
      "Nak tangkap subjek yang bergerak — anak-anak, haiwan, sukan",
    ],
  },
};

/** The comparison table, row by row: [label, Pocket 4P, Nikon Z50 II]. */
export const cameraComparison: readonly (readonly [string, string, string])[] = [
  [
    "Paling sesuai untuk",
    "Video, vlog, rakam sambil bergerak",
    "Gambar (foto): potret, majlis, produk",
  ],
  ["Jenis", "Kamera poket dengan gimbal 3 paksi", "Mirrorless, kanta boleh tukar"],
  ["Sensor", "1 inci + kamera tele 1/1.28 inci (3x)", "APS-C 20.9 MP"],
  ["Video", "Sehingga 4K, gerak perlahan 4K/240fps", "4K/60p (crop), Full HD/120p"],
  ["Kestabilan", "Gimbal 3 paksi", "Kanta VR (Vibration Reduction)"],
  ["Saiz", "Muat dalam poket", "Lebih kurang 550 g (dengan bateri & kad)"],
  [
    "Dalam set",
    `${kitPieces.toString()} item termasuk hard case`,
    "Kanta 16-50mm, 2 bateri, kad 64GB, beg",
  ],
  ["Add-on", "Vlog Combo, lens filter", "Takde buat masa ni"],
];

/** What each add-on contains (v2.1 §2). Keyed by add-on code. */
export const addOnDetails: Readonly<Record<string, string>> = {
  VLOG_COMBO: `Osmo FrameTap dengan holder strap, DJI Mic Mini 2 Transmitter dan aksesori mic, mini tripod, wrist strap tambahan, kabel FrameTap & mic, carrying bag, dan LionShield 5000mAh Battery Handle (powerbank). ${vlogComboPieces.toString()} item.`,
  LENS_FILTER:
    "Pilih CPL, VND 2-32 atau dua-dua sekali — harga sama. Magnetic Filter Base dah termasuk, tiada caj tambahan.",
};

export const optionalKit = addOns.map((item) => item.name);

/** How renting works: the real online flow, step by step. */
export const steps = [
  {
    title: "Pilih kamera",
    text: "DJI Osmo Pocket 4P atau Nikon Z50 II — dua-dua datang dalam set lengkap. Kalau pilih Pocket 4P, boleh tambah Vlog Combo atau lens filter.",
  },
  {
    title: "Pilih tarikh",
    text: `Kalendar tunjuk tarikh yang masih kosong je. Book sekurang-kurangnya ${minLeadHours.toString()} jam awal, paling lama ${maxDays.toString()} hari.`,
  },
  {
    title: "Bayar online",
    text: "Sewa, add-on dan deposit dibayar sekali gus melalui CHIP (FPX, kad atau e-wallet). Tarikh dikunci untuk anda masa anda bayar.",
  },
  {
    title: "Ambil kamera",
    text: `${homeArea ? `Ambil sendiri di rumah kami di ${homeArea}` : "Ambil ikut lokasi yang anda pilih"}${deliveryFrom ? `, atau kami hantar ke rumah anda (dari ${deliveryFrom})` : ""}. Bawa MyKad — kami ambil gambarnya depan anda, lepas tu terus pulangkan. Kita check kit sama-sama.`,
  },
  {
    title: "Pulangkan",
    text: `Pulangkan ikut slot yang dipilih. Lepas kamera di-check, deposit ${deposit} dimasukkan semula melalui DuitNow.`,
  },
];

/** Why rent here. Each point is something the business really does. */
export const reasons = [
  {
    title: "Jimat berbanding beli",
    text: "Bayar untuk hari yang anda guna je. Sesuai untuk bercuti, majlis atau projek sekali-sekala.",
  },
  {
    title: "Dua kamera, set lengkap",
    text: `Pocket 4P datang dengan ${kitPieces.toString()} item termasuk hard case; Nikon Z50 II dengan kanta 16-50mm, 2 bateri dan beg. Ambil terus boleh guna.`,
  },
  {
    title: "Harga jelas",
    text: "Jumlah keluar terus sebelum anda bayar. Takde hidden charges — caj lain semua ada dalam polisi.",
  },
  {
    title: "Booking online",
    text: "Pilih tarikh kosong, bayar guna FPX, kad atau e-wallet, terus dapat confirmation dan resit.",
  },
  {
    title: deliveryFrom ? "Ambil sendiri atau kami hantar" : "Ambil dekat je",
    text: deliveryFrom
      ? `Ambil percuma di ${homeArea || areaLine}, atau kami hantar ke rumah anda di ${areaLine} dari ${deliveryFrom} setiap trip.`
      : `Di ${areaLine}, ikut slot masa tetap setiap hari.`,
  },
  {
    title: "Ada apa-apa, WhatsApp je",
    text: "Tanya apa saja sebelum book, atau masa tengah guna kamera.",
  },
];

/** Trust: what actually happens to protect both sides. No invented guarantees. */
export const trustPoints = [
  {
    title: "Setiap unit diperiksa",
    text: "Sebelum serah dan lepas pulang, kami ikut checklist dan ambil gambar keadaan kamera sebagai rekod bersama.",
  },
  {
    title: "Deposit dipulangkan",
    text: `Deposit ${deposit} dipegang sepanjang sewaan dan dipulangkan melalui DuitNow lepas pemeriksaan. Potongan hanya untuk caj lewat, kerosakan atau kehilangan, ikut polisi bertulis.`,
  },
  {
    title: "MyKad asal tak ditahan",
    text: "Kami cuma tengok MyKad dan ambil gambarnya depan anda, bertanda “untuk sewaan LensaRent sahaja”. Gambar tu dimusnahkan sebaik deposit dipulangkan.",
  },
  {
    title: "Bayaran melalui CHIP",
    text: "Bayaran diproses oleh CHIP. Butiran kad atau akaun bank anda tak sampai kepada kami.",
  },
  {
    title: "Polisi ditulis jelas",
    text: "Terma, pembatalan, lewat pulang dan kerosakan semua boleh dibaca dulu sebelum bayar.",
  },
  {
    title: "Yang jawab orang betul",
    text: `WhatsApp ${phoneDisplay}. Anda bercakap terus dengan pemilik ${brand}, bukan bot.`,
  },
];

export const slotsNote = slotTimes
  ? `Ambil dan pulang kamera ${slotTimes} (waktu Malaysia).`
  : "Ambil dan pulang kamera ikut slot masa tetap. Slot untuk tarikh anda akan dimaklumkan melalui WhatsApp.";

/** Under the location pickers on /tempah. */
export const handoverHelp = deliveryFrom
  ? `Pilih "Rumah anda" kalau nak kami hantar atau ambil balik di rumah anda — caj dikira setiap trip. Alamat dikongsi melalui WhatsApp lepas bayar.`
  : "Alamat dikongsi melalui WhatsApp lepas bayar.";

/** ADR-034: free at our home; delivery charged per trip; addresses only on WhatsApp. */
export const meetupNote = [
  homeArea ? `Ambil dan pulang sendiri di rumah kami di ${homeArea} — percuma.` : "",
  deliveryLocations.length > 0
    ? `Nak kami hantar dan ambil balik di rumah anda? ${deliveryLine} setiap trip (hantar dan ambil balik dikira berasingan).`
    : "",
  "Alamat dikongsi melalui WhatsApp lepas bayar.",
]
  .filter((part) => part !== "")
  .join(" ");

export interface Faq {
  question: string;
  answer: string;
}

export const faqs: Faq[] = [
  {
    question: "Macam mana nak sewa?",
    answer: `Tekan "Book", pilih kamera (dan add-on kalau sewa Pocket 4P), pilih tarikh yang masih kosong, isi nama, telefon dan emel, lepas tu bayar online. Confirmation dan resit akan dihantar ke email anda. Nak tanya dulu? WhatsApp ${phoneDisplay}.`,
  },
  {
    question: "Kamera mana yang sesuai untuk saya?",
    answer: `Ambil DJI Osmo Pocket 4P kalau anda banyak rakam video sambil bergerak — vlog, bercuti, majlis — dan nak kamera yang kecil dan stabil. Ambil Nikon Z50 II kalau fokus anda pada gambar: potret, majlis, gambar produk atau content media sosial yang nampak pro — dan ia boleh rakam video 4K juga. Masih tak pasti? WhatsApp ${phoneDisplay} dan cerita nak guna untuk apa.`,
  },
  {
    question: "Apa yang ada dalam setiap set?",
    answer: `DJI Osmo Pocket 4P (Standard Combo + hard case, ${kitPieces.toString()} item): ${kit.join(", ")}. ${addOns.map((item) => `${item.name} (${addOnPrice(item)}): ${addOnDetails[item.code] ?? ""}`).join(" ")} Nikon Z50 II: ${nikonKit.join(", ")}.`,
  },
  {
    question: "Macam mana nak cas bateri masa sewa?",
    // Nikon: the battery charges in the camera over USB; Nikon supplies no separate charger
    // (imaging.nikon.com spec page, "Power source"). Pocket: USB-C cable is in the base set.
    answer: `Dua-dua kamera dicas guna kabel USB yang disertakan — cukup dengan charger telefon USB biasa (adapter dinding atau powerbank). DJI Osmo Pocket 4P dicas guna kabel USB-C dalam set asas; add-on Vlog Combo pun ada powerbank LionShield 5000mAh. Nikon Z50 II cas bateri dalam kamera guna kabel USB (takde charger bateri berasingan). Set Nikon ada 2 bateri: bila satu habis, tukar ke bateri kedua, lepas tu cas dua-dua dalam kamera satu per satu (contohnya masa tidur malam).`,
  },
  {
    question: "Berapa harga sewa?",
    answer: `Tengok jadual harga. Harga ikut bilangan hari; setiap 24 jam dikira satu hari (lebih sikit pun dikira hari baru), paling lama ${maxDays.toString()} hari. Add-on dicaj setiap hari sewa. Total penuh ditunjuk sebelum anda bayar.`,
  },
  {
    question: "Kena bayar deposit ke?",
    answer: `Ya, deposit ${deposit} dibayar sekali dengan sewa. Deposit ni bukan sebahagian daripada harga sewa — ia dipulangkan melalui DuitNow lepas kamera dipulangkan dan diperiksa, kecuali kalau ada caj lewat, kerosakan atau barang hilang.`,
  },
  {
    question: "Macam mana nak check tarikh kosong?",
    answer: `Buka page Book. Kalendar tunjuk tarikh yang masih kosong; tarikh yang dah di-book tak boleh dipilih. Book sekurang-kurangnya ${minLeadHours.toString()} jam sebelum masa ambil.`,
  },
  {
    question: "Macam mana nak bayar?",
    answer:
      "Online melalui CHIP: FPX, kad atau e-wallet. Sewa, add-on dan deposit dibayar sekali gus. Tarikh dikunci untuk anda beberapa minit masa anda bayar; kalau bayaran tak siap, tarikh tu dilepaskan secara automatik.",
  },
  {
    question: "Ambil dan pulang kamera kat mana?",
    answer: `${meetupNote} ${slotsNote}`,
  },
  {
    question: "Kena bawa dokumen apa?",
    answer:
      "MyKad yang sah. Masa ambil kamera, kami ambil gambar MyKad (depan dan belakang, bertanda untuk sewaan ni sahaja) dan gambar anda pegang kamera. MyKad asal tak ditahan, dan gambar tu dimusnahkan sebaik deposit dipulangkan tanpa pertikaian.",
  },
  {
    question: "Kalau kamera rosak atau barang hilang?",
    answer:
      "Beritahu kami secepat mungkin. Kerosakan (termasuk haus dan lusuh) dan barang yang hilang boleh dicaj ikut nilai ganti dalam perjanjian sewaan, dan ditolak daripada deposit. Gambar keadaan unit masa ambil dan pulang jadi rujukan bersama.",
  },
  {
    question: "Kalau saya lewat pulangkan kamera?",
    answer: `Ada masa ihsan ${lateFee.grace.toString()} minit. Lepas tu, caj ${lateFee.perBlock} dikenakan bagi setiap ${lateFee.blockHours.toString()} jam yang bermula, maksimum ${lateFee.cap} bagi setiap 24 jam.`,
  },
  {
    question: "Kalau nak cancel booking?",
    answer: `Lebih ${cancellation.fullAbove.toString()} jam sebelum ambil: bayaran dipulangkan penuh (tolak caj gerbang pembayaran). Antara ${cancellation.feeFrom.toString()} hingga ${cancellation.fullAbove.toString()} jam: tukar tarikh sekali secara percuma, atau dapat bayaran balik tolak ${cancellation.fee}. Kurang ${cancellation.feeFrom.toString()} jam atau tak datang: ${cancellation.fee} dilucutkan, baki termasuk deposit dipulangkan.`,
  },
  {
    question: `${brand} ada hantar kamera tak?`,
    answer: deliveryFrom
      ? `Ada — ke rumah anda di ${areaLine}: ${deliveryLine} setiap trip. Pilih "Rumah anda" masa book, lepas bayar WhatsApp alamat atau pin lokasi ke ${phoneDisplay}. Kami serahkan sendiri; tak hantar guna kurier atau pos.`
      : `Buat masa ni tak. Ambil dan pulang kamera dibuat secara bersemuka di ${areaLine}.`,
  },
];
