import type { NextFunction, Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import { db } from '../db.ts';

export type SessionUser = {
  id: string;
  /** Uppercase role: PASSENGER | OPERATOR | ADMIN (matches route checks). */
  role: string;
  email?: string;
  emailVerified?: boolean;
};

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key.trim() === name) {
      try {
        return decodeURIComponent(rest.join('=').trim());
      } catch {
        return rest.join('=').trim();
      }
    }
  }
  return null;
}

/**
 * Resolves the Better Auth session cookie (set by the Next.js app on the
 * shared domain) against the `session` collection in the same database.
 * The cookie value is `<token>.<signature>`; the token itself is the
 * bearer secret stored in the session document.
 */
export async function userFromSessionCookie(
  req: Request,
): Promise<SessionUser | null> {
  const raw =
    readCookie(req, 'better-auth.session_token') ??
    readCookie(req, '__Secure-better-auth.session_token');
  if (!raw) return null;

  const token = raw.split('.')[0];
  if (!token) return null;

  const session = await db.collection('session').findOne({ token });
  if (!session) return null;

  const expiresAt = session.expiresAt
    ? new Date(session.expiresAt as unknown as string)
    : null;
  if (expiresAt && expiresAt.getTime() <= Date.now()) return null;

  const userId = String(session.userId ?? '');
  if (!userId) return null;

  const user = await db
    .collection('user')
    .findOne(
      ObjectId.isValid(userId)
        ? { _id: new ObjectId(userId) }
        : ({ _id: userId } as never),
    );
  if (!user) return null;

  // Better Auth already blocks unverified sign-ins; this is defence in
  // depth (e.g. a session minted before verification was required).
  // Legacy accounts without the field are treated as verified.
  if (user.emailVerified === false) return null;

  return {
    id: userId,
    role: String(user.role ?? 'passenger').toUpperCase(),
    email: typeof user.email === 'string' ? user.email : undefined,
    emailVerified: user.emailVerified !== false,
  };
}

/** Populates res.locals.user when a valid session cookie is present. */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const user = await userFromSessionCookie(req);
    if (user) res.locals.user = user;
  } catch {
    // A broken session lookup must not break public routes.
  }
  next();
}

/** Requires any signed-in user (passenger, operator or admin). */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const user = await userFromSessionCookie(req).catch(() => null);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'You must be signed in to do that.',
    });
  }
  res.locals.user = user;
  return next();
}

/** Requires a signed-in operator or admin (staff APIs). */
export async function requireStaff(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const user = await userFromSessionCookie(req).catch(() => null);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'You must be signed in to do that.',
    });
  }
  if (user.role !== 'OPERATOR' && user.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Operator or admin access required.',
    });
  }
  res.locals.user = user;
  return next();
}

/** Requires a signed-in admin. */
export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const user = await userFromSessionCookie(req).catch(() => null);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'You must be signed in to do that.',
    });
  }
  if (user.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required.',
    });
  }
  res.locals.user = user;
  return next();
}
