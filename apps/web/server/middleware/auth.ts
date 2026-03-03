import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import crypto from "crypto";

import { getPlatformRuntime } from "../../lib/server";

const SESSION_COOKIE = "newsroom_session";
const SESSION_MAX_AGE = 60 * 60 * 24; // 24 hours

function getSessionSecret(): string {
  const { env } = getPlatformRuntime();
  // Derive a secret from admin password so we don't need an extra env var
  return crypto.createHash("sha256").update(env.ADMIN_PASSWORD + "newsroom-session-salt").digest("hex");
}

export function createSessionToken(email: string): string {
  const secret = getSessionSecret();
  const expires = Date.now() + SESSION_MAX_AGE * 1000;
  const payload = `${email}:${expires}`;
  const signature = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return Buffer.from(`${payload}:${signature}`).toString("base64");
}

export function verifySessionToken(token: string): { email: string; valid: boolean } {
  try {
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const parts = decoded.split(":");
    if (parts.length !== 3) return { email: "", valid: false };

    const [email, expiresStr, signature] = parts;
    const expires = parseInt(expiresStr, 10);

    if (Date.now() > expires) return { email, valid: false };

    const secret = getSessionSecret();
    const payload = `${email}:${expiresStr}`;
    const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");

    if (signature !== expected) return { email: "", valid: false };

    return { email, valid: true };
  } catch {
    return { email: "", valid: false };
  }
}

export function validateCredentials(email: string, password: string): boolean {
  const { env } = getPlatformRuntime();
  return email === env.ADMIN_EMAIL && password === env.ADMIN_PASSWORD;
}

export async function getSession(): Promise<{ email: string } | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const { email, valid } = verifySessionToken(token);
  if (!valid) return null;

  return { email };
}

export async function requireAuth(): Promise<{ email: string }> {
  const session = await getSession();
  if (!session) {
    redirect("/admin/login");
  }
  return session;
}

export async function requireApiSession(): Promise<{ email: string } | NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return session;
}

export function setSessionCookie(token: string) {
  const cookieStore = cookies();
  // Only set secure flag if the site is served over HTTPS
  const isHttps = (process.env.APP_BASE_URL || "").startsWith("https");
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export function clearSessionCookie() {
  const cookieStore = cookies();
  cookieStore.delete(SESSION_COOKIE);
}
