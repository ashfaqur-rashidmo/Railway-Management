import express, { type Response } from 'express';
import { ObjectId } from 'mongodb';
import { db } from '../db.ts';

interface Station {
  _id?: ObjectId;
  code: string;
  name: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// One collection for the whole module.
const stations = db.collection<Station>('stations');

// Codes must be unique. This is safe to run on every server start.
stations.createIndex({ code: 1 }, { unique: true }).catch((err) => {
  console.error('Could not create the stations index:', err);
});

const router = express.Router();

// Every error uses the same shape: { error: { code, message } }
function fail(res: Response, status: number, code: string, message: string) {
  return res.status(status).json({ error: { code, message } });
}

// Convert the id from the URL into a MongoDB ObjectId.
function toId(value: string): ObjectId | null {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

// TODO(auth): when Better Auth is added, remove `!user` so login is required.
function isAdmin(res: Response): boolean {
  const user = res.locals.user;
  return !user || user.role === 'ADMIN';
}

// GET /stations  -> list stations. Use ?active=true or ?active=false to filter.
router.get('/', async (req, res) => {
  const filter: Record<string, unknown> = {};
  if (req.query.active === 'true') filter.active = true;
  if (req.query.active === 'false') filter.active = false;

  try {
    const list = await stations.find(filter).sort({ code: 1 }).toArray();
    res.json(list);
  } catch (err) {
    console.error(err);
    fail(res, 500, 'INTERNAL_ERROR', 'Could not load stations.');
  }
});

// GET /stations/:id -> one station.
router.get('/:id', async (req, res) => {
  const id = toId(String(req.params.id));
  if (!id) return fail(res, 400, 'INVALID_ID', 'Invalid station id.');

  try {
    const station = await stations.findOne({ _id: id });
    if (!station) return fail(res, 404, 'NOT_FOUND', 'Station not found.');
    res.json(station);
  } catch (err) {
    console.error(err);
    fail(res, 500, 'INTERNAL_ERROR', 'Could not load the station.');
  }
});

// POST /stations -> create a station (admin only).
router.post('', async (req, res) => {
  if (!isAdmin(res)) return fail(res, 403, 'FORBIDDEN', 'Only admins can add stations.');

  const { code, name, active } = req.body ?? {};
  const cleanCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
  const cleanName = typeof name === 'string' ? name.trim() : '';

  // Validate before touching the database.
  if (!/^[A-Z0-9]{2,12}$/.test(cleanCode)) {
    return fail(res, 400, 'VALIDATION_ERROR', 'code must be 2-12 letters or numbers.');
  }
  if (!cleanName || cleanName.length > 120) {
    return fail(res, 400, 'VALIDATION_ERROR', 'name is required (max 120 characters).');
  }
  if (active !== undefined && typeof active !== 'boolean') {
    return fail(res, 400, 'VALIDATION_ERROR', 'active must be true or false.');
  }

  const now = new Date();
  const station = {
    code: cleanCode,
    name: cleanName,
    active: active ?? true,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await stations.insertOne(station);
    res.status(201).json({ _id: result.insertedId, ...station });
  } catch (err) {
    // 11000 = MongoDB duplicate key (two stations with the same code).
    if ((err as { code?: number }).code === 11000) {
      return fail(res, 409, 'CODE_EXISTS', 'That station code is already used.');
    }
    console.error(err);
    fail(res, 500, 'INTERNAL_ERROR', 'Could not create the station.');
  }
});

// PATCH /stations/:id -> edit a station (admin only).
router.patch('/:id', async (req, res) => {
  if (!isAdmin(res)) return fail(res, 403, 'FORBIDDEN', 'Only admins can edit stations.');

  const id = toId(String(req.params.id));
  if (!id) return fail(res, 400, 'INVALID_ID', 'Invalid station id.');

  const { code, name, active } = req.body ?? {};
  const changes: Record<string, unknown> = { updatedAt: new Date() };

  // Only add fields that were actually sent.
  if (code !== undefined) {
    const cleanCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
    if (!/^[A-Z0-9]{2,12}$/.test(cleanCode)) {
      return fail(res, 400, 'VALIDATION_ERROR', 'code must be 2-12 letters or numbers.');
    }
    changes.code = cleanCode;
  }
  if (name !== undefined) {
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName || cleanName.length > 120) {
      return fail(res, 400, 'VALIDATION_ERROR', 'name must be 1-120 characters.');
    }
    changes.name = cleanName;
  }
  if (active !== undefined) {
    if (typeof active !== 'boolean') {
      return fail(res, 400, 'VALIDATION_ERROR', 'active must be true or false.');
    }
    changes.active = active;
  }

  if (Object.keys(changes).length === 1) {
    return fail(res, 400, 'VALIDATION_ERROR', 'Nothing to update.');
  }

  try {
    const updated = await stations.findOneAndUpdate(
      { _id: id },
      { $set: changes },
      { returnDocument: 'after' },
    );
    if (!updated) return fail(res, 404, 'NOT_FOUND', 'Station not found.');
    res.json(updated);
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      return fail(res, 409, 'CODE_EXISTS', 'That station code is already used.');
    }
    console.error(err);
    fail(res, 500, 'INTERNAL_ERROR', 'Could not update the station.');
  }
});

// DELETE /stations/:id -> delete a station (admin only).
router.delete('/:id', async (req, res) => {
  if (!isAdmin(res)) return fail(res, 403, 'FORBIDDEN', 'Only admins can delete stations.');

  const id = toId(String(req.params.id));
  if (!id) return fail(res, 400, 'INVALID_ID', 'Invalid station id.');

  try {
    const result = await stations.deleteOne({ _id: id });
    if (result.deletedCount === 0) return fail(res, 404, 'NOT_FOUND', 'Station not found.');
    res.json({ deleted: true, id: String(id) });
  } catch (err) {
    console.error(err);
    fail(res, 500, 'INTERNAL_ERROR', 'Could not delete the station.');
  }
});

export default router;
