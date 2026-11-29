import { prisma } from "./prisma";
import bcrypt from "bcryptjs";
import {
  ADMIN_USERNAMES,
  defaultAdminPassword,
  diseaseRows,
} from "./default-data";

let initialized = false;

// Cadangan bila `npx prisma db seed` belum dijalankan: isi akun admin & data
// penyakit saat tabel masih kosong. Password admin diambil dari env.
export async function ensureDefaultData() {
  if (initialized) return;
  try {
    const adminCount = await prisma.admin.count();
    if (adminCount === 0) {
      const password = defaultAdminPassword();
      if (!password) {
        console.warn(
          "ADMIN_DEFAULT_PASSWORD belum diatur (min. 6 karakter); akun admin tidak dibuat.",
        );
      } else {
        const passwordHash = await bcrypt.hash(password, 10);
        for (const username of ADMIN_USERNAMES) {
          await prisma.admin.upsert({
            where: { username },
            update: {},
            create: { username, passwordHash },
          });
        }
      }
    }

    const diseaseCount = await prisma.disease.count();
    if (diseaseCount === 0) {
      await prisma.disease.createMany({ data: diseaseRows() });
    }

    initialized = (await prisma.admin.count()) > 0;
  } catch (error) {
    console.error("Gagal inisialisasi data awal:", error);
  }
}
