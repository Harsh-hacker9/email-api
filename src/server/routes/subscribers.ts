import { Router } from 'express';
import { randomUUID } from 'crypto';
import db from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', (req: AuthRequest, res) => {
  const stmt = db.prepare('SELECT * FROM subscribers WHERE userId = ? ORDER BY subscribedAt DESC');
  const subscribers = stmt.all(req.user?.id);
  res.json(subscribers);
});

router.post('/', (req: AuthRequest, res) => {
  const { email, name, customFields } = req.body;
  const id = randomUUID();
  
  try {
    const stmt = db.prepare('INSERT INTO subscribers (id, userId, email, name, customFields) VALUES (?, ?, ?, ?, ?)');
    stmt.run(id, req.user?.id, email, name, JSON.stringify(customFields || {}));
    
    res.status(201).json({ id, email, name, status: 'active' });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Subscriber already exists' });
    }
    res.status(500).json({ error: 'Failed to add subscriber' });
  }
});

router.delete('/:id', (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare('DELETE FROM subscribers WHERE id = ? AND userId = ?');
    const result = stmt.run(req.params.id, req.user?.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Subscriber not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete subscriber' });
  }
});

export default router;
