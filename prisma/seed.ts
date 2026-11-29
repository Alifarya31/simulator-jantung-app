import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  ADMIN_USERNAMES,
  defaultAdminPassword,
  diseaseRows,
} from "../src/lib/default-data";

// Seed database online (Neon). Aman dijalankan ulang: tidak menghapus data.
//   npx prisma db seed     (butuh DATABASE_URL & ADMIN_DEFAULT_PASSWORD di .env)
const prisma = new PrismaClient();

async function main() {
  const password = defaultAdminPassword();
  if (!password) {
    throw new Error(
      "Set ADMIN_DEFAULT_PASSWORD (min. 6 karakter) di .env sebelum seeding.",
    );
  }
  const passwordHash = await bcrypt.hash(password, 10);

  for (const username of ADMIN_USERNAMES) {
    await prisma.admin.upsert({
      where: { username },
      update: {},
      create: { username, passwordHash },
    });
  }

  const existing = await prisma.disease.count();
  if (existing === 0) {
    await prisma.disease.createMany({ data: diseaseRows() });
    console.log(`Data penyakit dibuat: ${diseaseRows().length} bunyi.`);
  } else {
    console.log(`Data penyakit sudah ada (${existing}); dilewati.`);
  }

  console.log(
    "Seeding selesai: akun admin 1 - admin 4 (password = ADMIN_DEFAULT_PASSWORD).",
  );
  console.log("Lanjutkan dengan `npm run audio:import` untuk mengunggah audio ke Blob.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
