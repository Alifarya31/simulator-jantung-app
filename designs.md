# System & Software Design Document
## Aplikasi Pembelajaran Jantung dengan Manekin

### 1. Arsitektur Sistem Full-Stack Lokal

```text
+----------------------------------------------------------------------------------+
|                         BROWSER (Google Chrome / Edge)                           |
|                                                                                  |
|  +------------------------------------+   +-----------------------------------+  |
|  |         HALAMAN PENGGUNA           |   |           PANEL ADMIN             |  |
|  |  - Form Masuk (Nama, Univ, NIM)    |   |  - Login Admin (admin 1 - 4)      |  |
|  |  - Pilihan Bagian/Penyakit Jantung |   |  - Dashboard Log (Search/Filter)  |  |
|  |  - Ilustrasi Badan (Titik Nyala)   |   |  - CRUD Penyakit (Modal Popup)    |  |
|  |  - Toggle Suara (Play / Stop)      |   |  - Ubah Password                  |  |
|  |  - Print / Export / Download PDF   |   |                                   |  |
|  +-----------------+------------------+   +-----------------+-----------------+  |
|                    |                                        |                    |
|                    | Web Serial API (USB)                   | HTTP / FormData    |
|                    v                                        v                    |
+--------------------|----------------------------------------|--------------------+
                     |                                        |
         Kabel USB (9600 bps)                     +-----------v-----------+
         - "LED:1\n"                              |  NEXT.JS APP SERVER   |
         - "SOUND_ON:1\n"                         |  - Route Handlers     |
         - "SOUND_OFF\n"                          |  - Auth Middleware    |
                     |                            |  - Audio File Upload  |
                     v                            +-----+-----------+-----+
         +-----------------------+                      |           |
         |   MANEKIN HARDWARE    |           Prisma ORM |           | fs/promises
         |  (Arduino + 4 LED +   |                      v           v
         |   4 Speaker/DFPlayer) |               +------------+ +----------------+
         +-----------------------+               |   SQLite   | | public/uploads |
                                                 |  (dev.db)  | |    /audio/     |
                                                 +------------+ +----------------+
```

---

### 2. Desain Database SQLite (`prisma/schema.prisma`)

```prisma
datasource db {
  provider = "sqlite"
  url      = "file:./jantung_manekin.db"
}

generator client {
  provider = "prisma-client-js"
}

model Admin {
  id           Int      @id @default(autoincrement())
  username     String   @unique // "admin 1", "admin 2", "admin 3", "admin 4"
  passwordHash String   // Hash dari "123456"
  updatedAt    DateTime @updatedAt
}

model LoginLog {
  id         Int      @id @default(autoincrement())
  name       String
  university String   // "Unpad" atau teks inputan jika memilih "Lainnya"
  isUnpad    Boolean  @default(false)
  nim        String?  // Terisi wajib jika isUnpad == true, null jika Lainnya
  loginAt    DateTime @default(now())
}

model Disease {
  id                  Int      @id @default(autoincrement())
  name                String   // Nama penyakit jantung
  lampPoint           Int      // 1, 2, 3, atau 4 (Titik lampu pada manekin & ilustrasi)
  soundCharacteristic String   // Karakteristik suara jantung
  audioUrl            String   // Path file rekaman, misal: "/uploads/audio/17324500-murmur.mp3"
  audioFileName       String   // Nama asli file untuk ditampilkan saat edit
  symptoms            String   // Daftar gejala penyakit
  reportContent       String   // Isi materi/analisis laporan PDF
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt
}
```

#### Pemetaan Pilihan `lampPoint`
| Nilai `lampPoint` | Label Pilihan di Form Admin | Koordinat Titik pada Ilustrasi Badan (SVG) |
| :---: | :--- | :--- |
| `1` | Titik 1 — Katup Aorta (ICS 2 Kanan) | `cx="46%" cy="34%"` |
| `2` | Titik 2 — Katup Pulmonal (ICS 2 Kiri) | `cx="54%" cy="34%"` |
| `3` | Titik 3 — Katup Trikuspid (ICS 4 Kiri) | `cx="53%" cy="44%"` |
| `4` | Titik 4 — Katup Mitral / Apeks (ICS 5 Kiri) | `cx="59%" cy="49%"` |

---

### 3. Desain Protokol Komunikasi USB Serial (Website ke Manekin)

