"use client";

import React from "react";
import { Usb } from "lucide-react";
import type { SerialStatus } from "@/lib/useMannequinSerial";

interface SerialControllerProps {
  status: SerialStatus;
  errorMsg: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
}

export default function SerialController({
  status,
  errorMsg,
  onConnect,
  onDisconnect,
}: SerialControllerProps) {
  const isConnected = status === "connected";
  const isConnecting = status === "connecting";
  const isSupported = status !== "unsupported";

  let message: string;
  if (!isSupported) message = "Browser tidak mendukung USB (mode simulasi)";
  else if (isConnected) message = "Manekin tersambung";
  else if (isConnecting) message = "Menyambungkan manekin…";
  else message = errorMsg ?? "Manekin belum tersambung (mode simulasi)";

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span
        role="status"
        aria-live="polite"
        className={`flex items-center gap-2 text-sm ${isConnected ? "text-teal-800" : "text-slate-600"}`}
      >
        <span
          className={`size-2.5 shrink-0 rounded-full ${
            isConnected ? "bg-teal-600" : isConnecting ? "bg-amber-500" : "bg-slate-400"
          }`}
          aria-hidden
        />
        {message}
      </span>
      <button
        type="button"
        onClick={isConnected ? onDisconnect : onConnect}
        disabled={!isSupported || isConnecting}
        className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
      >
        <Usb className="size-4" aria-hidden />
        {isConnected ? "Putuskan" : "Hubungkan Manekin"}
      </button>
    </div>
  );
}
