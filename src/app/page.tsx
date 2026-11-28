"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

export default function UserEntryPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [universityType, setUniversityType] = useState<"unpad" | "other">(
    "unpad",
  );
  const [nim, setNim] = useState("");
  const [customUniversity, setCustomUniversity] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          universityType,
          nim: universityType === "unpad" ? nim : "",
          customUniversity: universityType === "other" ? customUniversity : "",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memproses data masuk.");
        setLoading(false);
        return;
      }

      sessionStorage.setItem("heart_mannequin_user", JSON.stringify(data.user));
      router.push("/learning");
    } catch {
      setError("Terjadi kesalahan koneksi ke server lokal.");
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col bg-slate-50">
      <main className="flex flex-1 items-center justify-center px-6 py-20">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-10 shadow-sm">
          <div className="mb-8 text-center">
            <img
              src="/sonivalva-logo.png"
              alt="Logo Sonivalva"
              className="mx-auto mb-3 h-24 w-24 object-contain"
            />
            <h1 className="text-2xl font-semibold text-slate-900">Sonivalva</h1>
            <p className="mt-2 text-slate-600">
              Silakan isi data diri untuk memulai praktikum
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="name" className={labelClass}>
                Nama Lengkap
              </label>
              <input
                id="name"
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                autoComplete="off"
                required
              />
            </div>

            <fieldset>
              <legend className={labelClass}>Universitas</legend>
              <div className="flex gap-6">
                {(
                  [
                    { label: "Unpad", value: "unpad" },
                    { label: "Lainnya", value: "other" },
                  ] as const
                ).map((option) => (
                  <label
                    key={option.label}
                    className="flex items-center gap-2 text-slate-900"
                  >
                    <input
                      type="radio"
                      name="university-choice"
                      className="size-4 accent-teal-700"
                      checked={universityType === option.value}
                      onChange={() => setUniversityType(option.value)}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>

            {universityType === "unpad" ? (
              <div key="nim">
                <label htmlFor="nim" className={labelClass}>
                  NIM
                </label>
                <input
                  id="nim"
                  className={inputClass}
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  maxLength={100}
                  autoComplete="off"
                  required
                />
              </div>
            ) : (
              <div key="university">
                <label htmlFor="university" className={labelClass}>
                  Nama Universitas
                </label>
                <input
                  id="university"
                  className={inputClass}
                  value={customUniversity}
                  onChange={(e) => setCustomUniversity(e.target.value)}
                  maxLength={100}
                  autoComplete="off"
                  required
                />
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-teal-700 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {loading ? "Memproses..." : "Mulai Belajar"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-500">
            <Link
              href="/admin/login"
              className="font-medium text-teal-700 hover:underline"
            >
              Login sebagai Admin
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
