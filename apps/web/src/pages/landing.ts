import {
  LEAD_SOURCES,
  LEAD_SOURCE_LABELS,
  LEAD_USAGES,
  LEAD_USAGE_LABELS,
} from "../render/shared.ts";
import {
  addOnPrice,
  addOns,
  basePackage,
  brand,
  cancellation,
  deposit,
  filterBase,
  fromPrice,
  handoverEveryDay,
  handoverWindow,
  lateFee,
  listBm,
  locationCount,
  maxDays,
  minLeadHours,
  cameras,
  nikon,
  pocket,
  whatsappGeneral,
} from "../content/facts";
import { photo, photoCredits, screenshots } from "../content/media";
import {
  addOnDetails,
  areaLine,
  cameraComparison,
  cameraGuide,
  faqs,
  highlights,
  kit,
  kitPieces,
  meetupNote,
  nikonHighlights,
  nikonKit,
  nikonSpecs,
  reasons,
  slotsNote,
  specs,
  steps,
  trustPoints,
  vlogComboPieces,
} from "../content/site";
import { addOnInputs } from "../render/addOnInputs";
import type { SafeHtml } from "../render/html";
import { html } from "../render/html";
import type { BuildContext, Page } from "../render/layout";

/**
 * The landing page (moss green visual overhaul, ADR-031). Editorial art direction: deep
 * forest and warm ivory, oversized serif type, real product photography. Every claim on it is something the business does;
 * every number comes from the settings through content/facts.ts.
 */

export function faqList(): SafeHtml {
  return html`<div class="faq">
    ${faqs.map(
      (faq) =>
        html`<details class="faq__item">
          <summary>${faq.question}</summary>
          <p>${faq.answer}</p>
        </details>`,
    )}
  </div>`;
}

function kicker(index: string, label: string): SafeHtml {
  return html`<p class="kicker">
    ${index ? html`<span class="kicker__index">${index}</span>` : null} ${label}
  </p>`;
}

function hero(): SafeHtml {
  // v2.1 §3/§9: each price is labelled with its set; no deposit in the hero. Both cameras
  // are the makers' images with the white studio background removed (scripts/cutout.py),
  // so they stand in the forest-green light; each stays labelled with its maker (ADR-029).
  return html`<section class="hero" aria-labelledby="hero-title">
    <div class="hero__light" aria-hidden="true"></div>
    <div class="container hero__grid">
      <div class="hero__head">
        ${kicker("", `Sewa kamera · ${areaLine}`)}
        <h1 id="hero-title">
          Abadikan setiap momen.
          <span class="display-italic">Tanpa beli kamera mahal.</span>
        </h1>
      </div>
      <figure class="hero__product hero__duo">
        <div class="hero__shot hero__shot--nikon">
          ${photo("camera-nikon-z50ii", {
            sizes: "(min-width: 60rem) 26rem, 60vw",
            eager: true,
            bare: true,
            className: "hero__camera hero__camera--nikon",
          })}
        </div>
        <div class="hero__shot hero__shot--pocket">
          ${photo("hero-pocket4p", {
            sizes: "(min-width: 60rem) 9rem, 20vw",
            eager: true,
            bare: true,
            className: "hero__camera hero__camera--pocket",
          })}
        </div>
      </figure>
      <div class="hero__body">
        <p class="hero__lead">
          Dua kamera, satu cara tempah yang mudah. DJI Osmo Pocket 4P untuk vlog dan perjalanan,
          Nikon Z50 II untuk potret, majlis dan produk. Set lengkap, harga dikira terus, tempah
          dalam talian.
        </p>
        <ul class="hero__offers" aria-label="Kamera dan harga">
          ${cameras.map(
            (item) =>
              html`<li>
                <a href="#kamera-${item.id}">
                  <span class="hero__offer-name">${item.name}</span>
                  <span class="hero__offer-set">${setLabel(item.id)}</span>
                  <span class="hero__offer-price"
                    ><small>Mula</small> ${item.fromPrice}<small>/hari</small></span
                  >
                </a>
              </li>`,
          )}
        </ul>
        <div class="hero__actions">
          <a class="button button--large" href="/tempah">Tempah sekarang</a>
          <a class="button button--large button--light" href="#kamera">Bandingkan kamera</a>
        </div>
      </div>
    </div>
    <div class="container">
      <ul class="facts" aria-label="Ringkasan">
        <li>
          <strong>${cameras.length.toString()} kamera</strong><span>set lengkap untuk disewa</span>
        </li>
        <li>
          <strong>${handoverWindow}</strong
          ><span>${handoverEveryDay ? "serahan setiap hari" : "waktu serahan"}</span>
        </li>
        <li><strong>${locationCount} lokasi</strong><span>${areaLine}</span></li>
        <li><strong>1–${maxDays} hari</strong><span>tempoh sewaan</span></li>
      </ul>
    </div>
  </section>`;
}