Agar perilaku lampu dan suara berjalan sesuai alur pengguna (lampu langsung menyala saat bagian/penyakit diklik, sedangkan suara baru menyala ketika tombol **Nyalakan Suara** ditekan), protokol serial dibagi menjadi 3 perintah:

1. **Saat Pengguna Mengeklik Pilihan Bagian / Penyakit Jantung:**
   * Website mengirim: `LED:<lampPoint>\n` (contoh: `LED:2\n`).
   * Manekin menyalakan LED pada titik 2 dan mematikan LED lainnya. Jika sebelumnya ada suara yang sedang berbunyi, suara otomatis dihentikan.
2. **Saat Pengguna Mengeklik Tombol "Nyalakan Suara":**
   * Website mengirim: `SOUND_ON:<lampPoint>\n` (contoh: `SOUND_ON:2\n`) untuk mengaktifkan modul suara pada manekin (dan/atau memutar file `audioUrl` dari browser).
   * State tombol di antarmuka berubah menjadi **"Berhenti"** (berwarna merah).
3. **Saat Pengguna Mengeklik Tombol "Berhenti":**
   * Website mengirim: `SOUND_OFF\n`.
   * Suara pada manekin dan browser berhenti, sementara LED titik terpilih tetap menyala selama pengguna masih berada di penyakit tersebut.
4. **Saat Pengguna Memilih "Jantung Normal" (atau berhenti di Jantung Normal):**
   * Website mengirim: `SOUND_OFF\n` lalu `OFF\n` (`LED:0` ditolak firmware relay).
   * Semua LED dan suara pada manekin mati.

---

### 4. Desain Antarmuka Pengguna (Wireframe)

#### 4.1 Halaman Masuk Pengguna (`/`)
```text
+-------------------------------------------------------------------+
|                                                [ Login Admin -> ] |
|                                                                   |
|               SISTEM PEMBELAJARAN AUSKULTASI JANTUNG              |
|            Silakan isi data diri untuk memulai praktikum          |
|                                                                   |
|   Nama Lengkap : [ ____________________________________________ ] |
|                                                                   |
|   Universitas  : (•) Unpad      ( ) Lainnya                       |
|                  +----------------------------------------------+ |
|   NIM (Unpad)  : | [ ________________________________________ ] | | <- Muncul jika
|                  +----------------------------------------------+ |    pilih Unpad
|   [ Jika pilih "Lainnya", box NIM diganti input Nama Universitas ] |
|                                                                   |
|                  [        M U L A I   B E L A J A R        ]      |
+-------------------------------------------------------------------+
```

#### 4.2 Halaman Pembelajaran Pengguna (`/learning`)
```text
+-------------------------------------------------------------------------------+
| Peserta: Budi Santoso (Unpad - 130110230001) | [● USB Manekin] | [Keluar]    |
+------------------------+--------------------------+---------------------------+
| PILIH BAGIAN /         | ILUSTRASI ANATOMI BADAN  | DETAIL & KONTROL          |
| PENYAKIT JANTUNG       |                          |                           |
|------------------------|      .---.               | Penyakit:                 |
| [▶] Stenosis Aorta     |     /     \              | Stenosis Aorta (Titik 1)  |
| [ ] Regurgitasi Mitral |   .--------- .           |                           |
| [ ] Defek Septum       |  /   (1) (2)  \  <- Titik| Karakteristik Suara:      |
| [ ] Perikarditis       |  |     (3)    |     (1)  | Crescendo-decrescendo     |
|                        |  |      (4)   |   Nyala! | systolic murmur...        |
|                        |   \__________/           |                           |
|                        |                          | Gejala Klinis:            |
|                        |  *Titik (1) berkedip &   | - Nyeri dada (angina)     |
|                        |   LED 1 manekin menyala  | - Sesak napas             |
|                        |                          |                           |
|                        |                          | [ ▶ Nyalakan Suara ]      |
|                        |                          | (Berubah jd [ ■ Berhenti])|
|                        |                          |                           |
|                        |                          | [ 🖨 Print / Unduh PDF ]  |
+------------------------+--------------------------+---------------------------+
```

#### 4.3 Dashboard Admin — Log Masuk Pengguna (`/admin`)
```text
+-------------------------------------------------------------------------------+
| [ADMIN PANEL: admin 1]   [ Dashboard Log ]  [ Penyakit Jantung ]  [ Password ]|
+-------------------------------------------------------------------------------+
| LOG MASUK PENGGUNA                                                            |
| [ Cari Nama / NIM... ]  Filter: [Semua Univ v]  Urutkan: [Terbaru v]          |
|-------------------------------------------------------------------------------|
| No | Nama Lengkap      | Universitas       | NIM          | Tanggal & Waktu   |
|----|-------------------|-------------------|--------------|-------------------|
| 1  | Budi Santoso      | Unpad             | 130110230001 | 24 Nov 2026 21:15 |
| 2  | Siti Aminah       | Univ. Indonesia   | -            | 24 Nov 2026 20:40 |
+-------------------------------------------------------------------------------+
```

