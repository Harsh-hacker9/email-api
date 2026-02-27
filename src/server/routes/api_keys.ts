import { Router } from 'express';
import { randomUUID } from 'crypto';
import db from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', (req: AuthRequest, res) => {
  const stmt = db.prepare('SELECT * FROM api_keys WHERE userId = ? ORDER BY createdAt DESC');
  const keys = stmt.all(req.user?.id) as any[];
  
  const formattedKeys = keys.map(key => ({
    ...key,
    permissions: key.permissions ? JSON.parse(key.permissions) : []
  }));

  res.json(formattedKeys);
});

router.post('/', (req: AuthRequest, res) => {
  const { name, plan, permissions } = req.body;
  const id = randomUUID();
  const apiKey = 'sk_' + randomUUID().replace(/-/g, '') + randomUUID().replace(/-/g, ''); // Simple mock key generation
  
  try {
    const stmt = db.prepare('INSERT INTO api_keys (id, userId, apiKey, name, plan, status, permissions) VALUES (?, ?, ?, ?, ?, ?, ?)');
    stmt.run(id, req.user?.id, apiKey, name || 'Default Key', plan || 'free', 'active', JSON.stringify(permissions || []));
    
    res.status(201).json({ 
      id, 
      apiKey, 
      name, 
      plan: plan || 'free', 
      status: 'active', 
      permissions: permissions || [],
      createdAt: new Date().toISOString() 
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create API key' });
  }
});

router.post('/:id/revoke', (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare('UPDATE api_keys SET status = "revoked" WHERE id = ? AND userId = ?');
    const result = stmt.run(req.params.id, req.user?.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'API key not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to revoke API key' });
  }
});

router.delete('/:id', (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare('DELETE FROM api_keys WHERE id = ? AND userId = ?');
    const result = stmt.run(req.params.id, req.user?.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'API key not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete API key' });
  }
});

export default router;
