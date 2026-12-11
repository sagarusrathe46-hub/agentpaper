import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { ContactInfo } from './constants';
import { getDb } from './db';
import { parseContactInfo, parseJsonArray, parseJsonObject } from './privacy';

export type UserRole = 'client' | 'developer';

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  avatar_url: string;
  bio: string;
  roles_json: string;
  active_role: string;
  skills_json: string;
  portfolio_links_json: string;
  social_links_json: string;
  availability: string;
  contact_info_json: string;
  created_at: string;
  updated_at: string;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
  bio: string;
  roles: UserRole[];
  activeRole: UserRole;
  skills: string[];
  portfolioLinks: string[];
  socialLinks: {
    x?: string;
    linkedin?: string;
    github?: string;
    website?: string;
  };
  availability: 'available' | 'limited' | 'unavailable';
  contactInfo: ContactInfo;
  createdAt: string;
}

export const SESSION_COOKIE_NAME = 'agentpaper_session';
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const RESET_DURATION_MS = 1000 * 60 * 60; // 1 hour

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function mapUserRow(row: UserRow): AuthenticatedUser {
  const parsedRoles = parseJsonArray(row.roles_json).filter(
    (r): r is UserRole => r === 'client' || r === 'developer'
  );
  const roles: UserRole[] = parsedRoles.length > 0 ? parsedRoles : ['client'];
  const activeRole: UserRole =
    row.active_role === 'developer' && roles.includes('developer') ? 'developer' : 'client';

  const avail =
    row.availability === 'limited' || row.availability === 'unavailable'
      ? row.availability
      : 'available';

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    roles,
    activeRole,
    skills: parseJsonArray(row.skills_json),
    portfolioLinks: parseJsonArray(row.portfolio_links_json),
    socialLinks: parseJsonObject<AuthenticatedUser['socialLinks']>(row.social_links_json, {}),
    availability: avail,
    contactInfo: parseContactInfo(row.contact_info_json),
    createdAt: row.created_at,
  };
}

export function createSessionForUser(userId: string): { rawToken: string; expiresAt: string } {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS).toISOString();

  db.prepare(
    'INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, userId, expiresAt, now.toISOString());

  return { rawToken, expiresAt };
}

export function setSessionCookie(response: NextResponse, rawToken: string, expiresAt: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(expiresAt),
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export function deleteSessionByToken(rawToken: string): void {
  const db = getDb();
  const tokenHash = hashToken(rawToken);
  db.prepare('DELETE FROM sessions WHERE id = ?').run(tokenHash);
}

export function getUserById(userId: string): AuthenticatedUser | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as unknown as
    | UserRow
    | undefined;
  if (!row) return null;
  return mapUserRow(row);
}

export function getUserBySessionToken(rawToken: string | undefined | null): AuthenticatedUser | null {
  if (!rawToken || rawToken.length < 16) {
    return null;
  }
  const db = getDb();
  const tokenHash = hashToken(rawToken);
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > ?`
    )
    .get(tokenHash, nowIso) as UserRow | undefined;

  if (!row) {
    return null;
  }
  return mapUserRow(row);
}

export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getUserBySessionToken(token);
}

export function createPasswordResetToken(userId: string): { rawToken: string; expiresAt: string } {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const id = crypto.randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + RESET_DURATION_MS).toISOString();

  db.prepare(
    'INSERT INTO password_resets (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, userId, tokenHash, expiresAt, now.toISOString());

  return { rawToken, expiresAt };
}

export async function consumePasswordResetToken(
  rawToken: string,
  newPassword: string
): Promise<boolean> {
  const db = getDb();
  const tokenHash = hashToken(rawToken);
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(
      `SELECT id, user_id FROM password_resets
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`
    )
    .get(tokenHash, nowIso) as { id: string; user_id: string } | undefined;

  if (!row) {
    return false;
  }

  const newHash = await hashPassword(newPassword);
  db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
    newHash,
    nowIso,
    row.user_id
  );
  db.prepare('UPDATE password_resets SET used_at = ? WHERE id = ?').run(nowIso, row.id);
  // Invalidate existing sessions on password reset
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id);

  return true;
}

export function userHasCapability(user: AuthenticatedUser, role: UserRole): boolean {
  return user.roles.includes(role);
}
