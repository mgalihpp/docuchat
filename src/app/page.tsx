import { AuthLink } from "@/components/landing/cta";
import { redirect } from "next/navigation";

import { Features } from "@/components/landing/features";
import { HeroDemo } from "@/components/landing/hero-demo";
import {
  FAQ,
  FOLDER_ROWS,
  FREE_PLAN,
  PRIVACY,
  PRO_PLAN,
} from "@/components/landing/data";
import { Navbar } from "@/components/landing/navbar";
import { UseCases } from "@/components/landing/use-cases";
import { Check, Cite, FileBadge, Icon, Logo } from "@/components/landing/ui";
import { MARKETING_ONLY } from "@/lib/launch";

const SECTION = "mx-auto max-w-[1240px] px-4 md:px-6";

function ColumnText({ h, p }: { h: string; p: string }) {
  return (
    <div className="rv">
      <h3 className="h3">{h}</h3>
      <p className="mut mt-2 text-base leading-[1.6]">{p}</p>
    </div>
  );
}

export default async function Home() {
  if (!MARKETING_ONLY) {
    // Import dinamis: modul auth butuh env server lengkap, yang tidak ada di mode marketing-only.
    const { getSession } = await import("@/server/auth");
    if (await getSession()) redirect("/documents");
  }

  return (
    <div className="landing overflow-x-clip bg-white">
      <div className="flex items-center justify-center gap-2 bg-[#F6F5F4] px-4 py-2.5 text-[13px] md:gap-3 md:px-6 md:py-3 md:text-sm">
        <span className="rounded-full bg-black px-2 py-0.5 text-xs font-semibold text-white">Baru</span>
        Sekarang bisa baca PDF hasil scan
        <a href="#fitur" className="hidden items-center gap-1 font-medium sm:inline-flex">
          Lihat caranya
          <Icon d="M5 12h14M13 6l6 6-6 6" size={12} sw={2.4} />
        </a>
      </div>

      <Navbar />

      <main>
        {/* Hero */}
        <section id="top" className="px-5 pt-12 text-center md:px-6 md:pt-24">
          <h1 className="h1 up mx-auto max-w-[980px]">Tanya dokumenmu, cek sendiri sumbernya.</h1>
          <p className="lead up mx-auto mt-5 max-w-[640px]" style={{ animationDelay: ".08s" }}>
            DocuChat membaca kontrak, SOP, dan peraturan perusahaanmu. Setiap jawaban datang dengan halaman tempat ia
            tertulis.
          </p>
          <div
            className="up mt-8 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center"
            style={{ animationDelay: ".16s" }}
          >
            <AuthLink className="pill blk" href="/sign-up">
              Coba DocuChat gratis
            </AuthLink>
            <a className="pill gry" href="#produk">
              Lihat cara kerjanya
            </a>
          </div>
          <p className="mut up mt-4 text-sm" style={{ animationDelay: ".22s" }}>
            Gratis untuk 3 dokumen. Tidak perlu kartu kredit.
          </p>
        </section>

        <section id="produk" className={`${SECTION} mt-10 md:mt-16`}>
          <HeroDemo />
        </section>

        {/* Cara kerja */}
        <section className={`${SECTION} pt-24 md:pt-[140px]`}>
          <h2 className="h2 rv mx-auto max-w-[820px] text-center">
            DocuChat membaca semua halaman, kamu cukup bertanya.
          </h2>
          <div className="mt-10 grid gap-6 rounded-2xl bg-[#F6F5F4] p-4 md:mt-14 md:grid-cols-3 md:gap-10 md:p-10">
            <div className="win flex flex-col gap-1 p-5 md:h-[340px]">
              <span className="text-[13px] font-semibold text-black/55">Folder HR</span>
              {FOLDER_ROWS.map((r) => (
                <span
                  key={r.n}
                  className="grid grid-cols-[30px_1fr_auto] items-center gap-2.5 border-t border-black/[0.06] py-2.5 text-[13px]"
                >
                  <FileBadge k={r.k} bg={r.ib} color={r.ic} className="size-[30px] text-[9px]" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{r.n}</span>
                    <span className="mut text-xs">{r.p}</span>
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={{ background: r.bg, color: r.c }}
                  >
                    {r.s}
                  </span>
                </span>
              ))}
            </div>
            <div className="win flex flex-col gap-4 p-5 text-sm leading-[1.55] md:h-[340px]">
              <span className="text-[13px] font-semibold text-black/55">Chat</span>
              <span className="max-w-[85%] self-end rounded-[14px_14px_4px_14px] bg-[#F6F5F4] px-3.5 py-2.5">
                Cuti tahunan berapa hari? Bandingkan PKB dengan SOP-nya.
              </span>
              <span className="flex gap-2.5">
                <span className="grid size-[26px] flex-none place-items-center rounded-lg bg-black">
                  <Icon d="M14 3H7a2 2 0 0 0-2 2v14h12V8z" size={13} stroke="#fff" sw={2.6} />
                </span>
                <span>
                  Keduanya sama: 12 hari setelah bekerja 12 bulan <Cite n={1} /> <Cite n={2} />
                </span>
              </span>
              <span className="mut mt-auto flex h-11 items-center rounded-[10px] border border-black/10 px-3.5">
                Tanya soal dokumenmu
              </span>
            </div>
            <div className="win flex flex-col gap-3 p-5 text-[13px] leading-[1.7] md:h-[340px]">
              <span className="flex items-center justify-between">
                <span className="font-semibold">PKB-2026.pdf</span>
                <span className="mut text-xs">Hal. 22</span>
              </span>
              <span className="mut">Pasal 14. Cuti tahunan</span>
              <span>
                <Cite n={1} />{" "}
                <span className="mk">
                  (1) Karyawan yang sudah bekerja 12 bulan berturut-turut berhak atas cuti tahunan 12 hari kerja.
                </span>
              </span>
              <span className="mut">
                (2) Cuti tahunan diajukan paling lambat 7 hari sebelumnya melalui atasan langsung.
              </span>
              <span className="mut">(3) Sisa cuti yang tidak diambil hangus setelah 6 bulan.</span>
            </div>
          </div>
          <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10 md:px-10">
            <ColumnText h="Satu tempat untuk semua dokumen" p="Kontrak, SOP, dan peraturan perusahaan tersimpan per folder. Tidak perlu mencari file di chat atau email lagi." />
            <ColumnText h="Tanya seperti ke rekan kerja" p="Pakai bahasa sehari-hari, Indonesia atau Inggris. Ke satu dokumen, atau satu folder sekaligus." />
            <ColumnText h="Jawaban yang bisa dicek" p="Setiap jawaban punya nomor sumber. Klik nomornya, kalimat aslinya langsung ditandai di halamannya." />
          </div>
        </section>

        {/* Fitur */}
        <section id="fitur" className={`${SECTION} pt-24 md:pt-[140px]`}>
          <h2 className="h2 rv max-w-[760px]">Semua yang kamu butuhkan untuk membaca dokumen panjang.</h2>
          <Features />
        </section>

        {/* Kutipan */}
        <section className="mx-auto max-w-[860px] px-6 pt-20 text-center md:pt-[120px]">
          <p className="rv m-0 font-serif-italic text-[26px] italic leading-[1.3] tracking-[-0.4px] md:text-[34px] md:leading-[44px]">
            &ldquo;Kamu tidak perlu membaca ulang 80 halaman untuk satu jawaban. Tanya saja, lalu cek kalimat aslinya.&rdquo;
          </p>
        </section>

        {/* Folder */}
        <section className={`${SECTION} pt-24 md:pt-[140px]`}>
          <div className="flex items-end justify-between gap-8">
            <div className="flex max-w-[680px] flex-col gap-3.5">
              <h2 className="h2 rv">Tanya satu folder, DocuChat cari di semua filenya.</h2>
              <p className="lead rv">
                Pilih &ldquo;Seluruh folder HR&rdquo;, lalu tanya. Jawabannya menyebut file dan halaman mana yang dipakai.
              </p>
              <a href="#harga" className="text-base font-medium text-[#4F46E5]">
                Lihat paket Pro
              </a>
            </div>
          </div>
          <div className="rv mt-10 hidden h-[460px] overflow-hidden rounded-2xl bg-[#F6F5F4] md:block">
            <div className="relative size-full">
              <svg className="absolute inset-0" width="100%" height="100%" viewBox="0 0 1192 460" preserveAspectRatio="none" fill="none" aria-hidden="true">
                {[83, 163, 243, 323].map((y) => (
                  <path key={y} className="flow" d={`M308 ${y} C 450 ${y}, 480 230, 596 230`} stroke="#A5B4FC" strokeWidth="2" />
                ))}
                <path className="flow" d="M596 230 C 700 230, 720 230, 780 230" stroke="#4F46E5" strokeWidth="2" />
              </svg>
              <div className="absolute left-12 top-[54px] flex flex-col gap-[22px]">
                {FOLDER_ROWS.map((r) => (
                  <span key={r.n} className="win box-border flex h-[58px] w-[260px] items-center gap-3 px-3.5 shadow-[0_4px_14px_rgba(0,0,0,.06)]">
                    <FileBadge k={r.k} bg={r.ib} color={r.ic} className="h-9 w-[30px] text-[8px]" />
                    <span className="flex min-w-0 flex-col text-sm font-medium">
                      <span className="truncate">{r.n}</span>
                      <span className="mut text-xs font-normal">{r.p}</span>
                    </span>
                  </span>
                ))}
              </div>
              <span className="absolute left-[556px] top-[190px] box-border grid size-20 place-items-center rounded-full border-[2.5px] border-black bg-white">
                <Icon d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4" size={30} sw={2.2} />
                <span className="orbit absolute -inset-3.5 rounded-full border-[1.5px] border-dashed border-[#A5B4FC]" />
              </span>
              <div className="win absolute left-[780px] right-12 top-[70px] flex flex-col gap-3 p-[22px] text-sm leading-[1.6]">
                <span className="flex self-start rounded-lg bg-[#F6F5F4] p-[3px] text-xs">
                  <span className="px-2.5 py-1 text-black/50">PKB-2026.pdf</span>
                  <span className="rounded-md bg-white px-2.5 py-1 font-medium shadow-[0_1px_2px_rgba(0,0,0,.1)]">Seluruh folder HR</span>
                </span>
                <b className="font-semibold">Berapa hari cuti tahunan, dan cara mengajukannya bagaimana?</b>
                <span>
                  Kamu dapat <b>12 hari</b> setelah bekerja 12 bulan <Cite n={1} />. Ajukan lewat atasan langsung paling
                  lambat 7 hari sebelumnya <Cite n={2} />.
                </span>
                <span className="mut border-t border-black/[0.06] pt-2.5 text-xs">
                  1 · PKB-2026.pdf, hal. 22
                  <br />2 · SOP-Cuti.pdf, hal. 3
                </span>
              </div>
            </div>
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
            <ColumnText h="Tidak perlu tahu filenya" p="Kamu tidak harus ingat aturan cuti ada di PKB atau di SOP. Tanya saja ke foldernya." />
            <ColumnText h="Kalau tidak ada, dibilang tidak ada" p="DocuChat hanya menjawab dari dokumenmu. Kalau jawabannya tidak tertulis, kamu diberi tahu, bukan dikarang." />
            <ColumnText h="Ringkasan sekali klik" p="Dokumen 100 halaman jadi poin-poin penting, dan setiap poinnya tetap membawa nomor sumber." />
          </div>
        </section>

        {/* Untuk siapa */}
        <section id="untuk" className="pt-24 md:pt-[140px]">
          <UseCases />
        </section>

        {/* Harga */}
        <section id="harga" className={`${SECTION} pt-24 md:pt-40`}>
          <h2 className="h2 rv max-w-[720px]">Mulai gratis. Bayar dalam Rupiah kalau sudah cocok.</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <div className="gray rv flex flex-col gap-2.5 p-6 md:p-8">
              <span className="text-2xl font-bold">Free</span>
              <span className="text-base">
                <b className="text-[32px] tracking-[-1px]">Rp0</b> <span className="mut">selamanya</span>
              </span>
              <span className="mut text-[15px]">Untuk mencoba dengan beberapa dokumen.</span>
              <AuthLink className="pill mb-3.5 mt-2.5 self-start border border-black/10 bg-white" href="/sign-up">
                Daftar
              </AuthLink>
              <b className="text-sm">Sudah termasuk:</b>
              {FREE_PLAN.map((i) => (
                <span key={i} className="flex gap-2.5 py-[3px] text-[15px]">
                  <Check />
                  {i}
                </span>
              ))}
            </div>
            <div className="gray rv flex flex-col gap-2.5 p-6 md:p-8">
              <span className="flex flex-wrap items-center gap-2.5 text-2xl font-bold">
                Pro
                <span className="rounded-md bg-[#E0E7FF] px-2 py-[3px] text-xs font-medium text-[#3730A3]">
                  Paling banyak dipilih
                </span>
              </span>
              <span className="text-base">
                <b className="text-[32px] tracking-[-1px]">Rp79.000</b> <span className="mut">per bulan</span>
              </span>
              <span className="mut text-[15px]">Untuk yang setiap hari membaca dokumen.</span>
              <AuthLink className="pill blk mb-3.5 mt-2.5 self-start" href="/sign-up">
                Pilih Pro
              </AuthLink>
              <b className="text-sm">Semua di Free, ditambah:</b>
              {PRO_PLAN.map((i) => (
                <span key={i} className="flex gap-2.5 py-[3px] text-[15px]">
                  <Check />
                  {i}
                </span>
              ))}
            </div>
          </div>
          <p className="mut mt-5 text-[15px]">Bayar pakai QRIS, virtual account, GoPay, OVO, atau DANA.</p>
        </section>

        {/* Privasi */}
        <section className={`${SECTION} pt-24 md:pt-[140px]`}>
          <h2 className="h2 rv">Dokumenmu tetap milikmu.</h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 md:grid-cols-4 md:gap-10">
            {PRIVACY.map((v) => (
              <div key={v.h} className="rv flex flex-col gap-2.5">
                <Icon d={v.icon} size={24} stroke="#000" />
                <h3 className="h3">{v.h}</h3>
                <p className="mut m-0 text-[15px] leading-[1.6]">{v.p}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-[880px] px-4 pt-24 md:px-6 md:pt-[140px]">
          <h2 className="h2 rv mb-6">Pertanyaan yang sering muncul</h2>
          {FAQ.map((q) => (
            <details key={q.q} className="border-t border-black/10 py-5">
              <summary className="flex cursor-pointer list-none justify-between gap-4 text-lg font-semibold">
                {q.q}
                <Icon d="M6 9l6 6 6-6" size={20} className="chev flex-none" />
              </summary>
              <p className="mut mt-3 text-base leading-[1.65]">{q.a}</p>
            </details>
          ))}
        </section>

        {/* CTA */}
        <section className="flex flex-col items-center gap-5 px-6 pb-24 pt-24 text-center md:gap-6 md:pb-[140px] md:pt-40">
          <svg className="float" width="180" height="120" viewBox="0 0 180 120" fill="none" stroke="#000" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="56" cy="62" r="40" fill="#FDBA74" stroke="none" />
            <circle cx="128" cy="56" r="34" fill="#A5B4FC" stroke="none" />
            <path d="M40 22h40l14 14v64H40z" fill="#FFF" />
            <path d="M80 22v14h14M52 54h28M52 66h22M52 78h16" />
            <path d="M104 40h52a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8h-30l-12 10v-10h-10a8 8 0 0 1-8-8V48a8 8 0 0 1 8-8z" fill="#FFF" />
            <path d="M116 58h30M116 66h18" />
          </svg>
          <h2 className="rv m-0 text-[40px] font-bold leading-[1.06] tracking-[-0.035em] md:text-[64px]">
            Upload satu dokumen.
            <br />
            Tanya sekarang.
          </h2>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <AuthLink className="pill blk" href="/sign-up">
              Coba DocuChat gratis
            </AuthLink>
            <AuthLink className="pill gry" href="/sign-in">
              Masuk
            </AuthLink>
          </div>
        </section>
      </main>

      <footer className="border-t border-black/[0.08]">
        <div className="mx-auto grid max-w-[1240px] grid-cols-2 gap-8 px-4 pb-16 pt-14 text-sm md:grid-cols-[1.4fr_repeat(3,1fr)] md:px-6">
          <div className="col-span-2 flex flex-col gap-4 md:col-span-1">
            <Logo />
            <span className="mut">© 2026 DocuChat</span>
          </div>
          <div className="flex flex-col gap-2.5">
            <b className="font-semibold">Produk</b>
            <a className="mut" href="#produk">Cara kerja</a>
            <a className="mut" href="#fitur">Fitur</a>
            <a className="mut" href="#harga">Harga</a>
          </div>
          {!MARKETING_ONLY && (
            <div className="flex flex-col gap-2.5">
              <b className="font-semibold">Akun</b>
              <AuthLink className="mut" href="/sign-in">Masuk</AuthLink>
              <AuthLink className="mut" href="/sign-up">Daftar</AuthLink>
            </div>
          )}
          <div className="flex flex-col gap-2.5">
            <b className="font-semibold">Lainnya</b>
            <a className="mut" href="#top">Privasi</a>
            <a className="mut" href="#top">Syarat layanan</a>
            <a className="mut" href="#top">Kontak</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
