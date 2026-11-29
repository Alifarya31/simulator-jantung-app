import seedData from "../../prisma/seed-data/diseases.json";

export const ADMIN_USERNAMES = ["admin 1", "admin 2", "admin 3", "admin 4"];

export interface SeedDisease {
  name: string;
  lampPoint: number;
  soundCharacteristic: string;
  symptoms: string;
  reportContent: string;
  /** Nama file di prisma/seed-data/audio (diunggah ke Blob oleh audio:import). */
  audioFile: string | null;
  audioFileName: string;
}

export const SEED_DISEASES = seedData.diseases as SeedDisease[];
export const SEED_NORMAL_SOUND = seedData.normalSound as {
  audioFile: string;
  audioFileName: string;
};

/** Data penyakit untuk Prisma (audio diisi belakangan lewat audio:import). */
export function diseaseRows() {
  return SEED_DISEASES.map(({ audioFile: _audioFile, ...rest }) => ({
    ...rest,
    audioUrl: "",
    audioFileName: "",
  }));
}

/**
 * Password awal admin wajib dari env ADMIN_DEFAULT_PASSWORD (tidak di-commit).
 * Mengembalikan null jika belum diatur.
 */
export function defaultAdminPassword(): string | null {
  const value = process.env.ADMIN_DEFAULT_PASSWORD?.trim();
  return value && value.length >= 6 ? value : null;
}
