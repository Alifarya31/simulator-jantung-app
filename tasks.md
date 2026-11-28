# Implementation Tasks Breakdown
## Aplikasi Pembelajaran Jantung dengan Manekin (Next.js + SQLite)

### Phase 1: Inisialisasi Proyek & Database SQLite
- [x] **1.1 Setup Next.js:** Inisialisasi proyek Next.js (App Router, TypeScript, Tailwind CSS) dan instalasi dependencies (`prisma`, `@prisma/client`, `bcryptjs`, `jose`, `lucide-react`, `jspdf`).
- [x] **1.2 Konfigurasi SQLite:** Buat file `prisma/schema.prisma` dengan model `Admin`, `LoginLog`, dan `Bunyi`, lalu jalankan migrasi awal (`npx prisma migrate dev --name init`).
- [x] **1.3 Database Seeding:** Buat `prisma/seed.ts` untuk mengisi 4 akun admin bawaan (`admin1`, `admin2`, `admin3`, `admin4`) dengan password ter-hash `123456`, serta beberapa contoh data bunyi jantung awal.
- [x] **1.4 Storage Direktori:** Buat folder `uploads/audio` (di-ignore git, dibuat otomatis oleh kode) untuk menampung file rekaman suara yang diunggah admin.

### Phase 2: Modul Masuk Pengguna & Pencatatan Log
- [x] **2.1 API Log Masuk (`POST /api/logs`):** Buat endpoint untuk memvalidasi input dan menyimpan `name`, `university`, `isUnpad`, `nim` (khusus Unpad), dan timestamp `loginAt` ke SQLite.
- [x] **2.2 Halaman Masuk Pengguna (`app/page.tsx`):**
  - Buat form input **Nama Lengkap**.
  - Buat pilihan radio/dropdown **Universitas** (`Unpad` vs `Lainnya`).
  - Implementasikan logika kondisional: tampilkan input **NIM** (wajib) saat `Unpad` dipilih, atau tampilkan input teks **Nama Universitas** saat `Lainnya` dipilih.
  - Simpan data sesi pengguna aktif di `sessionStorage` untuk dicetak pada laporan PDF, lalu arahkan ke `/learning`.

### Phase 3: Halaman Pembelajaran Pengguna, Ilustrasi, Serial & PDF
- [x] **3.1 Komponen Ilustrasi Badan (`BodyIllustration.tsx`):** Buat ilustrasi SVG anatomi dada/jantung dengan 4 titik indikator posisi katup jantung yang memiliki efek menyala/berkedip (`animate-ping` / glow) sesuai `lampPoint` yang dipilih.
- [x] **3.2 Integrasi USB Web Serial (`SerialController.tsx`):** Buat tombol hubungkan perangkat USB (`navigator.serial`) beserta fungsi pengiriman perintah `LED:<titik>\n`, `SOUND_ON:<titik>\n`, dan `SOUND_OFF\n`.
- [x] **3.3 Halaman Pembelajaran (`app/learning/page.tsx`):**
  - Tampilkan daftar bunyi jantung dari database.
  - Tangani klik pilihan bunyi: aktifkan titik pada `BodyIllustration`, kirim sinyal lampu ke manekin via USB, dan tampilkan detail bunyi.
  - Buat tombol kontrol suara yang berubah label & warna dari **"Nyalakan Suara"** menjadi **"Berhenti"** saat audio aktif (memutar file audio dari `audioPath` dan/atau mengirim sinyal serial).
- [x] **3.4 Fitur Print & Download PDF (`ReportPdfButton.tsx`):** Implementasikan generator PDF offline menggunakan `jspdf` yang menggabungkan identitas pengguna (Nama, Universitas, NIM) dan detail laporan bunyi jantung, disertai opsi cetak langsung (`window.print()`).

### Phase 4: Autentikasi Admin & Proteksi Rute
- [x] **4.1 API Login & Logout Admin:** Buat endpoint `/api/auth/login` untuk memverifikasi kredensial `admin1`–`admin4` dan menerbitkan HTTP-only JWT cookie, serta `/api/auth/logout`.
- [x] **4.2 Halaman Login Admin (`app/admin/login/page.tsx`):** Buat antarmuka login khusus administrator.
- [x] **4.3 Proxy Proteksi (`proxy.ts`):** Amankan seluruh rute `/admin/:path*` (selain `/admin/login`) agar pengguna tanpa sesi admin otomatis diarahkan kembali ke halaman login admin.

### Phase 5: Dashboard Admin (Log Masuk Pengguna)
- [x] **5.1 API Query Log (`GET /api/logs`):** Tambahkan dukungan query parameter `search` (nama/NIM), `university` (`all`, `Unpad`, `Lainnya`), dan `sort` (`newest`, `oldest`, `name_asc`, `name_desc`).
- [x] **5.2 Halaman Dashboard (`app/admin/page.tsx`):** Buat tabel daftar log masuk pengguna lengkap dengan kolom pencarian *real-time*, dropdown filter universitas, dropdown urutan data, dan indikator jumlah total peserta.
- [x] **5.3 Export Excel (`GET /api/logs/export`):** Unduh log masuk sebagai `.xlsx` memakai `exceljs`, mengikuti pencarian, filter, dan urutan yang aktif.

### Phase 6: Manajemen Bunyi Jantung (CRUD + Modal Popup)
- [x] **6.1 API CRUD & Upload Audio (`/api/bunyi` & `/api/bunyi/[id]`):**
  - Tangani `FormData` untuk menyimpan file rekaman suara (`.mp3`/`.wav`) ke `uploads/audio/` menggunakan `fs/promises`.
  - Tangani operasi `GET`, `POST`, `PUT` (ganti file audio lama jika ada unggahan baru), dan `DELETE` (hapus record SQLite beserta file audio fisiknya).
- [x] **6.2 Komponen Modal Popup (`BunyiModal.tsx`):** Buat modal form responsif untuk mode **Tambah** dan **Edit** berisi field: `Nama Bunyi Jantung`, `Titik Lampu` (dropdown 1–4), `Karakteristik Suara`, `Upload Rekaman Suara` (dengan preview audio), `Gejala` dan `Isi Report` (hanya jika `FEATURE_REPORT`).
- [x] **6.3 Halaman Manajemen Bunyi (`app/admin/bunyi/page.tsx`):** Tampilkan tabel data bunyi jantung, tombol `+ Tambah`, tombol `Edit` (membuka modal terisi data), dan tombol `Hapus` dengan konfirmasi.

### Phase 7: Ubah Password Admin & Pengujian Akhir
- [x] **7.1 API & Halaman Ubah Password (`/api/admin/password` & `app/admin/password/page.tsx`):** Implementasikan form berisi `Password Lama`, `Password Baru`, dan `Konfirmasi Password Baru` dengan validasi `bcryptjs`.
- [x] **7.2 Pengujian End-to-End (QA):**
  - Uji alur masuk pengguna Unpad (muncul NIM) vs Lainnya (input universitas manual) dan verifikasi pencatatannya di Dashboard Admin.
  - Uji CRUD bunyi jantung melalui modal popup termasuk unggah dan pemutaran file rekaman suara.
  - Uji klik pilihan bunyi terhadap nyala titik ilustrasi SVG, sinyal USB Serial lampu manekin, tombol toggle Nyalakan Suara/Berhenti, dan hasil unduhan PDF.
  - Uji login dan ubah password pada akun `admin1` hingga `admin4`.