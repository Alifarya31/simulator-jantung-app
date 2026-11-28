import { NextResponse } from "next/server";
import path from "path";
import { mkdir, writeFile, unlink } from "fs/promises";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

async function removeAudioFile(audioUrl: string) {
  if (!audioUrl) return;
  try {
    const filename = path.basename(audioUrl);
    const fullPath = path.join(
      process.cwd(),
      "public",
      "uploads",
      "audio",
      filename,
    );
    await unlink(fullPath);
  } catch {
    // Ignore if file already missing
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = Number(params.id);
    const existing = await prisma.disease.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Data tidak ditemukan." },
        { status: 404 },
      );
    }

    const formData = await request.formData();
    const name = String(formData.get("name") || "").trim();
    const lampPoint = Number(formData.get("lampPoint") || existing.lampPoint);
    const soundCharacteristic = String(
      formData.get("soundCharacteristic") || "",
    ).trim();
    const symptoms = "-";
    const reportContent = String(formData.get("reportContent") || "").trim();
    const audioFile = formData.get("audioFile") as File | null;

    if (!name || !soundCharacteristic || !symptoms || !reportContent) {
      return NextResponse.json(
        { error: "Semua kolom teks wajib diisi." },
        { status: 400 },
      );
    }

    let audioUrl = existing.audioUrl;
    let audioFileName = existing.audioFileName;

    if (audioFile && audioFile.size > 0) {
      const uploadDir = path.join(process.cwd(), "public", "uploads", "audio");
      await mkdir(uploadDir, { recursive: true });

      const cleanOriginalName = audioFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const uniqueName = `${Date.now()}-${cleanOriginalName}`;
      const targetPath = path.join(uploadDir, uniqueName);

      const arrayBuffer = await audioFile.arrayBuffer();
      await writeFile(targetPath, Buffer.from(arrayBuffer));

      if (existing.audioUrl) {
        await removeAudioFile(existing.audioUrl);
      }

      audioUrl = `/api/audio/${uniqueName}`;
      audioFileName = audioFile.name;
    }

    const updated = await prisma.disease.update({
      where: { id },
      data: {
        name,
        lampPoint: [1, 2, 3, 4].includes(lampPoint) ? lampPoint : 1,
        soundCharacteristic,
        audioUrl,
        audioFileName,
        symptoms,
        reportContent,
      },
    });

    return NextResponse.json({
      message: "Data penyakit berhasil diperbarui.",
      disease: updated,
    });
  } catch (error) {
    console.error("PUT /api/diseases/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data penyakit." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = Number(params.id);
    const existing = await prisma.disease.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Data tidak ditemukan." },
        { status: 404 },
      );
    }

    if (existing.audioUrl) {
      await removeAudioFile(existing.audioUrl);
    }

    await prisma.disease.delete({ where: { id } });

    return NextResponse.json({ message: "Data penyakit berhasil dihapus." });
  } catch (error) {
    console.error("DELETE /api/diseases/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus data penyakit." },
      { status: 500 },
    );
  }
}
