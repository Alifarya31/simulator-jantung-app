"use client";

import React from "react";
import { createPortal } from "react-dom";
import { jsPDF } from "jspdf";
import { Download, Printer } from "lucide-react";
import { getLampPointInfo } from "@/lib/constants";

export interface StudentSession {
  name: string;
  university: string;
  isUnpad: boolean;
  nim: string | null;
  loginAt: string;
}

export interface DiseaseItem {
  id: number;
  name: string;
  lampPoint: number;
  soundCharacteristic: string;
  audioUrl: string;
  audioFileName: string;
  symptoms: string;
  reportContent: string;
}

interface ReportPdfButtonProps {
  student: StudentSession;
  disease: DiseaseItem;
}

export default function ReportPdfButton({
  student,
  disease,
}: ReportPdfButtonProps) {
  const handleDownloadPdf = () => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const lampInfo = getLampPointInfo(disease.lampPoint);
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 18;
    const contentWidth = pageWidth - margin * 2;
    let y = 20;

    // Header Banner
    doc.setFillColor(15, 118, 110);
    doc.rect(margin, y - 6, contentWidth, 22, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("CATATAN PEMBELAJARAN AUSKULTASI JANTUNG", pageWidth / 2, y + 3, {
      align: "center",
    });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.text(
      "Sistem Pembelajaran Interaktif Sonivalva",
      pageWidth / 2,
      y + 10,
      { align: "center" },
    );

    y += 26;
    doc.setTextColor(15, 23, 42);

    // Identitas Peserta Box
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    const boxHeight = student.isUnpad ? 34 : 28;
    doc.rect(margin, y, contentWidth, boxHeight, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text("IDENTITAS PESERTA PRAKTIKUM", margin + 4, y + 7);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Nama Lengkap   : ${student.name}`, margin + 4, y + 14);
    doc.text(
      `Universitas          : ${student.university}`,
      margin + 4,
      y + 20,
    );

    let nextLineY = y + 26;
    if (student.isUnpad && student.nim) {
      doc.text(`NIM (Unpad)       : ${student.nim}`, margin + 4, nextLineY);
      nextLineY += 6;
    }

    const formattedDate = new Date(
      student.loginAt || Date.now(),
    ).toLocaleString("id-ID", {
      dateStyle: "full",
      timeStyle: "short",
    });
    doc.text(`Waktu Masuk      : ${formattedDate}`, margin + 4, nextLineY);

    y += boxHeight + 10;

    // Helper for wrapped sections
    const addSection = (title: string, bodyText: string) => {
      if (y > 260) {
        doc.addPage();
        y = 20;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 118, 110);
      doc.text(title, margin, y);
      y += 2;
      doc.setDrawColor(153, 246, 228);
      doc.line(margin, y, margin + contentWidth, y);
      y += 6;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      const lines = doc.splitTextToSize(bodyText || "-", contentWidth);
      for (const line of lines) {
        if (y > 275) {
          doc.addPage();
          y = 20;
        }
        doc.text(line, margin, y);
        y += 5.5;
      }
      y += 5;
    };

    addSection(
      "1. Jenis Penyakit & Titik Auskultasi Manekin",
      `Penyakit Jantung : ${disease.name}
Lokasi Titik Lampu : ${lampInfo.label}
Posisi Anatomis      : ${lampInfo.anatomicalLocation}`,
    );

    addSection("2. Karakteristik Suara Jantung", disease.soundCharacteristic);
    addSection("3. Catatan & Analisis Pembelajaran", disease.reportContent);

    // Footer
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Dicetak melalui Sonivalva • Halaman ${i} dari ${pageCount}`,
        pageWidth / 2,
        288,
        { align: "center" },
      );
    }

    const safeDisease = disease.name.replace(/[^a-zA-Z0-9]/g, "_");
    const safeStudent = student.name.replace(/[^a-zA-Z0-9]/g, "_");
    doc.save(`Catatan_Jantung_${safeDisease}_${safeStudent}.pdf`);
  };

  const handlePrint = () => {
    window.print();
  };

  const sections: [label: string, text: string][] = [
    ["Nama", student.name],
    ["Universitas", student.university],
    ...(student.nim ? [["NIM", student.nim] as [string, string]] : []),
    [
      "Waktu Masuk",
      new Date(student.loginAt || Date.now()).toLocaleString("id-ID", {
        dateStyle: "long",
        timeStyle: "short",
      }),
    ],
    ["Penyakit Jantung", disease.name],
    ["Lokasi Titik", getLampPointInfo(disease.lampPoint).label],
    ["Karakteristik Suara", disease.soundCharacteristic],
    ["Catatan", disease.reportContent || "-"],
  ];
  const buttonClass =
    "flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100";

  return (
    <div>
      <div className="flex gap-3">
        <button type="button" className={buttonClass} onClick={handlePrint}>
          <Printer className="size-4" aria-hidden />
          Cetak
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={handleDownloadPdf}
        >
          <Download className="size-4" aria-hidden />
          Unduh PDF
        </button>
      </div>

      {/* Hanya tampil saat dicetak */}
      {createPortal(
        <div className="hidden p-8 print:block">
          <h1 className="mb-6 text-xl font-bold">
            Catatan Praktikum Auskultasi Jantung
          </h1>
          {sections.map(([label, text]) => (
            <div key={label} className="mb-3">
              <p className="font-semibold">{label}</p>
              <p className="whitespace-pre-line">{text}</p>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}
