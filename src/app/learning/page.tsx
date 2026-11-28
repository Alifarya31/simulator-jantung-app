"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Play, Square, Pause } from "lucide-react";
import BodyIllustration from "@/components/BodyIllustration";
import SerialController from "@/components/SerialController";
import ReportPdfButton, {
  StudentSession,
  DiseaseItem,
} from "@/components/ReportPdfButton";
import { getLampPointInfo } from "@/lib/constants";
import { useMannequinSerial } from "@/lib/useMannequinSerial";

const RELAY_SWITCH_DELAY_MS = 100;

export default function LearningPage() {
  const router = useRouter();
  const [student, setStudent] = useState<StudentSession | null>(null);
  const [diseases, setDiseases] = useState<DiseaseItem[]>([]);
  const [selectedDisease, setSelectedDisease] = useState<DiseaseItem | null>(
    null,
  );
  const [isNormalSelected, setIsNormalSelected] = useState(true);
  const [selectedLampPoint, setSelectedLampPoint] = useState<number | null>(
    null,
  );
  const [isSoundPlaying, setIsSoundPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [normalAudioUrl, setNormalAudioUrl] = useState("");
  /** Titik yang sedang diputar suaranya (Jantung Normal tidak menyalakan lampu). */
  const [playingPoint, setPlayingPoint] = useState<number | null>(null);

  // Web Serial (manekin). Tanpa manekin, halaman tetap berjalan (mode simulasi).
  const serial = useMannequinSerial();
  const { kirimPerintah, matikanSemuaLampu } = serial;
  /** Naik setiap kali audio dihentikan, untuk membatalkan pemutaran yang tertunda. */
  const playTokenRef = useRef(0);

  // Audio playback refs (HTML5 Audio + Web Audio API heartbeat fallback)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const synthTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const rawUser = sessionStorage.getItem("heart_mannequin_user");
    if (!rawUser) {
      router.replace("/");
      return;
    }
    try {
      setStudent(JSON.parse(rawUser));
    } catch {
      router.replace("/");
      return;
    }

    fetch("/api/diseases")
      .then((res) => res.json())
      .then((data) => {
        setDiseases(data.diseases || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));

    fetch("/api/normal-sound")
      .then((res) => res.json())
      .then((data) => setNormalAudioUrl(data.audioUrl || ""))
      .catch(() => {});
  }, [router]);

  const stopAllAudio = useCallback(() => {
    playTokenRef.current++;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (synthTimerRef.current) {
      clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsSoundPlaying(false);
    setPlayingPoint(null);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, [stopAllAudio]);

  // Fallback realistic heart lub-dub + murmur synthesizer when no MP3 file was uploaded
  const startSynthesizedHeartSound = (lampPoint: number, isNormal = false) => {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioContextClass();
    audioCtxRef.current = ctx;

    const triggerBeat = () => {
      if (!audioCtxRef.current) return;
      const now = ctx.currentTime;

      // S1 ("Lub")
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(65, now);
      osc1.frequency.exponentialRampToValueAtTime(32, now + 0.12);
      gain1.gain.setValueAtTime(0.55, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.15);

      if (isNormal) {
        // Normal sound mode - softer murmur
        const bufferSize = ctx.sampleRate * 0.22;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 180 + lampPoint * 35;
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.03, now + 0.08);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        whiteNoise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        whiteNoise.start(now + 0.08);
      } else {
        // Subtle Murmur noise between S1 and S2
        const bufferSize = ctx.sampleRate * 0.22;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 180 + lampPoint * 35;
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.06, now + 0.08);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        whiteNoise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        whiteNoise.start(now + 0.08);
      }

      // S2 ("Dub")
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(85, now + 0.32);
      osc2.frequency.exponentialRampToValueAtTime(40, now + 0.42);
      gain2.gain.setValueAtTime(0.45, now + 0.32);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.32);
      osc2.stop(now + 0.45);
    };

    triggerBeat();
    synthTimerRef.current = setInterval(triggerBeat, 850);
  };

  // Memilih bunyi: hentikan audio, matikan relay, nyalakan LED titiknya.
  const handleSelectDisease = async (disease: DiseaseItem) => {
    stopAllAudio();
    setSelectedDisease(disease);
    setSelectedLampPoint(disease.lampPoint);
    setIsNormalSelected(false);
    await kirimPerintah("SOUND_OFF");
    await kirimPerintah(`LED:${disease.lampPoint}`);
  };

  const handleSelectNormal = async () => {
    stopAllAudio();
    setIsNormalSelected(true);
    setSelectedDisease(null);
    setSelectedLampPoint(null);
    // Jantung Normal: suara dan SEMUA lampu manekin harus mati.
    await kirimPerintah("SOUND_OFF");
    await matikanSemuaLampu();
  };

  // Nyalakan suara untuk titik yang dipilih, baik Jantung Normal maupun penyakit.
  /**
   * @param dariKlikTitik true bila titik di ilustrasi diklik. Pada Jantung
   *   Normal, klik titik menyalakan lampu titik itu; tombol "Nyalakan Suara"
   *   memutar bunyi tanpa lampu.
   */
  const playPointSound = async (
    lampPoint: number,
    dariKlikTitik = false,
    disease: DiseaseItem | null = selectedDisease,
  ) => {
    stopAllAudio();

    const token = playTokenRef.current;
    setIsSoundPlaying(true);

    const isDiseasePoint = disease !== null && disease.lampPoint === lampPoint;

    // Penyakit, atau Jantung Normal lewat klik titik: LED + relay titik itu.
    // Jantung Normal lewat tombol "Nyalakan Suara": hanya relay (agar suara
    // keluar dari speaker manekin), tanpa lampu di manekin maupun di web.
    const tanpaLampu = isNormalSelected && !dariKlikTitik;
    setPlayingPoint(lampPoint);
    if (!tanpaLampu) setSelectedLampPoint(lampPoint);

    if (serial.isConnected) {
      if (tanpaLampu) {
        const balasan = await kirimPerintah(`RELAY_ON:${lampPoint}`);
        // Firmware lama belum kenal RELAY_ON: pakai SOUND_ON agar suara tetap keluar.
        if (balasan?.startsWith("ERR")) {
          console.warn("[Manekin] Firmware belum mendukung RELAY_ON; upload ulang firmware.");
          await kirimPerintah(`SOUND_ON:${lampPoint}`);
        }
      } else {
        await kirimPerintah(`SOUND_ON:${lampPoint}`);
      }
      await new Promise((r) => setTimeout(r, RELAY_SWITCH_DELAY_MS));
    }
    // Dihentikan / diganti selama menunggu relay.
    if (token !== playTokenRef.current) return;

    // Titik penyakit memakai rekaman penyakit; titik lain / Jantung Normal
    // memakai rekaman jantung normal. Tanpa rekaman: simulasi bawaan.
    const audioUrl = isDiseasePoint ? disease.audioUrl : normalAudioUrl;
    const isNormal = !isDiseasePoint;

    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.loop = true;
      audioRef.current = audio;
      audio.play().catch(() => {
        if (token === playTokenRef.current && audioRef.current === audio) {
          audioRef.current = null;
          startSynthesizedHeartSound(lampPoint, isNormal);
        }
      });
    } else {
      startSynthesizedHeartSound(lampPoint, isNormal);
    }
  };

  // Klik titik di ilustrasi. Saat sebuah penyakit dipilih dan titik lain
  // diklik, pindah ke penyakit pertama di titik itu (mis. titik 2 → Pulmonic
  // Stenosis) lalu putar bunyinya.
  const handlePointClick = async (lampPoint: number) => {
    if (isNormalSelected || selectedDisease?.lampPoint === lampPoint) {
      return playPointSound(lampPoint, true);
    }
    const target = diseases.find((d) => d.lampPoint === lampPoint) ?? null;
    if (target) setSelectedDisease(target);
    return playPointSound(lampPoint, true, target ?? selectedDisease);
  };

  const handleToggleAnatomySound = async () => {
    if (isSoundPlaying) {
      stopAllAudio();
      await kirimPerintah("SOUND_OFF");

      // Setelah dihentikan, kembalikan indikator ke titik penyakit yang dipilih.
      // Pada Jantung Normal, semua titik tidak boleh tetap menyala.
      const lampPointToRestore = isNormalSelected
        ? null
        : (selectedDisease?.lampPoint ?? null);
      setSelectedLampPoint(lampPointToRestore);

      if (lampPointToRestore !== null) {
        await kirimPerintah(`LED:${lampPointToRestore}`);
      } else {
        await matikanSemuaLampu();
      }
      return;
    }
    await playPointSound(selectedLampPoint ?? selectedDisease?.lampPoint ?? 1);
  };

  const handleExit = async () => {
    stopAllAudio();
    // SOUND_OFF + LED:0 lalu tutup port.
    await serial.disconnect();
    sessionStorage.removeItem("heart_mannequin_user");
    router.push("/");
  };

  if (!student) return null;

  const identity = [student.university, student.nim]
    .filter(Boolean)
    .join(" – ");

  return (
    <div className="flex min-h-screen lg:h-screen flex-col bg-slate-50 print:hidden">
      <header className="relative flex flex-col gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-6">
        <img
          src="/sonivalva-logo.png"
          alt="Logo Sonivalva"
          className="absolute left-1/2 top-1/2 hidden h-14 w-14 -translate-x-1/2 -translate-y-1/2 object-contain lg:block"
        />
        <p className="min-w-0 truncate text-slate-700">
          Peserta:{" "}
          <span className="font-semibold text-slate-900">{student.name}</span> (
          {identity})
        </p>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 lg:shrink-0">
          <SerialController
            status={serial.status}
            errorMsg={serial.error}
            onConnect={serial.connect}
            onDisconnect={serial.disconnect}
          />
          <button
            type="button"
            onClick={handleExit}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <LogOut className="size-4" aria-hidden />
            Keluar
          </button>
        </div>
      </header>

      <main className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 lg:min-h-0 lg:flex-1 lg:grid-cols-[18rem_minmax(0,1fr)_24rem] lg:gap-5 lg:p-5">
        <section className="flex min-h-0 flex-col rounded-xl md:col-span-2 lg:col-span-1 border border-slate-200 bg-white">
          <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">
            Pilih Bunyi Jantung
          </h2>
          <ul className="grid grid-cols-1 gap-1 p-3 lg:block lg:min-h-0 lg:flex-1 lg:space-y-1 lg:overflow-y-auto">
            <li>
              <button
                type="button"
                onClick={handleSelectNormal}
                aria-pressed={isNormalSelected}
                className={`min-h-11 w-full rounded-lg px-4 py-3 text-left break-words ${
                  isNormalSelected
                    ? "bg-teal-700 font-medium text-white"
                    : "text-slate-800 hover:bg-slate-100"
                }`}
              >
                Jantung Normal
              </button>
            </li>
            {diseases.map((disease) => {
              const active =
                !isNormalSelected && disease.id === selectedDisease?.id;
              return (
                <li key={disease.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectDisease(disease)}
                    aria-pressed={active}
                    className={`min-h-11 w-full rounded-lg px-4 py-3 text-left break-words ${
                      active
                        ? "bg-teal-700 font-medium text-white"
                        : "text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    {disease.name}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="flex min-h-0 flex-col rounded-xl border border-slate-200 bg-white">
          <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">
            Ilustrasi Anatomi Badan
          </h2>
          <div className="px-4 pt-2 lg:min-h-0 lg:flex-1">
            <BodyIllustration
              activePoint={selectedLampPoint ?? null}
              onPointClick={handlePointClick}
            />
          </div>
          <div className="space-y-2 border-t border-slate-200 px-5 py-3">
            <button
              type="button"
              onClick={handleToggleAnatomySound}
              className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-lg py-3 font-semibold text-white ${
                isSoundPlaying
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-teal-700 hover:bg-teal-800"
              }`}
            >
              {isSoundPlaying ? (
                <Square className="size-5" aria-hidden />
              ) : (
                <Play className="size-5" aria-hidden />
              )}
              {isSoundPlaying ? "Berhenti" : "Nyalakan Suara"}
            </button>
            <p className="text-center text-sm text-slate-600">
              {selectedLampPoint !== null
                ? getLampPointInfo(selectedLampPoint).label
                : isNormalSelected && playingPoint !== null
                  ? `Jantung Normal — suara dari ${getLampPointInfo(playingPoint).shortName}`
                  : "Pilih titik atau penyakit untuk mendengar suara"}
            </p>
          </div>
        </section>

        <section className="flex min-h-0 flex-col rounded-xl border border-slate-200 bg-white">
          <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">
            Detail &amp; Kontrol
          </h2>
          {isNormalSelected ? (
            <dl className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 break-words">
              <Detail label="Jenis Jantung" text="Jantung Normal" />
              <Detail
                label="Status"
                text="Suara normal tersedia; tidak ada titik penyakit yang aktif."
              />
            </dl>
          ) : selectedDisease ? (
            <>
              <dl className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 break-words">
                <Detail label="Penyakit Jantung" text={selectedDisease.name} />
                <Detail
                  label="Titik Lampu"
                  text={getLampPointInfo(selectedDisease.lampPoint).label}
                />
                <Detail
                  label="Karakteristik Suara"
                  text={selectedDisease.soundCharacteristic}
                />
                {selectedDisease.reportContent && (
                  <Detail
                    label="Catatan"
                    text={selectedDisease.reportContent}
                  />
                )}
              </dl>
              <div className="border-t border-slate-200 p-5">
                <ReportPdfButton student={student} disease={selectedDisease} />
              </div>
            </>
          ) : (
            <p className="p-5 text-slate-600">
              Pilih salah satu penyakit jantung untuk melihat detail dan
              kontrol.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}

function Detail({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-1 whitespace-pre-line text-slate-900">{text}</dd>
    </div>
  );
}