/** What the price of each camera includes (v2.1 §3: a price is always labelled). */
function setLabel(id: string): string {
  return id === pocket.id ? basePackage : "Set dengan kanta 16-50mm";
}

/** Honest about whose pictures these are (ADR-029/030). */
function photoNote(): string {
  const credits = photoCredits();
  const makers = credits.filter((credit) => !credit.startsWith("ilustrasi"));
  const illustrated = makers.length < credits.length;
  if (credits.length === 0) return "Gambar di laman ini ialah kit sebenar kami.";
  return `${
    makers.length > 0
      ? `Gambar bertanda “Gambar: …” ialah gambar rasmi pengeluar (${listBm(makers)}) bagi model dan aksesori yang sama. `
      : ""
  }${
    illustrated
      ? "Gambar bertanda “ilustrasi AI” ialah ilustrasi; butiran kecil seperti tulisan pada aksesori mungkin berbeza. "
      : ""
  }Senarai isi set ialah isi sebenar kit kami.`;
}

/** 01 — the choice. Two cards and a short comparison; details follow per camera. */
function chooserSection(): SafeHtml {
  const images: Record<string, SafeHtml> = {
    [pocket.id]: photo("kit-standard", {
      sizes: "(min-width: 60rem) 34rem, 92vw",
      className: "on-panel",
    }),
    [nikon.id]: photo("camera-nikon-z50ii", {
      sizes: "(min-width: 60rem) 34rem, 92vw",
    }),
  };
  return html`<section class="section showcase" aria-labelledby="kamera-title" id="kamera">
    <div class="container">
      <div class="section-head">
        <div>
          ${kicker("01", "Pilih kamera")}
          <h2 id="kamera-title">
            ${cameras.length.toString()} kamera.
            <span class="display-italic">Pilih yang ikut cara anda merakam.</span>
          </h2>
        </div>
        <p>
          Satu tempahan, satu kamera. Deposit ${deposit} sama untuk kedua-duanya, dan setiap kamera
          datang sebagai set lengkap.
        </p>
      </div>
      <ul class="choices">
        ${cameras.map((item) => {
          const guide = cameraGuide[item.id];
          return html`<li class="choice">
            <div class="choice__media">${images[item.id] ?? null}</div>
            <p class="choice__type">${guide?.type ?? ""}</p>
            <h3 class="choice__name">${item.name}</h3>
            <p class="muted">${guide?.tagline ?? ""}</p>
            <p class="choice__label">Pilih ini jika:</p>
            <ul class="choice__list">
              ${(guide?.pickIf ?? []).map((line) => html`<li>${line}</li>`)}
            </ul>
            <p class="choice__price">
              <small>Mula</small> ${item.fromPrice}<small>/hari · ${setLabel(item.id)}</small>
            </p>
            <div class="choice__actions">
              <a class="button" href="/tempah?kamera=${item.id}">Tempah ${item.name}</a>
              <a class="button button--ghost" href="#kamera-${item.id}">Lihat butiran</a>
            </div>
          </li>`;
        })}
      </ul>
      <div class="compare-wrap">
        <table class="compare">
          <caption>
            Perbandingan ringkas
          </caption>
          <thead>
            <tr>
              <th scope="col"><span class="visually-hidden">Ciri</span></th>
              ${cameras.map((item) => html`<th scope="col">${item.name}</th>`)}
            </tr>
          </thead>
          <tbody>
            ${cameraComparison.map(
              ([label, pocketValue, nikonValue]) =>
                html`<tr>
                  <th scope="row">${label}</th>
                  <td>${pocketValue}</td>
                  <td>${nikonValue}</td>
                </tr>`,
            )}
            <tr>
              <th scope="row">Harga 1 hari</th>
              ${cameras.map((item) => html`<td>${item.fromPrice}</td>`)}
            </tr>
          </tbody>
        </table>
      </div>
      <p class="muted small photo-note">${photoNote()}</p>
    </div>
  </section>`;
}

