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
  handoverFact,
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
          Gambar cantik, video kemas. <span class="display-italic">Sewa je, tak payah beli.</span>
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
          Ada dua kamera untuk disewa: DJI Osmo Pocket 4P untuk vlog dan jalan-jalan, Nikon Z50 II
          untuk potret, majlis dan gambar produk. Semua dah lengkap dalam set — pilih tarikh, tengok
          harga, terus book online.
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
          <a class="button button--large" href="/tempah">Book sekarang</a>
          <a class="button button--large button--light" href="#kamera">Compare dua kamera</a>
        </div>
      </div>
    </div>
    <div class="container">
      <ul class="facts" aria-label="Ringkasan">
        <li>
          <strong>${cameras.length.toString()} kamera</strong
          ><span>full set, terus boleh guna</span>
        </li>
        <li>
          <strong>${handoverWindow}</strong
          ><span>${handoverEveryDay ? "ambil & pulang setiap hari" : "waktu ambil & pulang"}</span>
        </li>
        <li><strong>${handoverFact.figure}</strong><span>${handoverFact.label}</span></li>
        <li><strong>1–${maxDays} hari</strong><span>tempoh sewa</span></li>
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
      ? `Gambar berlabel “Gambar: …” ialah gambar rasmi pengeluar (${listBm(makers)}) untuk model dan aksesori yang sama. `
      : ""
  }${
    illustrated
      ? "Gambar berlabel “ilustrasi AI” ialah ilustrasi — butiran kecil macam tulisan pada aksesori mungkin lain sikit. "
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
            <span class="display-italic">Pilih ikut apa yang anda nak hasilkan.</span>
          </h2>
        </div>
        <p>
          Satu tempahan untuk satu kamera. Deposit sama je, ${deposit}, dan dua-dua datang dalam set
          lengkap.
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
            <p class="choice__label">Sesuai kalau anda:</p>
            <ul class="choice__list">
              ${(guide?.pickIf ?? []).map((line) => html`<li>${line}</li>`)}
            </ul>
            <p class="choice__price">
              <small>Mula</small> ${item.fromPrice}<small>/hari · ${setLabel(item.id)}</small>
            </p>
            <div class="choice__actions">
              <a class="button" href="/tempah?kamera=${item.id}">Book ${item.name}</a>
              <a class="button button--ghost" href="#kamera-${item.id}">Tengok detail</a>
            </div>
          </li>`;
        })}
      </ul>
      <div class="compare-wrap">
        <table class="compare">
          <caption>
            Beza ringkas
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
            Kecil tapi stabil. <span class="display-italic">Pakej ikut gaya rakaman anda.</span>
          </h2>
        </div>
        <p>
          Setiap sewaan Pocket 4P dah ada set asas. Nak lebih? Tambah add-on bila perlu je — add-on
          dicaj ikut hari.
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
            Kamera poket dengan gimbal 3 paksi. Video tetap stabil walaupun sambil berjalan atau
            bercakap — hasil kemas tanpa perlu angkut peralatan besar.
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
          <a class="button button--block" href="/tempah?kamera=${pocket.id}">Book pakej asas</a>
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
                  >Book dengan Vlog Combo</a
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
                  ${lens.options.map((option) => option.name).join(" / ")}, atau dua-dua sekali.
                  ${filterBase} dah termasuk, tiada caj tambahan.
                </p>
                <a
                  class="button button--block button--ghost"
                  href="/tempah?kamera=${pocket.id}&addon=${lens.code}"
                  >Book dengan lens filter</a
                >
              </li>`
            : null
        }
      </ul>
      <figure class="detail-strip">
        ${photo("detail-hardcase", { sizes: "(min-width: 48rem) 20rem, 60vw", className: "on-panel" })}
        <figcaption>
          <strong>LionShield Hard Case dah ada dalam set asas.</strong> Kamera selamat dibawa ke
          mana-mana, siap dengan strap crossbody, wrist strap dan lanyard.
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
            Setiap snap, nampak pro. <span class="display-italic">Sewa ikut hari je.</span>
          </h2>
        </div>
        <p>
          Kamera mirrorless dengan kanta zum 16-50mm. Hebat untuk tangkap gambar — potret, majlis,
          gambar produk — dan boleh rakam video 4K juga.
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
          <a class="button button--block" href="/tempah?kamera=${nikon.id}">Book ${nikon.name}</a>
        </div>
        <div class="nikon-set__media">
          <figure class="nikon-set__detail">
            ${photo("detail-nikon-back", { sizes: "(min-width: 60rem) 36rem, 92vw" })}
            <figcaption>
              Skrin sentuh 3.2 inci yang boleh dipusing, dan viewfinder OLED — senang snap gambar
              atau rakam dari sudut mana pun, bawah matahari pun nampak.
            </figcaption>
          </figure>
          <figure class="nikon-set__lens">
            ${photo("detail-nikon-lens", { sizes: "(min-width: 40rem) 14rem, 60vw" })}
            <figcaption>
              <strong>Kanta yang datang dengan set: NIKKOR Z DX 16-50mm f/3.5-6.3 VR</strong>
              Ringan (135 g) dan boleh dipendekkan masa simpan. Zum dari 16mm — muat ramai orang
              dalam satu frame — sampai 50mm untuk potret. VR bantu kurangkan gambar kabur sebab
              tangan bergegar.
            </figcaption>
          </figure>
        </div>
      </div>
    </div>
  </section>`;
}

function reasonsSection(): SafeHtml {
  return html`<section class="section section--paper-2 story" aria-labelledby="kenapa-title">
    <div class="container story__grid">
      <div class="story__lead">
        ${kicker("04", `Kenapa ${brand}`)}
        <h2 id="kenapa-title">Guna puas-puas, <span class="display-italic">risau kurang.</span></h2>
        <p class="muted">Apa yang kami buat supaya semuanya senang — dari tempah sampai pulang.</p>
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
          <h2 id="cara-title">Lima step je. <span class="display-italic">Takde surprise.</span></h2>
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
          Risau nak sewa dengan orang yang tak kenal?
          <span class="display-italic">Kami faham.</span>
        </h2>
        <p class="muted">
          Ni apa yang berlaku setiap kali sewa — supaya anda tahu apa nak dijangka, dan dua-dua
          pihak terlindung.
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
          Kami perniagaan tempatan yang baru bermula, jadi belum ada ulasan untuk ditunjuk. Bila dah
          ada nanti, kami cuma akan papar ulasan daripada pelanggan sebenar.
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
            Harga jelas, <span class="display-italic">tahu total sebelum bayar.</span>
          </h2>
        </div>
        <p>
          Harga ikut kamera, untuk set lengkap. Setiap 24 jam dikira satu hari; lebih sikit pun
          dikira hari baru.
        </p>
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
            Deposit ${deposit} untuk setiap kamera, dapat balik lepas sewaan.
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
          <h3>Caj lain (kalau ada)</h3>
          <ul class="charges">
            <li>
              <strong>Lewat pulang</strong>
              Ada masa ihsan ${lateFee.grace.toString()} minit, lepas tu ${lateFee.perBlock} bagi
              setiap ${lateFee.blockHours.toString()} jam, maksimum ${lateFee.cap} bagi setiap 24
              jam.
            </li>
            <li>
              <strong>Pembatalan</strong>
              Lebih ${cancellation.fullAbove.toString()} jam sebelum ambil: bayaran balik penuh.
              Lebih dekat dari tu: tukar tarikh sekali atau caj ${cancellation.fee}.
              <a href="/polisi">Butiran</a>
            </li>
            <li>
              <strong>Kerosakan atau kehilangan</strong>
              Ikut nilai ganti dalam perjanjian sewaan, ditolak daripada deposit.
            </li>
          </ul>
          <p class="muted small">Sewaan paling lama ${maxDays.toString()} hari. ${meetupNote}</p>
        </div>

        <form class="calculator card" id="kalkulator" aria-labelledby="kalkulator-title">
          <h3 id="kalkulator-title">Kira harga</h3>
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
          <a class="button button--block" href="/tempah" data-out="book">Pilih tarikh &amp; book</a>
          <p class="muted small">
            Ni anggaran je. Total sebenar dikira semula oleh sistem sebelum anda bayar.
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
          ${kicker("08", "Booking online")}
          <h2 id="tempah-title">
            Book online, <span class="display-italic">siap dalam beberapa minit.</span>
          </h2>
        </div>
        <p>
          Ni paparan sebenar sistem tempahan kami. Anda boleh nampak tarikh kosong dan total penuh
          sebelum bayar.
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
              <span>Kalendar tunjuk tarikh kosong untuk kamera yang anda pilih.</span>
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
              <strong>Check total</strong>
              <span>Sewa, add-on dan deposit ditunjuk satu per satu sebelum bayar.</span>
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
              <strong>Bayar &amp; dapat confirmation</strong>
              <span>Status booking dan resit boleh check bila-bila masa.</span>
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
        ${kicker("09", "FAQ")}
        <h2 id="soalan-title">Soalan biasa <span class="display-italic">sebelum sewa.</span></h2>
        <div class="contact-card">
          <p><strong>Ada soalan lain?</strong></p>
          <p class="muted">Tanya je kat WhatsApp, kami jawab.</p>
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
        <h2 id="finale-title">Dah sedia <span class="display-italic">nak abadikan momen?</span></h2>
        <p>
          Pilih tarikh sekarang — harga keluar terus, dan tarikh dikunci untuk anda masa anda bayar.
          Book sekurang-kurangnya ${minLeadHours.toString()} jam awal.
        </p>
        <div class="hero__actions">
          <a class="button button--large button--ivory" href="/tempah">Book sekarang</a>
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
    <a class="button" href="/tempah">Book</a>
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
        <p class="kicker"><span class="kicker__index">10</span> Tanya dulu</p>
        <h2 id="semak-title">Belum pasti lagi? Tinggal je nombor anda.</h2>
        <p class="muted">
          Beritahu tarikh yang anda nak. Kami WhatsApp anda untuk jawab soalan dan sahkan tarikh tu
          masih kosong.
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
            <label for="desiredDate">Tarikh nak sewa <span class="muted">(tak wajib)</span></label>
            <input
              id="desiredDate"
              name="desiredDate"
              type="date"
              aria-describedby="desiredDate-error"
            />
            <p class="field__error" id="desiredDate-error" hidden></p>
          </div>
          ${select("usage", "Untuk apa?", LEAD_USAGES, LEAD_USAGE_LABELS)}
          ${select("source", "Macam mana anda tahu pasal kami?", LEAD_SOURCES, LEAD_SOURCE_LABELS)}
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
          Nak cakap terus? <a href="${whatsappGeneral}" rel="noopener">WhatsApp kami</a>.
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
  description: `Sewa kamera DJI Osmo Pocket 4P atau Nikon Z50 II di ${areaLine}, mula ${fromPrice} sehari. Pilih tarikh kosong, tengok total penuh dan book online.`,
  script: "/src/main.ts",
  bodyClass: "has-sticky-cta",
  body: (context) =>
    html`${hero()} ${chooserSection()} ${pocketSection()} ${nikonSection()} ${reasonsSection()}
    ${stepsSection()} ${trustSection()} ${pricingSection()} ${bookingShowcase()} ${faqSection()}
    ${leadForm(context)} ${finale()} ${stickyCta()}`,
};
