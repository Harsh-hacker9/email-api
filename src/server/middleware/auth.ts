import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import db from '../db';

export const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-dev';

export interface AuthRequest extends Request {
  user?: { id: string; email: string };
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  // 1. Check for API Key
  const apiKey = req.headers['x-api-key'];
  if (apiKey && typeof apiKey === 'string') {
    try {
      const stmt = db.prepare('SELECT users.id, users.email, api_keys.status FROM api_keys JOIN users ON api_keys.userId = users.id WHERE api_keys.apiKey = ?');
      const result = stmt.get(apiKey) as { id: string; email: string; status: string } | undefined;

      if (result && result.status === 'active') {
        req.user = { id: result.id, email: result.email };
        // Update last used
        const updateStmt = db.prepare('UPDATE api_keys SET lastUsed = CURRENT_TIMESTAMP WHERE apiKey = ?');
        updateStmt.run(apiKey);
        return next();
      }
    } catch (err) {
      console.error('API Key auth error', err);
    }
  }

  // 2. Check for JWT
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string };
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};
