import { del } from "@vercel/blob";

// Semua file audio online disimpan di Vercel Blob (akses publik) di bawah
// folder "audio/". Token diambil otomatis dari env BLOB_READ_WRITE_TOKEN.
export const AUDIO_PREFIX = "audio/";
export const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

/** Hanya terima URL yang memang berasal dari Vercel Blob. */
export function isBlobUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.endsWith(".public.blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

/** Hapus file di Blob; abaikan jika sudah tidak ada atau bukan URL Blob. */
export async function deleteBlobQuietly(url: string | null | undefined) {
  if (!url || !isBlobUrl(url)) return;
  try {
    await del(url);
  } catch (error) {
    console.warn("Gagal menghapus file Blob:", url, error);
  }
}

/**
 * Ambil audioUrl + audioFileName yang dikirim form admin setelah file
 * diunggah langsung dari browser ke Blob. Mengembalikan null bila tidak ada.
 */
export function readUploadedAudio(formData: FormData) {
  const audioUrl = String(formData.get("audioUrl") || "").trim();
  if (!audioUrl) return null;
  if (!isBlobUrl(audioUrl)) {
    throw new Error("URL audio tidak valid.");
  }
  const audioFileName =
    String(formData.get("audioFileName") || "").trim() ||
    decodeURIComponent(new URL(audioUrl).pathname.split("/").pop() || "audio");
  return { audioUrl, audioFileName };
}
