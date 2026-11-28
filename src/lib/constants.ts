export interface LampPointOption {
  value: number;
  label: string;
  shortName: string;
  anatomicalLocation: string;
  // cx/cy: persentase posisi pada ilustrasi badan
  cx: number;
  cy: number;
}

export const LAMP_POINTS: LampPointOption[] = [
  {
    value: 1,
    label: "Titik 1 — Katup Aorta (ICS 2 Kanan)",
    shortName: "Katup Aorta",
    anatomicalLocation: "Ruang Interkostal (ICS) 2 Garis Parasternal Kanan",
    cx: 46,
    cy: 34,
  },
  {
    value: 2,
    label: "Titik 2 — Katup Pulmonal (ICS 2 Kiri)",
    shortName: "Katup Pulmonal",
    anatomicalLocation: "Ruang Interkostal (ICS) 2 Garis Parasternal Kiri",
    cx: 54,
    cy: 34,
  },
  {
    value: 3,
    label: "Titik 3 — Katup Trikuspid (ICS 4 Kiri)",
    shortName: "Katup Trikuspid",
    anatomicalLocation: "Ruang Interkostal (ICS) 4 Garis Parasternal Kiri",
    cx: 53,
    cy: 44,
  },
  {
    value: 4,
    label: "Titik 4 — Katup Mitral / Apeks (ICS 5 Kiri)",
    shortName: "Katup Mitral (Apeks)",
    anatomicalLocation: "Ruang Interkostal (ICS) 5 Garis Midklavikula Kiri",
    cx: 59,
    cy: 49,
  },
];

export function getLampPointInfo(point: number): LampPointOption {
  return LAMP_POINTS.find((p) => p.value === point) || LAMP_POINTS[0];
}
