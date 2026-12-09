export const ICON = {
  doc: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4",
  chat: "M21 12a8 8 0 0 1-12 7l-5 1 1-4a8 8 0 1 1 16-4z",
  scan: "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16",
  list: "M4 6h16M4 12h10M4 18h7",
} as const;

export const NAV = [
  { href: "#produk", label: "Produk" },
  { href: "#fitur", label: "Fitur" },
  { href: "#untuk", label: "Untuk siapa" },
  { href: "#harga", label: "Harga" },
];

export const DOCK = [
  { k: "PDF", bg: "#FEE2E2", c: "#B91C1C", active: true },
  { k: "DOC", bg: "#DBEAFE", c: "#1D4ED8", active: true },
  { k: "SCAN", bg: "#FEF3C7", c: "#B45309", active: false },
  { k: "TXT", bg: "#F4F3EF", c: "#44403C", active: false },
  { k: "MD", bg: "#E0E7FF", c: "#4338CA", active: false },
];

export const FOLDER_ROWS = [
  { n: "PKB-2026.pdf", p: "86 halaman", s: "Siap", bg: "#DCFCE7", c: "#166534", k: "PDF", ib: "#FEE2E2", ic: "#B91C1C" },
  { n: "Peraturan-Perusahaan.pdf", p: "42 halaman", s: "Siap", bg: "#DCFCE7", c: "#166534", k: "PDF", ib: "#FEE2E2", ic: "#B91C1C" },
  { n: "Kontrak-PKWT.docx", p: "12 halaman", s: "Siap", bg: "#DCFCE7", c: "#166534", k: "DOC", ib: "#DBEAFE", ic: "#1D4ED8" },
  { n: "SOP-Cuti.pdf", p: "6 halaman", s: "Sedang dibaca", bg: "#FEF3C7", c: "#92400E", k: "PDF", ib: "#FEE2E2", ic: "#B91C1C" },
];

export const FEATURE_TABS = [
  {
    label: "Tanya dokumen",
    icon: ICON.chat,
    bg: "#F9D2B6",
    title: "PKB-2026.pdf",
    cols: ["Pertanyaan", "Pasal", "Jawaban"],
    q: "Kalau lembur di hari libur, dibayar berapa?",
    a: "Untuk 8 jam pertama, upah lemburnya 2 kali upah per jam. Jam ke-9 dihitung 3 kali.",
    rows: [
      ["Masa percobaan berapa lama?", "Pasal 8", "Paling lama 3 bulan, hanya karyawan tetap"],
      ["Lembur di hari libur", "Pasal 11", "2 kali upah per jam untuk 8 jam pertama"],
      ["Cuti melahirkan", "Pasal 15", "3 bulan, dibayar penuh"],
      ["Kapan THR dibayar?", "Pasal 21", "Paling lambat 7 hari sebelum hari raya"],
      ["Boleh kerja sampingan?", "Pasal 30", "Boleh dengan izin tertulis atasan"],
    ],
  },
  {
    label: "Cek sumber",
    icon: ICON.doc,
    bg: "#F5B4A6",
    title: "Sumber jawaban",
    cols: ["Kalimat asli", "Halaman", "File"],
    q: "Mana kalimat aslinya soal masa percobaan?",
    a: "Ada di halaman 12, Pasal 8 ayat 1. Kalimatnya sudah aku tandai kuning.",
    rows: [
      ["(1) Masa percobaan paling lama 3 bulan", "Hal. 12", "PKB-2026.pdf"],
      ["(2) Upah tidak di bawah upah minimum", "Hal. 13", "PKB-2026.pdf"],
      ["Lembur dihitung per jam", "Hal. 18", "PKB-2026.pdf"],
      ["Cuti diajukan 7 hari sebelumnya", "Hal. 3", "SOP-Cuti.pdf"],
      ["Kontrak paling lama 5 tahun", "Hal. 2", "Kontrak-PKWT.docx"],
    ],
  },
  {
    label: "Baca hasil scan",
    icon: ICON.scan,
    bg: "#CDE2F5",
    title: "SK-Direksi-scan.pdf",
    cols: ["Halaman", "Status", "Isi"],
    q: "SK ini ditandatangani siapa dan kapan?",
    a: "Ditandatangani Direktur Utama pada 2 Januari 2026, di halaman 4.",
    rows: [
      ["Halaman 1", "Terbaca", "Menimbang dan mengingat"],
      ["Halaman 2", "Terbaca", "Memutuskan, poin 1 sampai 4"],
      ["Halaman 3", "Terbaca", "Lampiran daftar jabatan"],
      ["Halaman 4", "Terbaca", "Tanda tangan dan cap"],
      ["Foto miring", "Diluruskan", "Teks tetap terbaca"],
    ],
  },
  {
    label: "Ringkasan",
    icon: ICON.list,
    bg: "#D5E8D0",
    title: "Ringkasan PKB-2026.pdf",
    cols: ["Poin", "Halaman", "Detail"],
    q: "Ringkas PKB ini jadi poin-poin penting.",
    a: "Ada 5 poin penting. Setiap poin aku beri nomor halaman supaya bisa kamu cek.",
    rows: [
      ["Masa percobaan", "Hal. 12", "Paling lama 3 bulan"],
      ["Jam kerja", "Hal. 18", "40 jam seminggu"],
      ["Cuti tahunan", "Hal. 22", "12 hari setelah 12 bulan"],
      ["THR", "Hal. 31", "Paling lambat 7 hari sebelum hari raya"],
      ["PHK", "Hal. 64", "Lewat perundingan dengan serikat"],
    ],
  },
];

