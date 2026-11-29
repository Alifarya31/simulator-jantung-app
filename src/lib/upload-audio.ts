"use client";

import { upload } from "@vercel/blob/client";

/**
 * Unggah file audio langsung dari browser ke Vercel Blob (melewati batas
 * 4,5 MB body request serverless). Server hanya memberi token lewat
 * /api/blob/upload setelah memastikan sesi admin valid.
 */
export async function uploadAudioToBlob(file: File, prefix = "") {
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const blob = await upload(`audio/${prefix}${cleanName}`, file, {
    access: "public",
    handleUploadUrl: "/api/blob/upload",
    contentType: file.type || undefined,
  });
  return { audioUrl: blob.url, audioFileName: file.name };
}
