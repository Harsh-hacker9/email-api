import { Router } from 'express';
import { randomUUID } from 'crypto';
import db from '../db';

const router = Router();

router.post('/send', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });

  // Simple rate limiting: Check if 3 OTPs sent in last hour
  const rateLimitStmt = db.prepare('SELECT COUNT(*) as count FROM otps WHERE email = ? AND createdAt > datetime("now", "-1 hour")');
  const count = (rateLimitStmt.get(email) as any).count;

  if (count >= 3) {
    return res.status(429).json({ error: 'Too many OTP requests. Please try again later.' });
  }

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 mins

  try {
    const id = randomUUID();
    const stmt = db.prepare('INSERT INTO otps (id, email, code, expiresAt) VALUES (?, ?, ?, ?)');
    stmt.run(id, email, code, expiresAt);

    // In a real app, send email here
    console.log(`[MOCK EMAIL] OTP for ${email}: ${code}`);

    res.json({ success: true, message: 'OTP sent' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate OTP' });
  }
});

router.post('/verify', (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) return res.status(400).json({ error: 'Email and code required' });

  try {
    const stmt = db.prepare('SELECT * FROM otps WHERE email = ? AND code = ? AND expiresAt > CURRENT_TIMESTAMP ORDER BY createdAt DESC LIMIT 1');
    const otp = stmt.get(email, code);

    if (!otp) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    // Delete used OTP
    const delStmt = db.prepare('DELETE FROM otps WHERE id = ?');
    delStmt.run((otp as any).id);

    res.json({ success: true, message: 'OTP verified' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
});

export default router;