export const USES = [
  { title: "Tim HR", folder: "Folder HR", img: "/images/use-hr.jpg", pos: "70% 50%", files: ["PKB-2026.pdf", "Peraturan-Perusahaan.pdf", "SOP-Cuti.pdf"], qs: ["Cuti melahirkan berapa lama?", "Lembur hari libur dibayar berapa?", "Syarat jadi karyawan tetap?"] },
  { title: "Legal", folder: "Kontrak vendor", img: "/images/use-legal.jpg", pos: "60% 50%", files: ["Kontrak-Vendor-IT.pdf", "NDA-Mitra.docx", "Addendum-2026.pdf"], qs: ["Kapan kontrak ini berakhir?", "Apa isi klausul force majeure?", "Dendanya berapa kalau telat?"] },
  { title: "Kuliah", folder: "Skripsi", img: "/images/use-kuliah.jpg", pos: "40% 50%", files: ["Jurnal-Sinta2.pdf", "Buku-Metodologi.pdf", "Catatan-bimbingan.md"], qs: ["Metode penelitian jurnal ini apa?", "Ringkas bab 2", "Apa keterbatasan penelitiannya?"] },
  { title: "Usaha kecil", folder: "Izin usaha", img: "/images/use-usaha.jpg", pos: "50% 50%", files: ["Syarat-KUR.pdf", "Panduan-NIB.pdf", "Perjanjian-sewa.pdf"], qs: ["Syarat pengajuan KUR apa saja?", "Bunganya berapa persen?", "Sewa bisa diperpanjang?"] },
  { title: "Keuangan", folder: "Regulasi", img: "/images/use-keuangan.jpg", pos: "35% 50%", files: ["POJK-2025.pdf", "Laporan-tahunan.pdf", "SOP-Audit.docx"], qs: ["Apa kewajiban pelaporan bulanan?", "Batas maksimal pinjaman?", "Kapan aturan ini berlaku?"] },
];

export const FREE_PLAN = ["3 dokumen, total 100 halaman", "50 pertanyaan per bulan", "Riwayat chat 7 hari"];
export const PRO_PLAN = [
  "100 dokumen, total 5.000 halaman",
  "1.000 pertanyaan per bulan",
  "Tanya satu folder sekaligus",
  "Ringkasan dan ekspor jawaban",
  "Riwayat chat tanpa batas",
];

export const PRIVACY = [
  { h: "Tidak dipakai melatih AI", p: "Dokumenmu hanya dipakai untuk menjawab pertanyaanmu sendiri.", icon: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" },
  { h: "Hanya muncul di akunmu", p: "File yang kamu upload tidak bisa dibuka dari akun lain.", icon: "M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3" },
  { h: "Hapus kapan saja", p: "Kalau kamu hapus, dokumennya hilang permanen dalam 24 jam.", icon: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" },
  { h: "Bayar dalam Rupiah", p: "QRIS, virtual account, atau e-wallet. Berhenti langganan kapan saja.", icon: "M3 7h18v10H3zM3 11h18M7 15h3" },
];

export const FAQ = [
  { q: "Apakah dokumenku dipakai untuk melatih AI?", a: "Tidak. Dokumenmu hanya dipakai untuk menjawab pertanyaanmu. Penyedia AI yang kami pakai tidak melatih modelnya dengan data ini." },
  { q: "File apa saja yang bisa di-upload?", a: "PDF (termasuk hasil scan), Word, TXT, dan Markdown. Maksimal 20 MB per file." },
  { q: "Kalau jawabannya salah bagaimana?", a: "Setiap jawaban punya nomor sumber, jadi kamu bisa mengecek kalimat aslinya dalam satu klik. Tandai jawabannya kurang tepat, dan kami pakai masukanmu untuk perbaikan." },
  { q: "Bayarnya pakai apa?", a: "QRIS, transfer virtual account, atau e-wallet. Langganan bisa kamu hentikan kapan saja." },
  { q: "Bisa dipakai satu tim?", a: "Paket Team dengan folder bersama sedang kami siapkan. Untuk sekarang, setiap orang memakai akun sendiri." },
];
