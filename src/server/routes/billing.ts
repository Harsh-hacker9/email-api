import { Router } from 'express';
import db from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/current-plan', (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare('SELECT plan FROM users WHERE id = ?');
    const user = stmt.get(req.user?.id) as { plan: string };
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ plan: user.plan });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch plan' });
  }
});

router.post('/upgrade', (req: AuthRequest, res) => {
  const { plan } = req.body;
  
  if (!['free', 'pro', 'enterprise'].includes(plan)) {
    return res.status(400).json({ error: 'Invalid plan selected' });
  }

  try {
    // In a real app, verify payment here
    
    const stmt = db.prepare('UPDATE users SET plan = ? WHERE id = ?');
    stmt.run(plan, req.user?.id);
    
    // Also update any active API keys to reflect the new plan? 
    // Or maybe API keys have their own plan setting as implemented in previous step.
    // For now, let's assume API keys can be independent or inherited. 
    // The previous implementation allowed setting plan per API key.
    
    res.json({ success: true, plan });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update plan' });
  }
});

export default router;