/** 02 — the Pocket 4P: product, details, and its packages and add-ons. */
function pocketSection(): SafeHtml {
  const vlog = addOns.find((item) => item.code === "VLOG_COMBO");
  const lens = addOns.find((item) => item.code === "LENS_FILTER");
  return html`<section
    class="section section--paper-2"
    aria-labelledby="pocket-title"
    id="kamera-${pocket.id}"
  >
    <div class="container">
      <div class="section-head">
        <div>
          ${kicker("02", pocket.name)}
          <h2 id="pocket-title">
            Kamera poket. <span class="display-italic">Pakej ikut cara anda merakam.</span>
          </h2>
        </div>
        <p>
          Semua sewaan Pocket 4P bermula dengan set asas. Tambah add-on hanya bila anda perlukannya
          — setiap add-on dicaj ikut hari.
        </p>
      </div>

      <div class="product">
        <div class="product__visual">
          ${photo("detail-gimbal", { sizes: "(min-width: 60rem) 44rem, 92vw", className: "on-panel" })}
          <p class="product__caption">Gimbal tiga paksi dengan kamera 1 inci dan kamera 3x</p>
        </div>
        <div class="product__body">
          <p class="kicker">${cameraGuide[pocket.id]?.type ?? ""}</p>
          <h3 class="product__name">${pocket.name}</h3>
          <p class="muted">
            Kamera poket dengan gimbal tiga paksi. Rakaman kekal stabil walaupun anda berjalan atau
            bercakap sambil memegangnya — sesuai untuk yang mahu hasil kemas tanpa peralatan besar.
          </p>
          <dl class="figures">
            ${highlights.map(
              (item) =>
                html`<div>
                  <dt>${item.label}</dt>
                  <dd>${item.figure}</dd>
                </div>`,
            )}
          </dl>
          <ul class="spec-list">
            ${specs.map((spec) => html`<li><strong>${spec.title}</strong>${spec.text}</li>`)}
          </ul>
        </div>
      </div>

      <ul class="packages">
        <li class="package package--base">
          <p class="package__type">Pakej asas · ${kitPieces.toString()} item</p>
          <h3>${basePackage}</h3>
          <p class="package__price">${pocket.fromPrice}<small> / hari, mula</small></p>
          <ul class="package__list">
            ${kit.map((item) => html`<li>${item}</li>`)}
          </ul>
          <a class="button button--block" href="/tempah?kamera=${pocket.id}">Tempah pakej asas</a>
        </li>
        ${
          vlog
            ? html`<li class="package package--addon">
                <div class="package__media duo">
                  ${photo("addon-vlog-combo", {
                    sizes: "(min-width: 60rem) 15rem, 60vw",
                    className: "on-panel",
                  })}
                  ${photo("addon-powerbank", {
                    sizes: "(min-width: 60rem) 7rem, 30vw",
                    className: "on-panel",
                  })}
                </div>
                <p class="package__type">Add-on · ${vlogComboPieces} item</p>
                <h3>${vlog.name}</h3>
                <p class="package__price">+${addOnPrice(vlog)}</p>
                <p class="package__list">${addOnDetails[vlog.code] ?? ""}</p>
                <a
                  class="button button--block button--ghost"
                  href="/tempah?kamera=${pocket.id}&addon=${vlog.code}"
                  >Tempah dengan Vlog Combo</a
                >
              </li>`
            : null
        }
        ${
          lens
            ? html`<li class="package package--addon">
                <div class="package__media">
                  ${photo("addon-lens-filter", {
                    sizes: "(min-width: 60rem) 22rem, 92vw",
                    className: "on-panel",
                  })}
                </div>
                <p class="package__type">Add-on</p>
                <h3>${lens.name}</h3>
                <p class="package__price">+${addOnPrice(lens)}</p>
                <p class="package__list">
                  ${lens.options.map((option) => option.name).join(" / ")}, atau kedua-duanya.
                  ${filterBase} disertakan tanpa caj.
                </p>
                <a
                  class="button button--block button--ghost"
                  href="/tempah?kamera=${pocket.id}&addon=${lens.code}"
                  >Tempah dengan lens filter</a
                >
              </li>`
            : null
        }
      </ul>
      <figure class="detail-strip">
        ${photo("detail-hardcase", { sizes: "(min-width: 48rem) 20rem, 60vw", className: "on-panel" })}
        <figcaption>
          <strong>LionShield Hard Case dalam set asas.</strong> Kamera dibawa dengan selamat,
          bersama strap crossbody, wrist strap dan lanyard.
        </figcaption>
      </figure>
    </div>
  </section>`;
}

