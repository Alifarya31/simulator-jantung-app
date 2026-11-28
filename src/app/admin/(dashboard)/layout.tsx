"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [adminName, setAdminName] = useState("Admin");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.admin?.username) {
          setAdminName(data.admin.username);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const navItems = [
    { href: "/admin", label: "Dashboard Log" },
    { href: "/admin/diseases", label: "Penyakit Jantung" },
    { href: "/admin/password", label: "Ubah Password" },
  ];

  return (
    <div className="flex flex-1 flex-col bg-slate-50">
      <header className="relative flex items-center gap-8 border-b border-slate-200 bg-white px-8 py-3">
        <img
          src="/sonivalva-logo.png"
          alt="Logo Sonivalva"
          className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 object-contain"
        />
        <p className="text-slate-700">
          Panel Admin:{" "}
          <span className="font-semibold text-slate-900">{adminName}</span>
        </p>
        <nav className="flex flex-1 gap-1">
          {navItems.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-4 py-2 text-sm font-medium ${
                  active
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          <LogOut className="size-4" aria-hidden />
          Keluar
        </button>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-8 py-8">
        {children}
      </main>
    </div>
  );
}
