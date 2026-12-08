import {
  brand,
  cancellation,
  deposit,
  filterBase,
  lateFee,
  maxDays,
  minLeadHours,
  phoneDisplay,
  policyVersions,
  settings,
  whatsappGeneral,
} from "../content/facts";
import { meetupNote } from "../content/site";
import { draft } from "../render/drafts";
import type { SafeHtml } from "../render/html";
import { html } from "../render/html";
import type { Page } from "../render/layout";
import { faqList } from "./landing";

const LEGAL_DRAFT = "DRAF — BELUM DISEMAK PEGUAM";

function article(title: string, children: SafeHtml, options: { legal?: string } = {}): SafeHtml {
  return html`<article class="container narrow prose">
    <h1>${title}</h1>
    ${
      options.legal
        ? html`<p class="legal-draft" role="note">
            <strong>${LEGAL_DRAFT}</strong> · Versi ${options.legal}
          </p>`
        : null
    }
    ${children}
  </article>`;
}

const contact = html`WhatsApp <a href="${whatsappGeneral}">${phoneDisplay}</a>`;

export const termsPage: Page = {
  entry: "terma",
  path: "/terma",
  title: "Terma dan syarat",
  description: `Terma dan syarat sewaan kamera ${brand}.`,
  body: () =>
    draft(
      "Terma & syarat (perlu disemak peguam)",
      article(
        "Terma dan syarat sewaan",
        html`<h2>1. Tentang terma ini</h2>
          <p>
            Terma ini terpakai kepada setiap sewaan peralatan daripada ${brand}. Dengan membuat
            tempahan, anda bersetuju dengan terma ini serta <a href="/polisi">polisi sewaan</a> dan
            <a href="/privasi">notis privasi</a> kami.
          </p>
          <h2>2. Kelayakan penyewa</h2>
          <p>
            Penyewa mesti berumur 18 tahun ke atas dan menunjukkan MyKad yang sah semasa serahan.
            Gambar MyKad (depan dan belakang) dan gambar penyewa memegang peralatan diambil semasa
            serahan sebagai syarat sewaan; MyKad asal tidak ditahan (lihat
            <a href="/privasi">notis privasi</a>). Kami berhak menolak sewaan tanpa memberi sebab.
          </p>
          <h2>3. Tempahan dan bayaran</h2>
          <p>
            Tempahan hanya sah selepas kami mengesahkannya dan bayaran penuh (sewa, aksesori dan
            deposit) diterima. Tempahan perlu dibuat sekurang-kurangnya ${minLeadHours.toString()}
            jam sebelum masa ambil, untuk tempoh paling lama ${maxDays.toString()} hari.
          </p>
          <h2>4. Deposit keselamatan</h2>
          <p>
            Deposit ${deposit} dipegang sepanjang tempoh sewaan dan dipulangkan selepas unit
            diperiksa. Caj lewat, kerosakan atau aksesori yang hilang boleh ditolak daripada
            deposit.
          </p>
          <h2>5. Penjagaan peralatan</h2>
          <p>
            Penyewa bertanggungjawab menjaga peralatan dari saat serahan hingga dipulangkan,
            mengikut <a href="/panduan">panduan sewaan</a>. Peralatan tidak boleh disewakan semula
            atau dipinjamkan kepada orang lain.
          </p>
          <h2>6. Kerosakan dan kehilangan</h2>
          <p>
            Kerosakan atau kehilangan semasa tempoh sewaan ditanggung oleh penyewa, mengikut kos
            pembaikan atau harga ganti semasa yang dimaklumkan kepada penyewa. Amaun yang melebihi
            deposit akan dituntut secara berasingan.
          </p>
          <h2>7. Lewat pulang dan pembatalan</h2>
          <p>Seperti dalam <a href="/polisi">polisi sewaan</a>.</p>
          <h2>8. Had tanggungan</h2>
          <p>
            ${brand} tidak bertanggungjawab atas kehilangan data, rakaman atau kerugian tidak
            langsung akibat penggunaan peralatan. Sila salin rakaman anda sebelum memulangkan unit.
          </p>
          <h2>9. Undang-undang</h2>
          <p>Terma ini tertakluk kepada undang-undang Malaysia.</p>
          <h2>10. Hubungi kami</h2>
          <p>Sebarang pertanyaan: ${contact}.</p>`,
        { legal: policyVersions.terms },
      ),
    ),
};

