"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Pencil, Plus, Trash2, Upload } from "lucide-react";
import DiseaseModal from "@/components/DiseaseModal";
import type { DiseaseItem } from "@/components/ReportPdfButton";
import { uploadAudioToBlob } from "@/lib/upload-audio";

export default function AdminDiseasesPage() {
  const [diseases, setDiseases] = useState<DiseaseItem[]>([]);
  const [deleting, setDeleting] = useState<DiseaseItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDisease, setEditingDisease] = useState<DiseaseItem | null>(null);

  const fetchDiseases = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/diseases");
      const data = await res.json();
      setDiseases(data.diseases || []);
    } catch (error) {
      console.error("Failed to fetch diseases:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDiseases();
  }, [fetchDiseases]);

  const handleOpenAdd = () => {
    setEditingDisease(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (item: DiseaseItem) => {
    setEditingDisease(item);
    setModalOpen(true);
  };

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-6">
        <h1 className="text-2xl font-semibold text-slate-900">Data Penyakit Jantung</h1>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 font-medium text-white hover:bg-teal-800"
        >
          <Plus className="size-5" aria-hidden />
          Tambah Penyakit Jantung
        </button>
      </div>

      <NormalSoundCard />

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left">
          <thead className="border-b border-slate-200 bg-slate-100 text-sm text-slate-700">
            <tr>
              <th className="px-5 py-3 font-semibold">Nama Penyakit</th>
              <th className="px-5 py-3 font-semibold">Titik Lampu</th>
              <th className="px-5 py-3 font-semibold">Rekaman Suara</th>
              <th className="px-5 py-3 font-semibold">Karakteristik</th>
              <th className="px-5 py-3 font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 align-top text-slate-900">
            {diseases.map((item) => (
              <tr key={item.id}>
                <td className="px-5 py-4 font-medium [overflow-wrap:anywhere]">{item.name}</td>
                <td className="px-5 py-4 whitespace-nowrap">Titik {item.lampPoint}</td>
                <td className="w-72 px-5 py-4">
                  {item.audioUrl ? (
                    <>
                      <p className="mb-2 text-sm text-slate-600 [overflow-wrap:anywhere]">
                        {item.audioFileName}
                      </p>
                      <audio
                        src={item.audioUrl}
                        controls
                        preload="none"
                        aria-label={`Rekaman ${item.name}`}
                        className="h-9 w-64"
                      />
                    </>
                  ) : (
                    <p className="text-sm text-slate-600">Simulasi audio bawaan</p>
                  )}
                </td>
                <td className="px-5 py-4 [overflow-wrap:anywhere]">
                  <p className="line-clamp-3">{item.soundCharacteristic}</p>
                </td>
                <td className="px-5 py-4">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(item)}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Pencil className="size-4" aria-hidden />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(item)}
                      className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="size-4" aria-hidden />
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {diseases.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-600">
                  {loading ? "Memuat data..." : "Belum ada data penyakit jantung."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <DiseaseModal
        isOpen={modalOpen}
        initialData={editingDisease}
        onClose={() => setModalOpen(false)}
        onSaved={fetchDiseases}
      />
      {deleting && (
        <HapusDialog
          item={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null);
            fetchDiseases();
          }}
        />
      )}
    </>
  );
}

function NormalSoundCard() {
  const [sound, setSound] = useState({ audioUrl: "", audioFileName: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/normal-sound")
      .then((res) => res.json())
      .then(setSound)
      .catch(() => {});
  }, []);

  async function upload(file: File) {
    setError("");
    setBusy(true);
    try {
      const uploaded = await uploadAudioToBlob(file, "normal-");
      const res = await fetch("/api/normal-sound", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(uploaded),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Status ${res.status}`);
      setSound(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah audio.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove() {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/normal-sound", { method: "DELETE" });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      setSound({ audioUrl: "", audioFileName: "" });
    } catch {
      setError("Gagal menghapus audio.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
      <div className="min-w-48 flex-1">
        <h2 className="font-semibold text-slate-900">Suara Jantung Normal</h2>
        <p className="mt-1 text-sm text-slate-600 [overflow-wrap:anywhere]">
          {sound.audioUrl
            ? sound.audioFileName
            : "Belum ada rekaman — memakai simulasi audio bawaan."}
        </p>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
      {sound.audioUrl && (
        <audio
          key={sound.audioUrl}
          src={sound.audioUrl}
          controls
          preload="none"
          aria-label="Rekaman jantung normal"
          className="h-9 w-64"
        />
      )}
      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
          }}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          <Upload className="size-4" aria-hidden />
          {busy ? "Memproses..." : sound.audioUrl ? "Ganti Audio" : "Unggah Audio"}
        </button>
        {sound.audioUrl && (
          <button
            type="button"
            disabled={busy}
            onClick={remove}
            className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            <Trash2 className="size-4" aria-hidden />
            Hapus
          </button>
        )}
      </div>
    </section>
  );
}

function HapusDialog({
  item,
  onClose,
  onDeleted,
}: {
  item: DiseaseItem;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function confirmDelete() {
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`/api/diseases/${item.id}`, { method: "DELETE" });
      // 404: sudah dihapus admin lain, cukup muat ulang daftar.
      if (!response.ok && response.status !== 404) throw new Error(`Status ${response.status}`);
      onDeleted();
    } catch (err) {
      console.error(err);
      setError("Gagal menghapus data penyakit.");
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="hapus-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-xl backdrop:bg-slate-900/50"
    >
      <h2 id="hapus-title" className="text-lg font-semibold text-slate-900">
        Hapus Penyakit Jantung
      </h2>
      <p className="mt-2 text-slate-700 [overflow-wrap:anywhere]">
        Hapus &quot;{item.name}&quot;? Data tidak dapat dikembalikan.
      </p>
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={confirmDelete}
          disabled={busy}
          className="rounded-lg bg-red-600 px-4 py-2.5 font-medium text-white hover:bg-red-700 disabled:opacity-60"
        >
          {busy ? "Menghapus..." : "Hapus"}
        </button>
      </div>
    </dialog>
  );
}
