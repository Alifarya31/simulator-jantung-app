import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getAdminSession } from "@/lib/auth";
import { AUDIO_PREFIX, MAX_AUDIO_BYTES } from "@/lib/blob";

// Memberi token upload sekali pakai ke browser admin (client upload).
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const session = await getAdminSession();
        if (!session) throw new Error("Unauthorized");
        if (!pathname.startsWith(AUDIO_PREFIX)) {
          throw new Error("Lokasi file tidak diizinkan.");
        }
        return {
          allowedContentTypes: ["audio/*"],
          maximumSizeInBytes: MAX_AUDIO_BYTES,
          addRandomSuffix: true,
        };
      },
      // Data disimpan ke database oleh form admin setelah upload selesai,
      // jadi callback ini tidak perlu melakukan apa pun.
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload gagal.";
    const status = message === "Unauthorized" ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
