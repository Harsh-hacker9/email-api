import { Router } from 'express';
import { randomUUID } from 'crypto';
import db from '../db';
import nodemailer from 'nodemailer';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// Mock email transport for dev
const transporter = nodemailer.createTransport({
  host: 'smtp.ethereal.email',
  port: 587,
  auth: {
    user: 'ethereal.user@ethereal.email',
    pass: 'ethereal.pass'
  }
});

// Public endpoint for submitting contact forms
router.post('/submit', async (req, res) => {
  const { userId, name, email, message } = req.body;
  
  if (!userId || !name || !email || !message) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const id = randomUUID();
    const stmt = db.prepare('INSERT INTO contact_submissions (id, userId, name, email, message, ip, userAgent) VALUES (?, ?, ?, ?, ?, ?, ?)');
    stmt.run(id, userId, name, email, message, req.ip, req.headers['user-agent']);

    // Get user to notify
    const userStmt = db.prepare('SELECT email FROM users WHERE id = ?');
    const user = userStmt.get(userId) as any;

    if (user) {
      await transporter.sendMail({
        from: '"Contact Form" <no-reply@enterprise-email.com>',
        to: user.email,
        subject: `New Contact Form Submission from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`,
      });
    }

    res.json({ success: true, message: 'Form submitted successfully' });
  } catch (error) {
    console.error('Contact form submission error:', error);
    res.status(500).json({ error: 'Failed to submit form' });
  }
});

// Protected endpoint to get submissions
router.get('/submissions', authenticate, (req: AuthRequest, res) => {
  try {
    const stmt = db.prepare('SELECT * FROM contact_submissions WHERE userId = ? ORDER BY createdAt DESC');
    const submissions = stmt.all(req.user?.id);
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

export default router;
