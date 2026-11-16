# DESIGN.md — Sistem Informasi Koperasi Design System & Anti-Slop Guide

> **Single Source of Truth Desain & UI/UX Frontend SIMK.**
> Dokumen ini mendefinisikan visual identity, aturan anti-AI-slop, palet token warna, tipografi, radius sudut, bayangan (shadow), layout dashboard admin & anggota, serta gaya konsisten form dan tabel.

---

## 1. Konsep & Kepribadian Visual

- **Visi Utama:** *"Koperasi Digital Modern — Transparan, Sederhana, dan Tepercaya."*
- **Karakter:** Profesional, tenang, bersih, manusiawi, kredibel secara finansial.
- **Bukan:** SaaS generik dengan gradasi berlebihan, bukan portal perbankan kaku lama, bukan dashboard AI yang penuh hiasan tanpa fungsi.

---

## 2. Aturan Mutlak Anti-AI-Slop

Komponen UI harus mengutamakan **hierarki data, spasi bernapas (breathing room), dan kejelasan informasi**, bukan efek visual berlebihan.

### DILARANG:
1. **Glassmorphism / Backdrop-Blur Ekstrem** di kartu data tabel atau modal umum.
2. **Gradasi Neon / Pelangi** pada tombol dan latar belakang (`bg-gradient-to-r from-purple-500 to-pink-500`, dll.).
3. **Floating Card Berulang:** Tidak semua teks atau tombol harus dimasukkan ke dalam kartu (card) terpisah.
4. **Sudut Ekstrem (Pill Overdose):** Tombol aksi dan kartu data tidak boleh dibuat `rounded-full` sembarangan; gunakan skala radius terstruktur (`rounded-lg` atau `rounded-xl`).
5. **Bayangan Pekat / Berlapis:** Dilarang menggunakan `shadow-2xl` atau drop-shadow tebal bernuansa gelap pada tabel/konten.
6. **Warna Status Tunggal Tanpa Konteks:** Angka keuangan tidak boleh hanya mengandalkan warna hijau/merah; gunakan tanda plus/minus (`+`/`-`), label status, dan penulisan Rupiah rapi (`tabular-nums`).
7. **Istilah Keuangan Negatif/Menghukum:** Dilarang memakai kata *"Denda"*, *"Penalti"*, *"Terlambat Parah"*, atau alert merah pekat untuk pinjaman yang jatuh tempo. Koperasi menggunakan pendekatan edukatif: *"Perpanjangan Periode"* dan *"Biaya Administrasi Periode"*.

---

## 3. Sistem Token Warna (Tailwind CSS v4 & Hex)

| Kategori | Nama Token | Nilai Hex | Penggunaan Utama |
|---|---|---|---|
| **Primary Brand** | `--color-k-primary` | `#09A46E` | Tombol CTA utama, badge aktif, aksen navigasi, highlight nominal positif |
| **Primary Hover** | `--color-k-primary-hover` | `#078559` | Hover state tombol CTA utama |
| **Primary Dark / Anchor** | `--color-k-accent` / `--color-k-dark` | `#064E3B` / `#091510` | Judul tebal, header panel, brand anchor |
| **Background Aplikasi** | `--color-k-bg` | `#F7F8F5` | Background canvas dashboard admin dan anggota |
| **Surface Card** | `--color-k-surface-white` | `#FFFFFF` | Permukaan kartu utama, modal, container tabel |
| **Surface Secondary** | `--color-k-surface-secondary` | `#F0F3EF` / `#F8FAF7` | Baris selang-seling, input form, header tabel, panel ringkasan |
| **Border / Garis** | `--color-k-border` | `#DCE3DE` | Border kartu, garis batas tabel, input form border |
| **Teks Utama** | `--color-k-text` | `#17211C` | Judul, angka finansial tebal, label utama |
| **Teks Sekunder** | `--color-k-text-secondary` | `#526158` | Deskripsi pendukung, header kolom tabel, subtitle |
| **Teks Muted** | `--color-k-text-muted` | `#7A857F` | Placeholder, tanggal sekunder, catatan kaki |
| **Status Sukses / Lunas** | `--color-k-success` | `#168A5B` | Status Aktif, Diterima, Lunas, Setoran Masuk |
| **Status Menunggu / Warning** | `--color-k-warning` | `#C78A18` | Status Menunggu SP, Menunggu Verifikasi, Pending |
| **Status Batal / Ditolak** | `--color-k-error` | `#C84C4C` | Status Ditolak, Dibatalkan, Penarikan Keluar |

