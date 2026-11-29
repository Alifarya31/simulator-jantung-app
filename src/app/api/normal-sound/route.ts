import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { deleteBlobQuietly, isBlobUrl } from "@/lib/blob";

export const dynamic = "force-dynamic";

// Suara Jantung Normal: file ada di Vercel Blob, URL & nama aslinya disimpan
// di tabel AppSetting.
const URL_KEY = "normalAudioUrl";
const NAME_KEY = "normalAudioFileName";

async function readNormalSound() {
  const rows = await prisma.appSetting.findMany({
    where: { key: { in: [URL_KEY, NAME_KEY] } },
  });
  const get = (key: string) => rows.find((r) => r.key === key)?.value ?? "";
  return { audioUrl: get(URL_KEY), audioFileName: get(NAME_KEY) };
}

async function writeNormalSound(audioUrl: string, audioFileName: string) {
  await prisma.$transaction([
    prisma.appSetting.upsert({
      where: { key: URL_KEY },
      update: { value: audioUrl },
      create: { key: URL_KEY, value: audioUrl },
    }),
    prisma.appSetting.upsert({
      where: { key: NAME_KEY },
      update: { value: audioFileName },
      create: { key: NAME_KEY, value: audioFileName },
    }),
  ]);
}

export async function GET() {
  try {
    return NextResponse.json(await readNormalSound());
  } catch (error) {
    console.error("GET /api/normal-sound error:", error);
    return NextResponse.json({ audioUrl: "", audioFileName: "" });
  }
}

// Body JSON: { audioUrl, audioFileName } — file sudah diunggah browser ke Blob.
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const audioUrl = String(body.audioUrl || "").trim();
    const audioFileName = String(body.audioFileName || "").trim() || "normal";
    if (!audioUrl || !isBlobUrl(audioUrl)) {
      return NextResponse.json(
        { error: "Pilih file audio terlebih dahulu." },
        { status: 400 },
      );
    }

    const previous = await readNormalSound();
    await writeNormalSound(audioUrl, audioFileName);
    if (previous.audioUrl !== audioUrl) {
      await deleteBlobQuietly(previous.audioUrl);
    }

    return NextResponse.json({ audioUrl, audioFileName }, { status: 201 });
  } catch (error) {
    console.error("POST /api/normal-sound error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan suara jantung normal." },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const previous = await readNormalSound();
    await writeNormalSound("", "");
    await deleteBlobQuietly(previous.audioUrl);
    return NextResponse.json({ audioUrl: "", audioFileName: "" });
  } catch (error) {
    console.error("DELETE /api/normal-sound error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus suara jantung normal." },
      { status: 500 },
    );
  }
}
