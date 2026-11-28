import { prisma } from "./prisma";
import bcrypt from "bcryptjs";

let initialized = false;

export async function ensureDefaultData() {
  if (initialized) return;
  try {
    const adminCount = await prisma.admin.count();
    if (adminCount === 0) {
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
    }

    const diseaseCount = await prisma.disease.count();
    if (diseaseCount === 0) {
      await prisma.disease.createMany({
        data: [
          {
            name: "Early Aortic Stenosis",
            lampPoint: 1,
            soundCharacteristic:
              "Fase sistolik. Murmur sistolik di second intercostal space, right sternal border (URSB/ICS 2 kanan). Sometimes soft, but often loud with a thrill. Medium to harsh; crescendo-decrescendo.",
            audioUrl: "",
            audioFileName: "",
            symptoms: "-",
            reportContent:
              "Early Aortic Stenosis: murmur sistolik ejection pada katup aorta di URSB/ICS 2 kanan, intensitas kadang lembut tetapi sering keras disertai thrill, nada medium to harsh, konfigurasi crescendo-decrescendo.",
          },
          {
            name: "Late Aortic Stenosis",
            lampPoint: 1,
            soundCharacteristic:
              "Fase sistolik. Murmur sistolik di second intercostal space, right sternal border (URSB/ICS 2 kanan). Grades 1-4; medium to harsh; crescendo-decrescendo.",
            audioUrl: "",
            audioFileName: "",
            symptoms: "-",
            reportContent:
              "Late Aortic Stenosis: murmur sistolik terlambat pada katup aorta di URSB/ICS 2 kanan, grades 1-4, nada medium to harsh, konfigurasi crescendo-decrescendo.",
          },
          {
            name: "Aortic Regurgitation",
            lampPoint: 1,
            soundCharacteristic:
              "Fase diastolik. Murmur diastolik di second intercostal space, right sternal border (URSB/ICS 2 kanan). Grades 1-4; high-pitched; decrescendo.",
            audioUrl: "",
            audioFileName: "",
            symptoms: "-",
            reportContent:
              "Aortic Regurgitation: murmur diastolik high-pitched dengan grades 1-4 dan konfigurasi decrescendo di URSB/ICS 2 kanan.",
          },
          {
            name: "Pulmonic Stenosis",
            lampPoint: 2,
            soundCharacteristic:
              "Fase sistolik. Murmur sistolik di second intercostal space, left sternal border (ULSB/ICS 2 kiri). Soft to loud; medium; crescendo-decrescendo; dapat disertai ejection click.",
            audioUrl: "",
            audioFileName: "",
            symptoms: "-",
            reportContent:
              "Pulmonic Stenosis: murmur sistolik pada katup pulmonal di ULSB/ICS 2 kiri, soft to loud, nada medium, crescendo-decrescendo, disertai ejection click.",
          },
          {
            name: "Pulmonic Regurgitation",
            lampPoint: 2,
            soundCharacteristic:
              "Fase diastolik. Murmur diastolik di second intercostal space, left sternal border (ULSB/ICS 2 kiri). Grades 1-5; high-pitched; decrescendo.",
            audioUrl: "",
            audioFileName: "",
            symptoms: "-",
            reportContent:
              "Pulmonic Regurgitation: murmur diastolik high-pitched, grades 1-5, konfigurasi decrescendo di ULSB/ICS 2 kiri.",
          },
          {
            name: "Tricuspid Stenosis",
            lampPoint: 3,
            soundCharacteristic:
              "Fase diastolik. Murmur diastolik di fourth intercostal space, left sternal border (LLSB/ICS 4 kiri). Grades 1-5; low-pitched; crescendo-decrescendo.",
            audioUrl: "",
            audioFileName: "",
            symptoms: "-",
            reportContent:
              "Tricuspid Stenosis: murmur diastolik low-pitched, grades 1-5, konfigurasi crescendo-decrescendo di LLSB/ICS 4 kiri.",
          },
          {
            name: "Tricuspid Regurgitation",
            lampPoint: 3,
            soundCharacteristic:
              "Fase sistolik. Murmur sistolik di fourth intercostal space, left sternal border (LLSB/ICS 4 kiri). Bervariasi, meningkat saat inspirasi (Carvallo sign); high-pitched; plateau.",
            audioUrl: "",
            audioFileName: "",
            symptoms: "-",
            reportContent:
              "Tricuspid Regurgitation: murmur sistolik high-pitched dengan konfigurasi plateau di LLSB/ICS 4 kiri; dapat menguat saat inspirasi (tanda Carvallo).",
          },
          {
            name: "Mitral Stenosis",
            lampPoint: 4,
            soundCharacteristic:
              "Fase diastolik. Murmur diastolik di fifth intercostal space, left midclavicular line (APEX/ICS 5 kiri). Grades 1-4; low-pitched; decrescendo; opening snap dan mid-to-late diastolic rumbling.",
            audioUrl: "",
            audioFileName: "",
            symptoms: "-",
            reportContent:
              "Mitral Stenosis: murmur diastolik low-pitched, grades 1-4, konfigurasi decrescendo, disertai opening snap dan mid-to-late diastolic rumbling di APEX/ICS 5 kiri.",
          },
          {
            name: "Mitral Regurgitation",
            lampPoint: 4,
            soundCharacteristic:
              "Fase sistolik. Murmur holosistolik (pansistolik) di fifth intercostal space, left midclavicular line (APEX/ICS 5 kiri), menjalar ke aksila kiri. Grades 1-5; medium to high-pitched (blowing); plateau.",
            audioUrl: "",
            audioFileName: "",
            symptoms: "-",
            reportContent:
              "Mitral Regurgitation: murmur holosistolik medium to high-pitched (blowing), grades 1-5, konfigurasi plateau di APEX/ICS 5 kiri, menjalar ke aksila kiri.",
          },
        ],
      });
    }

    initialized = true;
  } catch (error) {
    console.error("Gagal inisialisasi data awal:", error);
  }
}