---

## 4. Tipografi & Hierarki Angka Finansial

- **Font Family:** `Plus Jakarta Sans`, system-ui, sans-serif.
- **Angka Finansial (Nominal Uang):**
  - Wajib menyertakan class font mono atau proporsional tabular: `tabular-nums font-bold`.
  - Format angka Indonesia: `Rp` tanpa spasi berlebihan atau `Rp1.000.000,00` / `Rp 1.000.000`.
  - Ukuran KPI Utama: `text-2xl` atau `text-3xl` dengan tracking rapat (`tracking-tight`).

---

## 5. Sistem Radius Sudut (Border Radius) & Bayangan (Shadow)

- **Small (`rounded-lg` / 8px):** Badge status, tombol mini di dalam tabel (`px-2.5 py-1 text-xs`), tag kecil.
- **Medium (`rounded-xl` / 12px):** Tombol standar (`px-4 py-2`), input form, dropdown select, kartu metrik kecil.
- **Large (`rounded-2xl` / 16px):** Kontainer kartu utama dashboard, kontainer tabel mutasi, panel modal.
- **Shadow:**
  - Kartu & Tabel: `border border-[#DCE3DE] shadow-xs` (mengandalkan border tipis dan kontras warna latar).
  - Modal Dialog: `shadow-xl border border-[#DCE3DE]`.
  - Tombol Primer: `shadow-xs hover:shadow transition-colors`.

---

## 6. Standar Komponen UI

### A. Tombol Aksi (Buttons)
1. **Primary Button:**
   - Class: `bg-[#09A46E] hover:bg-[#078559] text-white font-bold rounded-xl px-4 py-2 text-sm shadow-xs transition-colors cursor-pointer`
   - Dipakai untuk: Simpan, Tambah Simpanan, Verifikasi, Aktivasi, Setujui.
2. **Secondary / Outline Button:**
   - Class: `border border-[#DCE3DE] bg-white hover:bg-[#F8FAF7] text-[#17211C] font-semibold rounded-xl px-4 py-2 text-sm transition-colors cursor-pointer`
   - Dipakai untuk: Batal, Kembali, Filter, Ekspor.
3. **Table Action Buttons:**
   - **Terima:** `bg-[#09A46E] hover:bg-[#078559] text-white text-xs font-bold px-2.5 py-1 rounded-lg transition-colors cursor-pointer`
   - **Tolak / Batal:** `border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-medium px-2 py-1 rounded-lg transition-colors cursor-pointer`

### B. Form Inputs & Selects
- Container: `border border-[#DCE3DE] bg-[#F8FAF7] focus-within:border-[#09A46E] focus-within:bg-white rounded-xl text-sm transition-all`
- Label: `block text-xs font-semibold text-[#17211C] mb-1.5`
- Helper / Hint: `text-xs text-[#526158] mt-1`

### C. Badge Status
- **Aktif / Diterima / Lunas:** `bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-full px-2.5 py-0.5 text-xs font-medium`
- **Menunggu Verifikasi / Menunggu SP:** `bg-amber-50 text-amber-800 border border-amber-200/80 rounded-full px-2.5 py-0.5 text-xs font-medium`
- **Ditolak / Dibatalkan:** `bg-rose-50 text-rose-800 border border-rose-200/80 rounded-full px-2.5 py-0.5 text-xs font-medium`

---

## 7. Layout Dashboard Admin & Anggota

- **Latar Belakang:** Seluruh halaman admin & anggota menggunakan latar belakang tenang `#F7F8F5` (`bg-[#F7F8F5]`).
- **Sidebar Admin:**
  - Dark Surface `#091510` atau Clean Emerald `#064E3B` dengan aksen aktif `#09A46E`.
  - Teks navigasi tenang `#F0F3EF` dengan hover lembut `#132D20`.
- **Panel Header:**
  - Judul halaman tebal `text-xl sm:text-2xl font-bold text-[#17211C]`.
  - Deskripsi ringkas di bawahnya `text-xs sm:text-sm text-[#526158]`.
- **Tabel Data:**
  - Header tabel: `bg-[#F0F3EF]/60 text-[#526158] text-xs font-semibold uppercase tracking-wider`.
  - Baris tabel: Hover lembut `hover:bg-[#F8FAF7] transition-colors`.
  - Pemisah: `divide-y divide-[#DCE3DE]`.
