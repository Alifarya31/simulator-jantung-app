import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const defaultPasswordHash = await bcrypt.hash("123456", 10);

  const adminUsernames = ["admin 1", "admin 2", "admin 3", "admin 4"];
  for (const username of adminUsernames) {
    await prisma.admin.upsert({
      where: { username },
      update: {},
      create: {
        username,
        passwordHash: defaultPasswordHash,
      },
    });
  }

  await prisma.disease.deleteMany();

  await prisma.disease.createMany({
    data: [
      {
        name: "Early Aortic Stenosis",
        lampPoint: 1,
        soundCharacteristic:
          "Fase sistolik. Murmur sistolik terletak di second intercostal space, right sternal border (ICS 2 kanan). Intensitas: sometimes soft, but often loud with a thrill. Nada: medium to harsh. Konfigurasi: crescendo-decrescendo.",
        audioUrl: "",
        audioFileName: "",
        symptoms: "-",
        reportContent:
          "Early Aortic Stenosis diperiksa di katup aorta pada second intercostal space di batas sternal kanan (URSB/ICS 2 kanan). Murmur sistolik bertipe ejection dengan konfigurasi crescendo-decrescendo, kadang lembut tetapi sering keras disertai thrill.",
      },
      {
        name: "Late Aortic Stenosis",
        lampPoint: 1,
        soundCharacteristic:
          "Fase sistolik. Murmur sistolik terlambat di second intercostal space, right sternal border (ICS 2 kanan). Intensitas: grades 1-4. Nada: medium to harsh. Konfigurasi: crescendo-decrescendo.",
        audioUrl: "",
        audioFileName: "",
        symptoms: "-",
        reportContent:
          "Late Aortic Stenosis diperiksa di katup aorta pada second intercostal space di batas sternal kanan (URSB/ICS 2 kanan). Murmur sistolik mencapai puncaknya terlambat dengan intensitas grades 1-4, nada medium to harsh, dan konfigurasi crescendo-decrescendo.",
      },
      {
        name: "Aortic Regurgitation",
        lampPoint: 1,
        soundCharacteristic:
          "Fase diastolik. Murmur diastolik di second intercostal space, right sternal border (ICS 2 kanan). Intensitas: grades 1-4. Nada: high-pitched. Konfigurasi: decrescendo.",
        audioUrl: "",
        audioFileName: "",
        symptoms: "-",
        reportContent:
          "Aortic Regurgitation diperiksa di katup aorta pada second intercostal space di batas sternal kanan (URSB/ICS 2 kanan). Murmur diastolik high-pitched, intensitas grades 1-4, dengan konfigurasi decrescendo.",
      },
      {
        name: "Pulmonic Stenosis",
        lampPoint: 2,
        soundCharacteristic:
          "Fase sistolik. Murmur sistolik di second intercostal space, left sternal border (ICS 2 kiri). Intensitas: soft to loud. Nada: medium. Konfigurasi: crescendo-decrescendo, disertai ejection click.",
        audioUrl: "",
        audioFileName: "",
        symptoms: "-",
        reportContent:
          "Pulmonic Stenosis diperiksa di katup pulmonal pada second intercostal space di batas sternal kiri (ULSB/ICS 2 kiri). Murmur sistolik bervariasi dari lembut sampai keras dengan nada medium, konfigurasi crescendo-decrescendo, dan dapat disertai ejection click.",
      },
      {
        name: "Pulmonic Regurgitation",
        lampPoint: 2,
        soundCharacteristic:
          "Fase diastolik. Murmur diastolik di second intercostal space, left sternal border (ICS 2 kiri). Intensitas: grades 1-5. Nada: high-pitched. Konfigurasi: decrescendo.",
        audioUrl: "",
        audioFileName: "",
        symptoms: "-",
        reportContent:
          "Pulmonic Regurgitation diperiksa di katup pulmonal pada second intercostal space di batas sternal kiri (ULSB/ICS 2 kiri). Murmur diastolik high-pitched, intensitas grades 1-5, dengan konfigurasi decrescendo.",
      },
      {
        name: "Tricuspid Stenosis",
        lampPoint: 3,
        soundCharacteristic:
          "Fase diastolik. Murmur diastolik di fourth intercostal space, left sternal border (ICS 4 kiri). Intensitas: grades 1-5. Nada: low-pitched. Konfigurasi: crescendo-decrescendo.",
        audioUrl: "",
        audioFileName: "",
        symptoms: "-",
        reportContent:
          "Tricuspid Stenosis diperiksa di katup trikuspid pada fourth intercostal space di batas sternal kiri (LLSB/ICS 4 kiri). Murmur diastolik low-pitched dengan intensitas grades 1-5 dan konfigurasi crescendo-decrescendo.",
      },
      {
        name: "Tricuspid Regurgitation",
        lampPoint: 3,
        soundCharacteristic:
          "Fase sistolik. Murmur sistolik di fourth intercostal space, left sternal border (ICS 4 kiri). Murmur bervariasi dan meningkat saat inspirasi (tanda Carvallo). Intensitas: high-pitched. Konfigurasi: plateau.",
        audioUrl: "",
        audioFileName: "",
        symptoms: "-",
        reportContent:
          "Tricuspid Regurgitation diperiksa di katup trikuspid pada fourth intercostal space di batas sternal kiri (LLSB/ICS 4 kiri). Murmur sistolik dengan karakter high-pitched dan konfigurasi plateau, serta dapat menguat saat inspirasi sesuai tanda Carvallo.",
      },
      {
        name: "Mitral Stenosis",
        lampPoint: 4,
        soundCharacteristic:
          "Fase diastolik. Murmur diastolik di fifth intercostal space, left midclavicular line (APEX/ICS 5 kiri). Intensitas: grades 1-4. Nada: low-pitched. Konfigurasi: decrescendo, didahului opening snap, mid-to-late diastolic rumbling.",
        audioUrl: "",
        audioFileName: "",
        symptoms: "-",
        reportContent:
          "Mitral Stenosis diperiksa di apeks pada fifth intercostal space sepanjang left midclavicular line (APEX/ICS 5 kiri). Murmur diastolik low-pitched, intensitas grades 1-4, dengan opening snap dan mid-to-late diastolic rumbling serta konfigurasi decrescendo.",
      },
      {
        name: "Mitral Regurgitation",
        lampPoint: 4,
        soundCharacteristic:
          "Fase sistolik. Murmur holosistolik (pansistolik) di fifth intercostal space, left midclavicular line (APEX/ICS 5 kiri), menjalar ke aksila kiri. Intensitas: grades 1-5. Nada: medium to high-pitched (blowing). Konfigurasi: plateau.",
        audioUrl: "",
        audioFileName: "",
        symptoms: "-",
        reportContent:
          "Mitral Regurgitation diperiksa di apeks pada fifth intercostal space sepanjang left midclavicular line (APEX/ICS 5 kiri). Murmur holosistolik bernada medium to high-pitched dengan kualitas blowing, intensitas grades 1-5, konfigurasi plateau, dan menjalar ke aksila kiri.",
      },
    ],
  });

  console.log(
    "Seeding selesai: akun admin 1 - admin 4 (password: 123456) & data penyakit awal siap.",
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
