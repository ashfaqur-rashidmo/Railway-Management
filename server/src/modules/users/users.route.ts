import express, { type Request, type Response } from 'express';
import { ObjectId } from 'mongodb';
import { db } from '../../db.ts';
import { requireAdmin } from '../../middleware/auth.ts';

const router = express.Router();

// Users live in the Better Auth `user` collection (same database).
// Only public profile fields are exposed here — credentials live in the
// separate `account` collection and are never returned.
const PUBLIC_FIELDS = ['name', 'email', 'image', 'role', 'emailVerified', 'createdAt', 'updatedAt'] as const;

function fail(res: Response, status: number, code: string, message: string) {
  return res.status(status).json({ error: { code, message } });
}

function toPublicUser(doc: Record<string, unknown>): Record<string, unknown> {
  const user: Record<string, unknown> = { _id: doc._id };
  for (const field of PUBLIC_FIELDS) {
    if (doc[field] !== undefined) user[field] = doc[field];
  }
  return user;
}

// GET /users (alias /user) -> all accounts, newest first (max 100).
// Admin only: account lists are not public data.
router.get('/', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const docs = await db
      .collection('user')
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();
    const users = docs.map((doc) => toPublicUser(doc as Record<string, unknown>));
    return res.json({ count: users.length, users });
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'INTERNAL_ERROR', 'Could not load users.');
  }
});

// GET /users/:id -> one account (admin only).
router.get('/:id', requireAdmin, async (req: Request, res: Response) => {
  const raw = String(req.params.id);
  const filter = ObjectId.isValid(raw) ? { _id: new ObjectId(raw) } : { _id: raw as never };
  try {
    const doc = await db.collection('user').findOne(filter);
    if (!doc) return fail(res, 404, 'NOT_FOUND', 'User not found.');
    return res.json(toPublicUser(doc as Record<string, unknown>));
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'INTERNAL_ERROR', 'Could not load the user.');
  }
});

export const usersRouter = router;
