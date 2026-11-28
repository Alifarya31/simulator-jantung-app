"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/* Tipe minimal Web Serial API (tidak ada di lib.dom TypeScript)       */
/* ------------------------------------------------------------------ */
interface SerialPortLike extends EventTarget {
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
}

interface SerialLike extends EventTarget {
  requestPort(options?: object): Promise<SerialPortLike>;
  getPorts(): Promise<SerialPortLike[]>;
}

function getSerial(): SerialLike | null {
  if (typeof navigator === "undefined" || !("serial" in navigator)) return null;
  return (navigator as unknown as { serial: SerialLike }).serial;
}

const BAUD_RATE = 9600;
/** Arduino Nano reset saat port dibuka (DTR); tunggu bootloader selesai. */
const BOOT_DELAY_MS = 2000;
/** Batas tunggu balasan "OK ..."/"ERR ..." sebelum lanjut ke perintah berikutnya. */
const REPLY_TIMEOUT_MS = 400;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export type SerialStatus = "unsupported" | "disconnected" | "connecting" | "connected";

export interface KirimOptions {
  /** Jangan catat balasan "ERR" sebagai peringatan (mis. untuk "LED:0"). */
  abaikanErr?: boolean;
  /**
   * Tulis langsung tanpa menunggu antrean/balasan. Hanya untuk
   * beforeunload/pagehide, saat halaman tidak bisa menunggu.
   */
  segera?: boolean;
}

