# Aplikasi Pembelajaran Jantung dengan Manekin (Next.js + SQLite)

Aplikasi web full-stack lokal (*offline*) yang terhubung ke manekin jantung melalui kabel **USB (Web Serial API)** dan menggunakan **SQLite (Prisma ORM)** untuk penyimpanan data.

## Cara Menjalankan di Laptop (Lokal)

1. **Ekstrak folder proyek** dan buka terminal di dalam folder `heart-mannequin-web`.
2. **Instal dependencies:**
   ```bash
   npm install
   ```
3. **Inisialisasi database SQLite & akun bawaan:**
   ```bash
   npm run setup
   ```
   *(Perintah ini menjalankan `prisma generate`, `prisma db push`, dan `tsx prisma/seed.ts`)*
4. **Jalankan server aplikasi:**
   ```bash
   npm run dev
   ```
5. Buka browser **Google Chrome** atau **Microsoft Edge** dan akses:
   - **Halaman Pengguna:** `http://localhost:3000`
   - **Halaman Login Admin:** `http://localhost:3000/admin/login`

## Kredensial Admin Bawaan
- **Username:** `admin 1`, `admin 2`, `admin 3`, atau `admin 4`
- **Password:** `123456`

---

## Versi Online (branch `deploy-online`) — Vercel + Neon + Vercel Blob

Branch ini memakai **Neon Postgres** (bukan SQLite) dan **Vercel Blob** untuk file audio.
Web Serial ke Arduino tetap berjalan di browser (Chrome/Edge, butuh HTTPS — Vercel sudah HTTPS).

### Environment variable
Lihat `.env.example`. Semuanya diisi di Vercel (Project Settings → Environment Variables)
dan di `.env` lokal untuk seeding — `.env` tidak pernah di-commit.

| Variabel | Sumber |
| --- | --- |
| `DATABASE_URL` | Neon (connection string **pooled**) |
| `DATABASE_URL_UNPOOLED` | Neon (connection string **direct**) |
| `BLOB_READ_WRITE_TOKEN` | Vercel → Storage → Blob store |
| `JWT_SECRET` | string acak ≥ 32 karakter |
| `ADMIN_DEFAULT_PASSWORD` | password awal admin 1 – admin 4 (≥ 6 karakter) |

### Perintah
- `npm run vercel-build` — dipakai Vercel: generate Prisma, `migrate deploy`, lalu `next build`.
- `npx prisma db seed` — buat admin 1–4 & 9 data bunyi (aman dijalankan ulang).
- `npm run audio:import` — unggah audio bawaan dari `prisma/seed-data/audio` ke Blob dan isi URL-nya di database (`-- --force` untuk menimpa).
