import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDefaultData } from "@/lib/seed-helper";
import { getAdminSession } from "@/lib/auth";
import { readUploadedAudio } from "@/lib/blob";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDefaultData();
    const diseases = await prisma.disease.findMany({
      orderBy: [{ lampPoint: "asc" }, { id: "asc" }],
    });
    return NextResponse.json({ diseases });
  } catch (error) {
    console.error("GET /api/diseases error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar penyakit jantung." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const name = String(formData.get("name") || "").trim();
    const lampPoint = Number(formData.get("lampPoint") || 1);
    const soundCharacteristic = String(
      formData.get("soundCharacteristic") || "",
    ).trim();
    const reportContent = String(formData.get("reportContent") || "").trim();

    if (!name || !soundCharacteristic || !reportContent) {
      return NextResponse.json(
        {
          error: "Nama penyakit, karakteristik suara, dan catatan wajib diisi.",
        },
        { status: 400 },
      );
    }

    let uploaded;
    try {
      uploaded = readUploadedAudio(formData);
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 400 });
    }
    const audioUrl = uploaded?.audioUrl ?? "";
    const audioFileName = uploaded?.audioFileName ?? "";

    const disease = await prisma.disease.create({
      data: {
        name,
        lampPoint: [1, 2, 3, 4].includes(lampPoint) ? lampPoint : 1,
        soundCharacteristic,
        audioUrl,
        audioFileName,
        symptoms: "-",
        reportContent,
      },
    });

    return NextResponse.json(
      { message: "Data penyakit berhasil ditambahkan.", disease },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/diseases error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan data penyakit." },
      { status: 500 },
    );
  }
}
