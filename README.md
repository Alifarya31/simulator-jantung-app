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