export const privacyPage: Page = {
  entry: "privasi",
  path: "/privasi",
  title: "Notis privasi",
  description: `Bagaimana ${brand} mengumpul dan menggunakan data peribadi anda.`,
  body: () =>
    draft(
      "Notis privasi (perlu disemak peguam)",
      article(
        "Notis privasi",
        html`<p class="muted">
            <a href="#english" hreflang="en" lang="en">Privacy notice in English</a>
          </p>
          <p>
            Notis ini menerangkan bagaimana ${brand} memproses data peribadi anda menurut Akta
            Perlindungan Data Peribadi 2010.
          </p>
          <h2>Data yang kami kumpul</h2>
          <ul>
            <li>
              Borang minat: nama, nombor telefon bimbit, tarikh diingini, tujuan penggunaan dan dari
              mana anda mengetahui tentang kami.
            </li>
            <li>
              Tempahan dalam talian: nama, nombor telefon bimbit, alamat emel, tarikh, slot dan
              lokasi serahan, tambahan yang dipilih, jumlah bayaran dan rekod bayaran.
            </li>
            <li>
              Jika anda memilih penghantaran: alamat atau pin lokasi yang anda kongsi melalui
              WhatsApp, digunakan hanya untuk menghantar dan mengambil balik peralatan. Alamat tidak
              disimpan dalam sistem tempahan dalam talian.
            </li>
            <li>
              Semasa serahan (syarat wajib sewaan): gambar MyKad anda, depan dan belakang, dengan
              tanda “SALINAN UNTUK SEWAAN KAMERA ${brand} SAHAJA — [TARIKH]” pada gambar; gambar
              anda memegang peralatan; dan empat digit terakhir nombor MyKad, siapa yang
              mengesahkannya dan bila. <strong>MyKad asal tidak ditahan</strong>: kami hanya
              melihatnya dan mengambil gambarnya di hadapan anda.
            </li>
            <li>
              Untuk keselamatan: alamat IP dan nombor telefon anda disimpan dalam bentuk hash (tidak
              boleh dibaca) untuk menghalang penyalahgunaan borang.
            </li>
            <li>
              Gambar dan video keadaan peralatan semasa serahan dan pemulangan, sebagai bukti untuk
              urusan deposit.
            </li>
          </ul>
          <h2>Tujuan</h2>
          <p>
            Untuk menjawab pertanyaan anda, mengurus tempahan dan sewaan, mengesahkan identiti dan
            mencegah penipuan, merekod bukti serahan dan pemulangan, memulangkan deposit,
            menguruskan tuntutan atau pertikaian, membuat laporan kepada pihak berkuasa jika perlu,
            dan melindungi sistem kami daripada penyalahgunaan. Kami tidak menjual data anda atau
            berkongsinya untuk pemasaran.
          </p>
          <h2>Pendedahan dan lokasi data</h2>
          <p>
            Data disimpan dan diproses menggunakan Cloudflare (pangkalan data Cloudflare D1, di
            pusat data rantau Asia Pasifik); gambar serahan disimpan dalam storan Cloudflare R2 yang
            tidak terbuka kepada umum. Pengesahan keselamatan borang menggunakan Cloudflare
            Turnstile. Bayaran diproses oleh CHIP (nama, emel, telefon dan jumlah bayaran dikongsi
            untuk tujuan itu; butiran kad atau bank anda tidak sampai kepada kami). Emel pengesahan
            dan peringatan dihantar melalui Resend. Penyedia ini memproses data bagi pihak kami
            sahaja.
          </p>
          <p>
            Gambar MyKad dan gambar anda disimpan dengan selamat oleh pemilik ${brand} sahaja,
            berasingan daripada sistem tempahan dalam talian, dan hanya didedahkan kepada polis,
            tribunal, mahkamah atau peguam apabila perlu bagi tujuan di atas.
          </p>
          <h2>Tempoh simpanan</h2>
          <p>
            Kami menyimpan data hanya selama perlu untuk tujuan di atas dan untuk rekod perakaunan
            yang dikehendaki undang-undang. Gambar serahan dipadam secara automatik
            ${settings.retention.photoHours} jam selepas deposit dipulangkan tanpa pertikaian; jika
            ada pertikaian, gambar disimpan sehingga ia selesai. Gambar MyKad dan gambar anda
            dimusnahkan sejurus deposit dipulangkan tanpa pertikaian; jika ada pertikaian, ia
            disimpan sehingga pertikaian selesai. Rekod emel yang telah dihantar dipadam selepas 90
            hari.
          </p>
          <h2>Hak anda</h2>
          <p>
            Anda boleh meminta akses kepada, atau pembetulan, data peribadi anda, dan menarik balik
            persetujuan pada bila-bila masa, dengan menghubungi kami melalui ${contact}.
          </p>
          <h2>Persetujuan</h2>
          <p>
            Dengan menandakan kotak persetujuan pada borang, anda bersetuju data anda diproses
            seperti dalam notis ini. Versi notis yang anda setujui direkodkan bersama penyerahan
            anda.
          </p>
          <section class="notice-translation" id="english" lang="en" aria-labelledby="privacy-en">
            <h2 id="privacy-en">Privacy notice (English)</h2>
            <p>
              This notice explains how ${brand} processes your personal data under the Personal Data
              Protection Act 2010. It is the English version of the notice above; both versions have
              the same meaning.
            </p>
            <h3>Data we collect</h3>
            <ul>
              <li>
                Interest form: name, mobile number, preferred date, intended use and how you heard
                about us.
              </li>
              <li>
                Online booking: name, mobile number, email address, dates, handover slots and
                locations, add-ons chosen, amounts paid and payment records.
              </li>
              <li>
                At handover (a condition of rental): photos of your MyKad, front and back, marked
                “SALINAN UNTUK SEWAAN KAMERA ${brand} SAHAJA — [DATE]” (copy for ${brand} camera
                rental only); a photo of you holding the equipment; and the last four digits of your
                MyKad number, who checked it and when.
                <strong>Your original MyKad is never held</strong>: we only look at it and
                photograph it in front of you.
              </li>
              <li>
                For security: your IP address and phone number are stored as a hash (unreadable) to
                prevent misuse of our forms.
              </li>
              <li>
                Photos and videos of the equipment's condition at handover and return, as evidence
                for deposit matters.
              </li>
            </ul>
            <h3>Purposes</h3>
            <p>
              To answer your enquiries, manage bookings and rentals, verify identity and prevent
              fraud, record evidence of handover and return, refund deposits, handle claims or
              disputes, report to the authorities where necessary, and protect our systems from
              misuse. We do not sell your data or share it for marketing.
            </p>
            <h3>Disclosure and where data is kept</h3>
            <p>
              Data is stored and processed using Cloudflare (Cloudflare D1 database, in data centres
              in the Asia-Pacific region); handover photos are stored in Cloudflare R2 storage that
              is not public. Form security checks use Cloudflare Turnstile. Payments are processed
              by CHIP (your name, email, phone number and the amount are shared for that purpose;
              your card or bank details never reach us). Confirmation and reminder emails are sent
              through Resend. These providers process data on our behalf only.
            </p>
            <p>
              Photos of your MyKad and of you are kept securely by the owner of ${brand} only,
              separately from the online booking system, and are disclosed only to the police, a
              tribunal, a court or lawyers where necessary for the purposes above.
            </p>
            <h3>How long we keep data</h3>
            <p>
              We keep data only as long as needed for the purposes above and for accounting records
              required by law. Handover photos are deleted automatically
              ${settings.retention.photoHours} hours after the deposit is refunded without dispute;
              if there is a dispute, they are kept until it is resolved. Photos of your MyKad and of
              you are destroyed as soon as the deposit is refunded without dispute; if there is a
              dispute, they are kept until it is resolved. Records of sent emails are deleted after
              90 days.
            </p>
            <h3>Your rights</h3>
            <p>
              You may ask to access or correct your personal data, or withdraw your consent at any
              time, by contacting us via ${contact}.
            </p>
            <h3>Consent</h3>
            <p>
              By ticking the consent box on a form, you agree to your data being processed as
              described in this notice. The version of the notice you agreed to is recorded with
              your submission.
            </p>
          </section>`,
        { legal: policyVersions.privacy },
      ),
    ),
};

