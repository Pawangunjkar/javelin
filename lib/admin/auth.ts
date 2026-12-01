import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'javelin_admin_session';

function getSecret(): string | null {
  const pwd = process.env.ADMIN_PASSWORD;
  return pwd && pwd.length > 0 ? pwd : null;
}

function signToken(secret: string, issuedAt: string): string {
  const sig = createHmac('sha256', secret).update(issuedAt).digest('hex');
  return `${issuedAt}.${sig}`;
}

export function verifyPassword(candidate: string): boolean {
  const secret = getSecret();
  if (!secret) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(secret);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function createAdminSessionCookieValue(): string | null {
  const secret = getSecret();
  if (!secret) return null;
  return signToken(secret, String(Date.now()));
}

export function verifyAdminToken(token: string | undefined): boolean {
  const secret = getSecret();
  if (!secret || !token) return false;
  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const issuedAt = token.slice(0, dot);
  const expected = signToken(secret, issuedAt);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

export function isAdminConfigured(): boolean {
  return Boolean(getSecret());
}