/** 03 — the Nikon Z50 II: product, details and its set (ADR-033). */
function nikonSection(): SafeHtml {
  return html`<section class="section" aria-labelledby="nikon-title" id="kamera-${nikon.id}">
    <div class="container">
      <div class="section-head">
        <div>
          ${kicker("03", nikon.name)}
          <h2 id="nikon-title">
            Kamera sebenar. <span class="display-italic">Tanpa perlu membelinya.</span>
          </h2>
        </div>
        <p>
          Kamera mirrorless berkanta boleh tukar, bersama kanta zum 16-50mm. Untuk potret, majlis,
          produk dan video yang mahu rupa "kamera sebenar".
        </p>
      </div>
      <div class="product product--reverse">
        <div class="product__visual">
          ${photo("camera-nikon-z50ii", { sizes: "(min-width: 60rem) 44rem, 92vw" })}
          <p class="product__caption">${nikon.name} · kanta NIKKOR Z DX 16-50mm</p>
        </div>
        <div class="product__body">
          <p class="kicker">${cameraGuide[nikon.id]?.type ?? ""}</p>
          <h3 class="product__name">${nikon.name}</h3>
          <dl class="figures">
            ${nikonHighlights.map(
              (item) =>
                html`<div>
                  <dt>${item.label}</dt>
                  <dd>${item.figure}</dd>
                </div>`,
            )}
          </dl>
          <ul class="spec-list">
            ${nikonSpecs.map((spec) => html`<li><strong>${spec.title}</strong>${spec.text}</li>`)}
          </ul>
        </div>
      </div>
      <div class="nikon-set">
        <div class="nikon-set__card package package--base">
          <p class="package__type">Set ${nikon.name}</p>
          <h3>${setLabel(nikon.id)}</h3>
          <p class="package__price">${nikon.fromPrice}<small> / hari, mula</small></p>
          <ul class="package__list">
            ${nikonKit.map((item) => html`<li>${item}</li>`)}
          </ul>
          <a class="button button--block" href="/tempah?kamera=${nikon.id}">Tempah ${nikon.name}</a>
        </div>
        <figure class="nikon-set__detail">
          ${photo("detail-nikon-back", { sizes: "(min-width: 60rem) 36rem, 92vw" })}
          <figcaption>
            Skrin sentuh vari-angle 3.2 inci dan jejari elektronik OLED — rakam dari mana-mana
            sudut, walaupun di bawah matahari.
          </figcaption>
        </figure>
      </div>
    </div>
  </section>`;
}