export const policyPage: Page = {
  entry: "polisi",
  path: "/polisi",
  title: "Polisi sewaan",
  description: `Deposit, pembatalan dan lewat pulang untuk sewaan ${brand}.`,
  body: () =>
    draft(
      "Polisi sewaan (perlu disemak peguam)",
      article(
        "Polisi sewaan",
        html`<h2>Deposit</h2>
          <p>
            Setiap sewaan memerlukan deposit keselamatan ${deposit}, dibayar bersama sewa. Deposit
            dipulangkan melalui DuitNow selepas unit dipulangkan dan diperiksa. Jika ada caj lewat,
            kerosakan atau aksesori hilang, amaun itu ditolak dan bakinya dipulangkan.
          </p>
          <h2>Pembatalan</h2>
          <table class="policy-table">
            <thead>
              <tr>
                <th scope="col">Bila dibatalkan</th>
                <th scope="col">Apa yang berlaku</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Lebih ${cancellation.fullAbove.toString()} jam sebelum ambil</th>
                <td>Bayaran balik penuh, tolak caj sebenar gerbang pembayaran.</td>
              </tr>
              <tr>
                <th scope="row">
                  ${cancellation.feeFrom.toString()}–${cancellation.fullAbove.toString()} jam
                  sebelum ambil
                </th>
                <td>
                  Tukar tarikh sekali secara percuma, atau bayaran balik tolak ${cancellation.fee}.
                </td>
              </tr>
              <tr>
                <th scope="row">Kurang ${cancellation.feeFrom.toString()} jam, atau tidak hadir</th>
                <td>${cancellation.fee} dilucutkan; baki termasuk deposit dipulangkan.</td>
              </tr>
              <tr>
                <th scope="row">Dibatalkan oleh ${brand}</th>
                <td>Bayaran balik 100%.</td>
              </tr>
            </tbody>
          </table>
          <h2>Lewat pulang</h2>
          <p>
            Tempoh ihsan ${lateFee.grace.toString()} minit selepas slot pemulangan tamat. Selepas
            itu, ${lateFee.perBlock} bagi setiap ${lateFee.blockHours.toString()} jam yang
            dimulakan, dihadkan kepada ${lateFee.cap} bagi setiap 24 jam. Caj lewat disahkan oleh
            kami sebelum ditolak daripada deposit.
          </p>
          <h2>Serahan dan pemulangan</h2>
          <p>${meetupNote} Serahan dan pemulangan dibuat dalam slot masa yang dipersetujui.</p>
          <h2>Add-on dan aksesori</h2>
          <p>
            Add-on dicaj bagi setiap hari sewa. ${filterBase} disertakan percuma bersama add-on lens
            filter. Semua item dalam set asas dan add-on mesti dipulangkan bersama unit.
          </p>
          <h2>Kerosakan dan kehilangan</h2>
          <p>
            Kerosakan, termasuk haus dan lusuh, serta item yang hilang boleh dicaj mengikut nilai
            ganti dalam perjanjian sewaan, dan ditolak daripada deposit.
          </p>`,
        { legal: policyVersions.rentalPolicy },
      ),
    ),
};