#### 4.4 Halaman Penyakit Jantung & Modal Popup (`/admin/diseases`)
```text
+-------------------------------------------------------------------------------+
| DATA PENYAKIT JANTUNG                                  [ + Tambah Penyakit ]  |
|-------------------------------------------------------------------------------|
| Nama Penyakit  | Titik Lampu | Rekaman Suara      | Karakteristik  | Aksi     |
|----------------|-------------|--------------------|----------------|----------|
| Stenosis Aorta | Titik 1     | ▶ murmur_aorta.mp3 | Systolic...    |[Edit][Hps|
+-------------------------------------------------------------------------------+

       +---------------------------------------------------------+
       |  MODAL POPUP: TAMBAH / EDIT PENYAKIT JANTUNG        [X] |
       |---------------------------------------------------------|
       |  Nama Penyakit       : [ ____________________________ ] |
       |  Titik Lampu         : [ Titik 1 - Katup Aorta      v ] |
       |  Karakteristik Suara : [ ____________________________ ] |
       |  Upload Rekaman Suara: [ Choose File (.mp3 / .wav)    ] |
       |  Gejala              : [ ____________________________ ] |
       |  Isi Report          : [ ____________________________ ] |
       |                                                         |
       |                             [ Batal ]  [ Simpan Data ]  |
       +---------------------------------------------------------+
```

#### 4.5 Halaman Ubah Password Admin (`/admin/password`)
```text
+-------------------------------------------------------------------+
| UBAH PASSWORD ADMIN (admin 1)                                     |
|                                                                   |
| Password Lama            : [ __________________________________ ] |
| Password Baru            : [ __________________________________ ] |
| Konfirmasi Password Baru : [ __________________________________ ] |
|                                                                   |
|                            [       SIMPAN PASSWORD BARU       ]   |
+-------------------------------------------------------------------+
```

---

### 5. Struktur Direktori Proyek Next.js

```text
heart-mannequin-web/
├── prisma/
│   ├── schema.prisma                # Skema SQLite (Admin, LoginLog, Disease)
│   ├── seed.ts                      # Seeder akun "admin 1".."admin 4" (pass: 123456)
│   └── jantung_manekin.db           # File database SQLite lokal
├── public/
│   └── uploads/
│       └── audio/                   # Folder penyimpanan file rekaman suara (.mp3/.wav)
├── src/
│   ├── app/
│   │   ├── page.tsx                 # Halaman Masuk Pengguna (Nama, Univ, NIM)
│   │   ├── learning/
│   │   │   └── page.tsx             # Halaman Pembelajaran (Ilustrasi, Suara, PDF)
│   │   ├── admin/
│   │   │   ├── login/page.tsx       # Halaman Login Admin
│   │   │   ├── page.tsx             # Dashboard Log Masuk (Search, Filter, Sort)
│   │   │   ├── diseases/page.tsx    # CRUD Penyakit Jantung + Modal Popup
│   │   │   └── password/page.tsx    # Halaman Ubah Password Admin
│   │   └── api/
│   │       ├── auth/                # Login admin, logout, dan cek sesi
│   │       ├── logs/                # Simpan & ambil data log masuk pengguna
│   │       ├── diseases/            # CRUD penyakit + multipart upload audio
│   │       └── admin/password/      # Endpoint ubah password admin
│   ├── components/
│   │   ├── BodyIllustration.tsx     # Komponen SVG ilustrasi badan + titik jantung menyala
│   │   ├── DiseaseModal.tsx         # Komponen Modal Popup Tambah/Edit Penyakit
│   │   ├── SerialController.tsx     # Helper koneksi Web Serial API USB
│   │   └── ReportPdfButton.tsx      # Generator export/download & print PDF
│   ├── lib/
│   │   ├── prisma.ts                # Koneksi singleton Prisma Client
│   │   └── auth.ts                  # Helper JWT cookie & hashing password (bcryptjs)
│   └── middleware.ts                # Proteksi rute /admin/* (kecuali /admin/login)
└── package.json
```