function reasonsSection(): SafeHtml {
  return html`<section class="section section--paper-2 story" aria-labelledby="kenapa-title">
    <div class="container story__grid">
      <div class="story__lead">
        ${kicker("04", `Kenapa ${brand}`)}
        <h2 id="kenapa-title">Rakam lebih, <span class="display-italic">bimbang kurang.</span></h2>
        <p class="muted">
          Perkara yang kami buat untuk memudahkan anda, dari tempahan hingga pemulangan.
        </p>
      </div>
      <ol class="reasons">
        ${reasons.map(
          (reason) =>
            html`<li>
              <h3>${reason.title}</h3>
              <p>${reason.text}</p>
            </li>`,
        )}
      </ol>
    </div>
  </section>`;
}

function stepsSection(): SafeHtml {
  return html`<section class="section section--paper-2" aria-labelledby="cara-title" id="cara-sewa">
    <div class="container">
      <div class="section-head">
        <div>
          ${kicker("05", "Cara sewa")}
          <h2 id="cara-title">Lima langkah. <span class="display-italic">Tiada kejutan.</span></h2>
        </div>
        <p>${slotsNote} ${meetupNote}</p>
      </div>
      <ol class="timeline">
        ${steps.map(
          (step) =>
            html`<li>
              <h3>${step.title}</h3>
              <p>${step.text}</p>
            </li>`,
        )}
      </ol>
    </div>
  </section>`;
}

function trustSection(): SafeHtml {
  return html`<section class="section section--ink" aria-labelledby="yakin-title" id="yakin">
    <div class="container trust">
      <div>
        ${kicker("06", "Sewa dengan yakin")}
        <h2 id="yakin-title">
          Menyewa kamera daripada orang baharu?
          <span class="display-italic">Kami faham.</span>
        </h2>
        <p class="muted">
          Ini yang berlaku pada setiap sewaan — supaya anda tahu apa yang dijangka, dan kami berdua
          dilindungi.
        </p>
        <p>
          <a href="/polisi">Polisi sewaan</a> · <a href="/terma">Terma &amp; syarat</a> ·
          <a href="/privasi">Privasi</a>
        </p>
      </div>
      <div>
        <ul class="trust__list">
          ${trustPoints.map(
            (point) =>
              html`<li>
                <h3>${point.title}</h3>
                <p>${point.text}</p>
              </li>`,
          )}
        </ul>
        <p class="honest-note">
          Kami perniagaan tempatan yang baru bermula, jadi belum ada ulasan untuk dipaparkan. Kami
          hanya akan menunjukkan ulasan daripada pelanggan sebenar.
        </p>
      </div>
    </div>
  </section>`;
}