export const guidePage: Page = {
  entry: "panduan",
  path: "/panduan",
  title: "Panduan sewaan",
  description: `Apa yang perlu dibuat sebelum, semasa dan selepas menyewa daripada ${brand}.`,
  body: () =>
    article(
      "Panduan sewaan",
      html`<h2>Sebelum hari ambil</h2>
        <ul>
          <li>Pastikan tempahan anda telah disahkan melalui WhatsApp.</li>
          <li>
            Sediakan MyKad yang sah. Semasa serahan kami mengambil gambarnya dan gambar anda
            memegang kamera; MyKad asal tidak ditahan.
          </li>
          <li>Bawa kad memori atau telefon untuk menyimpan rakaman jika perlu.</li>
        </ul>
        <h2>Semasa serahan</h2>
        <ul>
          <li>Semak kit bersama kami dan pastikan semua item ada.</li>
          <li>Minta kami tunjukkan cara asas menggunakan kamera jika ini kali pertama anda.</li>
        </ul>
        <h2>Semasa menggunakan</h2>
        <ul>
          <li>Jauhkan kamera daripada air, pasir dan habuk. Kamera ini tidak kalis air.</li>
          <li>Jangan paksa gimbal bergerak dengan tangan; biarkan ia bergerak sendiri.</li>
          <li>Simpan dalam sarung apabila tidak digunakan.</li>
        </ul>
        <h2>Sebelum memulangkan</h2>
        <ul>
          <li>Salin semua rakaman anda. Kami akan memadam storan selepas pemulangan.</li>
          <li>
            Pulangkan semua item dalam kit, dalam slot dan di lokasi yang dipilih semasa tempahan.
          </li>
        </ul>
        <h2>Deposit</h2>
        <p>
          Deposit ${deposit} dipulangkan melalui DuitNow selepas unit diperiksa. Lihat
          <a href="/polisi">polisi sewaan</a> untuk butiran.
        </p>
        <p>Ada soalan? ${contact}.</p>`,
    ),
};

