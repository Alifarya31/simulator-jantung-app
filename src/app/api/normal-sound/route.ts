import { NextResponse } from "next/server";
import path from "path";
import { mkdir, readdir, unlink, writeFile } from "fs/promises";
import { getAdminSession } from "@/lib/auth";

// Suara Jantung Normal disimpan sebagai satu file berawalan "normal-" di folder
// upload yang sama dengan rekaman penyakit (dilayani lewat /api/audio/...).
const PREFIX = "normal-";
const uploadDir = () => path.join(process.cwd(), "public", "uploads", "audio");

async function findNormalFile(): Promise<string | null> {
  try {
    const files = await readdir(uploadDir());
    return files.find((f) => f.startsWith(PREFIX)) ?? null;
  } catch {
    return null;
  }
}

function toResponse(file: string | null) {
  if (!file) return { audioUrl: "", audioFileName: "" };
  // Format nama: normal-<timestamp>-<nama asli>
  const original = file.slice(PREFIX.length).replace(/^\d+-/, "");
  return { audioUrl: `/api/audio/${file}`, audioFileName: original };
}

async function removeExisting() {
  const files = await readdir(uploadDir()).catch(() => [] as string[]);
  await Promise.all(
    files
      .filter((f) => f.startsWith(PREFIX))
      .map((f) => unlink(path.join(uploadDir(), f)).catch(() => {})),
  );
}

export async function GET() {
  return NextResponse.json(toResponse(await findNormalFile()));
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const formData = await request.formData();
    const audioFile = formData.get("audioFile") as File | null;
    if (!audioFile || audioFile.size === 0) {
      return NextResponse.json(
        { error: "Pilih file audio terlebih dahulu." },
        { status: 400 },
      );
    }

    await mkdir(uploadDir(), { recursive: true });
    await removeExisting();

    const cleanName = audioFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const fileName = `${PREFIX}${Date.now()}-${cleanName}`;
    await writeFile(
      path.join(uploadDir(), fileName),
      Buffer.from(await audioFile.arrayBuffer()),
    );

    return NextResponse.json(toResponse(fileName), { status: 201 });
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
  await removeExisting();
  return NextResponse.json(toResponse(null));
}