function pricingSection(): SafeHtml {
  return html`<section class="section" aria-labelledby="harga-title" id="harga">
    <div class="container">
      <div class="section-head">
        <div>
          ${kicker("07", "Harga")}
          <h2 id="harga-title">
            Harga telus, <span class="display-italic">dikira sebelum bayar.</span>
          </h2>
        </div>
        <p>Harga ikut kamera, set lengkap. Setiap 24 jam yang dimulakan dikira satu hari.</p>
      </div>
      <div class="pricing">
        <div>
          <div class="rate-tables">
            ${cameras.map(
              (item) =>
                html`<table class="rate-table">
                  <caption>
                    ${item.name}
                  </caption>
                  <thead class="visually-hidden">
                    <tr>
                      <th scope="col">Tempoh</th>
                      <th scope="col">Harga sewa</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${item.priceRows.map(
                      (row) =>
                        html`<tr>
                          <th scope="row">${row.label}</th>
                          <td>${row.price}</td>
                        </tr>`,
                    )}
                  </tbody>
                </table>`,
            )}
          </div>
          <p class="muted small">
            Deposit ${deposit} untuk setiap kamera, dipulangkan selepas sewaan.
          </p>
          <h3>Add-on ${pocket.name}, dicaj setiap hari</h3>
          <ul class="addon-rates">
            ${addOns.map(
              (item) =>
                html`<li class="addon-rate">
                  <p class="addon-rate__price">+${addOnPrice(item)}</p>
                  <h4>${item.name}</h4>
                  <p>${addOnDetails[item.code] ?? ""}</p>
                </li>`,
            )}
          </ul>
          <h3>Caj lain, jika berlaku</h3>
          <ul class="charges">
            <li>
              <strong>Lewat pulang</strong>
              Tempoh ihsan ${lateFee.grace.toString()} minit, kemudian ${lateFee.perBlock} bagi
              setiap ${lateFee.blockHours.toString()} jam, dihadkan kepada ${lateFee.cap} bagi
              setiap 24 jam.
            </li>
            <li>
              <strong>Pembatalan</strong>
              Lebih ${cancellation.fullAbove.toString()} jam sebelum ambil: bayaran balik penuh.
              Lebih dekat: tukar tarikh sekali atau caj ${cancellation.fee}.
              <a href="/polisi">Butiran</a>
            </li>
            <li>
              <strong>Kerosakan atau kehilangan</strong>
              Mengikut nilai ganti dalam perjanjian sewaan, ditolak daripada deposit.
            </li>
          </ul>
          <p class="muted small">Sewaan paling lama ${maxDays.toString()} hari. ${meetupNote}</p>
        </div>

        <form class="calculator card" id="kalkulator" aria-labelledby="kalkulator-title">
          <h3 id="kalkulator-title">Kira anggaran</h3>
          <label for="calc-camera">Kamera</label>
          <select id="calc-camera" name="product">
            ${cameras.map((item) => html`<option value="${item.id}">${item.name}</option>`)}
          </select>
          <label for="calc-days">Bilangan hari</label>
          <select id="calc-days" name="days">
            ${Array.from({ length: maxDays }, (_, index) => {
              const days = (index + 1).toString();
              return html`<option value="${days}">${days} hari</option>`;
            })}
          </select>
          ${
            addOns.length > 0
              ? html`<fieldset>
                  <legend>Add-on (setiap hari)</legend>
                  ${addOnInputs({ details: false })}
                </fieldset>`
              : null
          }
          <dl class="calculator__result" aria-live="polite">
            <div>
              <dt>Sewa</dt>
              <dd data-out="rental">${pocket.fromPrice}</dd>
            </div>
            <div>
              <dt>Add-on</dt>
              <dd data-out="addons">RM0</dd>
            </div>
            <div class="calculator__total">
              <dt>Jumlah sewa</dt>
              <dd data-out="charges">${pocket.fromPrice}</dd>
            </div>
            <div>
              <dt>Deposit (dipulangkan, berasingan)</dt>
              <dd data-out="deposit">${deposit}</dd>
            </div>
            <div class="calculator__total">
              <dt>Jumlah dibayar</dt>
              <dd data-out="total"></dd>
            </div>
          </dl>
          <a class="button button--block" href="/tempah" data-out="book"
            >Pilih tarikh &amp; tempah</a
          >
          <p class="muted small">
            Anggaran. Jumlah muktamad dikira semula oleh sistem sebelum anda membayar.
          </p>
        </form>
      </div>
    </div>
  </section>`;
}

function bookingShowcase(): SafeHtml | null {
  const shots = screenshots();
  if (!shots) return null;
  return html`<section
    class="section section--paper-2"
    aria-labelledby="tempah-title"
    id="tempah-online"
  >
    <div class="container">
      <div class="section-head">
        <div>
          ${kicker("08", "Tempah dalam talian")}
          <h2 id="tempah-title">
            Tempah dalam <span class="display-italic">beberapa minit.</span>
          </h2>
        </div>
        <p>
          Paparan sebenar sistem tempahan kami. Anda nampak tarikh yang kosong dan jumlah penuh
          sebelum membayar.
        </p>
      </div>
      <ul class="screens">
        <li>
          <figure>
            <img
              class="screen"
              src="/images/screens/calendar.webp"
              width="720"
              height="${shots.calendar}"
              alt="Langkah pertama tempahan LensaRent: pilih kamera, kemudian pilih tarikh kosong pada kalendar"
              loading="lazy"
              decoding="async"
            />
            <figcaption>
              <strong>Pilih kamera &amp; tarikh</strong>
              <span>Kalendar menunjukkan tarikh kosong bagi kamera yang anda pilih.</span>
            </figcaption>
          </figure>
        </li>
        <li>
          <figure>
            <img
              class="screen"
              src="/images/screens/summary.webp"
              width="720"
              height="${shots.summary}"
              alt="Ringkasan harga tempahan: sewa, add-on, deposit dan jumlah"
              loading="lazy"
              decoding="async"
            />
            <figcaption>
              <strong>Semak jumlah</strong>
              <span>Sewa, add-on dan deposit dipaparkan berasingan sebelum bayar.</span>
            </figcaption>
          </figure>
        </li>
        <li>
          <figure>
            <img
              class="screen"
              src="/images/screens/status.webp"
              width="720"
              height="${shots.status}"
              alt="Contoh halaman status tempahan selepas bayaran disahkan"
              loading="lazy"
              decoding="async"
            />
            <figcaption>
              <strong>Bayar &amp; terima pengesahan</strong>
              <span>Status tempahan dan resit sentiasa boleh disemak semula.</span>
            </figcaption>
          </figure>
        </li>
      </ul>
      <p><a class="button" href="/tempah">Cuba pilih tarikh</a></p>
    </div>
  </section>`;
}