export const faqPage: Page = {
  entry: "soalan-lazim",
  path: "/soalan-lazim",
  title: "Soalan lazim",
  description: `Jawapan kepada soalan lazim tentang sewaan DJI Osmo Pocket 4P dan Nikon Z50 II di ${brand}.`,
  body: () =>
    article(
      "Soalan lazim",
      html`${faqList()}
        <p>Soalan anda tiada di sini? ${contact}.</p>
        <p><a class="button" href="/#semak">Semak tarikh</a></p>`,
    ),
};

export const notFoundPage: Page = {
  entry: "404",
  path: "/404",
  title: "Halaman tidak dijumpai",
  description: "Halaman ini tidak wujud.",
  noindex: true,
  hidden: true,
  body: () =>
    article(
      "Halaman tidak dijumpai",
      html`<p>Pautan ini mungkin salah atau telah dialihkan.</p>
        <p><a class="button" href="/">Kembali ke laman utama</a></p>`,
    ),
};

export const adminPage: Page = {
  entry: "admin/index",
  path: "/admin/",
  title: "Admin",
  description: `Panel admin ${brand}.`,
  noindex: true,
  hidden: true,
  bare: true,
  script: "/src/admin.ts",
  body: () =>
    html`<div
      id="admin-app"
      class="admin"
      data-brand="${brand}"
      data-whatsapp="${settings.businessInfo.whatsappE164}"
    >
      <noscript>Panel admin memerlukan JavaScript.</noscript>
    </div>`,
};
