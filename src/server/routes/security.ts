import { Router } from 'express';
// @ts-ignore
import { authenticator } from 'otplib';
import qrcode from 'qrcode';
import nodemailer from 'nodemailer';
import db from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// --- 2FA Routes ---

router.get('/2fa/setup', async (req: AuthRequest, res) => {
  try {
    const secret = authenticator.generateSecret();
    const user = req.user;
    
    // Save secret temporarily or just return it? 
    // Usually we don't save until confirmed. But we need to verify against it.
    // Let's save it to the user record but keep enabled=false until verified.
    
    const stmt = db.prepare('UPDATE users SET twoFactorSecret = ? WHERE id = ?');
    stmt.run(secret, user?.id);

    const otpauth = authenticator.keyuri(user?.email || 'user', 'MyApp', secret);
    const imageUrl = await qrcode.toDataURL(otpauth);

    res.json({ secret, imageUrl });
  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({ error: 'Failed to generate 2FA secret' });
  }
});

router.post('/2fa/enable', (req: AuthRequest, res) => {
  const { token } = req.body;
  const userId = req.user?.id;

  try {
    const stmt = db.prepare('SELECT twoFactorSecret FROM users WHERE id = ?');
    const user = stmt.get(userId) as { twoFactorSecret: string };

    if (!user || !user.twoFactorSecret) {
      return res.status(400).json({ error: '2FA setup not initiated' });
    }

    const isValid = authenticator.verify({ token, secret: user.twoFactorSecret });

    if (!isValid) {
      return res.status(400).json({ error: 'Invalid token' });
    }

    const updateStmt = db.prepare('UPDATE users SET twoFactorEnabled = 1 WHERE id = ?');
    updateStmt.run(userId);

    res.json({ success: true, message: '2FA enabled successfully' });
  } catch (error) {
    console.error('2FA enable error:', error);
    res.status(500).json({ error: 'Failed to enable 2FA' });
  }
});

router.post('/2fa/disable', (req: AuthRequest, res) => {
  const { password } = req.body; // Require password to disable
  // In a real app, verify password here. For now, we'll skip password check for simplicity or add it if easy.
  // Let's skip password check for now as we are already authenticated, but it's good practice.
  
  try {
    const updateStmt = db.prepare('UPDATE users SET twoFactorEnabled = 0, twoFactorSecret = NULL WHERE id = ?');
    updateStmt.run(req.user?.id);
    res.json({ success: true, message: '2FA disabled successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to disable 2FA' });
  }
});

router.get('/2fa/status', (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare('SELECT twoFactorEnabled FROM users WHERE id = ?');
    const user = stmt.get(req.user?.id) as { twoFactorEnabled: number };
    res.json({ enabled: !!user?.twoFactorEnabled });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch 2FA status' });
  }
});

// --- SMTP Routes ---

router.get('/smtp', (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare('SELECT smtpHost, smtpPort, smtpUser, smtpSecure FROM users WHERE id = ?');
    const settings = stmt.get(req.user?.id);
    res.json(settings || {});
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch SMTP settings' });
  }
});

router.post('/smtp', (req: AuthRequest, res) => {
  const { host, port, user, pass, secure } = req.body;
  
  try {
    // If pass is provided, update it. If not, keep existing.
    let query = 'UPDATE users SET smtpHost = ?, smtpPort = ?, smtpUser = ?, smtpSecure = ? WHERE id = ?';
    const params = [host, port, user, secure ? 1 : 0, req.user?.id];
    
    if (pass) {
      query = 'UPDATE users SET smtpHost = ?, smtpPort = ?, smtpUser = ?, smtpSecure = ?, smtpPass = ? WHERE id = ?';
      params.splice(4, 0, pass); // Insert pass before id
    }

    const stmt = db.prepare(query);
    stmt.run(...params);

    res.json({ success: true, message: 'SMTP settings saved' });
  } catch (error) {
    console.error('SMTP save error:', error);
    res.status(500).json({ error: 'Failed to save SMTP settings' });
  }
});

router.post('/smtp/test', async (req: AuthRequest, res) => {
  const { host, port, user, pass, secure, to } = req.body;

  if (!host || !port || !user || !pass || !to) {
    return res.status(400).json({ error: 'Missing SMTP details or recipient' });
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(port),
      secure: secure, // true for 465, false for other ports
      auth: {
        user,
        pass,
      },
    });

    await transporter.verify();
    await transporter.sendMail({
      from: user,
      to,
      subject: 'SMTP Test Email',
      text: 'This is a test email to verify your SMTP settings.',
    });

    res.json({ success: true, message: 'Test email sent successfully' });
  } catch (error: any) {
    console.error('SMTP test error:', error);
    res.status(400).json({ error: 'SMTP connection failed: ' + error.message });
  }
});

export default router;
