import { readFile } from "fs/promises";
import path from "path";
import { put } from "@vercel/blob";
import { PrismaClient } from "@prisma/client";
import { SEED_DISEASES, SEED_NORMAL_SOUND } from "../src/lib/default-data";

// Unggah audio bawaan (prisma/seed-data/audio) ke Vercel Blob lalu isi
// audioUrl di database. Butuh DATABASE_URL & BLOB_READ_WRITE_TOKEN di .env.
//   npm run audio:import            -> hanya penyakit yang audionya masih kosong
//   npm run audio:import -- --force -> timpa semuanya
const prisma = new PrismaClient();
const AUDIO_DIR = path.join(process.cwd(), "prisma", "seed-data", "audio");
const force = process.argv.includes("--force");

const CONTENT_TYPES: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
};

async function uploadFile(file: string, blobName: string) {
  const data = await readFile(path.join(AUDIO_DIR, file));
  const blob = await put(`audio/${blobName}`, data, {
    access: "public",
    addRandomSuffix: true,
    contentType: CONTENT_TYPES[path.extname(file).toLowerCase()] ?? "audio/mpeg",
  });
  return blob.url;
}

async function main() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("BLOB_READ_WRITE_TOKEN belum diatur di .env.");
  }

  for (const seed of SEED_DISEASES) {
    if (!seed.audioFile) continue;
    const rows = await prisma.disease.findMany({ where: { name: seed.name } });
    const targets = rows.filter((r) => force || !r.audioUrl);
    if (targets.length === 0) {
      console.log(`- ${seed.name}: dilewati (tidak ada / audio sudah terisi)`);
      continue;
    }
    const url = await uploadFile(seed.audioFile, seed.audioFileName);
    await prisma.disease.updateMany({
      where: { id: { in: targets.map((r) => r.id) } },
      data: { audioUrl: url, audioFileName: seed.audioFileName },
    });
    console.log(`✓ ${seed.name} -> ${url}`);
  }

  const current = await prisma.appSetting.findUnique({
    where: { key: "normalAudioUrl" },
  });
  if (force || !current?.value) {
    const url = await uploadFile(
      SEED_NORMAL_SOUND.audioFile,
      `normal-${SEED_NORMAL_SOUND.audioFileName}`,
    );
    for (const [key, value] of [
      ["normalAudioUrl", url],
      ["normalAudioFileName", SEED_NORMAL_SOUND.audioFileName],
    ]) {
      await prisma.appSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    }
    console.log(`✓ Suara jantung normal -> ${url}`);
  } else {
    console.log("- Suara jantung normal: dilewati (sudah terisi)");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
