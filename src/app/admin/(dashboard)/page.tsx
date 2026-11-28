"use client";

import React, { useState, useEffect, useCallback } from "react";
import { RefreshCw, Search } from "lucide-react";

const controlClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20";

interface LoginLogItem {
  id: number;
  name: string;
  university: string;
  isUnpad: boolean;
  nim: string | null;
  loginAt: string;
}

export default function AdminDashboardLogsPage() {
  const [logs, setLogs] = useState<LoginLogItem[]>([]);
  const [stats, setStats] = useState({
    totalAll: 0,
    totalUnpad: 0,
    totalOther: 0,
  });
  const [search, setSearch] = useState("");
  const [universityFilter, setUniversityFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        university: universityFilter,
        date: dateFilter,
        sort,
      });
      const res = await fetch(`/api/logs?${params.toString()}`);
      const data = await res.json();
      setLogs(data.logs || []);
      if (data.stats) setStats(data.stats);
    } catch (error) {
      console.error("Failed to fetch logs:", error);
    } finally {
      setLoading(false);
    }
  }, [search, universityFilter, dateFilter, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLogs();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchLogs]);

  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Log Masuk Pengguna</h1>
          <p className="mt-1 text-slate-600" role="status">
            {loading && logs.length === 0
              ? "Memuat data..."
              : `Total peserta: ${stats.totalAll} · Unpad: ${stats.totalUnpad} · Lainnya: ${stats.totalOther} · Ditampilkan: ${logs.length}`}
          </p>
        </div>
        <button
          type="button"
          onClick={fetchLogs}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 font-medium text-white hover:bg-teal-800 disabled:opacity-60"
        >
          <RefreshCw className="size-5" aria-hidden />
          Muat Ulang
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <div className="relative min-w-64 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500"
            aria-hidden
          />
          <input
            type="search"
            aria-label="Cari nama, NIM, atau universitas"
            placeholder="Cari nama, NIM, atau universitas"
            className={`${controlClass} w-full pl-9`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          Universitas
          <select
            className={controlClass}
            value={universityFilter}
            onChange={(e) => setUniversityFilter(e.target.value)}
          >
            <option value="all">Semua</option>
            <option value="unpad">Unpad</option>
            <option value="other">Lainnya</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          Tanggal
          <input
            type="date"
            className={controlClass}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          Urutkan
          <select className={controlClass} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
            <option value="name_asc">Nama A–Z</option>
            <option value="name_desc">Nama Z–A</option>
          </select>
        </label>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left">
          <thead className="border-b border-slate-200 bg-slate-100 text-sm text-slate-700">
            <tr>
              <th className="w-16 px-5 py-3 font-semibold">No</th>
              <th className="px-5 py-3 font-semibold">Nama Lengkap</th>
              <th className="px-5 py-3 font-semibold">Universitas</th>
              <th className="px-5 py-3 font-semibold">NIM</th>
              <th className="px-5 py-3 font-semibold">Tanggal &amp; Waktu Masuk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-900">
            {logs.map((log, index) => (
              <tr key={log.id}>
                <td className="px-5 py-3 text-slate-600">{index + 1}</td>
                <td className="px-5 py-3 [overflow-wrap:anywhere]">{log.name}</td>
                <td className="px-5 py-3 [overflow-wrap:anywhere]">{log.university}</td>
                <td className="px-5 py-3 [overflow-wrap:anywhere]">{log.nim || "-"}</td>
                <td className="px-5 py-3 whitespace-nowrap">{new Date(log.loginAt).toLocaleString("id-ID", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-600">
                  {loading ? "Memuat data..." : stats.totalAll === 0 ? "Belum ada log masuk." : "Tidak ada data yang cocok."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