export function useMannequinSerial() {
  const [status, setStatus] = useState<SerialStatus>("disconnected");
  const [error, setError] = useState<string | null>(null);

  const portRef = useRef<SerialPortLike | null>(null);
  const writerRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  /** Antrean perintah: setiap perintah menunggu perintah sebelumnya selesai. */
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  /** Antrean operasi sambung/putus agar tidak tumpang tindih. */
  const opRef = useRef<Promise<unknown>>(Promise.resolve());
  const replyWaiterRef = useRef<((line: string) => void) | null>(null);
  const encoderRef = useRef<TextEncoder | null>(null);

  useEffect(() => {
    if (!getSerial()) setStatus("unsupported");
  }, []);

  /* ----------------------------- internal ----------------------------- */

  const cleanupPort = useCallback(async (port: SerialPortLike | null) => {
    replyWaiterRef.current?.("");
    replyWaiterRef.current = null;
    const reader = readerRef.current;
    readerRef.current = null;
    if (reader) {
      try {
        await reader.cancel();
      } catch {}
      try {
        reader.releaseLock();
      } catch {}
    }
    const writer = writerRef.current;
    writerRef.current = null;
    if (writer) {
      try {
        writer.releaseLock();
      } catch {}
    }
    if (port) {
      try {
        await port.close();
      } catch {}
    }
    if (portRef.current === port) portRef.current = null;
  }, []);

  /** Dipanggil saat kabel dicabut / stream error. */
  const handleLost = useCallback(
    (port: SerialPortLike) => {
      if (portRef.current !== port) return;
      portRef.current = null;
      setStatus("disconnected");
      setError("Sambungan manekin terputus. Hubungkan kembali bila perlu.");
      void cleanupPort(port);
    },
    [cleanupPort],
  );

  const startReadLoop = useCallback(
    (port: SerialPortLike) => {
      if (!port.readable) return;
      const reader = port.readable.getReader();
      readerRef.current = reader;
      const decoder = new TextDecoder();
      let buffer = "";
      (async () => {
        try {
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let idx: number;
            while ((idx = buffer.indexOf("\n")) >= 0) {
              const line = buffer.slice(0, idx).trim();
              buffer = buffer.slice(idx + 1);
              if (!line) continue;
              if (/^(OK|ERR)\b/.test(line) && replyWaiterRef.current) {
                const resolve = replyWaiterRef.current;
                replyWaiterRef.current = null;
                resolve(line);
              } else {
                console.debug("[Manekin]", line);
              }
            }
          }
        } catch {
          // Stream error = perangkat dicabut.
          handleLost(port);
        }
      })();
    },
    [handleLost],
  );

  const openPort = useCallback(
    async (port: SerialPortLike) => {
      setStatus("connecting");
      setError(null);
      await port.open({ baudRate: BAUD_RATE });
      if (!port.writable) throw new Error("Port tidak dapat ditulis");
      portRef.current = port;
      writerRef.current = port.writable.getWriter();
      startReadLoop(port);
      // Tahan antrean sampai Arduino selesai reset setelah port dibuka.
      queueRef.current = queueRef.current.then(() => sleep(BOOT_DELAY_MS));
      await queueRef.current;
      if (portRef.current === port) setStatus("connected");
    },
    [startReadLoop],
  );

  const runOp = useCallback(<T,>(fn: () => Promise<T>): Promise<T> => {
    const next = opRef.current.then(fn, fn);
    opRef.current = next.catch(() => {});
    return next;
  }, []);

  /* ------------------------------ publik ------------------------------ */

  /**
   * Satu-satunya jalur penulisan ke serial. Perintah dimasukkan ke antrean,
   * ditulis dengan akhiran "\n", lalu menunggu balasan OK/ERR (maks.
   * REPLY_TIMEOUT_MS). Mengembalikan baris balasan, atau null bila tidak
   * tersambung / tanpa balasan.
   */
  const kirimPerintah = useCallback(
    (perintah: string, opsi: KirimOptions = {}): Promise<string | null> => {
      if (!encoderRef.current) encoderRef.current = new TextEncoder();
      const data = encoderRef.current.encode(perintah.trim() + "\n");

      if (opsi.segera) {
        const writer = writerRef.current;
        if (!writer) return Promise.resolve(null);
        writer.write(data).catch(() => {});
        return Promise.resolve(null);
      }

      const job = async (): Promise<string | null> => {
        const writer = writerRef.current;
        if (!writer) return null;
        const reply = new Promise<string>((resolve) => {
          replyWaiterRef.current = resolve;
          setTimeout(() => {
            if (replyWaiterRef.current === resolve) replyWaiterRef.current = null;
            resolve("");
          }, REPLY_TIMEOUT_MS);
        });
        try {
          await writer.write(data);
        } catch (err) {
          replyWaiterRef.current = null;
          console.warn("Gagal mengirim perintah serial:", perintah, err);
          if (portRef.current) handleLost(portRef.current);
          return null;
        }
        const line = await reply;
        if (line.startsWith("ERR") && !opsi.abaikanErr) {
          console.warn(`[Manekin] ${perintah} -> ${line}`);
        }
        return line || null;
      };

      const result = queueRef.current.then(job, job);
      queueRef.current = result.catch(() => null);
      return result;
    },
    [handleLost],
  );

  /**
   * Matikan SEMUA LED dan relay manekin. Dipakai Jantung Normal dan saat
   * berhenti tanpa titik penyakit. Firmware tahap2_relay memakai "OFF"
   * ("LED:0" ditolak dengan ERR).
   */
  const matikanSemuaLampu = useCallback(async (): Promise<void> => {
    const balasan = await kirimPerintah("OFF");
    if (balasan?.startsWith("ERR")) {
      console.warn("[Manekin] Firmware menolak perintah OFF; lampu tidak bisa dimatikan.");
    }
  }, [kirimPerintah]);

  const connect = useCallback(
    () =>
      runOp(async () => {
        const serial = getSerial();
        if (!serial || portRef.current) return;
        let port: SerialPortLike;
        try {
          port = await serial.requestPort();
        } catch {
          // Pengguna menutup dialog pemilihan port.
          return;
        }
        try {
          await openPort(port);
        } catch (err) {
          console.error(err);
          await cleanupPort(port);
          setStatus("disconnected");
          setError("Port gagal dibuka. Pastikan tidak dipakai aplikasi lain.");
        }
      }),
    [runOp, openPort, cleanupPort],
  );

  /** Sambung ulang otomatis ke port yang sudah pernah diizinkan. */
  const autoConnect = useCallback(
    () =>
      runOp(async () => {
        const serial = getSerial();
        if (!serial || portRef.current) return;
        const ports = await serial.getPorts().catch(() => []);
        for (const port of ports) {
          try {
            await openPort(port);
            return;
          } catch {
            await cleanupPort(port);
          }
        }
        setStatus("disconnected");
      }),
    [runOp, openPort, cleanupPort],
  );

  /**
   * Matikan suara & LED lalu tutup port. Dipakai saat keluar halaman/logout
   * dan tombol "Putuskan".
   */
  const disconnect = useCallback(
    () =>
      runOp(async () => {
        const port = portRef.current;
        if (!port) return;
        await kirimPerintah("SOUND_OFF");
        await matikanSemuaLampu();
        await cleanupPort(port);
        setStatus("disconnected");
      }),
    [runOp, kirimPerintah, matikanSemuaLampu, cleanupPort],
  );

  /* ----------------- auto-connect, cabut/colok, unload ---------------- */

  useEffect(() => {
    const serial = getSerial();
    if (!serial) return;

    void autoConnect();

    const onDisconnect = (e: Event) => {
      const target = e.target as EventTarget | null;
      if (portRef.current && (target === portRef.current || target === serial)) {
        handleLost(portRef.current);
      }
    };
    const onConnect = () => {
      // Perangkat yang sudah diizinkan dicolok kembali.
      if (!portRef.current) void autoConnect();
    };
    serial.addEventListener("disconnect", onDisconnect);
    serial.addEventListener("connect", onConnect);

    // Halaman ditutup / reload: tidak bisa menunggu antrean, tulis langsung.
    const onUnload = () => {
      const port = portRef.current;
      if (!port) return;
      kirimPerintah("SOUND_OFF", { segera: true });
      kirimPerintah("OFF", { segera: true });
      const writer = writerRef.current;
      // Tutup port setelah data terkirim (best effort).
      (writer ? writer.ready : Promise.resolve())
        .catch(() => {})
        .then(() => cleanupPort(port))
        .then(() => setStatus("disconnected"));
    };
    // Halaman dipulihkan dari back/forward cache: sambungkan lagi.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted && !portRef.current) void autoConnect();
    };
    window.addEventListener("beforeunload", onUnload);
    window.addEventListener("pagehide", onUnload);
    window.addEventListener("pageshow", onPageShow);

    return () => {
      serial.removeEventListener("disconnect", onDisconnect);
      serial.removeEventListener("connect", onConnect);
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("pagehide", onUnload);
      window.removeEventListener("pageshow", onPageShow);
      // Navigasi keluar halaman di dalam aplikasi (unmount).
      void disconnect();
    };
  }, [autoConnect, handleLost, kirimPerintah, cleanupPort, disconnect]);

  return {
    status,
    isSupported: status !== "unsupported",
    isConnected: status === "connected",
    error,
    connect,
    disconnect,
    kirimPerintah,
    matikanSemuaLampu,
  };
}