function faqSection(): SafeHtml {
  return html`<section class="section" aria-labelledby="soalan-title" id="soalan">
    <div class="container faq-layout">
      <div>
        ${kicker("09", "Soalan lazim")}
        <h2 id="soalan-title">Soalan <span class="display-italic">sebelum menyewa.</span></h2>
        <div class="contact-card">
          <p><strong>Ada soalan lain?</strong></p>
          <p class="muted">Kami jawab melalui WhatsApp.</p>
          <a class="button button--whatsapp button--block" href="${whatsappGeneral}" rel="noopener"
            >WhatsApp kami</a
          >
        </div>
      </div>
      <div>${faqList()}</div>
    </div>
  </section>`;
}

function finale(): SafeHtml {
  return html`<section class="finale" aria-labelledby="finale-title">
    <div class="container finale__grid">
      <div class="finale__copy">
        ${kicker("11", "Sedia?")}
        <h2 id="finale-title">Sedia untuk cipta <span class="display-italic">momen anda?</span></h2>
        <p>
          Pilih tarikh anda sekarang — harga dikira serta-merta, dan tarikh ditahan sementara anda
          membayar. Tempah sekurang-kurangnya ${minLeadHours.toString()} jam lebih awal.
        </p>
        <div class="hero__actions">
          <a class="button button--large button--ivory" href="/tempah">Tempah sekarang</a>
          <a class="button button--large button--whatsapp" href="${whatsappGeneral}" rel="noopener"
            >WhatsApp kami</a
          >
        </div>
      </div>
      <div class="finale__visual" aria-hidden="true">
        <p class="finale__price"><small>Mula</small>${fromPrice}<small>/hari</small></p>
        <div class="finale__duo">
          ${photo("camera-nikon-z50ii", {
            sizes: "(min-width: 60rem) 20rem, 50vw",
            bare: true,
            className: "finale__camera finale__camera--nikon",
          })}
          ${photo("hero-pocket4p", {
            sizes: "(min-width: 60rem) 8rem, 20vw",
            bare: true,
            className: "finale__camera finale__camera--pocket",
          })}
        </div>
      </div>
    </div>
  </section>`;
}

function stickyCta(): SafeHtml {
  return html`<div class="sticky-cta" id="sticky-cta" data-hidden="true">
    <p class="sticky-cta__price">
      Mula ${fromPrice}/hari<small>${cameras.map((item) => item.name).join(" · ")}</small>
    </p>
    <a class="button" href="/tempah">Tempah</a>
  </div>`;
}

function select(
  id: string,
  label: string,
  values: readonly string[],
  labels: Readonly<Record<string, string>>,
): SafeHtml {
  return html`<div class="field">
    <label for="${id}">${label}</label>
    <select id="${id}" name="${id}" required aria-describedby="${id}-error">
      <option value="">Sila pilih</option>
      ${values.map((value) => html`<option value="${value}">${labels[value] ?? value}</option>`)}
    </select>
    <p class="field__error" id="${id}-error" hidden></p>
  </div>`;
}

