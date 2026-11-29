import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { deleteBlobQuietly, readUploadedAudio } from "@/lib/blob";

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

    if (!name || !soundCharacteristic || !symptoms || !reportContent) {
      return NextResponse.json(
        { error: "Semua kolom teks wajib diisi." },
        { status: 400 },
      );
    }

    let audioUrl = existing.audioUrl;
    let audioFileName = existing.audioFileName;

    let uploaded;
    try {
      uploaded = readUploadedAudio(formData);
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 400 });
    }
    const replaced = Boolean(uploaded && uploaded.audioUrl !== existing.audioUrl);
    if (uploaded && replaced) {
      audioUrl = uploaded.audioUrl;
      audioFileName = uploaded.audioFileName;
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

    // File lama dihapus setelah database sukses diperbarui.
    if (replaced) await deleteBlobQuietly(existing.audioUrl);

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

    await prisma.disease.delete({ where: { id } });
    await deleteBlobQuietly(existing.audioUrl);

    return NextResponse.json({ message: "Data penyakit berhasil dihapus." });
  } catch (error) {
    console.error("DELETE /api/diseases/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus data penyakit." },
      { status: 500 },
    );
  }
}
