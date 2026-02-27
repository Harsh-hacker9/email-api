import { Router } from 'express';
import { randomUUID } from 'crypto';
import db from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', (req: AuthRequest, res) => {
  const stmt = db.prepare('SELECT * FROM templates WHERE userId = ? ORDER BY createdAt DESC');
  const templates = stmt.all(req.user?.id);
  res.json(templates);
});

router.post('/', (req: AuthRequest, res) => {
  const { name, subject, body, variables, category } = req.body;
  const id = randomUUID();
  
  try {
    const stmt = db.prepare('INSERT INTO templates (id, userId, name, subject, body, variables, category) VALUES (?, ?, ?, ?, ?, ?, ?)');
    stmt.run(id, req.user?.id, name, subject, body, JSON.stringify(variables || []), category || 'custom');
    
    res.status(201).json({ id, name, subject, body, variables, category });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create template' });
  }
});

router.get('/:id', (req: AuthRequest, res) => {
  const stmt = db.prepare('SELECT * FROM templates WHERE id = ? AND userId = ?');
  const template = stmt.get(req.params.id, req.user?.id);
  
  if (!template) {
    return res.status(404).json({ error: 'Template not found' });
  }
  
  res.json(template);
});

router.put('/:id', (req: AuthRequest, res) => {
  const { name, subject, body, variables, category } = req.body;
  
  try {
    const stmt = db.prepare('UPDATE templates SET name = ?, subject = ?, body = ?, variables = ?, category = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ? AND userId = ?');
    const result = stmt.run(name, subject, body, JSON.stringify(variables || []), category || 'custom', req.params.id, req.user?.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update template' });
  }
});

router.delete('/:id', (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare('DELETE FROM templates WHERE id = ? AND userId = ?');
    const result = stmt.run(req.params.id, req.user?.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete template' });
  }
});

export default router;
