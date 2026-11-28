import { NextResponse } from "next/server";
import path from "path";
import { readFile } from "fs/promises";

export async function GET(
  _request: Request,
  { params }: { params: { filename: string } }
) {
  try {
    const safeFilename = path.basename(params.filename);
    const filePath = path.join(
      process.cwd(),
      "public",
      "uploads",
      "audio",
      safeFilename
    );
    const fileBuffer = await readFile(filePath);

    const ext = path.extname(safeFilename).toLowerCase();
    let contentType = "audio/mpeg";
    if (ext === ".wav") contentType = "audio/wav";
    else if (ext === ".ogg") contentType = "audio/ogg";
    else if (ext === ".m4a") contentType = "audio/mp4";

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-cache",
      },
    });
  } catch {
    return NextResponse.json({ error: "File audio tidak ditemukan." }, { status: 404 });
  }
}
