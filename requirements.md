# Software Requirements Specification (SRS)
## Aplikasi Pembelajaran Jantung dengan Manekin (Web System)

### 1. Pendahuluan & Ruang Lingkup
Aplikasi ini adalah sistem web full-stack berbasis **Next.js** dengan penyimpanan lokal **SQLite** yang berjalan secara offline pada laptop praktikum. Aplikasi terhubung ke perangkat keras manekin jantung melalui kabel **USB (Web Serial API)** untuk mengontrol indikator lampu dan keluaran suara auskultasi jantung, serta menyediakan panel manajemen konten dan pemantauan log masuk pengguna bagi administrator.

### 2. Teknologi Utama
- **Framework Full-Stack:** Next.js (App Router, TypeScript)
- **Styling & UI:** Tailwind CSS + Lucide Icons
- **Database & ORM:** SQLite + Prisma ORM
- **Komunikasi Hardware:** Web Serial API (`navigator.serial`) via kabel USB
- **Penyimpanan Audio:** Local File System (`public/uploads/audio/`)
- **Generator Laporan:** `jspdf` & `window.print()` (Offline PDF Export & Print)

---

### 3. Kebutuhan Fungsional (Functional Requirements)

#### 3.1 Modul Pengguna (Mahasiswa / Praktikan)
* **FR-01: Masuk Sistem Tanpa Autentikasi Password**
  * Pengguna masuk melalui halaman utama tanpa proses registrasi dan tanpa kata sandi.
  * Form masuk memuat input:
    1. **Nama Lengkap** (Wajib diisi).
    2. **Universitas** (Pilihan opsi: `Unpad` atau `Lainnya`).
    3. **Input Universitas Lainnya** (Muncul dan wajib diisi jika pengguna memilih `Lainnya`).
    4. **NIM** (Muncul secara dinamis dan wajib diisi **hanya jika** pengguna memilih `Unpad`).
  * Saat pengguna menekan tombol masuk, sistem menyimpan catatan ke tabel **Log Masuk** (`nama`, `universitas`, `nim`, `tanggal dan waktu masuk`) dan menyimpan identitas sesi pengguna untuk kebutuhan pencetakan laporan.

* **FR-02: Pemilihan Bagian / Penyakit Jantung & Aktivasi Lampu**
  * Halaman pembelajaran menampilkan daftar pilihan bagian/penyakit jantung yang tersedia dari database SQLite.
  * Ketika pengguna mengeklik salah satu pilihan bagian/penyakit jantung:
    1. Sistem mengirimkan perintah serial via kabel USB untuk **menyalakan lampu (LED)** pada titik yang sesuai di manekin fisik (dan mematikan lampu titik lainnya).
    2. **Ilustrasi Anatomi Badan** di layar menyorot/menyalakan indikator visual pada titik posisi jantung yang dipilih.
    3. Sistem menampilkan detail informasi penyakit (karakteristik suara, gejala klinis, dan isi laporan).

* **FR-03: Kontrol Pemutaran Suara (Toggle Play / Stop)**
  * Tersedia tombol kontrol suara pada panel detail penyakit.
  * Kondisi awal tombol bertuliskan **"Nyalakan Suara"**.
  * Ketika diklik, sistem memutar rekaman suara jantung (mengirim sinyal serial ke manekin dan/atau memutar file audio lokal) dan mengubah tampilan tombol menjadi **"Berhenti"**.
  * Ketika tombol **"Berhenti"** diklik (atau pengguna berpindah ke pilihan bagian jantung lain), suara langsung dihentikan dan tombol kembali menjadi **"Nyalakan Suara"**.

* **FR-04: Print / Export / Download Laporan PDF**
  * Tersedia tombol untuk mencetak (*print*) atau mengunduh (*export/download*) laporan penyakit jantung ke dalam format **PDF**.
  * Dokumen PDF memuat: Identitas pengguna yang sedang aktif (Nama, Universitas, NIM jika Unpad, Waktu Masuk), Nama Penyakit, Lokasi Titik Jantung, Karakteristik Suara, Gejala, dan Isi Report.

---

#### 3.2 Modul Administrator
* **FR-05: Autentikasi Akun Admin**
  * Sistem menyediakan **4 akun admin bawaan** melalui *database seeding* dengan nama/username: `admin 1`, `admin 2`, `admin 3`, dan `admin 4`.
  * Password bawaan untuk seluruh akun admin adalah `123456` (disimpan dalam bentuk *hash* di SQLite).
  * Tidak ada fitur pendaftaran admin baru dari antarmuka web.

* **FR-06: Dashboard Admin (Log Masuk Pengguna)**
  * Halaman awal setelah admin login menampilkan tabel daftar riwayat masuk pengguna (`Nama`, `Universitas`, `NIM`, `Tanggal & Waktu Masuk`).
  * Dilengkapi dengan fitur:
    1. **Pencarian (Search):** Mencari berdasarkan Nama Pengguna atau NIM.
    2. **Filter:** Menyaring data berdasarkan asal universitas (`Semua`, `Unpad`, `Lainnya`).
    3. **Pengurutan (Sort):** Mengurutkan data berdasarkan Waktu Masuk (Terbaru / Terlama) dan Nama (A–Z / Z–A).

* **FR-07: Manajemen Data Penyakit Jantung (CRUD + Modal Popup)**
  * Admin dapat melihat daftar seluruh penyakit jantung yang tersimpan.
  * Penambahan data baru (**Tambah**) dan perubahan data (**Edit**) dilakukan menggunakan **Modal Popup**.
  * Field wajib di dalam Modal Popup:
    1. **Nama Penyakit** (Text input).
    2. **Titik Lampu** (Pilihan titik posisi jantung pada manekin, misal: Titik 1 - Katup Aorta, Titik 2 - Katup Pulmonal, Titik 3 - Katup Trikuspid, Titik 4 - Katup Mitral).
    3. **Karakteristik Suara** (Text / Textarea).
    4. **Upload Rekaman Suara** (File input `.mp3` / `.wav` yang disimpan ke direktori lokal server).
    5. **Gejala** (Textarea / daftar gejala klinis).
    6. **Isi Report** (Textarea materi/kesimpulan untuk laporan PDF).
  * Admin dapat menghapus data penyakit beserta file audio terkait (**Hapus** dengan dialog konfirmasi).

* **FR-08: Ubah Password Admin**
  * Halaman khusus bagi admin yang sedang login untuk mengganti kata sandi akunnya sendiri.
  * Form hanya memuat 3 input: **Password Lama**, **Password Baru**, dan **Konfirmasi Password Baru**, dengan validasi kecocokan password lama dan konfirmasi password baru.

---

### 4. Kebutuhan Non-Fungsional (Non-Functional Requirements)
* **NFR-01 (Offline Capability):** Seluruh aset, font, library PDF, database SQLite, dan file audio berjalan 100% lokal di `localhost` tanpa ketergantungan koneksi internet.
* **NFR-02 (Storage Efficiency):** Menggunakan file tunggal SQLite (`jantung_manekin.db`) dan penyimpanan audio lokal yang terstruktur agar hemat ruang penyimpanan laptop.
* **NFR-03 (Hardware Responsiveness):** Perintah kontrol lampu dan suara melalui USB Serial dieksekusi secara asinkron tanpa memuat ulang (*reload*) halaman web.