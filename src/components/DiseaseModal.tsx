"use client";

import React, { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";
import { LAMP_POINTS } from "@/lib/constants";
import type { DiseaseItem } from "./ReportPdfButton";
import { uploadAudioToBlob } from "@/lib/upload-audio";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

interface DiseaseModalProps {
  isOpen: boolean;
  initialData: DiseaseItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function DiseaseModal({
  isOpen,
  initialData,
  onClose,
  onSaved,
}: DiseaseModalProps) {
  const [name, setName] = useState("");
  const [lampPoint, setLampPoint] = useState<number>(1);
  const [soundCharacteristic, setSoundCharacteristic] = useState("");
  const [reportContent, setReportContent] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, [isOpen]);

  useEffect(() => {
    if (!audioFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(audioFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [audioFile]);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setLampPoint(initialData.lampPoint);
      setSoundCharacteristic(initialData.soundCharacteristic);
      setReportContent(initialData.reportContent);
      setAudioFile(null);
    } else {
      setName("");
      setLampPoint(1);
      setSoundCharacteristic("");
      setReportContent("");
      setAudioFile(null);
    }
    setError(null);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("lampPoint", String(lampPoint));
      formData.append("soundCharacteristic", soundCharacteristic);
      formData.append("reportContent", reportContent);
      if (audioFile) {
        // Unggah langsung ke Vercel Blob, lalu kirim URL-nya ke API.
        const uploaded = await uploadAudioToBlob(audioFile);
        formData.append("audioUrl", uploaded.audioUrl);
        formData.append("audioFileName", uploaded.audioFileName);
      }

      const url = initialData
        ? `/api/diseases/${initialData.id}`
        : "/api/diseases";
      const method = initialData ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Terjadi kesalahan saat menyimpan data.");
        setLoading(false);
        return;
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? `Gagal menyimpan: ${err.message}`
          : "Gagal terhubung ke server.",
      );
    } finally {
      setLoading(false);
    }
  };

  const audioSrc = previewUrl ?? initialData?.audioUrl;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="disease-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!loading) onClose();
      }}
      className="m-auto max-h-[92vh] w-full max-w-xl rounded-2xl bg-white p-0 shadow-xl backdrop:bg-slate-900/50"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
        <h2
          id="disease-modal-title"
          className="text-lg font-semibold text-slate-900"
        >
          {initialData ? "Edit Penyakit Jantung" : "Tambah Penyakit Jantung"}
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Tutup"
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-60"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
        <div>
          <label htmlFor="disease-name" className={labelClass}>
            Nama Penyakit
          </label>
          <input
            id="disease-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            autoComplete="off"
            required
          />
        </div>

        <div>
          <label htmlFor="disease-lamp" className={labelClass}>
            Titik Lampu
          </label>
          <select
            id="disease-lamp"
            value={lampPoint}
            onChange={(e) => setLampPoint(Number(e.target.value))}
            className={inputClass}
          >
            {LAMP_POINTS.map((point) => (
              <option key={point.value} value={point.value}>
                {point.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="disease-characteristic" className={labelClass}>
            Karakteristik Suara
          </label>
          <textarea
            id="disease-characteristic"
            value={soundCharacteristic}
            onChange={(e) => setSoundCharacteristic(e.target.value)}
            rows={3}
            className={inputClass}
            required
          />
        </div>

        <div>
          <label htmlFor="disease-audio" className={labelClass}>
            Upload Rekaman Suara (.mp3 / .wav, opsional)
          </label>
          <input
            id="disease-audio"
            type="file"
            accept="audio/*"
            onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
            className="w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:font-medium file:text-slate-800 hover:file:bg-slate-200"
          />
          {initialData?.audioFileName && !previewUrl && (
            <p className="mt-2 text-sm break-words text-slate-600">
              File saat ini: {initialData.audioFileName}. Kosongkan jika tidak
              ingin mengganti.
            </p>
          )}
          {audioSrc && (
            <audio
              key={audioSrc}
              src={audioSrc}
              controls
              className="mt-3 h-10 w-full"
            />
          )}
        </div>

        <div>
          <label htmlFor="disease-report" className={labelClass}>
            Catatan
          </label>
          <textarea
            id="disease-report"
            required
            value={reportContent}
            onChange={(e) => setReportContent(e.target.value)}
            rows={3}
            className={inputClass}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-teal-700 px-4 py-2.5 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {loading ? "Menyimpan..." : "Simpan Data"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