function leadForm(context: BuildContext): SafeHtml {
  return html`<section class="section section--paper-2" aria-labelledby="semak-title" id="semak">
    <div class="container ask">
      <div>
        <p class="kicker"><span class="kicker__index">10</span> Tanya dahulu</p>
        <h2 id="semak-title">Belum pasti? Tinggalkan nombor anda.</h2>
        <p class="muted">
          Beritahu kami tarikh yang anda mahu. Kami hubungi anda melalui WhatsApp untuk menjawab
          soalan dan mengesahkan ketersediaan.
        </p>
      </div>
      <div>
        <form
          class="lead-form card"
          id="lead-form"
          novalidate
          data-sitekey="${context.turnstileSiteKey}"
        >
          <div class="field">
            <label for="name">Nama</label>
            <input
              id="name"
              name="name"
              autocomplete="name"
              required
              minlength="2"
              maxlength="80"
              aria-describedby="name-error"
            />
            <p class="field__error" id="name-error" hidden></p>
          </div>
          <div class="field">
            <label for="phone">No. telefon bimbit (WhatsApp)</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputmode="tel"
              autocomplete="tel"
              placeholder="012-345 6789"
              required
              maxlength="20"
              aria-describedby="phone-error"
            />
            <p class="field__error" id="phone-error" hidden></p>
          </div>
          <div class="field">
            <label for="desiredDate"
              >Tarikh diingini <span class="muted">(tidak wajib)</span></label
            >
            <input
              id="desiredDate"
              name="desiredDate"
              type="date"
              aria-describedby="desiredDate-error"
            />
            <p class="field__error" id="desiredDate-error" hidden></p>
          </div>
          ${select("usage", "Untuk apa?", LEAD_USAGES, LEAD_USAGE_LABELS)}
          ${select("source", "Dari mana anda tahu tentang kami?", LEAD_SOURCES, LEAD_SOURCE_LABELS)}
          <div class="field">
            <label class="check">
              <input
                id="consent"
                name="consent"
                type="checkbox"
                required
                aria-describedby="consent-error"
              />
              <span
                >Saya bersetuju ${brand} menghubungi saya melalui WhatsApp dan memproses maklumat
                ini mengikut <a href="/privasi">notis privasi</a>.</span
              >
            </label>
            <p class="field__error" id="consent-error" hidden></p>
          </div>
          <div class="turnstile" id="turnstile"></div>
          <p class="field__error" id="turnstileToken-error" hidden></p>
          <button class="button button--block" type="submit">Hantar</button>
          <p class="form-status" id="lead-status" role="status" aria-live="polite"></p>
        </form>
        <noscript>
          <p>
            Borang ini memerlukan JavaScript. Anda juga boleh
            <a href="${whatsappGeneral}">WhatsApp kami terus</a>.
          </p>
        </noscript>
        <p class="muted">
          Lebih suka bercakap terus? <a href="${whatsappGeneral}" rel="noopener">WhatsApp kami</a>.
        </p>
      </div>
    </div>
  </section>`;
}

/** The landing page: the conversion order of the redesign brief. */
export const landingPage: Page = {
  entry: "index",
  path: "/",
  title: `Sewa DJI Osmo Pocket 4P & Nikon Z50 II di ${areaLine} — mula ${fromPrice}/hari | ${brand}`,
  description: `Sewa kamera DJI Osmo Pocket 4P atau Nikon Z50 II di ${areaLine}, mula ${fromPrice} sehari. Pilih tarikh kosong, lihat jumlah penuh dan tempah dalam talian.`,
  script: "/src/main.ts",
  bodyClass: "has-sticky-cta",
  body: (context) =>
    html`${hero()} ${chooserSection()} ${pocketSection()} ${nikonSection()} ${reasonsSection()}
    ${stepsSection()} ${trustSection()} ${pricingSection()} ${bookingShowcase()} ${faqSection()}
    ${leadForm(context)} ${finale()} ${stickyCta()}`,
};
