import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

// JWT_SECRET wajib diatur lewat environment variable (Vercel / .env).
// Fallback hanya untuk `next dev`, tidak pernah dipakai di production.
let cachedKey: Uint8Array | null = null;
function getSecretKey(): Uint8Array {
  if (cachedKey) return cachedKey;
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET belum diatur (minimal 32 karakter).");
    }
    console.warn("JWT_SECRET belum diatur; memakai secret khusus development.");
    cachedKey = new TextEncoder().encode("dev-only-secret-change-me-dev-only-secret");
    return cachedKey;
  }
  cachedKey = new TextEncoder().encode(secret);
  return cachedKey;
}

export const COOKIE_NAME = "admin_session_token";

export interface AdminTokenPayload {
  id: number;
  username: string;
}

export async function signAdminToken(payload: AdminTokenPayload): Promise<string> {
  return await new SignJWT({ id: payload.id, username: payload.username })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getSecretKey());
}

export async function verifyAdminToken(token: string): Promise<AdminTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.id === "number" && typeof payload.username === "string") {
      return { id: payload.id, username: payload.username };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminTokenPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return await verifyAdminToken(token);
}
