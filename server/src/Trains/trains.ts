import express, { type Response } from 'express';
import { ObjectId } from 'mongodb';
import { db } from '../db.ts';


interface Train {
  _id?: ObjectId;
  code: string;
  name: string;
  trainNumber?: string;
  assignedOperatorIds: ObjectId[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const trains = db.collection<Train>('trains');

// Train codes are unique; operators are found through their assigned train ids.
trains.createIndex({ code: 1 }, { unique: true }).catch((err) => {
  console.error('Could not create the trains index:', err);
});
trains.createIndex({ assignedOperatorIds: 1 }).catch((err) => {
  console.error('Could not create the operator index:', err);
});

const router = express.Router();

// Every error uses the same shape: { error: { code, message } }
function fail(res: Response, status: number, code: string, message: string) {
  return res.status(status).json({ error: { code, message } });
}

function toId(value: string): ObjectId | null {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

// An auth middleware will set res.locals.user. Until then there is no user.
function getUser(res: Response): { id?: string; role?: string } | undefined {
  return res.locals.user ?? undefined;
}

// Login is required: only a signed-in ADMIN may create/delete trains.
function isAdmin(res: Response): boolean {
  const user = getUser(res);
  return user?.role === 'ADMIN';
}

// Operators may only see and edit trains assigned to them.
function myTrainsFilter(res: Response): Record<string, unknown> {
  const user = getUser(res);
  if (user?.role !== 'OPERATOR') return {};
  const id = toId(String(user.id ?? ''));
  return id ? { assignedOperatorIds: id } : { _id: null };
}

function toOperatorIds(value: unknown): ObjectId[] | null {
  if (!Array.isArray(value)) return null;
  if (!value.every((id) => typeof id === 'string' && ObjectId.isValid(id))) return null;
  return value.map((id) => new ObjectId(String(id)));
}

// GET /trains -> list trains (operators only see their own).
router.get('/', async (req, res) => {
  const filter: Record<string, unknown> = { ...myTrainsFilter(res) };
  if (req.query.active === 'true') filter.active = true;
  if (req.query.active === 'false') filter.active = false;

  try {
    const list = await trains.find(filter).sort({ code: 1 }).toArray();
    res.json(list);
  } catch (err) {
    console.error(err);
    fail(res, 500, 'INTERNAL_ERROR', 'Could not load trains.');
  }
});

// GET /trains/:id -> one train (neutral 404 if an operator cannot see it).
router.get('/:id', async (req, res) => {
  const id = toId(String(req.params.id));
  if (!id) return fail(res, 400, 'INVALID_ID', 'Invalid train id.');

  try {
    const train = await trains.findOne({ _id: id, ...myTrainsFilter(res) });
    if (!train) return fail(res, 404, 'NOT_FOUND', 'Train not found.');
    res.json(train);
  } catch (err) {
    console.error(err);
    fail(res, 500, 'INTERNAL_ERROR', 'Could not load the train.');
  }
});

// POST /trains -> create a train (admin only).
router.post('', async (req, res) => {
  if (!isAdmin(res)) return fail(res, 403, 'FORBIDDEN', 'Only admins can add trains.');

  const { code, name, assignedOperatorIds, active } = req.body ?? {};
  const cleanCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const operatorIds = assignedOperatorIds === undefined
    ? []
    : toOperatorIds(assignedOperatorIds);

  if (!/^[A-Z0-9-]{2,20}$/.test(cleanCode)) {
    return fail(res, 400, 'VALIDATION_ERROR', 'code must be 2-20 letters, numbers or dashes.');
  }
  if (!cleanName || cleanName.length > 120) {
    return fail(res, 400, 'VALIDATION_ERROR', 'name is required (max 120 characters).');
  }
  if (!operatorIds) {
    return fail(res, 400, 'VALIDATION_ERROR', 'assignedOperatorIds must be a list of user ids.');
  }
  if (active !== undefined && typeof active !== 'boolean') {
    return fail(res, 400, 'VALIDATION_ERROR', 'active must be true or false.');
  }

  const now = new Date();
  const train = {
    code: cleanCode,
    name: cleanName,
    assignedOperatorIds: operatorIds,
    active: active ?? true,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await trains.insertOne(train);
    res.status(201).json({ _id: result.insertedId, ...train });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      return fail(res, 409, 'CODE_EXISTS', 'That train code is already used.');
    }
    console.error(err);
    fail(res, 500, 'INTERNAL_ERROR', 'Could not create the train.');
  }
});

// PATCH /trains/:id -> edit a train.
// Admin can edit everything. Operators can edit name/active on their own trains.
router.patch('/:id', async (req, res) => {
  const user = getUser(res);
  if (!user) {
    return fail(res, 401, 'UNAUTHENTICATED', 'You must be signed in to edit trains.');
  }
  if (user.role !== 'ADMIN' && user.role !== 'OPERATOR') {
    return fail(res, 403, 'FORBIDDEN', 'You cannot edit trains.');
  }

  const id = toId(String(req.params.id));
  if (!id) return fail(res, 400, 'INVALID_ID', 'Invalid train id.');

  const { code, name, assignedOperatorIds, active } = req.body ?? {};

  if (user?.role === 'OPERATOR' && (code !== undefined || assignedOperatorIds !== undefined)) {
    return fail(res, 403, 'FORBIDDEN', 'Operators cannot change the code or assignments.');
  }

  const changes: Record<string, unknown> = { updatedAt: new Date() };

  if (code !== undefined) {
    const cleanCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
    if (!/^[A-Z0-9-]{2,20}$/.test(cleanCode)) {
      return fail(res, 400, 'VALIDATION_ERROR', 'code must be 2-20 letters, numbers or dashes.');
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
  if (assignedOperatorIds !== undefined) {
    const operatorIds = toOperatorIds(assignedOperatorIds);
    if (!operatorIds) {
      return fail(res, 400, 'VALIDATION_ERROR', 'assignedOperatorIds must be a list of user ids.');
    }
    changes.assignedOperatorIds = operatorIds;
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
    // The scope is in the filter, so an operator cannot update someone else's train.
    const updated = await trains.findOneAndUpdate(
      { _id: id, ...myTrainsFilter(res) },
      { $set: changes },
      { returnDocument: 'after' },
    );
    if (!updated) return fail(res, 404, 'NOT_FOUND', 'Train not found.');
    res.json(updated);
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      return fail(res, 409, 'CODE_EXISTS', 'That train code is already used.');
    }
    console.error(err);
    fail(res, 500, 'INTERNAL_ERROR', 'Could not update the train.');
  }
});

// DELETE /trains/:id -> delete a train (admin only, like create).
router.delete('/:id', async (req, res) => {
  if (!isAdmin(res)) return fail(res, 403, 'FORBIDDEN', 'Only admins can delete trains.');

  const id = toId(String(req.params.id));
  if (!id) return fail(res, 400, 'INVALID_ID', 'Invalid train id.');

  try {
    const result = await trains.deleteOne({ _id: id });
    if (result.deletedCount === 0) return fail(res, 404, 'NOT_FOUND', 'Train not found.');
    res.json({ deleted: true, id: String(id) });
  } catch (err) {
    console.error(err);
    fail(res, 500, 'INTERNAL_ERROR', 'Could not delete the train.');
  }
});

export default router;
